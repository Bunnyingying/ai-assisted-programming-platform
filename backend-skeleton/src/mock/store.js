import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config, hasDatabaseConfig } from '../config.js';

let cache = null;
let cacheSignature = null;

function nowIso() {
  return new Date().toISOString();
}

function getSeedSignature() {
  const workspaceRoot = path.resolve(config.frontendRoot, '..');
  const seedPaths = [
    path.resolve(workspaceRoot, 'seed.sql'),
    path.resolve(workspaceRoot, 'seed-full-metadata.sql')
  ];

  return seedPaths
    .map((seedPath) => {
      try {
        const stat = fs.statSync(seedPath);
        return `${seedPath}:${stat.mtimeMs}:${stat.size}`;
      } catch {
        return `${seedPath}:missing`;
      }
    })
    .join('|');
}

function skipWhitespace(text, index) {
  let cursor = index;
  while (cursor < text.length && /\s/.test(text[cursor])) {
    cursor += 1;
  }
  return cursor;
}

function readQuotedString(text, startIndex) {
  let cursor = startIndex + 1;
  let value = '';

  while (cursor < text.length) {
    const char = text[cursor];
    if (char === "'") {
      if (text[cursor + 1] === "'") {
        value += "'";
        cursor += 2;
        continue;
      }

      return {
        value,
        nextIndex: cursor + 1
      };
    }

    value += char;
    cursor += 1;
  }

  throw new Error('Unterminated SQL string literal');
}

function readEnclosed(text, startIndex, openChar, closeChar) {
  let cursor = startIndex;
  let depth = 0;
  let inString = false;
  let value = '';

  while (cursor < text.length) {
    const char = text[cursor];
    value += char;

    if (char === "'" && text[cursor - 1] !== '\\') {
      if (inString && text[cursor + 1] === "'") {
        value += "'";
        cursor += 2;
        continue;
      }

      inString = !inString;
      cursor += 1;
      continue;
    }

    if (!inString) {
      if (char === openChar) depth += 1;
      if (char === closeChar) depth -= 1;
      if (depth === 0) {
        return {
          value,
          nextIndex: cursor + 1
        };
      }
    }

    cursor += 1;
  }

  throw new Error(`Unterminated enclosure ${openChar}${closeChar}`);
}

function parseArrayContent(inner) {
  const values = [];
  let cursor = 0;

  while (cursor < inner.length) {
    cursor = skipWhitespace(inner, cursor);
    if (cursor >= inner.length) break;

    const parsed = parseValue(inner, cursor);
    values.push(parsed.value);
    cursor = skipWhitespace(inner, parsed.nextIndex);

    if (inner[cursor] === ',') {
      cursor += 1;
    }
  }

  return values;
}

function parseTaggedString(rawValue, nextIndex, text) {
  let cursor = skipWhitespace(text, nextIndex);

  if (text.slice(cursor, cursor + 7).toLowerCase() === '::jsonb') {
    cursor += 7;
    return {
      value: JSON.parse(rawValue),
      nextIndex: cursor
    };
  }

  return {
    value: rawValue,
    nextIndex
  };
}

function parseLooseJsonbArray(rawValue) {
  if (rawValue === '[]') {
    return [];
  }

  try {
    return JSON.parse(rawValue);
  } catch {
    const values = [];
    const matcher = /'([^']*)'/g;
    let match = matcher.exec(rawValue);

    while (match) {
      values.push(match[1]);
      match = matcher.exec(rawValue);
    }

    if (values.length) {
      return values;
    }

    return [rawValue.slice(1, -1)];
  }
}

function parseValue(text, startIndex) {
  let cursor = skipWhitespace(text, startIndex);
  const rest = text.slice(cursor);
  const upper = rest.toUpperCase();

  if (text[cursor] === "'" && text[cursor + 1] === '[') {
    const marker = "]'::jsonb";
    const markerIndex = text.indexOf(marker, cursor);
    if (markerIndex !== -1) {
      const rawValue = text.slice(cursor + 1, markerIndex + 1);
      return {
        value: parseLooseJsonbArray(rawValue),
        nextIndex: markerIndex + marker.length
      };
    }
  }

  if (text[cursor] === "'") {
    const parsed = readQuotedString(text, cursor);
    return parseTaggedString(parsed.value, parsed.nextIndex, text);
  }

  if (upper.startsWith('ARRAY[')) {
    const enclosed = readEnclosed(text, cursor + 5, '[', ']');
    let nextIndex = skipWhitespace(text, enclosed.nextIndex);
    if (text.slice(nextIndex, nextIndex + 7).toLowerCase() === '::jsonb') {
      nextIndex += 7;
    }

    return {
      value: parseArrayContent(enclosed.value.slice(1, -1)),
      nextIndex
    };
  }

  if (upper.startsWith('NULL')) {
    return { value: null, nextIndex: cursor + 4 };
  }

  if (upper.startsWith('TRUE')) {
    return { value: true, nextIndex: cursor + 4 };
  }

  if (upper.startsWith('FALSE')) {
    return { value: false, nextIndex: cursor + 5 };
  }

  if (upper.startsWith('NOW()')) {
    return { value: nowIso(), nextIndex: cursor + 5 };
  }

  const numberMatch = rest.match(/^-?\d+(?:\.\d+)?/);
  if (numberMatch) {
    return {
      value: Number(numberMatch[0]),
      nextIndex: cursor + numberMatch[0].length
    };
  }

  throw new Error(`Unsupported SQL literal near: ${rest.slice(0, 40)}`);
}

function splitColumns(rawColumns) {
  return rawColumns
    .split(',')
    .map((column) => column.trim())
    .filter(Boolean);
}

function extractInsertSection(sql, tableName) {
  const match = new RegExp(
    `INSERT INTO\\s+${tableName}\\s*\\(([^)]*)\\)\\s*VALUES`,
    'i'
  ).exec(sql);

  if (!match) {
    return null;
  }

  const columns = splitColumns(match[1]);
  const sectionStart = match.index + match[0].length;
  const remainder = sql.slice(sectionStart);
  const endMatch = /\nON CONFLICT[\s\S]*?;|\nCOMMIT;/.exec(remainder);
  const section = endMatch ? remainder.slice(0, endMatch.index) : remainder;

  return { columns, section };
}

function parseInsertRows(sql, tableName) {
  const extracted = extractInsertSection(sql, tableName);
  if (!extracted) return [];

  const rows = [];
  const { columns, section } = extracted;
  let cursor = 0;

  while (cursor < section.length) {
    cursor = skipWhitespace(section, cursor);
    if (cursor >= section.length) break;
    if (section[cursor] === ',') {
      cursor += 1;
      continue;
    }
    if (section[cursor] !== '(') {
      cursor += 1;
      continue;
    }

    const tuple = readEnclosed(section, cursor, '(', ')');
    const inner = tuple.value.slice(1, -1);
    const values = [];
    let innerCursor = 0;

    while (innerCursor < inner.length) {
      innerCursor = skipWhitespace(inner, innerCursor);
      if (innerCursor >= inner.length) break;
      const parsed = parseValue(inner, innerCursor);
      values.push(parsed.value);
      innerCursor = skipWhitespace(inner, parsed.nextIndex);
      if (inner[innerCursor] === ',') innerCursor += 1;
    }

    const row = {};
    columns.forEach((column, index) => {
      row[column] = values[index];
    });
    rows.push(row);
    cursor = tuple.nextIndex;
  }

  return rows;
}

function addDefaultTimestamps(items) {
  return items.map((item) => ({
    created_at: item.created_at || nowIso(),
    updated_at: item.updated_at || nowIso(),
    ...item
  }));
}

function toPosixPath(value) {
  return String(value || '').split(path.sep).join('/');
}

function buildAssetUrl(prefix, relativePath) {
  return encodeURI(`${prefix}/${toPosixPath(relativePath)}`);
}

function normalizeResourceType(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.htm') return 'html';
  return ext.replace(/^\./, '') || 'file';
}

function localizedCompare(left, right) {
  return String(left).localeCompare(String(right), 'zh-Hans-CN', {
    numeric: true,
    sensitivity: 'base'
  });
}

function buildEntrySortMeta(name, isDirectory) {
  const lowerName = name.toLowerCase();
  const withoutExtension = isDirectory ? name : name.slice(0, name.length - path.extname(name).length);
  const withoutDependencySuffix = withoutExtension.replace(/_files$/i, '');
  const leadingNumberMatch = /^\s*(\d+)/.exec(withoutDependencySuffix);

  return {
    hasLeadingNumber: leadingNumberMatch ? 0 : 1,
    leadingNumber: leadingNumberMatch ? Number(leadingNumberMatch[1]) : Number.MAX_SAFE_INTEGER,
    groupKey: withoutDependencySuffix,
    typeRank: isDirectory ? (/_files$/i.test(lowerName) ? 1 : 2) : 0,
    fallbackKey: lowerName
  };
}

function compareDirectoryEntries(left, right) {
  const leftMeta = buildEntrySortMeta(left.name, left.isDirectory());
  const rightMeta = buildEntrySortMeta(right.name, right.isDirectory());

  if (leftMeta.hasLeadingNumber !== rightMeta.hasLeadingNumber) {
    return leftMeta.hasLeadingNumber - rightMeta.hasLeadingNumber;
  }

  if (leftMeta.leadingNumber !== rightMeta.leadingNumber) {
    return leftMeta.leadingNumber - rightMeta.leadingNumber;
  }

  const groupCompare = localizedCompare(leftMeta.groupKey, rightMeta.groupKey);
  if (groupCompare !== 0) {
    return groupCompare;
  }

  if (leftMeta.typeRank !== rightMeta.typeRank) {
    return leftMeta.typeRank - rightMeta.typeRank;
  }

  return localizedCompare(leftMeta.fallbackKey, rightMeta.fallbackKey);
}

function findCourseDirectory(course) {
  const lessonPrefix = `${String(course.lesson_no).padStart(2, '0')}课`;

  for (const root of config.coursePackRoots) {
    if (!fs.existsSync(root)) {
      continue;
    }

    const entries = fs.readdirSync(root, { withFileTypes: true });
    const match = entries.find(
      (entry) => entry.isDirectory() && entry.name.startsWith(lessonPrefix)
    );

    if (match) {
      return {
        root,
        courseFolderName: match.name,
        courseDir: path.join(root, match.name)
      };
    }
  }

  return null;
}

function collectCourseFiles(courseDirectory) {
  const files = [];

  function walk(currentDir, relativeDir = '') {
    const entries = fs
      .readdirSync(currentDir, { withFileTypes: true })
      .sort(compareDirectoryEntries);

    for (const entry of entries) {
      const absolutePath = path.join(currentDir, entry.name);
      const relativePath = relativeDir ? path.join(relativeDir, entry.name) : entry.name;

      if (entry.isDirectory()) {
        walk(absolutePath, relativePath);
        continue;
      }

      const stat = fs.statSync(absolutePath);
      files.push({
        absolutePath,
        relativePath,
        size: stat.size,
        name: entry.name
      });
    }
  }

  walk(courseDirectory.courseDir);
  return files.map((file) => ({
    ...file,
    assetRelativePath: path.join(courseDirectory.courseFolderName, file.relativePath)
  }));
}

function buildCategoryLabel(relativePath, resourceType) {
  const normalizedPath = toPosixPath(relativePath);
  const fileName = path.basename(relativePath);

  if (normalizedPath.includes('_files/') || fileName.toLowerCase() === 'saved_resource.html') {
    return '网页依赖文件';
  }

  if (resourceType === 'html') return '在线演示';
  if (resourceType === 'pptx') return '教学课件';
  if (/教学设计/.test(fileName)) return '教学设计';
  if (/学生任务单|学习任务单/.test(fileName)) return '学生任务单';
  if (/自评互评表|互评表/.test(fileName)) return '评价表';
  if (/常见问题|疑难问题|bug速查/.test(fileName)) return '参考资料';
  if (resourceType === 'mp4') return '微课视频';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(resourceType)) return '图片素材';
  if (resourceType === 'xlsx') return '数据资料';
  if (resourceType === 'txt') return '说明文档';
  if (['py', 'db'].includes(resourceType)) return '项目运行文件';
  if (['doc', 'docx', 'pdf'].includes(resourceType)) return '文档资料';
  return '课程资源';
}

function buildSummary(course, relativePath, category) {
  const normalizedPath = toPosixPath(relativePath);

  if (category === '网页依赖文件') {
    return `旧版网页抓取产生的依赖文件：${normalizedPath}`;
  }

  return `第 ${course.lesson_no} 课资源，课程包路径：${normalizedPath}`;
}

function buildRuntimeNotes(resourceType) {
  if (resourceType === 'py') {
    return ['需要本地 Python 环境'];
  }

  if (resourceType === 'db') {
    return ['本地数据库文件'];
  }

  return [];
}

function buildPreviewUrl(resourceType, assetRelativePath) {
  if (resourceType === 'html') {
    return buildAssetUrl('/runtime', assetRelativePath);
  }

  if (resourceType === 'mp4' || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(resourceType)) {
    return buildAssetUrl('/media', assetRelativePath);
  }

  return null;
}

function enrichResourcesFromCoursePack(courses, resources) {
  const resourcesByCourseId = new Map();

  for (const resource of resources) {
    const bucket = resourcesByCourseId.get(resource.course_id) || [];
    bucket.push(resource);
    resourcesByCourseId.set(resource.course_id, bucket);
  }

  for (const course of courses) {
    const courseResources = resourcesByCourseId.get(course.id);
    if (!courseResources?.length) {
      continue;
    }

    const courseDirectory = findCourseDirectory(course);
    if (!courseDirectory) {
      continue;
    }

    const actualFiles = collectCourseFiles(courseDirectory);
    const sortedResources = [...courseResources].sort(
      (left, right) => (left.sort_order - right.sort_order) || localizedCompare(left.name, right.name)
    );

    for (let index = 0; index < sortedResources.length; index += 1) {
      const resource = sortedResources[index];
      const actualFile = actualFiles[index];
      if (!actualFile) {
        continue;
      }

      const resourceType = normalizeResourceType(actualFile.name);
      const fileUrl = buildAssetUrl('/files', actualFile.assetRelativePath);
      const previewUrl = buildPreviewUrl(resourceType, actualFile.assetRelativePath);
      const category = buildCategoryLabel(actualFile.relativePath, resourceType);

      resource.name = actualFile.name;
      resource.resource_type = resourceType;
      resource.category = category;
      resource.summary = buildSummary(course, actualFile.relativePath, category);
      resource.file_url = fileUrl;
      resource.preview_url = previewUrl;
      resource.file_size = actualFile.size;
      resource.is_runnable_html =
        resourceType === 'html' && actualFile.name.toLowerCase() !== 'saved_resource.html';
      resource.requires_runtime = ['py', 'db'].includes(resourceType);
      resource.runtime_notes_json = buildRuntimeNotes(resourceType);
      resource.is_downloadable = true;
    }
  }

  return resources;
}

function buildMockState() {
  const workspaceRoot = path.resolve(config.frontendRoot, '..');
  const seedPath = path.resolve(workspaceRoot, 'seed.sql');
  const fullMetadataPath = path.resolve(workspaceRoot, 'seed-full-metadata.sql');

  const seedSql = fs.readFileSync(seedPath, 'utf8');
  const fullMetadataSql = fs.readFileSync(fullMetadataPath, 'utf8');

  const users = addDefaultTimestamps(parseInsertRows(seedSql, 'users'));
  const courses = addDefaultTimestamps(parseInsertRows(seedSql, 'courses'));
  const assignments = addDefaultTimestamps(parseInsertRows(seedSql, 'assignments'));
  const submissions = addDefaultTimestamps(parseInsertRows(seedSql, 'submissions')).map((item) => ({
    submitted_at: item.submitted_at || nowIso(),
    status: item.status || 'submitted',
    ...item
  }));
  const downloadLogs = addDefaultTimestamps(parseInsertRows(seedSql, 'download_logs')).map((item) => ({
    downloaded_at: item.downloaded_at || nowIso(),
    ...item
  }));

  const fullResources = parseInsertRows(fullMetadataSql, 'resources');
  const resources = enrichResourcesFromCoursePack(
    courses,
    fullResources.map((resource) => ({
      is_downloadable: true,
      runtime_notes_json: [],
      admin_visibility_override: 'inherit',
      admin_runtime_override: 'inherit',
      created_at: nowIso(),
      updated_at: nowIso(),
      ...resource
    }))
  );

  return {
    users,
    courses,
    resources,
    assignments,
    submissions,
    downloadLogs
  };
}

export function useMockData() {
  return !hasDatabaseConfig();
}

export function getMockStore() {
  if (!useMockData()) {
    throw new Error('Mock store should only be used when database is unavailable');
  }

  const signature = getSeedSignature();
  if (!cache || cacheSignature !== signature) {
    cache = buildMockState();
    cacheSignature = signature;
  }

  return cache;
}

export function paginate(items, { page, pageSize, offset, limit }) {
  const sliced = items.slice(offset, offset + limit);
  return {
    rows: sliced.map((item) => ({
      total_count: items.length,
      ...item
    })),
    page,
    pageSize
  };
}

export function createMockSubmission(payload) {
  const store = getMockStore();
  const submission = {
    id: payload.id ?? randomUUID(),
    assignment_id: payload.assignment_id,
    course_id: payload.course_id,
    user_id: payload.user_id,
    submission_type: payload.submission_type,
    text_content: payload.text_content ?? null,
    file_url: payload.file_url ?? null,
    link_url: payload.link_url ?? null,
    status: 'submitted',
    review_comment: null,
    submitted_at: nowIso(),
    updated_at: nowIso(),
    created_at: nowIso()
  };

  store.submissions.unshift(submission);
  return submission;
}

export function createMockDownloadLog(payload) {
  const store = getMockStore();
  const row = {
    id: randomUUID(),
    user_id: payload.userId,
    resource_id: payload.resourceId,
    course_id: payload.courseId,
    downloaded_at: nowIso(),
    created_at: nowIso(),
    updated_at: nowIso()
  };

  store.downloadLogs.unshift(row);
  return row;
}

export function createMockRow(collectionName, payload) {
  const store = getMockStore();
  const row = {
    id: payload.id ?? randomUUID(),
    created_at: nowIso(),
    updated_at: nowIso(),
    ...payload
  };
  store[collectionName].push(row);
  return row;
}

export function patchMockRow(collectionName, id, payload) {
  const store = getMockStore();
  const collection = store[collectionName];
  const target = collection.find((item) => item.id === id);
  if (!target) return null;

  Object.assign(target, payload, { updated_at: nowIso() });
  return target;
}

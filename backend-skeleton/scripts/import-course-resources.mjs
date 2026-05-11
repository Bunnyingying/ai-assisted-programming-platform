import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

const ROOT = path.resolve(
  'D:/ai-assisted-programming/course-sourse/submit-ai-course-files/ai-course-dev-resource-pack-v1.0-20260430'
);

const FILE_PREVIEW_TYPES = new Set(['mp4', 'png', 'jpg', 'jpeg', 'webp', 'gif']);
const COURSE_MAP = new Map([
  ['01', '10000000-0000-0000-0000-000000000001'],
  ['02', '10000000-0000-0000-0000-000000000002'],
  ['03', '10000000-0000-0000-0000-000000000003'],
  ['04', '10000000-0000-0000-0000-000000000004'],
  ['05', '10000000-0000-0000-0000-000000000005'],
  ['06', '10000000-0000-0000-0000-000000000006'],
  ['07', '10000000-0000-0000-0000-000000000007'],
  ['08', '10000000-0000-0000-0000-000000000008'],
  ['09', '10000000-0000-0000-0000-000000000009'],
  ['10', '10000000-0000-0000-0000-000000000010'],
  ['11', '10000000-0000-0000-0000-000000000011']
]);

function lessonNoFromDir(dirName) {
  const match = dirName.match(/^(\d{2})\u8BFE/);
  return match ? match[1] : null;
}

function resourceTypeFromName(name) {
  const lower = name.toLowerCase();

  if (name === 'css' || name === 'layout.css') return 'txt';
  if (name === 'saved_resource.html') return 'html';
  if (lower.endsWith('.\u4e0b\u8f7d')) return 'txt';

  const ext = path.extname(name).slice(1).toLowerCase();
  return ext || 'txt';
}

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else {
      files.push(full);
    }
  }

  return files;
}

function buildPreviewUrl(relPath, resourceType, isRunnableHtml) {
  const normalized = relPath.replace(/\\/g, '/');
  if (resourceType === 'html') {
    return isRunnableHtml ? `/runtime/${normalized}` : null;
  }
  if (FILE_PREVIEW_TYPES.has(resourceType)) {
    return `/media/${normalized}`;
  }
  return null;
}

async function main() {
  const pool = new Pool({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/ai_course_platform'
  });

  const client = await pool.connect();

  try {
    const courses = (await client.query('SELECT id, lesson_no, title FROM courses ORDER BY lesson_no')).rows;
    const lessonMap = new Map(courses.map((course) => [String(course.lesson_no).padStart(2, '0'), course]));
    const files = await walk(ROOT);
    const rows = [];

    for (const fullPath of files) {
      const relative = path.relative(ROOT, fullPath);
      const [lessonDir] = relative.split(path.sep);
      const lessonNo = lessonNoFromDir(lessonDir);
      if (!lessonNo) continue;

      const course = lessonMap.get(lessonNo);
      if (!course) continue;

      const name = path.basename(fullPath);
      if (name.startsWith('~$')) continue;
      const resourceType = resourceTypeFromName(name);
      const isLegacyDependency =
        relative.includes('_files') ||
        name.endsWith('.\u4e0b\u8f7d') ||
        name === 'css' ||
        name === 'saved_resource.html';
      const isRunnableHtml = resourceType === 'html' && !isLegacyDependency;
      const stat = await fs.stat(fullPath);
      const relUrl = relative.replace(/\\/g, '/');

      rows.push({
        course_id: course.id,
        name,
        resource_type: resourceType,
        category:
          resourceType === 'html'
            ? '演示网页'
            : resourceType === 'pptx'
              ? '课件'
              : resourceType === 'docx'
                ? '文档'
                : resourceType === 'mp4'
                  ? '视频'
                  : resourceType === 'png'
                    ? '图片'
                    : resourceType === 'xlsx'
                      ? '表格'
                      : resourceType === 'db'
                        ? '数据库'
                        : resourceType === 'py'
                          ? '后端代码'
                          : '资源',
        summary: `${course.title} / ${name}`,
        file_url: `/files/${relUrl}`,
        preview_url: buildPreviewUrl(relUrl, resourceType, isRunnableHtml),
        thumbnail_url: null,
        file_size: stat.size,
        is_runnable_html: isRunnableHtml,
        requires_runtime: isRunnableHtml,
        runtime_notes_json: isRunnableHtml ? ['HTML 预览资源'] : [],
        is_downloadable: true,
        admin_visibility_override: 'inherit',
        admin_runtime_override: 'inherit',
        sort_order: rows.length + 1
      });
    }

    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE download_logs, resources RESTART IDENTITY CASCADE');

    const insertSql = `
      INSERT INTO resources (
        course_id, name, resource_type, category, summary, file_url, preview_url,
        thumbnail_url, file_size, is_runnable_html, requires_runtime, runtime_notes_json,
        is_downloadable, admin_visibility_override, admin_runtime_override, sort_order
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12::jsonb,
        $13, $14, $15, $16
      )
    `;

    for (const row of rows) {
      await client.query(insertSql, [
        row.course_id,
        row.name,
        row.resource_type,
        row.category,
        row.summary,
        row.file_url,
        row.preview_url,
        row.thumbnail_url,
        row.file_size,
        row.is_runnable_html,
        row.requires_runtime,
        JSON.stringify(row.runtime_notes_json),
        row.is_downloadable,
        row.admin_visibility_override,
        row.admin_runtime_override,
        row.sort_order
      ]);
    }

    await client.query('COMMIT');
    console.log(JSON.stringify({ inserted: rows.length }, null, 2));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

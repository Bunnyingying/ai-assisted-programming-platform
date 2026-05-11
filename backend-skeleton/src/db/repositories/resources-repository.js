import { buildListResult, buildUpdateStatement, parsePagination } from '../helpers.js';
import { query } from '../pool.js';
import {
  createMockDownloadLog,
  createMockRow,
  getMockStore,
  paginate,
  patchMockRow,
  useMockData
} from '../../mock/store.js';

const resourceFieldMap = {
  course_id: 'course_id',
  name: 'name',
  resource_type: 'resource_type',
  category: 'category',
  summary: 'summary',
  file_url: 'file_url',
  preview_url: 'preview_url',
  thumbnail_url: 'thumbnail_url',
  file_size: 'file_size',
  is_runnable_html: 'is_runnable_html',
  requires_runtime: 'requires_runtime',
  runtime_notes_json: 'runtime_notes_json',
  is_downloadable: 'is_downloadable',
  admin_visibility_override: 'admin_visibility_override',
  admin_runtime_override: 'admin_runtime_override',
  sort_order: 'sort_order'
};

export async function getResourceById(id) {
  if (useMockData()) {
    const store = getMockStore();
    const resource = store.resources.find((item) => item.id === id);
    if (!resource) return null;
    const course = store.courses.find((item) => item.id === resource.course_id);
    return {
      ...resource,
      lesson_no: course?.lesson_no ?? null,
      course_title: course?.title ?? null,
      course_full_title: course?.full_title ?? null
    };
  }

  const result = await query(
    `
      SELECT
        r.*,
        c.lesson_no,
        c.title AS course_title,
        c.full_title AS course_full_title
      FROM resources r
      JOIN courses c ON c.id = r.course_id
      WHERE r.id = $1
      LIMIT 1
    `,
    [id]
  );
  return result.rows[0] || null;
}

export async function listResources(rawQuery = {}) {
  const { page, pageSize, limit, offset } = parsePagination(rawQuery);

  if (useMockData()) {
    const store = getMockStore();
    let items = [...store.resources];

    if (rawQuery.course_id) {
      items = items.filter((resource) => resource.course_id === rawQuery.course_id);
    }

    if (rawQuery.resource_type) {
      items = items.filter((resource) => resource.resource_type === rawQuery.resource_type);
    }

    if (rawQuery.keyword) {
      const keyword = String(rawQuery.keyword).toLowerCase();
      items = items.filter((resource) =>
        [resource.name, resource.summary]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword))
      );
    }

    const rows = items
      .map((resource) => {
        const course = store.courses.find((item) => item.id === resource.course_id);
        return {
          ...resource,
          lesson_no: course?.lesson_no ?? null,
          course_title: course?.title ?? null
        };
      })
      .sort(
        (a, b) =>
          (a.lesson_no - b.lesson_no) ||
          (a.sort_order - b.sort_order) ||
          String(a.name).localeCompare(String(b.name))
      );

    const paged = paginate(rows, { page, pageSize, limit, offset });
    return buildListResult(paged.rows, page, pageSize);
  }

  const values = [];
  const conditions = [];

  if (rawQuery.course_id) {
    values.push(rawQuery.course_id);
    conditions.push(`r.course_id = $${values.length}`);
  }

  if (rawQuery.resource_type) {
    values.push(rawQuery.resource_type);
    conditions.push(`r.resource_type = $${values.length}`);
  }

  if (rawQuery.keyword) {
    values.push(`%${rawQuery.keyword}%`);
    conditions.push(
      `(r.name ILIKE $${values.length} OR COALESCE(r.summary, '') ILIKE $${values.length})`
    );
  }

  values.push(limit, offset);

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `
      SELECT
        COUNT(*) OVER() AS total_count,
        r.*,
        c.lesson_no,
        c.title AS course_title
      FROM resources r
      JOIN courses c ON c.id = r.course_id
      ${whereClause}
      ORDER BY c.lesson_no ASC, r.sort_order ASC, r.name ASC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `,
    values
  );

  return buildListResult(result.rows, page, pageSize);
}

export async function createResource(payload) {
  if (useMockData()) {
    return createMockRow('resources', {
      course_id: payload.course_id,
      name: payload.name,
      resource_type: payload.resource_type,
      category: payload.category,
      summary: payload.summary ?? null,
      file_url: payload.file_url,
      preview_url: payload.preview_url ?? null,
      thumbnail_url: payload.thumbnail_url ?? null,
      file_size: payload.file_size ?? null,
      is_runnable_html: payload.is_runnable_html ?? false,
      requires_runtime: payload.requires_runtime ?? false,
      runtime_notes_json: payload.runtime_notes_json ?? [],
      is_downloadable: payload.is_downloadable ?? true,
      sort_order: payload.sort_order ?? 0
    });
  }

  const result = await query(
    `
      INSERT INTO resources (
        course_id,
        name,
        resource_type,
        category,
        summary,
        file_url,
        preview_url,
        thumbnail_url,
        file_size,
        is_runnable_html,
        requires_runtime,
        runtime_notes_json,
        is_downloadable,
        admin_visibility_override,
        admin_runtime_override,
        sort_order
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12::jsonb, $13, $14, $15, $16
      )
      RETURNING *
    `,
    [
      payload.course_id,
      payload.name,
      payload.resource_type,
      payload.category,
      payload.summary ?? null,
      payload.file_url,
      payload.preview_url ?? null,
      payload.thumbnail_url ?? null,
      payload.file_size ?? null,
      payload.is_runnable_html ?? false,
      payload.requires_runtime ?? false,
      JSON.stringify(payload.runtime_notes_json ?? []),
      payload.is_downloadable ?? true,
      payload.admin_visibility_override ?? 'inherit',
      payload.admin_runtime_override ?? 'inherit',
      payload.sort_order ?? 0
    ]
  );
  return result.rows[0];
}

export async function patchResource(id, payload) {
  if (useMockData()) {
    return patchMockRow('resources', id, payload);
  }

  const normalizedPayload = {
    ...payload,
    ...(Object.hasOwn(payload, 'runtime_notes_json') && {
      runtime_notes_json: JSON.stringify(payload.runtime_notes_json ?? [])
    })
  };

  const statement = buildUpdateStatement(
    'resources',
    'id',
    id,
    normalizedPayload,
    resourceFieldMap
  );
  if (!statement) return null;
  const result = await query(statement.text, statement.values);
  return result.rows[0] || null;
}

export async function patchResourcesVisibility(ids, adminVisibilityOverride) {
  if (!Array.isArray(ids) || !ids.length) {
    return [];
  }

  if (useMockData()) {
    const updated = [];
    for (const id of ids) {
      const row = patchMockRow('resources', id, {
        admin_visibility_override: adminVisibilityOverride
      });
      if (row) updated.push(row);
    }
    return updated;
  }

  const result = await query(
    `
      UPDATE resources
      SET admin_visibility_override = $1
      WHERE id = ANY($2::uuid[])
      RETURNING *
    `,
    [adminVisibilityOverride, ids]
  );
  return result.rows;
}

export async function patchCourseResourcesVisibility(courseId, updates) {
  if (!Array.isArray(updates) || !updates.length) {
    return [];
  }

  if (useMockData()) {
    const updated = [];

    for (const update of updates) {
      const store = getMockStore();
      const current = store.resources.find((item) => item.id === update.id);
      if (!current || current.course_id !== courseId) {
        continue;
      }

      const row = patchMockRow('resources', update.id, {
        admin_visibility_override: update.admin_visibility_override
      });
      if (row) {
        updated.push(row);
      }
    }

    return updated;
  }

  const ids = updates.map((update) => update.id);
  const visibilityOverrides = updates.map((update) => update.admin_visibility_override);

  const result = await query(
    `
      UPDATE resources AS r
      SET admin_visibility_override = v.admin_visibility_override
      FROM (
        SELECT
          UNNEST($2::uuid[]) AS id,
          UNNEST($3::varchar[]) AS admin_visibility_override
      ) AS v
      WHERE r.id = v.id
        AND r.course_id = $1
      RETURNING r.*
    `,
    [courseId, ids, visibilityOverrides]
  );
  return result.rows;
}

export async function insertDownloadLog({ userId, resourceId, courseId }) {
  if (useMockData()) {
    return createMockDownloadLog({ userId, resourceId, courseId });
  }

  const result = await query(
    `
      INSERT INTO download_logs (user_id, resource_id, course_id)
      VALUES ($1, $2, $3)
      RETURNING *
    `,
    [userId, resourceId, courseId]
  );
  return result.rows[0];
}

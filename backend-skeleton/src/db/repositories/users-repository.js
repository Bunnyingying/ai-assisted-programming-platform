import { buildListResult, parsePagination } from '../helpers.js';
import { query } from '../pool.js';
import { getMockStore, paginate, useMockData } from '../../mock/store.js';

export async function findUserByEmail(email) {
  if (useMockData()) {
    const store = getMockStore();
    return store.users.find((user) => user.email.toLowerCase() === String(email).toLowerCase()) || null;
  }

  const result = await query(
    `
      SELECT id, role, name, email, status, created_at, updated_at
      FROM users
      WHERE lower(email) = lower($1)
      LIMIT 1
    `,
    [email]
  );
  return result.rows[0] || null;
}

export async function findUserById(id) {
  if (useMockData()) {
    const store = getMockStore();
    return store.users.find((user) => user.id === id) || null;
  }

  const result = await query(
    `
      SELECT id, role, name, email, status, created_at, updated_at
      FROM users
      WHERE id = $1
      LIMIT 1
    `,
    [id]
  );
  return result.rows[0] || null;
}

export async function listDownloadsByUser(userId, rawQuery = {}) {
  const { page, pageSize, limit, offset } = parsePagination(rawQuery);

  if (useMockData()) {
    const store = getMockStore();
    const rows = store.downloadLogs
      .filter((item) => item.user_id === userId)
      .map((item) => {
        const resource = store.resources.find((row) => row.id === item.resource_id);
        const course = store.courses.find((row) => row.id === item.course_id);
        return {
          id: item.id,
          downloaded_at: item.downloaded_at,
          resource_id: item.resource_id,
          course_id: item.course_id,
          resource_name: resource?.name ?? null,
          resource_type: resource?.resource_type ?? null,
          file_url: resource?.file_url ?? null,
          lesson_no: course?.lesson_no ?? null,
          course_title: course?.title ?? null
        };
      })
      .sort((a, b) => new Date(b.downloaded_at).getTime() - new Date(a.downloaded_at).getTime());

    const paged = paginate(rows, { page, pageSize, limit, offset });
    return buildListResult(paged.rows, page, pageSize);
  }

  const result = await query(
    `
      SELECT
        COUNT(*) OVER() AS total_count,
        dl.id,
        dl.downloaded_at,
        dl.resource_id,
        dl.course_id,
        r.name AS resource_name,
        r.resource_type,
        r.file_url,
        c.lesson_no,
        c.title AS course_title
      FROM download_logs dl
      JOIN resources r ON r.id = dl.resource_id
      JOIN courses c ON c.id = dl.course_id
      WHERE dl.user_id = $1
      ORDER BY dl.downloaded_at DESC
      LIMIT $2 OFFSET $3
    `,
    [userId, limit, offset]
  );

  return buildListResult(result.rows, page, pageSize);
}

export async function listSubmissionsByUser(userId, rawQuery = {}) {
  const { page, pageSize, limit, offset } = parsePagination(rawQuery);

  if (useMockData()) {
    const store = getMockStore();
    let rows = store.submissions.filter((item) => item.user_id === userId);

    if (rawQuery.course_id) {
      rows = rows.filter((item) => item.course_id === rawQuery.course_id);
    }

    const mapped = rows
      .map((item) => {
        const assignment = store.assignments.find((row) => row.id === item.assignment_id);
        const course = store.courses.find((row) => row.id === item.course_id);
        return {
          id: item.id,
          assignment_id: item.assignment_id,
          course_id: item.course_id,
          submission_type: item.submission_type,
          status: item.status,
          text_content: item.text_content,
          file_url: item.file_url,
          link_url: item.link_url,
          review_comment: item.review_comment,
          submitted_at: item.submitted_at,
          assignment_title: assignment?.title ?? null,
          lesson_no: course?.lesson_no ?? null,
          course_title: course?.title ?? null
        };
      })
      .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());

    const paged = paginate(mapped, { page, pageSize, limit, offset });
    return buildListResult(paged.rows, page, pageSize);
  }

  const values = [userId];
  const conditions = ['s.user_id = $1'];

  if (rawQuery.course_id) {
    values.push(rawQuery.course_id);
    conditions.push(`s.course_id = $${values.length}`);
  }

  values.push(limit, offset);

  const result = await query(
    `
      SELECT
        COUNT(*) OVER() AS total_count,
        s.id,
        s.assignment_id,
        s.course_id,
        s.submission_type,
        s.status,
        s.text_content,
        s.file_url,
        s.link_url,
        s.review_comment,
        s.submitted_at,
        a.title AS assignment_title,
        c.lesson_no,
        c.title AS course_title
      FROM submissions s
      JOIN assignments a ON a.id = s.assignment_id
      JOIN courses c ON c.id = s.course_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY s.submitted_at DESC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `,
    values
  );

  return buildListResult(result.rows, page, pageSize);
}

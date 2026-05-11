import { randomUUID } from 'node:crypto';
import { buildListResult, buildUpdateStatement, parsePagination } from '../helpers.js';
import { query } from '../pool.js';
import {
  createMockRow,
  createMockSubmission,
  getMockStore,
  paginate,
  patchMockRow,
  useMockData
} from '../../mock/store.js';

const assignmentFieldMap = {
  course_id: 'course_id',
  title: 'title',
  description: 'description',
  submission_types_json: 'submission_types_json',
  is_active: 'is_active',
  due_at: 'due_at',
  sort_order: 'sort_order'
};

export async function getAssignmentById(id) {
  if (useMockData()) {
    const store = getMockStore();
    const assignment = store.assignments.find((item) => item.id === id);
    if (!assignment) return null;
    const course = store.courses.find((item) => item.id === assignment.course_id);
    return {
      ...assignment,
      lesson_no: course?.lesson_no ?? null,
      course_title: course?.title ?? null,
      submission_count: store.submissions.filter(
        (submission) => submission.assignment_id === assignment.id
      ).length
    };
  }

  const result = await query(
    `
      SELECT
        a.*,
        c.lesson_no,
        c.title AS course_title,
        COALESCE(sc.submission_count, 0)::int AS submission_count
      FROM assignments a
      JOIN courses c ON c.id = a.course_id
      LEFT JOIN (
        SELECT assignment_id, COUNT(*) AS submission_count
        FROM submissions
        GROUP BY assignment_id
      ) sc ON sc.assignment_id = a.id
      WHERE a.id = $1
      LIMIT 1
    `,
    [id]
  );
  return result.rows[0] || null;
}

export async function createSubmission(payload) {
  if (useMockData()) {
    return createMockSubmission(payload);
  }

  const submissionId = payload.id ?? randomUUID();
  const result = await query(
    `
      INSERT INTO submissions (
        id,
        assignment_id,
        course_id,
        user_id,
        submission_type,
        text_content,
        file_url,
        link_url,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'submitted')
      RETURNING *
    `,
    [
      submissionId,
      payload.assignment_id,
      payload.course_id,
      payload.user_id,
      payload.submission_type,
      payload.text_content ?? null,
      payload.file_url ?? null,
      payload.link_url ?? null
    ]
  );
  return result.rows[0];
}

export async function listAssignments(rawQuery = {}) {
  const { page, pageSize, limit, offset } = parsePagination(rawQuery);

  if (useMockData()) {
    const store = getMockStore();
    let items = [...store.assignments];

    if (rawQuery.course_id) {
      items = items.filter((assignment) => assignment.course_id === rawQuery.course_id);
    }

    if (Object.hasOwn(rawQuery, 'is_active')) {
      const isActive = rawQuery.is_active === 'true';
      items = items.filter((assignment) => assignment.is_active === isActive);
    }

    const rows = items
      .map((assignment) => {
        const course = store.courses.find((item) => item.id === assignment.course_id);
        return {
          ...assignment,
          lesson_no: course?.lesson_no ?? null,
          course_title: course?.title ?? null,
          submission_count: store.submissions.filter(
            (submission) => submission.assignment_id === assignment.id
          ).length
        };
      })
      .sort(
        (a, b) =>
          (a.lesson_no - b.lesson_no) ||
          (a.sort_order - b.sort_order)
      );

    const paged = paginate(rows, { page, pageSize, limit, offset });
    return buildListResult(paged.rows, page, pageSize);
  }

  const values = [];
  const conditions = [];

  if (rawQuery.course_id) {
    values.push(rawQuery.course_id);
    conditions.push(`a.course_id = $${values.length}`);
  }

  if (Object.hasOwn(rawQuery, 'is_active')) {
    values.push(rawQuery.is_active === 'true');
    conditions.push(`a.is_active = $${values.length}`);
  }

  values.push(limit, offset);
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await query(
    `
      SELECT
        COUNT(*) OVER() AS total_count,
        a.*,
        c.lesson_no,
        c.title AS course_title,
        COALESCE(sc.submission_count, 0)::int AS submission_count
      FROM assignments a
      JOIN courses c ON c.id = a.course_id
      LEFT JOIN (
        SELECT assignment_id, COUNT(*) AS submission_count
        FROM submissions
        GROUP BY assignment_id
      ) sc ON sc.assignment_id = a.id
      ${whereClause}
      ORDER BY c.lesson_no ASC, a.sort_order ASC, a.created_at ASC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `,
    values
  );

  return buildListResult(result.rows, page, pageSize);
}

export async function createAssignment(payload) {
  if (useMockData()) {
    return createMockRow('assignments', {
      course_id: payload.course_id,
      title: payload.title,
      description: payload.description ?? null,
      submission_types_json: payload.submission_types_json ?? ['text', 'file', 'link'],
      is_active: payload.is_active ?? true,
      due_at: payload.due_at ?? null,
      sort_order: payload.sort_order ?? 0
    });
  }

  const result = await query(
    `
      INSERT INTO assignments (
        course_id,
        title,
        description,
        submission_types_json,
        is_active,
        due_at,
        sort_order
      )
      VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
      RETURNING *
    `,
    [
      payload.course_id,
      payload.title,
      payload.description ?? null,
      JSON.stringify(payload.submission_types_json ?? ['text', 'file', 'link']),
      payload.is_active ?? true,
      payload.due_at ?? null,
      payload.sort_order ?? 0
    ]
  );
  return result.rows[0];
}

export async function patchAssignment(id, payload) {
  if (useMockData()) {
    return patchMockRow('assignments', id, payload);
  }

  const normalizedPayload = {
    ...payload,
    ...(Object.hasOwn(payload, 'submission_types_json') && {
      submission_types_json: JSON.stringify(payload.submission_types_json ?? [])
    })
  };

  const statement = buildUpdateStatement(
    'assignments',
    'id',
    id,
    normalizedPayload,
    assignmentFieldMap
  );
  if (!statement) return null;
  const result = await query(statement.text, statement.values);
  return result.rows[0] || null;
}

export async function listSubmissionRecords(rawQuery = {}) {
  const { page, pageSize, limit, offset } = parsePagination(rawQuery);

  if (useMockData()) {
    const store = getMockStore();
    let items = [...store.submissions];

    if (rawQuery.course_id) {
      items = items.filter((submission) => submission.course_id === rawQuery.course_id);
    }

    if (rawQuery.assignment_id) {
      items = items.filter((submission) => submission.assignment_id === rawQuery.assignment_id);
    }

    if (rawQuery.user_id) {
      items = items.filter((submission) => submission.user_id === rawQuery.user_id);
    }

    const rows = items
      .map((submission) => {
        const assignment = store.assignments.find((item) => item.id === submission.assignment_id);
        const course = store.courses.find((item) => item.id === submission.course_id);
        const user = store.users.find((item) => item.id === submission.user_id);
        return {
          ...submission,
          assignment_title: assignment?.title ?? null,
          lesson_no: course?.lesson_no ?? null,
          course_title: course?.title ?? null,
          user_name: user?.name ?? null,
          user_email: user?.email ?? null
        };
      })
      .sort(
        (a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime()
      );

    const paged = paginate(rows, { page, pageSize, limit, offset });
    return buildListResult(paged.rows, page, pageSize);
  }

  const values = [];
  const conditions = [];

  if (rawQuery.course_id) {
    values.push(rawQuery.course_id);
    conditions.push(`s.course_id = $${values.length}`);
  }

  if (rawQuery.assignment_id) {
    values.push(rawQuery.assignment_id);
    conditions.push(`s.assignment_id = $${values.length}`);
  }

  if (rawQuery.user_id) {
    values.push(rawQuery.user_id);
    conditions.push(`s.user_id = $${values.length}`);
  }

  values.push(limit, offset);
  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await query(
    `
      SELECT
        COUNT(*) OVER() AS total_count,
        s.*,
        a.title AS assignment_title,
        c.lesson_no,
        c.title AS course_title,
        u.name AS user_name,
        u.email AS user_email
      FROM submissions s
      JOIN assignments a ON a.id = s.assignment_id
      JOIN courses c ON c.id = s.course_id
      JOIN users u ON u.id = s.user_id
      ${whereClause}
      ORDER BY s.submitted_at DESC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `,
    values
  );

  return buildListResult(result.rows, page, pageSize);
}

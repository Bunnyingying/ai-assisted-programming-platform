import { buildListResult, buildUpdateStatement, parsePagination } from '../helpers.js';
import { query } from '../pool.js';
import {
  createMockRow,
  getMockStore,
  paginate,
  patchMockRow,
  useMockData
} from '../../mock/store.js';

const courseFieldMap = {
  lesson_no: 'lesson_no',
  title: 'title',
  full_title: 'full_title',
  summary: 'summary',
  grade_level: 'grade_level',
  duration_minutes: 'duration_minutes',
  tags_json: 'tags_json',
  tech_stack_json: 'tech_stack_json',
  learning_goals_json: 'learning_goals_json',
  prerequisites_json: 'prerequisites_json',
  cover_image_url: 'cover_image_url',
  status: 'status',
  sort_order: 'sort_order'
};

export async function listCourses(rawQuery = {}, options = {}) {
  const { page, pageSize, limit, offset } = parsePagination(rawQuery);

  if (useMockData()) {
    const store = getMockStore();
    let items = [...store.courses];

    if (rawQuery.keyword) {
      const keyword = String(rawQuery.keyword).toLowerCase();
      items = items.filter((course) =>
        [course.title, course.full_title, course.summary]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword))
      );
    }

    if (rawQuery.tag) {
      items = items.filter((course) => (course.tags_json || []).includes(rawQuery.tag));
    }

    if (rawQuery.resource_type) {
      items = items.filter((course) =>
        store.resources.some(
          (resource) =>
            resource.course_id === course.id &&
            resource.resource_type === rawQuery.resource_type
        )
      );
    }

    if (rawQuery.status) {
      items = items.filter((course) => course.status === rawQuery.status);
    } else if (options.onlyPublished) {
      items = items.filter((course) => course.status === 'published');
    }

    const rows = items
      .sort((a, b) => (a.sort_order - b.sort_order) || (a.lesson_no - b.lesson_no))
      .map((course) => ({
        ...course,
        resource_count: store.resources.filter((resource) => resource.course_id === course.id).length,
        assignment_count: store.assignments.filter((assignment) => assignment.course_id === course.id).length
      }));

    const paged = paginate(rows, { page, pageSize, limit, offset });
    return buildListResult(paged.rows, page, pageSize);
  }

  const conditions = [];
  const values = [];

  if (rawQuery.keyword) {
    values.push(`%${rawQuery.keyword}%`);
    conditions.push(
      `(c.title ILIKE $${values.length} OR c.full_title ILIKE $${values.length} OR COALESCE(c.summary, '') ILIKE $${values.length})`
    );
  }

  if (rawQuery.tag) {
    values.push(rawQuery.tag);
    conditions.push(`c.tags_json ? $${values.length}`);
  }

  if (rawQuery.resource_type) {
    values.push(rawQuery.resource_type);
    conditions.push(
      `EXISTS (
        SELECT 1
        FROM resources r_filter
        WHERE r_filter.course_id = c.id
          AND r_filter.resource_type = $${values.length}
      )`
    );
  }

  if (rawQuery.status) {
    values.push(rawQuery.status);
    conditions.push(`c.status = $${values.length}`);
  } else if (options.onlyPublished) {
    values.push('published');
    conditions.push(`c.status = $${values.length}`);
  }

  values.push(limit, offset);

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `
      SELECT
        COUNT(*) OVER() AS total_count,
        c.*,
        COALESCE(rc.resource_count, 0)::int AS resource_count,
        COALESCE(ac.assignment_count, 0)::int AS assignment_count
      FROM courses c
      LEFT JOIN (
        SELECT course_id, COUNT(*) AS resource_count
        FROM resources
        GROUP BY course_id
      ) rc ON rc.course_id = c.id
      LEFT JOIN (
        SELECT course_id, COUNT(*) AS assignment_count
        FROM assignments
        GROUP BY course_id
      ) ac ON ac.course_id = c.id
      ${whereClause}
      ORDER BY c.sort_order ASC, c.lesson_no ASC
      LIMIT $${values.length - 1} OFFSET $${values.length}
    `,
    values
  );

  return buildListResult(result.rows, page, pageSize);
}

export async function getCourseById(id) {
  if (useMockData()) {
    const store = getMockStore();
    return store.courses.find((course) => course.id === id) || null;
  }

  const result = await query(
    `
      SELECT c.*
      FROM courses c
      WHERE c.id = $1
      LIMIT 1
    `,
    [id]
  );
  return result.rows[0] || null;
}

export async function getResourcesByCourseId(courseId) {
  if (useMockData()) {
    const store = getMockStore();
    const course = store.courses.find((item) => item.id === courseId);
    if (!course) return [];

    return store.resources
      .filter((resource) => resource.course_id === courseId)
      .sort((a, b) => (a.sort_order - b.sort_order) || String(a.name).localeCompare(String(b.name)))
      .map((resource) => ({
        ...resource,
        lesson_no: course.lesson_no,
        course_title: course.title
      }));
  }

  const result = await query(
    `
      SELECT
        r.*,
        c.lesson_no,
        c.title AS course_title
      FROM resources r
      JOIN courses c ON c.id = r.course_id
      WHERE r.course_id = $1
      ORDER BY r.sort_order ASC, r.name ASC
    `,
    [courseId]
  );
  return result.rows;
}

export async function getAssignmentsByCourseId(courseId) {
  if (useMockData()) {
    const store = getMockStore();
    return store.assignments
      .filter((assignment) => assignment.course_id === courseId)
      .sort((a, b) => (a.sort_order - b.sort_order))
      .map((assignment) => ({
        ...assignment,
        submission_count: store.submissions.filter(
          (submission) => submission.assignment_id === assignment.id
        ).length
      }));
  }

  const result = await query(
    `
      SELECT
        a.*,
        COALESCE(sc.submission_count, 0)::int AS submission_count
      FROM assignments a
      LEFT JOIN (
        SELECT assignment_id, COUNT(*) AS submission_count
        FROM submissions
        GROUP BY assignment_id
      ) sc ON sc.assignment_id = a.id
      WHERE a.course_id = $1
      ORDER BY a.sort_order ASC, a.created_at ASC
    `,
    [courseId]
  );
  return result.rows;
}

export async function getCourseTeachingActivity(courseId) {
  if (useMockData()) {
    const store = getMockStore();
    const course = store.courses.find((item) => item.id === courseId);
    if (!course) return null;

    const assignments = store.assignments
      .filter((assignment) => assignment.course_id === courseId)
      .sort((a, b) => a.sort_order - b.sort_order);
    const submissions = store.submissions
      .filter((submission) => submission.course_id === courseId)
      .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
    const downloads = store.downloadLogs
      .filter((download) => download.course_id === courseId)
      .sort((a, b) => new Date(b.downloaded_at).getTime() - new Date(a.downloaded_at).getTime());

    const studentMap = new Map();

    for (const submission of submissions) {
      const user = store.users.find((item) => item.id === submission.user_id);
      if (!user) continue;
      const assignment = assignments.find((item) => item.id === submission.assignment_id);
      const current = studentMap.get(user.id) || {
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        submission_count: 0,
        completed_assignment_count: new Set(),
        download_count: 0,
        latest_submission_at: null,
        latest_download_at: null
      };

      current.submission_count += 1;
      current.completed_assignment_count.add(submission.assignment_id);
      current.latest_submission_at = current.latest_submission_at || submission.submitted_at;
      current.latest_submission_assignment_title = assignment?.title ?? null;
      current.latest_submission_type = submission.submission_type;
      current.latest_submission_status = submission.status;
      studentMap.set(user.id, current);
    }

    for (const download of downloads) {
      const user = store.users.find((item) => item.id === download.user_id);
      if (!user) continue;
      const current = studentMap.get(user.id) || {
        user_id: user.id,
        user_name: user.name,
        user_email: user.email,
        submission_count: 0,
        completed_assignment_count: new Set(),
        download_count: 0,
        latest_submission_at: null,
        latest_download_at: null
      };

      current.download_count += 1;
      current.latest_download_at = current.latest_download_at || download.downloaded_at;
      studentMap.set(user.id, current);
    }

    const student_overview = [...studentMap.values()]
      .map((row) => ({
        ...row,
        completed_assignment_count: row.completed_assignment_count.size
      }))
      .sort((a, b) => {
        const aStamp = new Date(a.latest_submission_at || a.latest_download_at || 0).getTime();
        const bStamp = new Date(b.latest_submission_at || b.latest_download_at || 0).getTime();
        return bStamp - aStamp || String(a.user_name).localeCompare(String(b.user_name));
      });

    const assignment_summary = assignments.map((assignment) => {
      const related = submissions.filter((submission) => submission.assignment_id === assignment.id);
      return {
        assignment_id: assignment.id,
        assignment_title: assignment.title,
        is_active: assignment.is_active,
        submission_count: related.length,
        student_count: new Set(related.map((submission) => submission.user_id)).size,
        reviewed_count: related.filter((submission) => submission.status === 'reviewed').length,
        latest_submission_at: related[0]?.submitted_at ?? null
      };
    });

    return {
      course_id: courseId,
      student_overview,
      assignment_summary,
      recent_submissions: submissions.slice(0, 20).map((submission) => {
        const user = store.users.find((item) => item.id === submission.user_id);
        const assignment = assignments.find((item) => item.id === submission.assignment_id);
        return {
          id: submission.id,
          user_id: submission.user_id,
          user_name: user?.name ?? null,
          user_email: user?.email ?? null,
          assignment_id: submission.assignment_id,
          assignment_title: assignment?.title ?? null,
          submission_type: submission.submission_type,
          status: submission.status,
          submitted_at: submission.submitted_at,
          text_content: submission.text_content,
          link_url: submission.link_url,
          file_url: submission.file_url
        };
      }),
      recent_downloads: downloads.slice(0, 20).map((download) => {
        const user = store.users.find((item) => item.id === download.user_id);
        const resource = store.resources.find((item) => item.id === download.resource_id);
        return {
          id: download.id,
          user_id: download.user_id,
          user_name: user?.name ?? null,
          user_email: user?.email ?? null,
          resource_id: download.resource_id,
          resource_name: resource?.name ?? null,
          resource_type: resource?.resource_type ?? null,
          downloaded_at: download.downloaded_at
        };
      })
    };
  }

  const studentOverviewResult = await query(
    `
      WITH course_users AS (
        SELECT DISTINCT user_id
        FROM submissions
        WHERE course_id = $1
        UNION
        SELECT DISTINCT user_id
        FROM download_logs
        WHERE course_id = $1
      ),
      submission_stats AS (
        SELECT
          user_id,
          COUNT(*)::int AS submission_count,
          COUNT(DISTINCT assignment_id)::int AS completed_assignment_count,
          MAX(submitted_at) AS latest_submission_at
        FROM submissions
        WHERE course_id = $1
        GROUP BY user_id
      ),
      download_stats AS (
        SELECT
          user_id,
          COUNT(*)::int AS download_count,
          MAX(downloaded_at) AS latest_download_at
        FROM download_logs
        WHERE course_id = $1
        GROUP BY user_id
      )
      SELECT
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email,
        COALESCE(ss.submission_count, 0)::int AS submission_count,
        COALESCE(ss.completed_assignment_count, 0)::int AS completed_assignment_count,
        ss.latest_submission_at,
        COALESCE(ds.download_count, 0)::int AS download_count,
        ds.latest_download_at
      FROM course_users cu
      JOIN users u ON u.id = cu.user_id
      LEFT JOIN submission_stats ss ON ss.user_id = cu.user_id
      LEFT JOIN download_stats ds ON ds.user_id = cu.user_id
      ORDER BY COALESCE(ss.latest_submission_at, ds.latest_download_at) DESC NULLS LAST, u.name ASC
    `,
    [courseId]
  );

  const assignmentSummaryResult = await query(
    `
      SELECT
        a.id AS assignment_id,
        a.title AS assignment_title,
        a.is_active,
        COALESCE(sc.submission_count, 0)::int AS submission_count,
        COALESCE(sc.student_count, 0)::int AS student_count,
        COALESCE(sc.reviewed_count, 0)::int AS reviewed_count,
        sc.latest_submission_at
      FROM assignments a
      LEFT JOIN (
        SELECT
          assignment_id,
          COUNT(*)::int AS submission_count,
          COUNT(DISTINCT user_id)::int AS student_count,
          COUNT(*) FILTER (WHERE status = 'reviewed')::int AS reviewed_count,
          MAX(submitted_at) AS latest_submission_at
        FROM submissions
        WHERE course_id = $1
        GROUP BY assignment_id
      ) sc ON sc.assignment_id = a.id
      WHERE a.course_id = $1
      ORDER BY a.sort_order ASC, a.created_at ASC
    `,
    [courseId]
  );

  const recentSubmissionsResult = await query(
    `
      SELECT
        s.id,
        s.user_id,
        u.name AS user_name,
        u.email AS user_email,
        s.assignment_id,
        a.title AS assignment_title,
        s.submission_type,
        s.status,
        s.submitted_at,
        s.text_content,
        s.link_url,
        s.file_url
      FROM submissions s
      JOIN users u ON u.id = s.user_id
      JOIN assignments a ON a.id = s.assignment_id
      WHERE s.course_id = $1
      ORDER BY s.submitted_at DESC
      LIMIT 20
    `,
    [courseId]
  );

  const recentDownloadsResult = await query(
    `
      SELECT
        dl.id,
        dl.user_id,
        u.name AS user_name,
        u.email AS user_email,
        dl.resource_id,
        r.name AS resource_name,
        r.resource_type,
        dl.downloaded_at
      FROM download_logs dl
      JOIN users u ON u.id = dl.user_id
      JOIN resources r ON r.id = dl.resource_id
      WHERE dl.course_id = $1
      ORDER BY dl.downloaded_at DESC
      LIMIT 20
    `,
    [courseId]
  );

  return {
    course_id: courseId,
    student_overview: studentOverviewResult.rows,
    assignment_summary: assignmentSummaryResult.rows,
    recent_submissions: recentSubmissionsResult.rows,
    recent_downloads: recentDownloadsResult.rows
  };
}

export async function createCourse(payload) {
  if (useMockData()) {
    return createMockRow('courses', {
      lesson_no: payload.lesson_no,
      title: payload.title,
      full_title: payload.full_title,
      summary: payload.summary ?? null,
      grade_level: payload.grade_level,
      duration_minutes: payload.duration_minutes ?? null,
      tags_json: payload.tags_json ?? [],
      tech_stack_json: payload.tech_stack_json ?? [],
      learning_goals_json: payload.learning_goals_json ?? [],
      prerequisites_json: payload.prerequisites_json ?? [],
      cover_image_url: payload.cover_image_url ?? null,
      status: payload.status ?? 'draft',
      sort_order: payload.sort_order ?? 0
    });
  }

  const result = await query(
    `
      INSERT INTO courses (
        lesson_no,
        title,
        full_title,
        summary,
        grade_level,
        duration_minutes,
        tags_json,
        tech_stack_json,
        learning_goals_json,
        prerequisites_json,
        cover_image_url,
        status,
        sort_order
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb,
        $11, $12, $13
      )
      RETURNING *
    `,
    [
      payload.lesson_no,
      payload.title,
      payload.full_title,
      payload.summary ?? null,
      payload.grade_level,
      payload.duration_minutes ?? null,
      JSON.stringify(payload.tags_json ?? []),
      JSON.stringify(payload.tech_stack_json ?? []),
      JSON.stringify(payload.learning_goals_json ?? []),
      JSON.stringify(payload.prerequisites_json ?? []),
      payload.cover_image_url ?? null,
      payload.status ?? 'draft',
      payload.sort_order ?? 0
    ]
  );
  return result.rows[0];
}

export async function patchCourse(id, payload) {
  if (useMockData()) {
    return patchMockRow('courses', id, payload);
  }

  const normalizedPayload = {
    ...payload,
    ...(Object.hasOwn(payload, 'tags_json') && {
      tags_json: JSON.stringify(payload.tags_json ?? [])
    }),
    ...(Object.hasOwn(payload, 'tech_stack_json') && {
      tech_stack_json: JSON.stringify(payload.tech_stack_json ?? [])
    }),
    ...(Object.hasOwn(payload, 'learning_goals_json') && {
      learning_goals_json: JSON.stringify(payload.learning_goals_json ?? [])
    }),
    ...(Object.hasOwn(payload, 'prerequisites_json') && {
      prerequisites_json: JSON.stringify(payload.prerequisites_json ?? [])
    })
  };

  const statement = buildUpdateStatement('courses', 'id', id, normalizedPayload, courseFieldMap);
  if (!statement) return null;
  const result = await query(statement.text, statement.values);
  return result.rows[0] || null;
}

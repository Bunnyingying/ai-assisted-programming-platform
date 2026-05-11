import { query } from '../pool.js';
import { getMockStore, useMockData } from '../../mock/store.js';

export async function getDashboardStats() {
  if (useMockData()) {
    const store = getMockStore();
    const recentSubmissions = [...store.submissions]
      .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
      .slice(0, 5)
      .map((submission) => {
        const assignment = store.assignments.find((item) => item.id === submission.assignment_id);
        const course = store.courses.find((item) => item.id === submission.course_id);
        const user = store.users.find((item) => item.id === submission.user_id);
        return {
          id: submission.id,
          submitted_at: submission.submitted_at,
          status: submission.status,
          assignment_title: assignment?.title ?? null,
          lesson_no: course?.lesson_no ?? null,
          course_title: course?.title ?? null,
          user_name: user?.name ?? null
        };
      });

    return {
      course_count: store.courses.length,
      resource_count: store.resources.length,
      download_count: store.downloadLogs.length,
      submission_count: store.submissions.length,
      recent_submissions: recentSubmissions
    };
  }

  const result = await query(
    `
      SELECT
        (SELECT COUNT(*)::int FROM courses) AS course_count,
        (SELECT COUNT(*)::int FROM resources) AS resource_count,
        (SELECT COUNT(*)::int FROM download_logs) AS download_count,
        (SELECT COUNT(*)::int FROM submissions) AS submission_count
    `
  );

  const recent = await query(
    `
      SELECT
        s.id,
        s.submitted_at,
        s.status,
        a.title AS assignment_title,
        c.lesson_no,
        c.title AS course_title,
        u.name AS user_name
      FROM submissions s
      JOIN assignments a ON a.id = s.assignment_id
      JOIN courses c ON c.id = s.course_id
      JOIN users u ON u.id = s.user_id
      ORDER BY s.submitted_at DESC
      LIMIT 5
    `
  );

  return {
    ...result.rows[0],
    recent_submissions: recent.rows
  };
}

import {
  createSubmission,
  getAssignmentById
} from '../db/repositories/assignments-repository.js';
import { assert, HttpError } from '../shared/http-error.js';

export async function getAssignment(id) {
  const assignment = await getAssignmentById(id);
  if (!assignment) {
    throw new HttpError(404, 'Assignment not found');
  }

  return assignment;
}

export async function submitAssignment(id, body, user) {
  const assignment = await getAssignmentById(id);
  if (!assignment) {
    throw new HttpError(404, 'Assignment not found');
  }

  assert(assignment.is_active, 403, 'Assignment is not active');
  assert(body.submission_type, 422, 'submission_type is required');
  assert(
    (assignment.submission_types_json || []).includes(body.submission_type),
    422,
    'Unsupported submission_type for this assignment'
  );

  const payload = {
    assignment_id: id,
    course_id: assignment.course_id,
    user_id: user.id,
    submission_type: body.submission_type
  };

  if (body.submission_type === 'text') {
    assert(body.text_content?.trim(), 422, 'text_content is required for text submissions');
    payload.text_content = body.text_content.trim();
  }

  if (body.submission_type === 'link') {
    assert(body.link_url?.trim(), 422, 'link_url is required for link submissions');
    payload.link_url = body.link_url.trim();
  }

  if (body.submission_type === 'file') {
    assert(body.file_url?.trim(), 422, 'file is required for file submissions');
    payload.file_url = body.file_url.trim();
  }

  const submission = await createSubmission(payload);
  return {
    assignment_id: id,
    submission_type: submission.submission_type,
    success: true,
    submission_id: submission.id,
    file_url: submission.file_url
  };
}

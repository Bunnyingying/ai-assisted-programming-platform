import { parseRequestBody } from '../shared/parse-body.js';
import { ok, created } from '../shared/response.js';
import { getAssignment, submitAssignment } from './service.js';

export async function getAssignmentHandler({ params }) {
  return ok(await getAssignment(params.id));
}

export async function submitAssignmentHandler({ req, params, user }) {
  const body = await parseRequestBody(req);
  return created(await submitAssignment(params.id, body, user));
}

import { parseJsonBody } from '../shared/parse-body.js';
import { ok } from '../shared/response.js';
import { login, getCurrentUser, listMyDownloads, listMySubmissions } from './service.js';

export async function loginHandler({ req }) {
  const body = await parseJsonBody(req);
  const result = await login(body);
  return ok(result);
}

export async function meHandler({ user }) {
  return ok(await getCurrentUser(user));
}

export async function myDownloadsHandler({ user, query }) {
  return ok(await listMyDownloads(user, query));
}

export async function mySubmissionsHandler({ user, query }) {
  return ok(await listMySubmissions(user, query));
}

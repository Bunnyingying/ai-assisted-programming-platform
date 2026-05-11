import { ok } from '../shared/response.js';
import { getResourceDetail, downloadResource, getResourceRuntime } from './service.js';

export async function getResourceDetailHandler({ params, user }) {
  return ok(await getResourceDetail(params.id, user));
}

export async function downloadResourceHandler({ params, user }) {
  return ok(await downloadResource(params.id, user));
}

export async function getResourceRuntimeHandler({ params, user }) {
  return ok(await getResourceRuntime(params.id, user));
}

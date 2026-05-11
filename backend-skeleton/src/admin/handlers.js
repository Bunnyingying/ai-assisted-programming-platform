import { parseJsonBody } from '../shared/parse-body.js';
import { ok, created } from '../shared/response.js';
import {
  getDashboard,
  getResourceAudit,
  getAdminResourceAuditDetail,
  patchAdminResourceAuditOverrides,
  patchAdminResourcesVisibility,
  listAdminCourses,
  createAdminCourse,
  patchAdminCourse,
  listAdminResources,
  createAdminResource,
  patchAdminResource,
  listAdminAssignments,
  createAdminAssignment,
  patchAdminAssignment,
  listAdminSubmissions
} from './service.js';

export async function adminDashboardHandler() {
  return ok(await getDashboard());
}

export async function adminResourceAuditHandler() {
  return ok(await getResourceAudit());
}

export async function adminResourceAuditDetailHandler({ params }) {
  return ok(await getAdminResourceAuditDetail(params.id));
}

export async function adminResourceAuditPatchHandler({ req, params }) {
  return ok(await patchAdminResourceAuditOverrides(params.id, await parseJsonBody(req)));
}

export async function adminBulkResourceVisibilityHandler({ req }) {
  const body = await parseJsonBody(req);
  return ok(await patchAdminResourcesVisibility(body.ids || [], body.admin_visibility_override));
}

export async function adminListCoursesHandler({ query }) {
  return ok(await listAdminCourses(query));
}

export async function adminCreateCourseHandler({ req }) {
  return created(await createAdminCourse(await parseJsonBody(req)));
}

export async function adminPatchCourseHandler({ req, params }) {
  return ok(await patchAdminCourse(params.id, await parseJsonBody(req)));
}

export async function adminListResourcesHandler({ query }) {
  return ok(await listAdminResources(query));
}

export async function adminCreateResourceHandler({ req }) {
  return created(await createAdminResource(await parseJsonBody(req)));
}

export async function adminPatchResourceHandler({ req, params }) {
  return ok(await patchAdminResource(params.id, await parseJsonBody(req)));
}

export async function adminListAssignmentsHandler({ query }) {
  return ok(await listAdminAssignments(query));
}

export async function adminCreateAssignmentHandler({ req }) {
  return created(await createAdminAssignment(await parseJsonBody(req)));
}

export async function adminPatchAssignmentHandler({ req, params }) {
  return ok(await patchAdminAssignment(params.id, await parseJsonBody(req)));
}

export async function adminListSubmissionsHandler({ query }) {
  return ok(await listAdminSubmissions(query));
}

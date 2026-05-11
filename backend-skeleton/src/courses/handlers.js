import { ok } from '../shared/response.js';
import {
  listCourses,
  getCourseDetail,
  downloadCourseBundle,
  patchCourseResourceVisibility,
  getCourseTeachingActivity,
  ensureCourseAssignment
} from './service.js';
import { parseJsonBody } from '../shared/parse-body.js';

export async function listCoursesHandler({ query }) {
  return ok(await listCourses(query));
}

export async function getCourseDetailHandler({ params, user }) {
  return ok(await getCourseDetail(params.id, user));
}

export async function downloadCourseBundleHandler({ params, user }) {
  return ok(await downloadCourseBundle(params.id, user));
}

export async function patchCourseResourceVisibilityHandler({ params, req, user }) {
  return ok(
    await patchCourseResourceVisibility(params.id, user, await parseJsonBody(req))
  );
}

export async function getCourseTeachingActivityHandler({ params, user }) {
  return ok(await getCourseTeachingActivity(params.id, user));
}

export async function ensureCourseAssignmentHandler({ params }) {
  return ok(await ensureCourseAssignment(params.id));
}

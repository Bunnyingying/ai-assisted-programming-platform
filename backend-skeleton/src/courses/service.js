import {
  getAssignmentsByCourseId,
  getCourseById,
  getCourseTeachingActivity as getCourseTeachingActivityQuery,
  getResourcesByCourseId,
  listCourses as listCoursesQuery
} from '../db/repositories/courses-repository.js';
import { createAssignment } from '../db/repositories/assignments-repository.js';
import { patchCourseResourcesVisibility } from '../db/repositories/resources-repository.js';
import { applyResourcePolicy } from '../resources/policy.js';
import { HttpError } from '../shared/http-error.js';

function normalizeResource(resource) {
  const policyApplied = applyResourcePolicy(resource);
  return {
    ...policyApplied,
    runtime_enabled: policyApplied.effective_runtime_enabled
  };
}

export async function listCourses(query) {
  return listCoursesQuery(query, { onlyPublished: true });
}

function buildVisibilitySummary(resources) {
  const visibleResources = resources.filter((resource) => resource.is_visible_frontend);

  return {
    total_resources: resources.length,
    visible_resources: visibleResources.length,
    hidden_resources: resources.length - visibleResources.length
  };
}

async function ensureCourseAssignments(course) {
  let assignments = await getAssignmentsByCourseId(course.id);

  if (assignments.length) {
    return assignments;
  }

  await createAssignment({
    course_id: course.id,
    title: `${course.title} 作业提交`,
    description:
      '本课默认开放作业提交。学生可提交文本说明、作品链接或上传文件，教师端可查看提交情况。',
    submission_types_json: ['text', 'link', 'file'],
    is_active: true,
    sort_order: 1
  });

  assignments = await getAssignmentsByCourseId(course.id);
  return assignments;
}

export async function ensureCourseAssignment(courseId) {
  const course = await getCourseById(courseId);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  const assignments = await ensureCourseAssignments(course);
  return assignments[0] || null;
}

export async function getCourseDetail(id, user = null) {
  const course = await getCourseById(id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  const resources = (await getResourcesByCourseId(id)).map(normalizeResource);
  const assignments = await ensureCourseAssignments(course);
  const canManageVisibility = user?.role === 'teacher';

  return {
    course,
    resources: canManageVisibility
      ? resources
      : resources.filter((resource) => resource.is_visible_frontend),
    assignments,
    visibility_summary: buildVisibilitySummary(resources),
    can_manage_visibility: canManageVisibility,
    teaching_activity: canManageVisibility ? await getCourseTeachingActivity(id) : null
  };
}

export async function patchCourseResourceVisibility(courseId, user, updates) {
  if (user?.role !== 'teacher') {
    throw new HttpError(403, 'Insufficient permissions');
  }

  const course = await getCourseById(courseId);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  const normalizedUpdates = Array.isArray(updates)
    ? updates
        .filter((item) => item && item.id)
        .map((item) => ({
          id: item.id,
          admin_visibility_override: item.visible ? 'show' : 'hide'
        }))
    : [];

  if (!normalizedUpdates.length) {
    throw new HttpError(422, 'No resources to update');
  }

  const updated = await patchCourseResourcesVisibility(courseId, normalizedUpdates);
  const updatedResourceIds = new Set(updated.map((resource) => resource.id));
  const requestedResourceIds = normalizedUpdates.map((item) => item.id);
  const missingResourceIds = requestedResourceIds.filter((id) => !updatedResourceIds.has(id));

  return {
    course_id: courseId,
    updated_count: updated.length,
    requested_count: normalizedUpdates.length,
    missing_count: missingResourceIds.length,
    updated_resource_ids: [...updatedResourceIds],
    missing_resource_ids: missingResourceIds,
    resources: updated.map(normalizeResource)
  };
}

export async function getCourseTeachingActivity(courseId, user = null) {
  if (user && !['teacher', 'admin'].includes(user.role)) {
    throw new HttpError(403, 'Insufficient permissions');
  }

  const course = await getCourseById(courseId);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  await ensureCourseAssignments(course);

  return getCourseTeachingActivityQuery(courseId);
}

export async function downloadCourseBundle(id) {
  const course = await getCourseById(id);
  if (!course) {
    throw new HttpError(404, 'Course not found');
  }

  return {
    course_id: id,
    download_url: null,
    bundle_status: 'not_ready',
    note: 'Course bundle packaging is not implemented yet. Download individual resources from the course detail page.'
  };
}

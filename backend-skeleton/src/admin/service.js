import { getDashboardStats } from '../db/repositories/admin-repository.js';
import {
  createAssignment,
  listAssignments,
  listSubmissionRecords,
  patchAssignment
} from '../db/repositories/assignments-repository.js';
import {
  createCourse,
  listCourses,
  patchCourse
} from '../db/repositories/courses-repository.js';
import {
  createResource,
  listResources,
  patchResource,
  patchResourcesVisibility
} from '../db/repositories/resources-repository.js';
import { applyResourcePolicy } from '../resources/policy.js';
import { HttpError } from '../shared/http-error.js';

export async function getDashboard() {
  return getDashboardStats();
}

export async function listAdminCourses(query) {
  return listCourses(query, { onlyPublished: false });
}

export async function createAdminCourse(body) {
  return createCourse(body);
}

export async function patchAdminCourse(id, body) {
  const course = await patchCourse(id, body);
  if (!course) {
    throw new HttpError(404, 'Course not found or no fields to update');
  }
  return course;
}

export async function listAdminResources(query) {
  return listResources(query);
}

export async function createAdminResource(body) {
  return createResource(body);
}

export async function patchAdminResource(id, body) {
  const resource = await patchResource(id, body);
  if (!resource) {
    throw new HttpError(404, 'Resource not found or no fields to update');
  }
  return resource;
}

export async function patchAdminResourcesVisibility(ids, adminVisibilityOverride) {
  const allowedVisibility = ['inherit', 'show', 'hide'];

  if (!allowedVisibility.includes(adminVisibilityOverride)) {
    throw new HttpError(422, 'Invalid admin_visibility_override');
  }

  const updated = await patchResourcesVisibility(ids, adminVisibilityOverride);
  return updated.map((resource) => applyResourcePolicy(resource));
}

export async function listAdminAssignments(query) {
  return listAssignments(query);
}

export async function createAdminAssignment(body) {
  return createAssignment(body);
}

export async function patchAdminAssignment(id, body) {
  const assignment = await patchAssignment(id, body);
  if (!assignment) {
    throw new HttpError(404, 'Assignment not found or no fields to update');
  }
  return assignment;
}

export async function listAdminSubmissions(query) {
  return listSubmissionRecords(query);
}

export async function getResourceAudit() {
  const resources = [];
  let page = 1;

  while (true) {
    const current = await listResources({ page, page_size: 50 });
    resources.push(...current.items.map((resource) => applyResourcePolicy(resource)));
    if (resources.length >= current.total || !current.items.length) {
      break;
    }
    page += 1;
  }

  const byLesson = new Map();
  const hiddenResources = [];
  const downgradedRuntimeResources = [];
  const allAuditResources = [];

  for (const resource of resources) {
    const lessonNo = Number(resource.lesson_no || 0);
    const isManuallyModified =
      resource.admin_visibility_override !== 'inherit' ||
      resource.admin_runtime_override !== 'inherit';

    allAuditResources.push({
      id: resource.id,
      lesson_no: resource.lesson_no,
      course_id: resource.course_id,
      course_title: resource.course_title,
      name: resource.name,
      resource_type: resource.resource_type,
      file_url: resource.file_url,
      preview_url: resource.preview_url,
      is_visible_frontend: resource.is_visible_frontend,
      visibility_reason: resource.visibility_reason,
      visibility_reason_label: resource.visibility_reason_label,
      effective_runtime_enabled: resource.effective_runtime_enabled,
      runtime_reason: resource.runtime_reason,
      runtime_reason_label: resource.runtime_reason_label,
      admin_visibility_override: resource.admin_visibility_override,
      admin_runtime_override: resource.admin_runtime_override,
      is_manually_modified: isManuallyModified
    });

    const summary = byLesson.get(lessonNo) || {
      lesson_no: lessonNo,
      course_id: resource.course_id,
      course_title: resource.course_title,
      total_resources: 0,
      visible_resources: 0,
      hidden_resources: 0,
      effective_runtime_enabled: 0
    };

    summary.total_resources += 1;
    if (resource.is_visible_frontend) {
      summary.visible_resources += 1;
    } else {
      summary.hidden_resources += 1;
      hiddenResources.push({
        id: resource.id,
        lesson_no: resource.lesson_no,
        course_title: resource.course_title,
        name: resource.name,
        resource_type: resource.resource_type,
        file_url: resource.file_url,
        visibility_reason: resource.visibility_reason,
        visibility_reason_label: resource.visibility_reason_label,
        admin_visibility_override: resource.admin_visibility_override,
        admin_runtime_override: resource.admin_runtime_override,
        is_manually_modified: isManuallyModified
      });
    }

    if (resource.effective_runtime_enabled) {
      summary.effective_runtime_enabled += 1;
    } else if (resource.resource_type === 'html' && resource.is_runnable_html) {
      downgradedRuntimeResources.push({
        id: resource.id,
        lesson_no: resource.lesson_no,
        course_title: resource.course_title,
        name: resource.name,
        file_url: resource.file_url,
        preview_url: resource.preview_url,
        runtime_reason: resource.runtime_reason,
        runtime_reason_label: resource.runtime_reason_label,
        runtime_notes_json: resource.runtime_notes_json || [],
        admin_visibility_override: resource.admin_visibility_override,
        admin_runtime_override: resource.admin_runtime_override,
        is_manually_modified: isManuallyModified
      });
    }

    byLesson.set(lessonNo, summary);
  }

  const summary = {
    total_resources: resources.length,
    visible_resources: resources.filter((item) => item.is_visible_frontend).length,
    hidden_resources: resources.filter((item) => !item.is_visible_frontend).length,
    runtime_html_metadata_count: resources.filter(
      (item) => item.resource_type === 'html' && item.is_runnable_html
    ).length,
    effective_runtime_enabled_count: resources.filter(
      (item) => item.effective_runtime_enabled
    ).length,
    downgraded_runtime_count: downgradedRuntimeResources.length,
    modified_resource_count: allAuditResources.filter((item) => item.is_manually_modified).length
  };

  return {
    summary,
    lesson_breakdown: [...byLesson.values()].sort((a, b) => a.lesson_no - b.lesson_no),
    audit_resources: allAuditResources.sort(
      (a, b) => (a.lesson_no - b.lesson_no) || a.name.localeCompare(b.name)
    ),
    hidden_resources: hiddenResources.sort(
      (a, b) => (a.lesson_no - b.lesson_no) || a.name.localeCompare(b.name)
    ),
    downgraded_runtime_resources: downgradedRuntimeResources.sort(
      (a, b) => (a.lesson_no - b.lesson_no) || a.name.localeCompare(b.name)
    )
  };
}

export async function getAdminResourceAuditDetail(id) {
  const resource = await getAdminResourceById(id);
  if (!resource) {
    throw new HttpError(404, 'Resource not found');
  }

  return resource;
}

export async function patchAdminResourceAuditOverrides(id, body) {
  const allowedVisibility = ['inherit', 'show', 'hide'];
  const allowedRuntime = ['inherit', 'enable', 'disable'];

  if (
    body.admin_visibility_override &&
    !allowedVisibility.includes(body.admin_visibility_override)
  ) {
    throw new HttpError(422, 'Invalid admin_visibility_override');
  }

  if (
    body.admin_runtime_override &&
    !allowedRuntime.includes(body.admin_runtime_override)
  ) {
    throw new HttpError(422, 'Invalid admin_runtime_override');
  }

  const payload = {};
  if (Object.hasOwn(body, 'admin_visibility_override')) {
    payload.admin_visibility_override = body.admin_visibility_override;
  }
  if (Object.hasOwn(body, 'admin_runtime_override')) {
    payload.admin_runtime_override = body.admin_runtime_override;
  }

  const updated = await patchAdminResource(id, payload);
  return applyResourcePolicy(updated);
}

async function getAdminResourceById(id) {
  let page = 1;

  while (true) {
    const current = await listResources({ page, page_size: 50 });
    const found = current.items.find((item) => item.id === id);
    if (found) {
      return applyResourcePolicy(found);
    }
    if ((page * 50) >= current.total || !current.items.length) {
      break;
    }
    page += 1;
  }

  return null;
}

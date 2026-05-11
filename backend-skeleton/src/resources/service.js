import {
  getResourceById,
  insertDownloadLog
} from '../db/repositories/resources-repository.js';
import { applyResourcePolicy } from './policy.js';
import { HttpError } from '../shared/http-error.js';

function canBypassVisibility(user) {
  return user?.role === 'teacher' || user?.role === 'admin';
}

function assertResourceVisibleToUser(resource, user) {
  if (!resource.is_visible_frontend && !canBypassVisibility(user)) {
    throw new HttpError(404, 'Resource not found');
  }
}

function buildRuntime(resource) {
  const enabled = Boolean(resource.effective_runtime_enabled);

  return {
    enabled,
    sandbox_url: enabled ? resource.preview_url : null,
    notes: resource.runtime_notes_json || []
  };
}

export async function getResourceDetail(id, user = null) {
  const resource = await getResourceById(id);
  if (!resource) {
    throw new HttpError(404, 'Resource not found');
  }
  const policyApplied = applyResourcePolicy(resource);
  assertResourceVisibleToUser(policyApplied, user);

  return {
    resource: {
      ...policyApplied,
      runtime_enabled: policyApplied.effective_runtime_enabled
    },
    runtime: buildRuntime(policyApplied)
  };
}

export async function downloadResource(id, user) {
  const resource = await getResourceById(id);
  if (!resource) {
    throw new HttpError(404, 'Resource not found');
  }

  const policyApplied = applyResourcePolicy(resource);
  assertResourceVisibleToUser(policyApplied, user);

  if (!resource.is_downloadable) {
    throw new HttpError(403, 'This resource is not downloadable');
  }

  await insertDownloadLog({
    userId: user.id,
    resourceId: resource.id,
    courseId: resource.course_id
  });

  return {
    resource_id: id,
    download_url: resource.file_url,
    file_name: resource.name
  };
}

export async function getResourceRuntime(id, user = null) {
  const resource = await getResourceById(id);
  if (!resource) {
    throw new HttpError(404, 'Resource not found');
  }
  const policyApplied = applyResourcePolicy(resource);
  assertResourceVisibleToUser(policyApplied, user);

  return {
    resource_id: id,
    ...buildRuntime(policyApplied),
    runtime_reason: policyApplied.runtime_reason
  };
}

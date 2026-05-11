import { loginHandler, meHandler, myDownloadsHandler, mySubmissionsHandler } from '../auth/handlers.js';
import {
  listCoursesHandler,
  getCourseDetailHandler,
  downloadCourseBundleHandler,
  patchCourseResourceVisibilityHandler,
  getCourseTeachingActivityHandler,
  ensureCourseAssignmentHandler
} from '../courses/handlers.js';
import { getResourceDetailHandler, downloadResourceHandler, getResourceRuntimeHandler } from '../resources/handlers.js';
import { submitAssignmentHandler, getAssignmentHandler } from '../assignments/handlers.js';
import { healthHandler } from './system-handlers.js';
import {
  adminDashboardHandler,
  adminResourceAuditHandler,
  adminResourceAuditDetailHandler,
  adminResourceAuditPatchHandler,
  adminBulkResourceVisibilityHandler,
  adminListCoursesHandler,
  adminCreateCourseHandler,
  adminPatchCourseHandler,
  adminListResourcesHandler,
  adminCreateResourceHandler,
  adminPatchResourceHandler,
  adminListAssignmentsHandler,
  adminCreateAssignmentHandler,
  adminPatchAssignmentHandler,
  adminListSubmissionsHandler
} from '../admin/handlers.js';

function route(pathname, regex, keys = []) {
  const match = pathname.match(regex);
  if (!match) return null;
  const params = {};
  keys.forEach((key, index) => {
    params[key] = match[index + 1];
  });
  return params;
}

function exact(path) {
  return {
    match: (pathname) => route(pathname, new RegExp(`^${path}$`))
  };
}

function oneParam(prefix) {
  return {
    match: (pathname) => route(pathname, new RegExp(`^${prefix}/([^/]+)$`), ['id'])
  };
}

function twoSegments(prefix, tail) {
  return {
    match: (pathname) =>
      route(pathname, new RegExp(`^${prefix}/([^/]+)/${tail}$`), ['id'])
  };
}

export const routes = [
  { method: 'GET', ...exact('/api/health'), handler: healthHandler, public: true },
  { method: 'POST', ...exact('/api/auth/login'), handler: loginHandler, public: true },
  { method: 'GET', ...exact('/api/me'), handler: meHandler, requiresAuth: true },
  { method: 'GET', ...exact('/api/me/downloads'), handler: myDownloadsHandler, requiresAuth: true },
  { method: 'GET', ...exact('/api/me/submissions'), handler: mySubmissionsHandler, requiresAuth: true },

  { method: 'GET', ...exact('/api/courses'), handler: listCoursesHandler, public: true },
  { method: 'POST', ...twoSegments('/api/courses', 'download-all'), handler: downloadCourseBundleHandler, requiresAuth: true },
  { method: 'GET', ...oneParam('/api/courses'), handler: getCourseDetailHandler, requiresAuth: false },
  { method: 'GET', ...twoSegments('/api/courses', 'default-assignment'), handler: ensureCourseAssignmentHandler, requiresAuth: true },
  { method: 'GET', ...twoSegments('/api/courses', 'teaching-activity'), handler: getCourseTeachingActivityHandler, roles: ['teacher', 'admin'] },
  { method: 'PATCH', ...twoSegments('/api/courses', 'resources/visibility'), handler: patchCourseResourceVisibilityHandler, roles: ['teacher'] },

  { method: 'GET', ...twoSegments('/api/resources', 'runtime'), handler: getResourceRuntimeHandler, requiresAuth: false },
  { method: 'POST', ...twoSegments('/api/resources', 'download'), handler: downloadResourceHandler, requiresAuth: true },
  { method: 'GET', ...oneParam('/api/resources'), handler: getResourceDetailHandler, requiresAuth: false },

  { method: 'POST', ...twoSegments('/api/assignments', 'submissions'), handler: submitAssignmentHandler, requiresAuth: true },
  { method: 'GET', ...oneParam('/api/assignments'), handler: getAssignmentHandler, public: true },

  { method: 'GET', ...exact('/api/admin/dashboard'), handler: adminDashboardHandler, roles: ['admin', 'teacher'] },
  { method: 'GET', ...exact('/api/admin/resource-audit'), handler: adminResourceAuditHandler, roles: ['admin', 'teacher'] },
  { method: 'GET', ...oneParam('/api/admin/resource-audit'), handler: adminResourceAuditDetailHandler, roles: ['admin', 'teacher'] },
  { method: 'PATCH', ...oneParam('/api/admin/resource-audit'), handler: adminResourceAuditPatchHandler, roles: ['admin', 'teacher'] },
  { method: 'PATCH', ...exact('/api/admin/resources/visibility'), handler: adminBulkResourceVisibilityHandler, roles: ['admin', 'teacher'] },
  { method: 'GET', ...exact('/api/admin/courses'), handler: adminListCoursesHandler, roles: ['admin', 'teacher'] },
  { method: 'POST', ...exact('/api/admin/courses'), handler: adminCreateCourseHandler, roles: ['admin'] },
  { method: 'PATCH', ...oneParam('/api/admin/courses'), handler: adminPatchCourseHandler, roles: ['admin'] },
  { method: 'GET', ...exact('/api/admin/resources'), handler: adminListResourcesHandler, roles: ['admin', 'teacher'] },
  { method: 'POST', ...exact('/api/admin/resources'), handler: adminCreateResourceHandler, roles: ['admin'] },
  { method: 'PATCH', ...oneParam('/api/admin/resources'), handler: adminPatchResourceHandler, roles: ['admin'] },
  { method: 'GET', ...exact('/api/admin/assignments'), handler: adminListAssignmentsHandler, roles: ['admin', 'teacher'] },
  { method: 'POST', ...exact('/api/admin/assignments'), handler: adminCreateAssignmentHandler, roles: ['admin'] },
  { method: 'PATCH', ...oneParam('/api/admin/assignments'), handler: adminPatchAssignmentHandler, roles: ['admin'] },
  { method: 'GET', ...exact('/api/admin/submissions'), handler: adminListSubmissionsHandler, roles: ['admin', 'teacher'] }
];

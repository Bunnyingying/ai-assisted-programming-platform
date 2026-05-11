const roleTokens = {
  admin: 'demo-admin',
  teacher: 'demo-teacher',
  student: 'demo-student'
};

function getToken() {
  return localStorage.getItem('ai-course-platform-token') || roleTokens.student;
}

function setToken(token) {
  localStorage.setItem('ai-course-platform-token', token);
}

export function setRole(role) {
  const token = roleTokens[role] || roleTokens.student;
  setToken(token);
  localStorage.setItem('ai-course-platform-role', role);
}

export function getRole() {
  return localStorage.getItem('ai-course-platform-role') || 'student';
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${getToken()}`);
  }

  const response = await fetch(path, {
    ...options,
    headers
  });

  let data = null;
  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';
  if (text) {
    if (contentType.includes('text/html') || text.trimStart().startsWith('<!doctype')) {
      const error = new Error('后端接口未就绪，请重启后端后再试');
      error.status = response.status;
      throw error;
    }
    data = JSON.parse(text);
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed: ${response.status}`);
    error.status = response.status;
    error.detail = data?.detail;
    throw error;
  }

  return data;
}

export const api = {
  setRole,
  getRole,
  getToken,
  getMe: () => request('/api/me'),
  listCourses: (params = {}) =>
    request(`/api/courses?${new URLSearchParams(params).toString()}`, {
      headers: { Authorization: '' }
    }),
  getCourseDetail: (courseId) => request(`/api/courses/${courseId}`),
  ensureCourseAssignment: (courseId) => request(`/api/courses/${courseId}/default-assignment`),
  getCourseTeachingActivity: (courseId) => request(`/api/courses/${courseId}/teaching-activity`),
  patchCourseResourceVisibility: (courseId, body) =>
    request(`/api/courses/${courseId}/resources/visibility`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    }),
  getResourceDetail: (resourceId) => request(`/api/resources/${resourceId}`),
  getAssignmentDetail: (assignmentId) =>
    request(`/api/assignments/${assignmentId}`, {
      headers: { Authorization: '' }
    }),
  submitAssignment: (assignmentId, body, isFormData = false) =>
    request(`/api/assignments/${assignmentId}/submissions`, {
      method: 'POST',
      body: isFormData ? body : JSON.stringify(body),
      headers: isFormData ? {} : { 'Content-Type': 'application/json' }
    }),
  listMySubmissions: () => request('/api/me/submissions'),
  listMyDownloads: () => request('/api/me/downloads'),
  getAdminResourceAudit: () => request('/api/admin/resource-audit'),
  getAdminResourceAuditDetail: (resourceId) => request(`/api/admin/resource-audit/${resourceId}`),
  patchAdminResourceAudit: (resourceId, body) =>
    request(`/api/admin/resource-audit/${resourceId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    }),
  patchAdminResourcesVisibility: (body) =>
    request('/api/admin/resources/visibility', {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    }),
  downloadResource: (resourceId) =>
    request(`/api/resources/${resourceId}/download`, { method: 'POST' })
};

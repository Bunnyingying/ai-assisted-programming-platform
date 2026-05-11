function pickResourcePath(resource) {
  return resource.preview_url || resource.file_url || '';
}

function lower(value) {
  return String(value || '').toLowerCase();
}

function safeDecode(value) {
  try {
    return decodeURIComponent(String(value || ''));
  } catch {
    return String(value || '');
  }
}

function fileNameFromUrl(url) {
  const clean = safeDecode(String(url || '').split('?')[0].split('#')[0]);
  const segments = clean.split('/').filter(Boolean);
  return segments.length ? segments[segments.length - 1] : '';
}

export const visibilityReasonLabels = {
  visible: '正常展示',
  manual_visible: '人工设置为展示',
  manual_hidden: '人工设置为隐藏',
  legacy_saved_webpage_dependency: '旧版网页抓取依赖文件',
  legacy_download_artifact: '离线下载残留文件',
  legacy_saved_resource_shell: '保存网页外壳文件',
  legacy_dependency_placeholder: '无独立教学意义的依赖占位文件'
};

export const runtimeReasonLabels = {
  runtime_enabled: '允许在线执行',
  manual_runtime_enabled: '人工设置为允许在线执行',
  manual_runtime_disabled: '人工设置为仅说明/下载',
  hidden_legacy_artifact: '资源已被前台隐藏',
  non_html_resource: '非 HTML 资源',
  runtime_not_enabled_in_metadata: '元数据未标记在线运行',
  requires_camera_and_mediapipe_runtime: '依赖摄像头与 MediaPipe',
  requires_amap_api_key: '依赖高德地图 API Key',
  requires_external_map_and_llm_api_keys: '依赖外部地图与大模型密钥',
  depends_on_local_flask_backend: '依赖本地 Flask 后端',
  requires_camera_map_weather_and_llm_services: '依赖摄像头、地图、天气与大模型服务'
};

function evaluateResourceVisibilityBase(resource) {
  const fileUrl = String(resource.file_url || '');
  const previewUrl = String(resource.preview_url || '');
  const name = String(resource.name || '');
  const fileName = fileNameFromUrl(fileUrl);
  const previewName = fileNameFromUrl(previewUrl);

  if (fileUrl.includes('_files/') || previewUrl.includes('_files/')) {
    return {
      is_visible_frontend: false,
      visibility_reason: 'legacy_saved_webpage_dependency'
    };
  }

  if (
    fileName.includes('.下载') ||
    previewName.includes('.下载') ||
    name.includes('.下载')
  ) {
    return {
      is_visible_frontend: false,
      visibility_reason: 'legacy_download_artifact'
    };
  }

  if (lower(fileName) === 'saved_resource.html' || lower(previewName) === 'saved_resource.html') {
    return {
      is_visible_frontend: false,
      visibility_reason: 'legacy_saved_resource_shell'
    };
  }

  if (lower(name) === 'css') {
    return {
      is_visible_frontend: false,
      visibility_reason: 'legacy_dependency_placeholder'
    };
  }

  return {
    is_visible_frontend: true,
    visibility_reason: 'visible'
  };
}

function evaluateResourceVisibility(resource) {
  const base = evaluateResourceVisibilityBase(resource);

  if (resource.admin_visibility_override === 'show') {
    return {
      is_visible_frontend: true,
      visibility_reason: 'manual_visible'
    };
  }

  if (resource.admin_visibility_override === 'hide') {
    return {
      is_visible_frontend: false,
      visibility_reason: 'manual_hidden'
    };
  }

  return base;
}

function evaluateResourceRuntimeBase(resource, visibility) {
  const targetPath = pickResourcePath(resource);
  const normalizedPath = lower(safeDecode(targetPath));
  const lessonNo = Number(resource.lesson_no || 0);
  const normalizedName = lower(resource.name);
  const normalizedFileName = lower(fileNameFromUrl(targetPath));
  const isNoDatabaseDemo =
    lessonNo === 10 &&
    (normalizedName.includes('无数据库') || normalizedPath.includes('无数据库'));

  if (!visibility.is_visible_frontend) {
    return {
      effective_runtime_enabled: false,
      runtime_reason: 'hidden_legacy_artifact'
    };
  }

  if (resource.resource_type !== 'html') {
    return {
      effective_runtime_enabled: false,
      runtime_reason: 'non_html_resource'
    };
  }

  if (!resource.is_runnable_html || !resource.preview_url) {
    return {
      effective_runtime_enabled: false,
      runtime_reason: 'runtime_not_enabled_in_metadata'
    };
  }

  if (
    (lessonNo === 7 && normalizedFileName === 'index1.html') ||
    (lessonNo === 8 && normalizedFileName === 'index1.html') ||
    (lessonNo === 9 && normalizedFileName === 'index.html') ||
    (lessonNo === 10 && normalizedFileName === 'index.html' && !isNoDatabaseDemo) ||
    (lessonNo === 11 && normalizedFileName === 'index.html')
  ) {
    const reasonMap = {
      7: 'requires_camera_and_mediapipe_runtime',
      8: 'requires_amap_api_key',
      9: 'requires_external_map_and_llm_api_keys',
      10: 'depends_on_local_flask_backend',
      11: 'requires_camera_map_weather_and_llm_services'
    };

    return {
      effective_runtime_enabled: false,
      runtime_reason: reasonMap[lessonNo]
    };
  }

  return {
    effective_runtime_enabled: true,
    runtime_reason: 'runtime_enabled'
  };
}

function evaluateResourceRuntime(resource, visibility) {
  const base = evaluateResourceRuntimeBase(resource, visibility);

  if (resource.admin_runtime_override === 'enable') {
    return {
      effective_runtime_enabled: true,
      runtime_reason: 'manual_runtime_enabled'
    };
  }

  if (resource.admin_runtime_override === 'disable') {
    return {
      effective_runtime_enabled: false,
      runtime_reason: 'manual_runtime_disabled'
    };
  }

  return base;
}

export function applyResourcePolicy(resource) {
  const visibility = evaluateResourceVisibility(resource);
  const runtime = evaluateResourceRuntime(resource, visibility);
  const runtimeNotes = Array.isArray(resource.runtime_notes_json)
    ? [...resource.runtime_notes_json]
    : [];

  const message = runtimeReasonLabels[runtime.runtime_reason];
  if (
    message &&
    !runtime.effective_runtime_enabled &&
    runtime.runtime_reason !== 'non_html_resource' &&
    runtime.runtime_reason !== 'runtime_not_enabled_in_metadata' &&
    !runtimeNotes.includes(message)
  ) {
    runtimeNotes.push(message);
  }

  return {
    ...resource,
    ...visibility,
    ...runtime,
    visibility_reason_label:
      visibilityReasonLabels[visibility.visibility_reason] || visibility.visibility_reason,
    runtime_reason_label:
      runtimeReasonLabels[runtime.runtime_reason] || runtime.runtime_reason,
    runtime_notes_json: runtimeNotes
  };
}

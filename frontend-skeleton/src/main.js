import { api } from './api.js';

const state = {
  me: null,
  audit: null,
  auditDrawerResource: null,
  auditFilters: {
    lessonNo: 'all',
    visibilityReason: 'all',
    runtimeReason: 'all',
    modifiedOnly: false
  },
  courseVisibilityDraft: new Map(),
  courseActivityCache: new Map()
};

const roleSelect = document.querySelector('#roleSelect');
const applyRoleButton = document.querySelector('#applyRoleButton');
const sessionSummary = document.querySelector('#sessionSummary');
const keywordInput = document.querySelector('#keywordInput');
const searchButton = document.querySelector('#searchButton');
const app = document.querySelector('#app');
const pageTitle = document.querySelector('#pageTitle');
const pageContext = document.querySelector('#pageContext');
const statusBar = document.querySelector('#statusBar');
const navLinks = document.querySelector('#navLinks');
const backButton = document.querySelector('#backButton');
const scrollTopButton = document.querySelector('#scrollTopButton');
const sectionNav = document.querySelector('#sectionNav');
const stickyToolbar = document.querySelector('#stickyToolbar');

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function setTitle(title, context = '') {
  document.title = `${title} - AI辅助编程课程资源`;
  pageTitle.innerHTML = `<a id="pageTitleLink" href="#/">${escapeHtml(title)}</a>`;
  pageContext.textContent = context;
}

function setStatus(message = '', isError = false, isBusy = false) {
  statusBar.textContent = message;
  statusBar.classList.toggle('status-error', Boolean(message && isError));
  statusBar.classList.toggle('status-busy', Boolean(message && isBusy && !isError));
}

function formatDateTime(value) {
  if (!value) return '未记录';
  return new Date(value).toLocaleString('zh-CN');
}

function formatFileSize(value) {
  const size = Number(value || 0);
  if (!size) return '未知';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function pill(text, tone = 'neutral') {
  const className =
    tone === 'dark' ? 'pill dark' : tone === 'warning' ? 'pill warning' : 'pill';
  return `<span class="${className}">${escapeHtml(text)}</span>`;
}

function joinTags(items, fallback = '暂无') {
  if (!Array.isArray(items) || !items.length) {
    return `<span class="tag">${escapeHtml(fallback)}</span>`;
  }
  return items.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join('');
}

function renderMetricCard(label, value, note = '') {
  return `
    <article class="metric-card">
      <p class="eyebrow">${escapeHtml(label)}</p>
      <strong>${escapeHtml(value)}</strong>
      ${note ? `<p>${escapeHtml(note)}</p>` : ''}
    </article>
  `;
}

function renderTable(title, rows, columns, emptyText = '暂无数据') {
  if (!rows.length) {
    return `
      <section class="table-card">
        <h3 class="section-title">${escapeHtml(title)}</h3>
        <div class="empty-state">${escapeHtml(emptyText)}</div>
      </section>
    `;
  }

  return `
    <section class="table-card">
      <h3 class="section-title">${escapeHtml(title)}</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>${columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) =>
                  `<tr>${columns.map((column) => `<td>${column.render(row)}</td>`).join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function bindPageTitleLink() {
  document.querySelector('#pageTitleLink')?.addEventListener('click', (event) => {
    event.preventDefault();
    window.location.hash = '#/';
  });
}

function getRoleNavigation(role) {
  if (role === 'teacher') {
    return [
      { href: '#/', label: '课程列表' },
      { href: '#/teacher/submissions-overview', label: '总体学生作业完成概览' },
      { href: '#/teacher/downloads-overview', label: '学生资源下载情况' }
    ];
  }

  if (role === 'admin') {
    return [
      { href: '#/', label: '课程列表' },
      { href: '#/admin/resource-audit', label: '资源审计' }
    ];
  }

  return [
    { href: '#/', label: '课程列表' },
    { href: '#/me/submissions', label: '我的作业' },
    { href: '#/me/downloads', label: '我的下载' }
  ];
}

function renderNavigation() {
  const items = getRoleNavigation(state.me?.role || 'student');
  const hash = window.location.hash || '#/';

  navLinks.innerHTML = items
    .map(
      (item) =>
        `<a href="${item.href}" class="${hash === item.href ? 'is-active' : ''}">${escapeHtml(item.label)}</a>`
    )
    .join('');
}

function renderSectionNav(items = []) {
  if (!items.length) {
    sectionNav.innerHTML = '';
    sectionNav.classList.remove('is-visible');
    return;
  }

  sectionNav.innerHTML = items
    .map(
      (item) =>
        `<a class="section-nav-link" href="#${escapeHtml(item.id)}">${escapeHtml(item.label)}</a>`
    )
    .join('');
  sectionNav.classList.add('is-visible');
}

function bindSectionNav() {
  sectionNav.querySelectorAll('a[href^="#section-"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const id = link.getAttribute('href')?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      const offset = stickyToolbar.getBoundingClientRect().height + 12;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}

function renderCourseCard(course) {
  return `
    <article class="course-card">
      <p class="eyebrow">Lesson <span class="lesson-no">${escapeHtml(course.lesson_no)}</span></p>
      <h3>${escapeHtml(course.title)}</h3>
      <p>${escapeHtml(course.summary || '暂无课程简介。')}</p>
      <div class="detail-meta">
        ${pill(`${course.resource_count} 个资源`, course.resource_count ? 'dark' : 'warning')}
      </div>
      <div class="tag-list">${joinTags(course.tags_json, '暂无标签')}</div>
      <a class="card-link" href="#/courses/${course.id}" aria-label="查看课程 ${escapeHtml(course.title)}"></a>
    </article>
  `;
}

function renderResourceCard(resource) {
  const visible = Boolean(resource.is_visible_frontend);
  const runtime = Boolean(resource.runtime_enabled);

  return `
    <article class="resource-card card-clickable" data-resource-href="#/resources/${resource.id}">
      <p class="eyebrow">${escapeHtml(resource.category || '课程资源')}</p>
      <h3>${escapeHtml(resource.name)}</h3>
      <div class="resource-meta">
        ${pill(resource.resource_type || 'resource', 'dark')}
        ${pill(visible ? '学生端可见' : '学生端隐藏', visible ? 'neutral' : 'warning')}
        ${pill(runtime ? '支持在线执行' : '仅预览说明 / 下载', runtime ? 'neutral' : 'warning')}
      </div>
      <p>${escapeHtml(resource.summary || '暂无资源说明。')}</p>
    </article>
  `;
}

function renderAssignmentCard(assignment) {
  const types = Array.isArray(assignment.submission_types_json)
    ? assignment.submission_types_json.join(' / ')
    : 'text';

  return `
    <article class="assignment-card" data-fallback="${assignment.is_fallback ? 'true' : 'false'}" data-course-id="${escapeHtml(assignment.course_id || '')}">
      <p class="eyebrow">课程作业</p>
      <h3>${escapeHtml(assignment.title)}</h3>
      <p>${escapeHtml(assignment.description || '请根据本课内容完成学习任务并提交作业。')}</p>
      <div class="detail-meta">
        ${pill(types)}
        ${pill(`${assignment.submission_count ?? 0} 次提交`, assignment.submission_count ? 'dark' : 'warning')}
      </div>
      <div class="action-row">
        <button class="action-button" type="button" data-open-assignment="${assignment.id}">提交作业</button>
      </div>
    </article>
  `;
}

function getPrimaryAssignment(assignments = []) {
  if (!Array.isArray(assignments) || !assignments.length) return null;
  return assignments[0];
}

function buildFallbackAssignment(course) {
  return {
    id: `fallback-${course.id}`,
    course_id: course.id,
    title: `${course.title} 课程作业`,
    description: '本课暂未单独配置作业，先按默认作业要求提交即可。',
    submission_types_json: ['text', 'link', 'file'],
    submission_count: 0,
    is_fallback: true
  };
}

function renderTeacherOverviewCard(course, activity) {
  const totalAssignments = activity.assignment_summary.length;
  const completed = activity.assignment_summary.filter((item) => Number(item.submission_count) > 0).length;
  const totalSubmissions = activity.assignment_summary.reduce(
    (sum, item) => sum + Number(item.submission_count || 0),
    0
  );
  const activeStudents = activity.student_overview.length;
  const completionRate = totalAssignments ? Math.round((completed / totalAssignments) * 100) : 0;

  return `
    <article class="overview-card">
      <p class="eyebrow">Lesson <span class="lesson-no">${escapeHtml(course.lesson_no)}</span></p>
      <h3>${escapeHtml(course.title)}</h3>
      <p>${escapeHtml(course.summary || '暂无课程简介。')}</p>
      <div class="overview-meta">
        ${pill(`${activeStudents} 位学生参与`, 'dark')}
        ${pill(`${totalSubmissions} 条提交`)}
        ${pill(`${completionRate}% 作业已激活提交`, completionRate >= 60 ? 'neutral' : 'warning')}
      </div>
      <div class="action-row">
        <a class="mini-button" href="#/courses/${course.id}">进入课程详情</a>
      </div>
    </article>
  `;
}

function renderProgressRows(items, getValue, options = {}) {
  const max = Math.max(...items.map((item) => getValue(item)), 0);
  return `
    <div class="chart-list">
      ${items
        .map((item) => {
          const value = Number(getValue(item) || 0);
          const ratio = max ? Math.max(8, Math.round((value / max) * 100)) : 0;
          const tone = options.tone?.(item) || '';
          return `
            <div class="chart-row">
              <div class="chart-row-head">
                <strong>${escapeHtml(options.label(item))}</strong>
                <span>${escapeHtml(options.valueLabel ? options.valueLabel(item) : String(value))}</span>
              </div>
              <div class="chart-track">
                <div class="chart-bar ${tone}" style="width:${ratio}%"></div>
              </div>
              ${options.note ? `<span class="section-note">${escapeHtml(options.note(item))}</span>` : ''}
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderBackButtonState() {
  const isRoot = !window.location.hash || window.location.hash === '#/';
  backButton.hidden = isRoot;
}

function updateScrollTopButton() {
  scrollTopButton.classList.toggle('is-visible', window.scrollY > 260);
}

function updateStickyToolbarState() {
  stickyToolbar.classList.toggle('is-stuck', window.scrollY > 12);
  backButton.classList.toggle('is-docked', window.scrollY > 120 && !backButton.hidden);
}

function bindCardClicks() {
  document.querySelectorAll('.card-clickable').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('a, button, input, select, textarea, label')) return;
      const href = card.getAttribute('data-resource-href');
      if (href) window.location.hash = href;
    });
  });
}

function syncCourseVisibilityDraft(resources) {
  state.courseVisibilityDraft = new Map(
    resources.map((resource) => [resource.id, Boolean(resource.is_visible_frontend)])
  );
}

function getDraftVisibleValue(resource) {
  if (state.courseVisibilityDraft.has(resource.id)) {
    return state.courseVisibilityDraft.get(resource.id);
  }
  return Boolean(resource.is_visible_frontend);
}

function getChangedCourseVisibilityPayload(resources) {
  return resources
    .filter((resource) => getDraftVisibleValue(resource) !== Boolean(resource.is_visible_frontend))
    .map((resource) => ({
      id: resource.id,
      visible: getDraftVisibleValue(resource)
    }));
}

function getCourseVisibilityDraftStats(resources) {
  const visibleResources = resources.filter((resource) => getDraftVisibleValue(resource)).length;
  return {
    visible_resources: visibleResources,
    hidden_resources: resources.length - visibleResources.length
  };
}

function reasonLabel(label, code) {
  return label || code || '未知';
}

function buildCourseSectionNavItems({ isTeacher }) {
  const items = [
    { id: 'section-course-info', label: '课程信息' },
    { id: 'section-course-resources', label: '课程资源' }
  ];

  if (isTeacher) {
    items.push({ id: 'section-course-visibility', label: '课程资源可见性' });
    items.push({ id: 'section-course-activity', label: '学生作业与资源下载情况' });
  } else {
    items.push({ id: 'section-course-assignments', label: '作业提交' });
  }

  return items;
}

function renderTeacherVisibilityPanel(courseId, data) {
  if (!data.can_manage_visibility) return '';

  const draftStats = getCourseVisibilityDraftStats(data.resources);
  const changeCount = getChangedCourseVisibilityPayload(data.resources).length;

  return `
    <section class="panel teacher-visibility-panel" id="section-course-visibility">
      <div class="teacher-visibility-head">
        <div>
          <p class="eyebrow">Teacher Controls</p>
          <h3 class="section-title">课程资源可见性</h3>
          <p class="section-note">教师可逐项控制本课资源是否对学生端可见，适用于 HTML 页面、学生任务单、课件与说明材料。</p>
        </div>
        <div class="teacher-visibility-summary">
          ${pill(`${data.visibility_summary.total_resources} 条资源`, 'dark')}
          ${pill(`${draftStats.visible_resources} 条当前可见`)}
          ${pill(`${draftStats.hidden_resources} 条当前隐藏`, draftStats.hidden_resources ? 'warning' : 'neutral')}
          ${pill(`${changeCount} 条待保存`, changeCount ? 'warning' : 'neutral')}
        </div>
      </div>
      <div class="teacher-visibility-actions">
        <button class="mini-button" type="button" data-visibility-bulk="show-all">本课全部设为可见</button>
        <button class="mini-button" type="button" data-visibility-bulk="hide-all">本课全部设为隐藏</button>
        <button class="mini-button" type="button" data-visibility-bulk="reset">重置未保存修改</button>
        <button class="action-button" type="button" id="saveCourseVisibilityButton">保存本课可见性</button>
      </div>
      <div class="teacher-resource-list">
        ${data.resources
          .map((resource) => {
            const checked = getDraftVisibleValue(resource);
            return `
              <article class="teacher-resource-row ${checked ? '' : 'is-hidden'}">
                <label class="teacher-resource-toggle">
                  <input
                    type="checkbox"
                    data-course-resource-toggle="${resource.id}"
                    ${checked ? 'checked' : ''}
                  />
                  <span class="toggle-mark"></span>
                </label>
                <div class="teacher-resource-main">
                  <div class="teacher-resource-title-row">
                    <h4>${escapeHtml(resource.name)}</h4>
                    <div class="resource-meta">
                      ${pill(resource.resource_type || 'resource', 'dark')}
                      ${pill(checked ? '学生端可见' : '学生端隐藏', checked ? 'neutral' : 'warning')}
                      ${pill(
                        resource.runtime_enabled ? '支持在线执行' : '仅预览说明 / 下载',
                        resource.runtime_enabled ? 'neutral' : 'warning'
                      )}
                    </div>
                  </div>
                  <p>${escapeHtml(resource.summary || '暂无资源说明。')}</p>
                  <div class="teacher-resource-foot">
                    <span>${escapeHtml(resource.category || '课程资源')}</span>
                    <span>可见性：${escapeHtml(reasonLabel(resource.visibility_reason_label, resource.visibility_reason))}</span>
                    <span>运行：${escapeHtml(reasonLabel(resource.runtime_reason_label, resource.runtime_reason))}</span>
                  </div>
                </div>
                <div class="teacher-resource-actions">
                  <a class="mini-button teacher-mini-link" href="#/resources/${resource.id}">查看资源</a>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderTeacherActivityPanel(activity, courseId) {
  if (!activity) {
    return `
      <section class="panel" id="section-course-activity">
        <p class="eyebrow">Teacher Activity</p>
        <h3 class="section-title">学生作业与资源下载情况</h3>
        <div class="empty-state">正在加载本课学生活动数据...</div>
      </section>
    `;
  }

  const submissionCount = activity.assignment_summary.reduce(
    (sum, item) => sum + Number(item.submission_count || 0),
    0
  );

  return `
    <section class="panel" id="section-course-activity">
      <div class="audit-summary-head">
        <div>
          <p class="eyebrow">Teacher Activity</p>
          <h3 class="section-title">学生作业与资源下载情况</h3>
          <p class="section-note">教师可查看本课的学生提交、作业完成情况与最近资源下载记录。</p>
        </div>
        <div class="audit-summary-actions">
          ${pill(`${activity.student_overview.length} 位学生`, 'dark')}
          ${pill(`${submissionCount} 条提交`)}
          ${pill(`${activity.recent_downloads.length} 条最近下载`)}
          <button class="mini-button" type="button" data-refresh-teacher-activity="${courseId}">刷新数据</button>
        </div>
      </div>
      ${renderTable(
        '学生完成概览',
        activity.student_overview,
        [
          {
            label: '学生',
            render: (row) =>
              `${escapeHtml(row.user_name)}<br /><code>${escapeHtml(row.user_email)}</code>`
          },
          { label: '提交数', render: (row) => escapeHtml(row.submission_count) },
          { label: '完成作业数', render: (row) => escapeHtml(row.completed_assignment_count) },
          { label: '下载数', render: (row) => escapeHtml(row.download_count) },
          {
            label: '最近活动',
            render: (row) =>
              escapeHtml(formatDateTime(row.latest_submission_at || row.latest_download_at))
          }
        ],
        '当前没有学生活动记录。'
      )}
      ${renderTable(
        '作业完成概览',
        activity.assignment_summary,
        [
          { label: '作业', render: (row) => escapeHtml(row.assignment_title) },
          { label: '提交数', render: (row) => escapeHtml(row.submission_count) },
          { label: '提交学生数', render: (row) => escapeHtml(row.student_count) },
          { label: '已批改', render: (row) => escapeHtml(row.reviewed_count) },
          { label: '最近提交', render: (row) => escapeHtml(formatDateTime(row.latest_submission_at)) }
        ],
        '当前没有作业统计。'
      )}
      ${renderTable(
        '最近提交记录',
        activity.recent_submissions,
        [
          {
            label: '学生',
            render: (row) =>
              `${escapeHtml(row.user_name)}<br /><code>${escapeHtml(row.user_email)}</code>`
          },
          { label: '作业', render: (row) => escapeHtml(row.assignment_title) },
          { label: '提交类型', render: (row) => escapeHtml(row.submission_type) },
          { label: '状态', render: (row) => pill(row.status || 'submitted') },
          { label: '时间', render: (row) => escapeHtml(formatDateTime(row.submitted_at)) }
        ],
        '当前没有最近提交。'
      )}
      ${renderTable(
        '最近下载记录',
        activity.recent_downloads,
        [
          {
            label: '学生',
            render: (row) =>
              `${escapeHtml(row.user_name)}<br /><code>${escapeHtml(row.user_email)}</code>`
          },
          { label: '资源', render: (row) => escapeHtml(row.resource_name) },
          { label: '类型', render: (row) => escapeHtml(row.resource_type) },
          { label: '时间', render: (row) => escapeHtml(formatDateTime(row.downloaded_at)) }
        ],
        '当前没有最近下载。'
      )}
    </section>
  `;
}

function renderResourcePreview(resource, runtime) {
  if (runtime.enabled && resource.preview_url) {
    return `
      <div class="preview-shell">
        <div class="preview-shell-head">
          <div>
            <p class="eyebrow">Runtime Preview</p>
            <h3 class="section-title">在线执行预览</h3>
            <p class="section-note">当前资源支持在线执行，以下容器直接加载静态预览地址。</p>
          </div>
          <div class="detail-meta">
            ${pill('支持在线执行', 'dark')}
            ${pill(resource.resource_type || 'resource')}
          </div>
        </div>
        <iframe class="preview-frame" src="${escapeHtml(resource.preview_url)}" title="${escapeHtml(resource.name)}"></iframe>
      </div>
    `;
  }

  if (resource.resource_type === 'image' && resource.preview_url) {
    return `
      <div class="preview-shell">
        <div class="preview-shell-head">
          <div>
            <p class="eyebrow">Resource Preview</p>
            <h3 class="section-title">资源预览</h3>
          </div>
        </div>
        <img class="image-frame" src="${escapeHtml(resource.preview_url)}" alt="${escapeHtml(resource.name)}" />
      </div>
    `;
  }

  return `
    <div class="preview-shell">
      <div class="preview-shell-head">
        <div>
          <p class="eyebrow">Resource Preview</p>
          <h3 class="section-title">资源说明</h3>
        </div>
        <div class="detail-meta">
          ${pill('仅预览说明 / 下载', 'warning')}
          ${pill(resource.resource_type || 'resource')}
        </div>
      </div>
      <div class="preview-placeholder">
        该资源当前不提供在线执行容器。你可以查看说明，并使用下载按钮获取原始文件。
      </div>
    </div>
  `;
}

function bindTeacherActivityPanelActions(courseId) {
  document.querySelector('[data-refresh-teacher-activity]')?.addEventListener('click', async () => {
    setStatus('正在刷新本课学生活动数据...', false, true);
    const nextActivity = await api.getCourseTeachingActivity(courseId);
    state.courseActivityCache.set(courseId, nextActivity);
    const panel = document.querySelector('#section-course-activity');
    if (panel) {
      panel.outerHTML = renderTeacherActivityPanel(nextActivity, courseId);
      bindTeacherActivityPanelActions(courseId);
    }
    setStatus('');
  });
}

function bindTeacherVisibilityPanel(courseId, data) {
  document.querySelectorAll('[data-course-resource-toggle]').forEach((input) => {
    input.addEventListener('change', async (event) => {
      state.courseVisibilityDraft.set(
        event.target.getAttribute('data-course-resource-toggle'),
        event.target.checked
      );
      await renderCourseDetail(courseId);
      setStatus('已更新本地勾选状态，记得保存。');
    });
  });

  document.querySelectorAll('[data-visibility-bulk]').forEach((button) => {
    button.addEventListener('click', async () => {
      const action = button.getAttribute('data-visibility-bulk');
      if (action === 'reset') {
        syncCourseVisibilityDraft(data.resources);
      } else {
        const nextValue = action === 'show-all';
        data.resources.forEach((resource) => {
          state.courseVisibilityDraft.set(resource.id, nextValue);
        });
      }

      await renderCourseDetail(courseId);
      setStatus('已更新本地勾选状态，记得保存。');
    });
  });

  document.querySelector('#saveCourseVisibilityButton')?.addEventListener('click', async () => {
    const payload = getChangedCourseVisibilityPayload(data.resources);
    if (!payload.length) {
      setStatus('当前没有待保存的资源可见性修改。');
      return;
    }

    setStatus('正在保存课程资源可见性...', false, true);
    await api.patchCourseResourceVisibility(courseId, payload);
    setStatus('课程资源可见性已保存。');
    await renderCourseDetail(courseId);
  });
}

function renderAuditDrawer() {
  const resource = state.auditDrawerResource;
  if (!resource) return '';

  const visibilityValue = resource.admin_visibility_override || 'inherit';
  const runtimeValue = resource.admin_runtime_override || 'inherit';

  return `
    <section class="panel audit-drawer">
      <div class="drawer-head">
        <div>
          <p class="eyebrow">Resource Detail</p>
          <h3 class="section-title">${escapeHtml(resource.name)}</h3>
        </div>
        <button id="closeAuditDrawer" class="action-button" type="button">关闭</button>
      </div>
      <div class="split-grid">
        <div class="panel drawer-card">
          <p class="eyebrow">Resource Info</p>
          <div class="detail-stack">
            <p><strong>课程：</strong>第 ${escapeHtml(resource.lesson_no)} 课 / ${escapeHtml(resource.course_title)}</p>
            <p><strong>类型：</strong>${escapeHtml(resource.resource_type)}</p>
            <p><strong>前台状态：</strong>${escapeHtml(reasonLabel(resource.visibility_reason_label, resource.visibility_reason))}</p>
            <p><strong>运行状态：</strong>${escapeHtml(reasonLabel(resource.runtime_reason_label, resource.runtime_reason))}</p>
            <p><strong>原始文件：</strong><code>${escapeHtml(resource.file_url || '未提供')}</code></p>
            <p><strong>预览路径：</strong><code>${escapeHtml(resource.preview_url || '未提供')}</code></p>
          </div>
        </div>
        <div class="panel drawer-card">
          <p class="eyebrow">Override</p>
          <div class="submission-form">
            <label>
              人工可见性覆盖
              <select id="auditVisibilityOverride">
                <option value="inherit" ${visibilityValue === 'inherit' ? 'selected' : ''}>继承系统判断</option>
                <option value="show" ${visibilityValue === 'show' ? 'selected' : ''}>强制显示</option>
                <option value="hide" ${visibilityValue === 'hide' ? 'selected' : ''}>强制隐藏</option>
              </select>
            </label>
            <label>
              人工运行覆盖
              <select id="auditRuntimeOverride">
                <option value="inherit" ${runtimeValue === 'inherit' ? 'selected' : ''}>继承系统判断</option>
                <option value="enable" ${runtimeValue === 'enable' ? 'selected' : ''}>强制允许运行</option>
                <option value="disable" ${runtimeValue === 'disable' ? 'selected' : ''}>强制降级为说明</option>
              </select>
            </label>
            <div class="action-row">
              <button id="saveAuditOverrideButton" class="action-button" type="button">保存覆盖</button>
              <button id="openAuditResourcePreview" class="mini-button" type="button">打开资源页</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

async function renderCourseList() {
  setTitle('AI辅助编程课程资源', '11 课课程资源与学习入口');
  bindPageTitleLink();
  renderSectionNav();

  const query = keywordInput.value.trim();
  const data = await api.listCourses(query ? { keyword: query } : {});

  app.innerHTML = `
    <section class="hero-panel hero-panel-plain">
      <div>
        <p class="eyebrow">Course Library</p>
        <h3 class="section-title">课程列表</h3>
        <p class="hero-copy">查看课程信息、进入课程详情、打开资源预览，并衔接学生提交与教师教学管理流程。</p>
      </div>
      <div class="hero-stats">
        ${pill(`${data.items.length} 门课程`, 'dark')}
        ${pill(`当前身份：${state.me?.role || 'guest'}`)}
      </div>
    </section>
    <section class="course-grid">
      ${
        data.items.length
          ? data.items.map(renderCourseCard).join('')
          : '<div class="empty-state">没有找到匹配的课程。</div>'
      }
    </section>
  `;
}

async function renderCourseDetail(courseId) {
  const data = await api.getCourseDetail(courseId);
  const isTeacher = state.me?.role === 'teacher' && data.can_manage_visibility;
  const isStudent = state.me?.role === 'student';
  const activity =
    isTeacher && (state.courseActivityCache.get(courseId) || data.teaching_activity || null);

  if (isTeacher && !state.courseVisibilityDraft.size) {
    syncCourseVisibilityDraft(data.resources);
  }
  if (isTeacher && data.teaching_activity) {
    state.courseActivityCache.set(courseId, data.teaching_activity);
  }
  if (!isTeacher) {
    state.courseVisibilityDraft = new Map();
  }

  setTitle(data.course.title, `第 ${data.course.lesson_no} 课`);
  bindPageTitleLink();
  renderSectionNav(buildCourseSectionNavItems({ isTeacher }));

  app.innerHTML = `
    <section class="panel" id="section-course-info">
      <div class="hero-panel">
        <div>
          <p class="eyebrow">Lesson ${escapeHtml(data.course.lesson_no)}</p>
          <h3 class="section-title">${escapeHtml(data.course.title)}</h3>
          <p class="hero-copy">${escapeHtml(data.course.summary || '暂无课程简介。')}</p>
          <div class="detail-meta">
            ${pill(data.course.grade_level || '未标注年级')}
            ${pill(`${data.resources.length} 个当前可见资源`, 'dark')}
          </div>
          <div class="tag-list">${joinTags(data.course.tags_json, '暂无标签')}</div>
        </div>
        <div class="hero-stats">
          ${pill(`${data.visibility_summary.visible_resources} 个学生端可见资源`, 'dark')}
          ${pill(`${data.visibility_summary.hidden_resources} 个隐藏资源`, data.visibility_summary.hidden_resources ? 'warning' : 'neutral')}
        </div>
      </div>
    </section>

    <section class="panel" id="section-course-resources">
      <p class="eyebrow">Resources</p>
      <h3 class="section-title">课程资源</h3>
      <p class="section-note">点击任意资源卡片可直接进入资源详情页。</p>
      <div class="resource-grid">
        ${
          data.resources.length
            ? data.resources.map(renderResourceCard).join('')
            : '<div class="empty-state">当前没有可展示的课程资源。</div>'
        }
      </div>
    </section>

    ${isTeacher ? renderTeacherVisibilityPanel(courseId, data) : ''}
    ${isTeacher ? renderTeacherActivityPanel(activity, courseId) : ''}

    ${
      isStudent
        ? `
          <section class="panel" id="section-course-assignments">
            <p class="eyebrow">作业提交</p>
            <h3 class="section-title">作业提交</h3>
            <p class="section-note">学生可在这里查看本课作业，并提交文本、链接或文件。</p>
            <div class="assignment-grid">
              ${(data.assignments.length ? data.assignments : [buildFallbackAssignment(data.course)]).map(renderAssignmentCard).join('')}
            </div>
          </section>
        `
        : ''
    }
  `;

  bindSectionNav();
  bindCardClicks();
  bindTeacherActivityPanelActions(courseId);
  if (isTeacher) {
    bindTeacherVisibilityPanel(courseId, data);
  }

  document.querySelectorAll('[data-open-assignment]').forEach((button) => {
    button.addEventListener('click', async () => {
      const assignmentId = button.getAttribute('data-open-assignment');
      const card = button.closest('.assignment-card');
      const isFallback = card?.dataset.fallback === 'true';
      const courseId = card?.dataset.courseId;
      if (isFallback && courseId) {
        const ensuredAssignment = await api.ensureCourseAssignment(courseId);
        if (ensuredAssignment) {
          await openAssignmentPanel(ensuredAssignment.id);
        }
        return;
      }
      await openAssignmentPanel(assignmentId);
    });
  });
}

async function renderResourceDetail(resourceId) {
  const data = await api.getResourceDetail(resourceId);
  const { resource, runtime } = data;
  const courseDetail = await api.getCourseDetail(resource.course_id);
  const primaryAssignment =
    getPrimaryAssignment(courseDetail.assignments) || buildFallbackAssignment(courseDetail.course);

  setTitle(resource.name, `第 ${resource.lesson_no} 课 / ${resource.course_title}`);
  bindPageTitleLink();
  renderSectionNav();

  app.innerHTML = `
    <section class="panel">
      <div class="preview-shell-head">
        <div>
          <p class="eyebrow">${escapeHtml(resource.category || '课程资源')}</p>
          <h3 class="section-title">${escapeHtml(resource.name)}</h3>
          <p class="section-note">${escapeHtml(resource.summary || '暂无资源说明。')}</p>
        </div>
        <div class="detail-meta">
          ${pill(resource.resource_type || 'resource', 'dark')}
          ${pill(resource.is_visible_frontend ? '学生端可见' : '学生端隐藏', resource.is_visible_frontend ? 'neutral' : 'warning')}
          ${pill(runtime.enabled ? '支持在线执行' : '仅预览说明 / 下载', runtime.enabled ? 'neutral' : 'warning')}
        </div>
      </div>
      <div class="detail-stack">
        <p><strong>所属课程：</strong>第 ${escapeHtml(resource.lesson_no)} 课 / ${escapeHtml(resource.course_title)}</p>
        <p><strong>文件大小：</strong>${escapeHtml(formatFileSize(resource.file_size))}</p>
        <p><strong>原始文件：</strong><code>${escapeHtml(resource.file_url || '未提供')}</code></p>
        <p><strong>预览地址：</strong><code>${escapeHtml(resource.preview_url || '未提供')}</code></p>
      </div>
      <div class="action-row">
        <button id="downloadResourceButton" class="action-button" type="button">下载资源</button>
        ${
          state.me?.role === 'student'
            ? '<button id="resourceSubmitAssignmentButton" class="action-button" type="button">提交本课作业</button>'
            : ''
        }
      </div>
    </section>

    <section class="panel">
      ${renderResourcePreview(resource, runtime)}
    </section>
  `;

  document.querySelector('#downloadResourceButton')?.addEventListener('click', async () => {
    const result = await api.downloadResource(resourceId);
    if (result.download_url) {
      window.open(result.download_url, '_blank', 'noopener');
    }
    setStatus(`已记录下载：${result.file_name}`);
  });

  document.querySelector('#resourceSubmitAssignmentButton')?.addEventListener('click', async () => {
    if (!primaryAssignment) return;
    const assignment = primaryAssignment.is_fallback
      ? await api.ensureCourseAssignment(primaryAssignment.course_id)
      : primaryAssignment;
    if (assignment) await openAssignmentPanel(assignment.id);
  });
}

async function openAssignmentPanel(assignmentId) {
  document.querySelector('#submissionPanel')?.remove();
  const assignment = await api.getAssignmentDetail(assignmentId);
  const submissionTypes = Array.isArray(assignment.submission_types_json)
    ? assignment.submission_types_json
    : ['text'];

  app.insertAdjacentHTML(
    'beforeend',
    `
      <section class="panel submission-panel" id="submissionPanel">
        <div class="drawer-head">
          <div>
            <p class="eyebrow">作业提交</p>
            <h3 class="section-title">${escapeHtml(assignment.title)}</h3>
          </div>
          <button id="closeSubmissionPanel" class="action-button" type="button">关闭</button>
        </div>
        <p>${escapeHtml(assignment.description || '暂无作业说明。')}</p>
        <div class="submission-hint">
          ${pill(`支持类型：${submissionTypes.join(' / ')}`)}
          ${pill('提交后教师端可见', 'dark')}
        </div>
        <form id="submissionForm" class="submission-form">
          <label>
            提交类型
            <select id="submissionType">
              ${submissionTypes
                .map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`)
                .join('')}
            </select>
          </label>
          <label>
            文本内容
            <textarea id="textContent" placeholder="适用于 text 提交"></textarea>
          </label>
          <label>
            链接地址
            <input id="linkUrl" type="url" placeholder="适用于 link 提交" />
          </label>
          <label>
            上传文件
            <input id="fileInput" type="file" />
            <small class="field-hint">适用于 file 提交，后端会保存上传文件并记录 file_url。</small>
          </label>
          <div class="action-row">
            <button class="action-button" type="submit">提交作业</button>
          </div>
        </form>
      </section>
    `
  );

  document.querySelector('#closeSubmissionPanel')?.addEventListener('click', () => {
    document.querySelector('#submissionPanel')?.remove();
  });

  document.querySelector('#submissionForm')?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const submissionType = document.querySelector('#submissionType').value;
    const textContent = document.querySelector('#textContent').value.trim();
    const linkUrl = document.querySelector('#linkUrl').value.trim();
    const file = document.querySelector('#fileInput').files[0];

    if (submissionType === 'text' && !textContent) {
      throw new Error('文本提交需要填写文本内容。');
    }
    if (submissionType === 'link' && !linkUrl) {
      throw new Error('链接提交需要填写链接地址。');
    }
    if (submissionType === 'file' && !file) {
      throw new Error('文件提交需要选择上传文件。');
    }

    setStatus('正在提交作业...', false, true);

    const formData = new FormData();
    formData.set('submission_type', submissionType);
    if (textContent) formData.set('text_content', textContent);
    if (linkUrl) formData.set('link_url', linkUrl);
    if (file) formData.set('file', file, file.name);

    const result = await api.submitAssignment(assignmentId, formData, true);
    document.querySelector('#submissionPanel')?.remove();
    setStatus(`作业提交成功，提交编号：${result.submission_id}`);
  });
}

async function renderMySubmissions() {
  setTitle('我的作业', '学生个人作业提交记录');
  bindPageTitleLink();
  renderSectionNav();

  const data = await api.listMySubmissions();
  app.innerHTML = renderTable(
    '我的作业提交记录',
    data.items,
    [
      {
        label: '课程',
        render: (row) => `第 ${escapeHtml(row.lesson_no)} 课 / ${escapeHtml(row.course_title)}`
      },
      { label: '作业', render: (row) => escapeHtml(row.assignment_title) },
      { label: '提交类型', render: (row) => escapeHtml(row.submission_type) },
      { label: '状态', render: (row) => pill(row.status || 'submitted') },
      {
        label: '提交内容',
        render: (row) =>
          escapeHtml(row.text_content || row.link_url || row.file_url || '未记录详细内容')
      },
      { label: '时间', render: (row) => escapeHtml(formatDateTime(row.submitted_at)) }
    ],
    '当前没有作业提交记录。'
  );
}

async function renderMyDownloads() {
  setTitle('我的下载', '学生个人资源下载记录');
  bindPageTitleLink();
  renderSectionNav();

  const data = await api.listMyDownloads();
  app.innerHTML = renderTable(
    '我的资源下载记录',
    data.items,
    [
      {
        label: '课程',
        render: (row) => `第 ${escapeHtml(row.lesson_no)} 课 / ${escapeHtml(row.course_title)}`
      },
      { label: '资源', render: (row) => escapeHtml(row.resource_name) },
      { label: '类型', render: (row) => escapeHtml(row.resource_type) },
      { label: '文件路径', render: (row) => `<code>${escapeHtml(row.file_url || '')}</code>` },
      { label: '时间', render: (row) => escapeHtml(formatDateTime(row.downloaded_at)) }
    ],
    '当前没有下载记录。'
  );
}

async function loadTeacherActivities(force = false) {
  if (!force && state.courseActivityCache.size) {
    return [...state.courseActivityCache.entries()].map(([courseId, activity]) => ({
      courseId,
      activity
    }));
  }

  setStatus('正在汇总教师端课程活动数据...', false, true);
  const courses = await api.listCourses();
  const results = await Promise.all(
    courses.items.map(async (course) => {
      const activity = await api.getCourseTeachingActivity(course.id);
      state.courseActivityCache.set(course.id, activity);
      return { course, activity };
    })
  );
  setStatus('');
  return results;
}

async function renderTeacherSubmissionsOverview() {
  if (state.me?.role !== 'teacher') {
    throw new Error('当前身份无权查看教师总览页面。');
  }

  setTitle('总体学生作业完成概览', '按课查看学生作业完成情况与提交分布');
  bindPageTitleLink();
  renderSectionNav([
    { id: 'section-submission-summary', label: '总览指标' },
    { id: 'section-submission-courses', label: '课程卡片' },
    { id: 'section-submission-visual', label: '完成率图表' },
    { id: 'section-submission-course-table', label: '课程明细表' },
    { id: 'section-submission-student-table', label: '学生完成列表' }
  ]);

  const courseList = await api.listCourses();
  const activities = await Promise.all(
    courseList.items.map(async (course) => {
      const activity = await api.getCourseTeachingActivity(course.id);
      state.courseActivityCache.set(course.id, activity);
      return { course, activity };
    })
  );

  const perCourseRows = activities.map(({ course, activity }) => {
    const totalAssignments = activity.assignment_summary.length;
    const submittedAssignments = activity.assignment_summary.filter(
      (item) => Number(item.submission_count || 0) > 0
    ).length;
    const totalSubmissions = activity.assignment_summary.reduce(
      (sum, item) => sum + Number(item.submission_count || 0),
      0
    );
    const activeStudents = activity.student_overview.length;

    return {
      courseId: course.id,
      lessonNo: course.lesson_no,
      title: course.title,
      totalAssignments,
      submittedAssignments,
      totalSubmissions,
      activeStudents,
      completionRate: totalAssignments
        ? Math.round((submittedAssignments / totalAssignments) * 100)
        : 0
    };
  });

  const studentRows = activities
    .flatMap(({ course, activity }) =>
      activity.student_overview.map((row) => ({
        courseId: course.id,
        courseTitle: course.title,
        lessonNo: course.lesson_no,
        ...row
      }))
    )
    .sort(
      (a, b) =>
        b.completed_assignment_count - a.completed_assignment_count ||
        b.submission_count - a.submission_count ||
        a.lessonNo - b.lessonNo
    );

  const totalStudents = new Set(studentRows.map((row) => row.user_id)).size;
  const totalSubmissions = perCourseRows.reduce((sum, row) => sum + row.totalSubmissions, 0);
  const averageCompletion = perCourseRows.length
    ? Math.round(
        perCourseRows.reduce((sum, row) => sum + row.completionRate, 0) / perCourseRows.length
      )
    : 0;

  app.innerHTML = `
    <section class="panel" id="section-submission-summary">
      <div class="audit-summary-head">
        <div>
          <p class="eyebrow">Teacher Overview</p>
          <h3 class="section-title">总体学生作业完成概览</h3>
          <p class="section-note">教师端按课查看学生作业活跃度、提交总量与完成进度。</p>
        </div>
        <div class="audit-summary-actions">
          ${pill(`${perCourseRows.length} 门课程`, 'dark')}
          ${pill(`${totalStudents} 位学生参与`)}
          ${pill(`${totalSubmissions} 条提交`)}
          ${pill(`平均完成率 ${averageCompletion}%`, averageCompletion >= 60 ? 'neutral' : 'warning')}
        </div>
      </div>
      <div class="metric-grid">
        ${renderMetricCard('课程数', perCourseRows.length)}
        ${renderMetricCard('参与学生数', totalStudents)}
        ${renderMetricCard('提交总数', totalSubmissions)}
        ${renderMetricCard('平均完成率', `${averageCompletion}%`)}
      </div>
    </section>

    <section class="overview-grid" id="section-submission-courses">
      ${activities.map(({ course, activity }) => renderTeacherOverviewCard(course, activity)).join('')}
    </section>

    <section class="panel" id="section-submission-visual">
      <p class="eyebrow">Visualization</p>
      <h3 class="section-title">按课程完成率</h3>
      ${renderProgressRows(perCourseRows, (item) => item.completionRate, {
        label: (item) => `第 ${item.lessonNo} 课 · ${item.title}`,
        valueLabel: (item) => `${item.completionRate}%`,
        note: (item) =>
          `${item.submittedAssignments}/${item.totalAssignments} 个作业已有学生提交`,
        tone: (item) => (item.completionRate < 60 ? 'warning' : '')
      })}
    </section>

    <section id="section-submission-course-table">
      ${renderTable(
      '每课完成情况明细',
      perCourseRows,
      [
        { label: '课程', render: (row) => `第 ${escapeHtml(row.lessonNo)} 课 / ${escapeHtml(row.title)}` },
        { label: '参与学生数', render: (row) => escapeHtml(row.activeStudents) },
        { label: '作业总数', render: (row) => escapeHtml(row.totalAssignments) },
        { label: '已有提交的作业数', render: (row) => escapeHtml(row.submittedAssignments) },
        { label: '提交总数', render: (row) => escapeHtml(row.totalSubmissions) },
        { label: '完成率', render: (row) => pill(`${row.completionRate}%`, row.completionRate < 60 ? 'warning' : 'neutral') }
      ],
      '暂无课程完成情况。'
    )}
    </section>

    <section id="section-submission-student-table">
      ${renderTable(
      '学生完成情况列表',
      studentRows,
      [
        {
          label: '学生',
          render: (row) =>
            `${escapeHtml(row.user_name)}<br /><code>${escapeHtml(row.user_email)}</code>`
        },
        {
          label: '课程',
          render: (row) => `第 ${escapeHtml(row.lessonNo)} 课 / ${escapeHtml(row.courseTitle)}`
        },
        { label: '完成作业数', render: (row) => escapeHtml(row.completed_assignment_count) },
        { label: '提交数', render: (row) => escapeHtml(row.submission_count) },
        { label: '最近提交', render: (row) => escapeHtml(formatDateTime(row.latest_submission_at)) }
      ],
      '暂无学生完成情况记录。'
    )}
    </section>
  `;
}

async function renderTeacherDownloadsOverview() {
  if (state.me?.role !== 'teacher') {
    throw new Error('当前身份无权查看教师下载总览页面。');
  }

  setTitle('学生资源下载情况', '按课查看课程下载次数与学生下载行为');
  bindPageTitleLink();
  renderSectionNav([
    { id: 'section-download-summary', label: '总览指标' },
    { id: 'section-download-visual', label: '下载图表' },
    { id: 'section-download-course-table', label: '课程下载明细' },
    { id: 'section-download-student-table', label: '学生下载列表' },
    { id: 'section-download-recent-table', label: '最近下载记录' }
  ]);

  const courseList = await api.listCourses();
  const activities = await Promise.all(
    courseList.items.map(async (course) => {
      const activity = await api.getCourseTeachingActivity(course.id);
      state.courseActivityCache.set(course.id, activity);
      return { course, activity };
    })
  );

  const perCourseRows = activities.map(({ course, activity }) => {
    const totalDownloads = activity.student_overview.reduce(
      (sum, item) => sum + Number(item.download_count || 0),
      0
    );
    const downloadingStudents = activity.student_overview.filter(
      (item) => Number(item.download_count || 0) > 0
    ).length;

    return {
      courseId: course.id,
      lessonNo: course.lesson_no,
      title: course.title,
      totalDownloads,
      downloadingStudents,
      recentDownloads: activity.recent_downloads.length
    };
  });

  const studentRows = activities
    .flatMap(({ course, activity }) =>
      activity.student_overview
        .filter((row) => Number(row.download_count || 0) > 0)
        .map((row) => ({
          courseTitle: course.title,
          lessonNo: course.lesson_no,
          ...row
        }))
    )
    .sort(
      (a, b) =>
        b.download_count - a.download_count ||
        a.lessonNo - b.lessonNo ||
        String(a.user_name).localeCompare(String(b.user_name))
    );

  const recentDownloads = activities
    .flatMap(({ course, activity }) =>
      activity.recent_downloads.map((row) => ({
        courseTitle: course.title,
        lessonNo: course.lesson_no,
        ...row
      }))
    )
    .sort((a, b) => new Date(b.downloaded_at).getTime() - new Date(a.downloaded_at).getTime())
    .slice(0, 40);

  const totalDownloads = perCourseRows.reduce((sum, row) => sum + row.totalDownloads, 0);
  const activeDownloadStudents = new Set(studentRows.map((row) => row.user_id)).size;

  app.innerHTML = `
    <section class="panel" id="section-download-summary">
      <div class="audit-summary-head">
        <div>
          <p class="eyebrow">Teacher Overview</p>
          <h3 class="section-title">学生资源下载情况</h3>
          <p class="section-note">教师端按课程查看资源下载热度，并了解不同学生的下载行为。</p>
        </div>
        <div class="audit-summary-actions">
          ${pill(`${perCourseRows.length} 门课程`, 'dark')}
          ${pill(`${totalDownloads} 次下载`)}
          ${pill(`${activeDownloadStudents} 位学生有下载记录`)}
        </div>
      </div>
      <div class="metric-grid">
        ${renderMetricCard('课程数', perCourseRows.length)}
        ${renderMetricCard('下载总次数', totalDownloads)}
        ${renderMetricCard('有下载记录的学生', activeDownloadStudents)}
        ${renderMetricCard('最近下载记录', recentDownloads.length)}
      </div>
    </section>

    <section class="panel" id="section-download-visual">
      <p class="eyebrow">Visualization</p>
      <h3 class="section-title">按课程下载次数</h3>
      ${renderProgressRows(perCourseRows, (item) => item.totalDownloads, {
        label: (item) => `第 ${item.lessonNo} 课 · ${item.title}`,
        valueLabel: (item) => `${item.totalDownloads} 次`,
        note: (item) => `${item.downloadingStudents} 位学生发生过下载`,
        tone: (item) => (item.totalDownloads === 0 ? 'warning' : '')
      })}
    </section>

    <section id="section-download-course-table">
      ${renderTable(
      '每课下载情况明细',
      perCourseRows,
      [
        { label: '课程', render: (row) => `第 ${escapeHtml(row.lessonNo)} 课 / ${escapeHtml(row.title)}` },
        { label: '总下载次数', render: (row) => escapeHtml(row.totalDownloads) },
        { label: '有下载的学生数', render: (row) => escapeHtml(row.downloadingStudents) },
        { label: '最近下载样本数', render: (row) => escapeHtml(row.recentDownloads) }
      ],
      '暂无下载统计。'
    )}
    </section>

    <section id="section-download-student-table">
      ${renderTable(
      '学生下载情况列表',
      studentRows,
      [
        {
          label: '学生',
          render: (row) =>
            `${escapeHtml(row.user_name)}<br /><code>${escapeHtml(row.user_email)}</code>`
        },
        {
          label: '课程',
          render: (row) => `第 ${escapeHtml(row.lessonNo)} 课 / ${escapeHtml(row.courseTitle)}`
        },
        { label: '下载次数', render: (row) => escapeHtml(row.download_count) },
        { label: '最近下载', render: (row) => escapeHtml(formatDateTime(row.latest_download_at)) }
      ],
      '暂无学生下载记录。'
    )}
    </section>

    <section id="section-download-recent-table">
      ${renderTable(
      '最近资源下载记录',
      recentDownloads,
      [
        {
          label: '课程',
          render: (row) => `第 ${escapeHtml(row.lessonNo)} 课 / ${escapeHtml(row.courseTitle)}`
        },
        {
          label: '学生',
          render: (row) =>
            `${escapeHtml(row.user_name)}<br /><code>${escapeHtml(row.user_email)}</code>`
        },
        { label: '资源', render: (row) => escapeHtml(row.resource_name) },
        { label: '类型', render: (row) => escapeHtml(row.resource_type) },
        { label: '时间', render: (row) => escapeHtml(formatDateTime(row.downloaded_at)) }
      ],
      '暂无最近下载记录。'
    )}
    </section>
  `;
}

function getAuditFilteredRows() {
  if (!state.audit) {
    return { lessonRows: [], hiddenRows: [], downgradedRows: [], modifiedRows: [] };
  }

  const { lessonNo, visibilityReason, runtimeReason, modifiedOnly } = state.auditFilters;
  const lessonPass = (row) => lessonNo === 'all' || String(row.lesson_no) === lessonNo;
  const modifiedPass = (row) => !modifiedOnly || row.is_manually_modified;
  const commonPass = (row) => lessonPass(row) && modifiedPass(row);

  return {
    lessonRows: state.audit.lesson_breakdown.filter(lessonPass),
    hiddenRows: state.audit.hidden_resources.filter(
      (row) =>
        commonPass(row) &&
        (visibilityReason === 'all' || row.visibility_reason === visibilityReason)
    ),
    downgradedRows: state.audit.downgraded_runtime_resources.filter(
      (row) =>
        commonPass(row) &&
        (runtimeReason === 'all' || row.runtime_reason === runtimeReason)
    ),
    modifiedRows: state.audit.audit_resources.filter(
      (row) => commonPass(row) && row.is_manually_modified
    )
  };
}

async function renderAdminResourceAudit() {
  if (state.me?.role !== 'admin') {
    throw new Error('当前身份无权查看资源审计页。');
  }

  setTitle('资源审计', '141 条资源总体可见性与运行情况');
  bindPageTitleLink();
  renderSectionNav();

  if (!state.audit) {
    state.audit = await api.getAdminResourceAudit();
  }

  const { summary, lesson_breakdown, hidden_resources, downgraded_runtime_resources } =
    state.audit;
  const { lessonRows, hiddenRows, downgradedRows, modifiedRows } = getAuditFilteredRows();

  const lessonOptions = lesson_breakdown
    .map(
      (row) =>
        `<option value="${row.lesson_no}" ${
          String(row.lesson_no) === state.auditFilters.lessonNo ? 'selected' : ''
        }>第 ${row.lesson_no} 课</option>`
    )
    .join('');

  const visibilityOptions = [
    ...new Map(
      hidden_resources.map((row) => [
        row.visibility_reason,
        row.visibility_reason_label || row.visibility_reason
      ])
    ).entries()
  ]
    .map(
      ([reason, label]) =>
        `<option value="${reason}" ${
          reason === state.auditFilters.visibilityReason ? 'selected' : ''
        }>${escapeHtml(label)}</option>`
    )
    .join('');

  const runtimeOptions = [
    ...new Map(
      downgraded_runtime_resources.map((row) => [
        row.runtime_reason,
        row.runtime_reason_label || row.runtime_reason
      ])
    ).entries()
  ]
    .map(
      ([reason, label]) =>
        `<option value="${reason}" ${
          reason === state.auditFilters.runtimeReason ? 'selected' : ''
        }>${escapeHtml(label)}</option>`
    )
    .join('');

  app.innerHTML = `
    <section class="panel">
      <div class="audit-summary-head">
        <div>
          <p class="eyebrow">Audit Summary</p>
          <h3 class="section-title">资源审计总览</h3>
          <p class="section-note">这里用于查看全局资源开放情况。教师控制课程内资源可见性，请进入具体课程详情页操作。</p>
        </div>
        <div class="audit-summary-actions">
          ${pill(`${summary.total_resources} 条资源`, 'dark')}
          ${pill(`${summary.visible_resources} 条可见`)}
          ${pill(`${summary.hidden_resources} 条隐藏`, summary.hidden_resources ? 'warning' : 'neutral')}
          ${pill(`${summary.modified_resource_count} 条人工修改`, summary.modified_resource_count ? 'warning' : 'neutral')}
        </div>
      </div>
      <div class="metric-grid">
        ${renderMetricCard('资源总数', summary.total_resources)}
        ${renderMetricCard('前台可见', summary.visible_resources)}
        ${renderMetricCard('前台隐藏', summary.hidden_resources)}
        ${renderMetricCard('HTML 元数据资源', summary.runtime_html_metadata_count)}
        ${renderMetricCard('允许运行', summary.effective_runtime_enabled_count)}
        ${renderMetricCard('人工修改', summary.modified_resource_count)}
      </div>
    </section>

    <section class="panel">
      <p class="eyebrow">Filter</p>
      <h3 class="section-title">筛选</h3>
      <div class="filter-grid">
        <label>
          按课筛选
          <select id="auditLessonFilter">
            <option value="all">全部课程</option>
            ${lessonOptions}
          </select>
        </label>
        <label>
          隐藏原因
          <select id="auditVisibilityReasonFilter">
            <option value="all">全部隐藏原因</option>
            ${visibilityOptions}
          </select>
        </label>
        <label>
          降级原因
          <select id="auditRuntimeReasonFilter">
            <option value="all">全部降级原因</option>
            ${runtimeOptions}
          </select>
        </label>
        <label class="filter-check">
          <span>只看已人工修改资源</span>
          <input type="checkbox" id="auditModifiedOnly" ${state.auditFilters.modifiedOnly ? 'checked' : ''} />
        </label>
      </div>
    </section>

    ${renderTable(
      '按课统计',
      lessonRows,
      [
        { label: '课次', render: (row) => `第 ${escapeHtml(row.lesson_no)} 课` },
        { label: '课程', render: (row) => escapeHtml(row.course_title) },
        { label: '资源总数', render: (row) => escapeHtml(row.total_resources) },
        { label: '前台可见', render: (row) => escapeHtml(row.visible_resources) },
        { label: '前台隐藏', render: (row) => escapeHtml(row.hidden_resources) },
        { label: '在线执行', render: (row) => escapeHtml(row.effective_runtime_enabled) }
      ],
      '暂无按课统计。'
    )}

    ${renderTable(
      '已人工修改资源清单',
      modifiedRows,
      [
        { label: '课次', render: (row) => `第 ${escapeHtml(row.lesson_no)} 课` },
        { label: '课程', render: (row) => escapeHtml(row.course_title) },
        {
          label: '资源',
          render: (row) =>
            `<button class="link-button" type="button" data-open-audit-resource="${row.id}">${escapeHtml(row.name)}</button>`
        },
        { label: '类型', render: (row) => escapeHtml(row.resource_type) },
        {
          label: '状态原因',
          render: (row) => escapeHtml(reasonLabel(row.visibility_reason_label, row.visibility_reason))
        },
        {
          label: '课程页',
          render: (row) => `<a class="link-button" href="#/courses/${row.course_id}">进入课程</a>`
        }
      ],
      '暂无人工修改资源。'
    )}

    ${renderTable(
      '隐藏资源清单',
      hiddenRows,
      [
        { label: '课次', render: (row) => `第 ${escapeHtml(row.lesson_no)} 课` },
        {
          label: '资源',
          render: (row) =>
            `<button class="link-button" type="button" data-open-audit-resource="${row.id}">${escapeHtml(row.name)}</button>`
        },
        { label: '类型', render: (row) => escapeHtml(row.resource_type) },
        {
          label: '隐藏原因',
          render: (row) => escapeHtml(reasonLabel(row.visibility_reason_label, row.visibility_reason))
        },
        {
          label: '课程页',
          render: (row) => `<a class="link-button" href="#/courses/${row.course_id}">进入课程</a>`
        }
      ],
      '当前筛选条件下没有隐藏资源。'
    )}

    ${renderTable(
      '运行降级清单',
      downgradedRows,
      [
        { label: '课次', render: (row) => `第 ${escapeHtml(row.lesson_no)} 课` },
        {
          label: '资源',
          render: (row) =>
            `<button class="link-button" type="button" data-open-audit-resource="${row.id}">${escapeHtml(row.name)}</button>`
        },
        {
          label: '降级原因',
          render: (row) => escapeHtml(reasonLabel(row.runtime_reason_label, row.runtime_reason))
        },
        {
          label: '说明',
          render: (row) =>
            escapeHtml((row.runtime_notes_json || []).join(' / ') || '无')
        },
        {
          label: '课程页',
          render: (row) => `<a class="link-button" href="#/courses/${row.course_id}">进入课程</a>`
        }
      ],
      '当前筛选条件下没有运行降级资源。'
    )}

    ${renderAuditDrawer()}
  `;

  document.querySelector('#auditLessonFilter')?.addEventListener('change', async (event) => {
    state.auditFilters.lessonNo = event.target.value;
    await renderAdminResourceAudit();
  });

  document
    .querySelector('#auditVisibilityReasonFilter')
    ?.addEventListener('change', async (event) => {
      state.auditFilters.visibilityReason = event.target.value;
      await renderAdminResourceAudit();
    });

  document
    .querySelector('#auditRuntimeReasonFilter')
    ?.addEventListener('change', async (event) => {
      state.auditFilters.runtimeReason = event.target.value;
      await renderAdminResourceAudit();
    });

  document.querySelector('#auditModifiedOnly')?.addEventListener('change', async (event) => {
    state.auditFilters.modifiedOnly = event.target.checked;
    await renderAdminResourceAudit();
  });

  document.querySelectorAll('[data-open-audit-resource]').forEach((button) => {
    button.addEventListener('click', async () => {
      state.auditDrawerResource = await api.getAdminResourceAuditDetail(
        button.getAttribute('data-open-audit-resource')
      );
      await renderAdminResourceAudit();
    });
  });

  document.querySelector('#closeAuditDrawer')?.addEventListener('click', async () => {
    state.auditDrawerResource = null;
    await renderAdminResourceAudit();
  });

  document.querySelector('#saveAuditOverrideButton')?.addEventListener('click', async () => {
    const visibilityOverride = document.querySelector('#auditVisibilityOverride')?.value;
    const runtimeOverride = document.querySelector('#auditRuntimeOverride')?.value;

    if (!state.auditDrawerResource) return;

    setStatus('正在保存资源覆盖设置...', false, true);
    await api.patchAdminResourceAudit(state.auditDrawerResource.id, {
      admin_visibility_override: visibilityOverride,
      admin_runtime_override: runtimeOverride
    });
    state.audit = null;
    state.auditDrawerResource = await api.getAdminResourceAuditDetail(state.auditDrawerResource.id);
    setStatus('资源覆盖设置已保存。');
    await renderAdminResourceAudit();
  });

  document.querySelector('#openAuditResourcePreview')?.addEventListener('click', () => {
    if (state.auditDrawerResource) {
      window.location.hash = `#/resources/${state.auditDrawerResource.id}`;
    }
  });
}

async function refreshSession() {
  state.me = await api.getMe();
  roleSelect.value = api.getRole();
  renderNavigation();

  sessionSummary.innerHTML = `
    <strong>${escapeHtml(state.me.name || '未登录')}</strong>
    <span>${escapeHtml(state.me.role || 'guest')}</span>
  `;
}

async function renderRoute() {
  try {
    setStatus('加载中...', false, true);
    await refreshSession();
    renderBackButtonState();

    const hash = window.location.hash || '#/';
    const courseMatch = hash.match(/^#\/courses\/([^/]+)$/);
    const resourceMatch = hash.match(/^#\/resources\/([^/]+)$/);

    if (courseMatch) {
      await renderCourseDetail(courseMatch[1]);
      setStatus('');
      return;
    }

    if (resourceMatch) {
      await renderResourceDetail(resourceMatch[1]);
      setStatus('');
      return;
    }

    if (hash === '#/me/submissions') {
      await renderMySubmissions();
      setStatus('');
      return;
    }

    if (hash === '#/me/downloads') {
      await renderMyDownloads();
      setStatus('');
      return;
    }

    if (hash === '#/teacher/submissions-overview') {
      await renderTeacherSubmissionsOverview();
      setStatus('');
      return;
    }

    if (hash === '#/teacher/downloads-overview') {
      await renderTeacherDownloadsOverview();
      setStatus('');
      return;
    }

    if (hash === '#/admin/resource-audit') {
      await renderAdminResourceAudit();
      setStatus('');
      return;
    }

    await renderCourseList();
    setStatus('');
  } catch (error) {
    app.innerHTML = `<div class="empty-state">页面加载失败：${escapeHtml(error.message)}</div>`;
    setStatus(error.message, true);
  } finally {
    bindSectionNav();
    updateScrollTopButton();
    updateStickyToolbarState();
  }
}

applyRoleButton.addEventListener('click', async () => {
  api.setRole(roleSelect.value);
  state.audit = null;
  state.auditDrawerResource = null;
  state.courseVisibilityDraft = new Map();
  state.courseActivityCache = new Map();
  window.location.hash = '#/';
  await renderRoute();
});

searchButton.addEventListener('click', async () => {
  window.location.hash = '#/';
  await renderCourseList();
});

keywordInput.addEventListener('keydown', async (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    window.location.hash = '#/';
    await renderCourseList();
  }
});

backButton.addEventListener('click', () => {
  if (window.history.length > 1) {
    window.history.back();
    return;
  }
  window.location.hash = '#/';
});

scrollTopButton.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

window.addEventListener('hashchange', renderRoute);
window.addEventListener('scroll', updateScrollTopButton, { passive: true });
window.addEventListener('scroll', updateStickyToolbarState, { passive: true });

api.setRole(api.getRole());
updateScrollTopButton();
updateStickyToolbarState();
renderRoute();

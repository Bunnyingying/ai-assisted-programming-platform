# AI 编程课程资源学习平台
# 前端页面清单 + 后端接口表 + 数据表结构

## 0. 文档说明

- 来源文档：[Prd.md](D:/ai-assisted-programming/Prd.md)
- 目标：把 PRD 拆成可直接进入设计和开发排期的实现清单
- 拆解范围：
  - 前端页面清单
  - 后端接口表
  - 数据表结构
- 当前版本聚焦 `V1 MVP`

---

## 1. 前端页面清单

## 1.1 页面总览

| 页面名称 | 路由建议 | 用户角色 | MVP | 主要目标 |
| --- | --- | --- | --- | --- |
| 登录页 | `/login` | 教师/学生/管理员 | 是 | 完成账号登录 |
| 首页 | `/` | 教师/学生 | 是 | 展示课程总览与平台入口 |
| 课程列表页 | `/courses` | 教师/学生 | 是 | 浏览和筛选 11 课课程 |
| 课程详情页 | `/courses/:courseId` | 教师/学生 | 是 | 查看单课介绍、资源目录、作业入口 |
| 资源预览页 | `/resources/:resourceId` | 教师/学生 | 是 | 预览资源、运行静态 HTML、下载 |
| 我的作业页 | `/me/submissions` | 学生 | 是 | 查看个人作业提交记录 |
| 我的下载页 | `/me/downloads` | 教师/学生 | 是 | 查看下载记录 |
| 个人中心页 | `/me/profile` | 教师/学生 | 是 | 查看基本资料 |
| 后台登录页 | `/admin/login` | 管理员 | 是 | 后台登录 |
| 后台首页 | `/admin` | 管理员 | 是 | 后台总览 |
| 后台课程管理页 | `/admin/courses` | 管理员 | 是 | 维护课程信息 |
| 后台课程编辑页 | `/admin/courses/:courseId/edit` | 管理员 | 是 | 编辑课程内容和排序 |
| 后台资源管理页 | `/admin/resources` | 管理员 | 是 | 维护资源元数据和上传文件 |
| 后台资源编辑页 | `/admin/resources/:resourceId/edit` | 管理员 | 是 | 编辑资源信息、运行说明、可执行标记 |
| 后台作业管理页 | `/admin/assignments` | 管理员 | 是 | 查看和配置作业 |
| 后台提交记录页 | `/admin/submissions` | 管理员/教师 | 是 | 查看学生作业提交 |

---

## 1.2 页面级详细清单

### 1.2.1 登录页

**页面目标**

- 支持教师、学生、管理员登录

**核心模块**

- Logo / 产品标题
- 邮箱输入框
- 密码输入框
- 登录按钮
- 错误提示

**关键交互**

- 提交登录表单
- 登录成功后按角色跳转
  - 普通用户 -> 首页
  - 管理员 -> 后台首页

**依赖接口**

- `POST /api/auth/login`

---

### 1.2.2 首页

**页面目标**

- 展示平台定位、课程体系、能力递进、核心入口

**核心模块**

- Hero 区
- 11 课课程总览
- 能力递进图
- 技术专题入口
- 搜索框
- 推荐课程卡片

**关键交互**

- 点击进入课程列表
- 搜索课程/技术关键词
- 点击课程卡片跳转详情

**依赖接口**

- `GET /api/courses`
- `GET /api/tags`（可选）

---

### 1.2.3 课程列表页

**页面目标**

- 高效筛选并浏览全部课程

**核心模块**

- 搜索框
- 课次筛选
- 技术栈筛选
- 资源类型筛选
- 课程卡片网格
- 分页

**关键交互**

- 输入关键词搜索
- 按标签筛选
- 点击课程卡片进入课程详情页

**依赖接口**

- `GET /api/courses`

---

### 1.2.4 课程详情页

**页面目标**

- 让教师和学生在一个页面内理解单课目标、资源、依赖、作业

**核心模块**

- 课程标题区
- 课程简介
- 学习目标
- 核心技术标签
- 课时信息
- 资源目录分组
- 运行条件说明
- 作业提交区
- 下载整课按钮

**关键交互**

- 点击资源进入资源预览页
- 点击整课下载
- 学生直接提交作业

**依赖接口**

- `GET /api/courses/:courseId`
- `POST /api/courses/:courseId/download-all`（可选，或跳资源打包接口）
- `POST /api/assignments/:assignmentId/submissions`

---

### 1.2.5 资源预览页

**页面目标**

- 针对不同资源类型给出适合的展示方式
- 对纯静态 HTML 提供在线执行

**核心模块**

- 资源标题和类型标签
- 文件元信息
- 预览区域
- HTML 在线运行容器
- 运行说明
- 依赖说明
- 下载按钮

**按资源类型的前端渲染策略**

| 资源类型 | 前端展示策略 | 是否可在线执行 |
| --- | --- | --- |
| `pptx/docx/pdf` | 摘要 + 封面 + 下载 | 否 |
| `html` | 在线执行容器 + 说明 + 下载 | 是，仅纯静态 HTML |
| `mp4` | 视频播放器 | 否 |
| `png/jpg` | 图片查看器 | 否 |
| `txt/py/db/xlsx` | 信息卡片 + 下载 | 否 |

**关键交互**

- 点击运行 HTML
- 查看运行说明
- 下载资源

**依赖接口**

- `GET /api/resources/:resourceId`
- `POST /api/resources/:resourceId/download`

---

### 1.2.6 我的作业页

**页面目标**

- 让学生查看自己的作业提交历史

**核心模块**

- 提交记录列表
- 提交状态标签
- 课程信息
- 提交时间
- 提交内容摘要

**关键交互**

- 筛选某课提交记录
- 查看单条提交详情

**依赖接口**

- `GET /api/me/submissions`

---

### 1.2.7 我的下载页

**页面目标**

- 查看已下载资源记录

**核心模块**

- 下载记录列表
- 资源名称
- 课次信息
- 下载时间

**依赖接口**

- `GET /api/me/downloads`

---

### 1.2.8 后台首页

**页面目标**

- 提供后台总览入口

**核心模块**

- 课程总数
- 资源总数
- 下载总数
- 作业提交总数
- 最近提交记录

**依赖接口**

- `GET /api/admin/dashboard`

---

### 1.2.9 后台课程管理页

**页面目标**

- 维护课程基本信息

**核心模块**

- 课程列表
- 搜索/筛选
- 新建课程按钮
- 编辑入口
- 发布状态切换

**依赖接口**

- `GET /api/admin/courses`
- `POST /api/admin/courses`
- `PATCH /api/admin/courses/:courseId`

---

### 1.2.10 后台资源管理页

**页面目标**

- 维护资源元数据和文件

**核心模块**

- 资源列表
- 课次筛选
- 类型筛选
- 上传资源
- 编辑资源
- 标记是否可运行 HTML

**依赖接口**

- `GET /api/admin/resources`
- `POST /api/admin/resources`
- `PATCH /api/admin/resources/:resourceId`

---

### 1.2.11 后台作业管理页

**页面目标**

- 配置作业并查看提交记录

**核心模块**

- 作业列表
- 作业状态
- 所属课次
- 提交数量
- 查看提交详情

**依赖接口**

- `GET /api/admin/assignments`
- `POST /api/admin/assignments`
- `PATCH /api/admin/assignments/:assignmentId`
- `GET /api/admin/submissions`

---

## 1.3 页面间跳转关系

```text
登录页 -> 首页
首页 -> 课程列表页
首页 -> 课程详情页
课程列表页 -> 课程详情页
课程详情页 -> 资源预览页
课程详情页 -> 作业提交
资源预览页 -> 下载
学生个人中心 -> 我的作业 / 我的下载
后台首页 -> 课程管理 / 资源管理 / 作业管理 / 提交记录
```

---

## 2. 后端接口表

## 2.1 设计原则

- 接口前缀统一为 `/api`
- 后台接口统一使用 `/api/admin/*`
- 普通用户接口默认要求登录
- 下载接口需要记录日志
- 作业提交接口需要校验用户身份、提交方式、必填字段

---

## 2.2 鉴权与用户接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/auth/login` | `POST` | 用户登录 | `email`, `password` | `token`, `user` |
| `/api/auth/logout` | `POST` | 用户退出登录 | 无 | 成功状态 |
| `/api/me` | `GET` | 获取当前用户信息 | 无 | 当前用户资料 |
| `/api/me/downloads` | `GET` | 获取当前用户下载记录 | `page`, `page_size` | 下载记录列表 |
| `/api/me/submissions` | `GET` | 获取当前学生作业提交记录 | `course_id?`, `page?` | 提交记录列表 |

---

## 2.3 课程接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/courses` | `GET` | 获取课程列表 | `keyword`, `tag`, `resource_type`, `page`, `page_size` | 课程列表 |
| `/api/courses/:courseId` | `GET` | 获取课程详情 | 路径参数 `courseId` | 课程详情 + 资源列表 + 作业列表 |
| `/api/courses/:courseId/download-all` | `POST` | 下载整课资源包 | 路径参数 `courseId` | 打包下载地址 |

---

## 2.4 资源接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/resources/:resourceId` | `GET` | 获取资源详情 | 路径参数 `resourceId` | 资源详情、依赖说明、是否可运行 |
| `/api/resources/:resourceId/download` | `POST` | 下载单个资源 | 路径参数 `resourceId` | 下载地址 |
| `/api/resources/:resourceId/runtime` | `GET` | 获取 HTML 运行时元数据 | 路径参数 `resourceId` | 沙箱地址、可运行标志、说明 |

---

## 2.5 作业接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/assignments/:assignmentId/submissions` | `POST` | 提交作业 | `submission_type`, `text_content?`, `file?`, `link_url?` | 提交结果 |
| `/api/assignments/:assignmentId` | `GET` | 获取作业详情 | 路径参数 `assignmentId` | 作业详情 |

---

## 2.6 后台接口

### 2.6.1 后台总览

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/admin/dashboard` | `GET` | 后台首页统计 | 无 | 课程数、资源数、下载数、提交数 |

### 2.6.2 后台课程接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/admin/courses` | `GET` | 获取后台课程列表 | `keyword`, `status`, `page` | 课程列表 |
| `/api/admin/courses` | `POST` | 新建课程 | 课程表单数据 | 新建结果 |
| `/api/admin/courses/:courseId` | `PATCH` | 更新课程 | 路径参数 + 更新字段 | 更新结果 |

### 2.6.3 后台资源接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/admin/resources` | `GET` | 获取后台资源列表 | `course_id`, `resource_type`, `keyword`, `page` | 资源列表 |
| `/api/admin/resources` | `POST` | 上传新资源 | 表单数据 + 文件 | 新建结果 |
| `/api/admin/resources/:resourceId` | `PATCH` | 更新资源元数据 | 路径参数 + 更新字段 | 更新结果 |

### 2.6.4 后台作业接口

| 接口 | 方法 | 说明 | 请求参数 | 返回 |
| --- | --- | --- | --- | --- |
| `/api/admin/assignments` | `GET` | 获取作业列表 | `course_id`, `status`, `page` | 作业列表 |
| `/api/admin/assignments` | `POST` | 新建作业 | 作业表单数据 | 新建结果 |
| `/api/admin/assignments/:assignmentId` | `PATCH` | 更新作业 | 路径参数 + 更新字段 | 更新结果 |
| `/api/admin/submissions` | `GET` | 获取提交记录 | `course_id`, `assignment_id`, `user_id`, `page` | 提交记录列表 |

---

## 2.7 关键接口详情

### 2.7.1 `POST /api/auth/login`

请求示例：

```json
{
  "email": "teacher@example.com",
  "password": "string"
}
```

响应示例：

```json
{
  "token": "jwt_or_session_token",
  "user": {
    "id": "usr_xxx",
    "role": "teacher",
    "name": "张老师"
  }
}
```

### 2.7.2 `GET /api/courses/:courseId`

响应核心结构建议：

```json
{
  "course": {},
  "resources": [],
  "assignments": []
}
```

### 2.7.3 `GET /api/resources/:resourceId`

响应核心结构建议：

```json
{
  "resource": {
    "id": "res_xxx",
    "resource_type": "html",
    "is_runnable_html": true
  },
  "runtime": {
    "enabled": true,
    "sandbox_url": "/runtime/res_xxx/index.html"
  }
}
```

### 2.7.4 `POST /api/assignments/:assignmentId/submissions`

文本提交通用示例：

```json
{
  "submission_type": "text",
  "text_content": "这是我的作业说明"
}
```

链接提交通用示例：

```json
{
  "submission_type": "link",
  "link_url": "https://example.com/my-homework"
}
```

响应结构：

```json
{
  "success": true,
  "submission_id": "sub_xxx"
}
```

---

## 2.8 接口状态码建议

| 状态码 | 场景 |
| --- | --- |
| `200` | 获取成功 |
| `201` | 创建成功 |
| `400` | 参数错误 |
| `401` | 未登录或 token 失效 |
| `403` | 无权限 |
| `404` | 课程/资源/作业不存在 |
| `413` | 上传文件过大 |
| `422` | 作业提交字段不完整 |
| `500` | 服务端异常 |

---

## 3. 数据表结构

## 3.1 表清单

| 表名 | 用途 | MVP |
| --- | --- | --- |
| `users` | 用户信息 | 是 |
| `courses` | 课程信息 | 是 |
| `resources` | 资源信息 | 是 |
| `assignments` | 作业信息 | 是 |
| `submissions` | 学生作业提交 | 是 |
| `download_logs` | 下载日志 | 是 |

---

## 3.2 数据库表设计

### 3.2.1 `users`

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | 用户 ID |
| `role` | `varchar(20)` | not null | `teacher/student/admin` |
| `name` | `varchar(100)` | not null | 用户姓名 |
| `email` | `varchar(150)` | unique, not null | 登录邮箱 |
| `password_hash` | `varchar(255)` | not null | 密码哈希 |
| `status` | `varchar(20)` | default `active` | 账号状态 |
| `created_at` | `timestamp` | not null | 创建时间 |
| `updated_at` | `timestamp` | not null | 更新时间 |

建议索引：

- `idx_users_email`
- `idx_users_role`

---

### 3.2.2 `courses`

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | 课程 ID |
| `lesson_no` | `int` | not null | 第几课 |
| `title` | `varchar(200)` | not null | 短标题 |
| `full_title` | `varchar(255)` | not null | 完整标题 |
| `summary` | `text` | nullable | 课程摘要 |
| `grade_level` | `varchar(50)` | not null | 适用年级 |
| `duration_minutes` | `int` | nullable | 课时长度 |
| `tags_json` | `jsonb` | not null | 标签数组 |
| `tech_stack_json` | `jsonb` | not null | 技术栈数组 |
| `learning_goals_json` | `jsonb` | nullable | 学习目标数组 |
| `prerequisites_json` | `jsonb` | nullable | 前置要求数组 |
| `cover_image_url` | `text` | nullable | 封面图 |
| `status` | `varchar(20)` | default `draft` | `draft/published` |
| `sort_order` | `int` | default `0` | 排序 |
| `created_at` | `timestamp` | not null | 创建时间 |
| `updated_at` | `timestamp` | not null | 更新时间 |

建议索引：

- `idx_courses_lesson_no`
- `idx_courses_status`
- `idx_courses_sort_order`

---

### 3.2.3 `resources`

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | 资源 ID |
| `course_id` | `uuid` | FK -> courses.id | 所属课程 |
| `name` | `varchar(255)` | not null | 文件名/资源名 |
| `resource_type` | `varchar(30)` | not null | `pptx/docx/html/pdf/mp4/png/txt/py/db/xlsx/zip` |
| `category` | `varchar(50)` | not null | 资源分类 |
| `summary` | `text` | nullable | 摘要 |
| `file_url` | `text` | not null | 原文件地址 |
| `preview_url` | `text` | nullable | 预览地址 |
| `thumbnail_url` | `text` | nullable | 缩略图地址 |
| `file_size` | `bigint` | nullable | 文件大小 |
| `is_runnable_html` | `boolean` | default `false` | 是否可在线运行 |
| `requires_runtime` | `boolean` | default `false` | 是否存在运行依赖 |
| `runtime_notes_json` | `jsonb` | nullable | 运行说明数组 |
| `is_downloadable` | `boolean` | default `true` | 是否可下载 |
| `sort_order` | `int` | default `0` | 排序 |
| `created_at` | `timestamp` | not null | 创建时间 |
| `updated_at` | `timestamp` | not null | 更新时间 |

建议索引：

- `idx_resources_course_id`
- `idx_resources_resource_type`
- `idx_resources_category`
- `idx_resources_is_runnable_html`

---

### 3.2.4 `assignments`

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | 作业 ID |
| `course_id` | `uuid` | FK -> courses.id | 所属课程 |
| `title` | `varchar(255)` | not null | 作业标题 |
| `description` | `text` | nullable | 作业说明 |
| `submission_types_json` | `jsonb` | not null | 允许提交方式数组 |
| `is_active` | `boolean` | default `true` | 是否启用 |
| `due_at` | `timestamp` | nullable | 截止时间 |
| `sort_order` | `int` | default `0` | 排序 |
| `created_at` | `timestamp` | not null | 创建时间 |
| `updated_at` | `timestamp` | not null | 更新时间 |

建议索引：

- `idx_assignments_course_id`
- `idx_assignments_is_active`

---

### 3.2.5 `submissions`

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | 提交 ID |
| `assignment_id` | `uuid` | FK -> assignments.id | 作业 ID |
| `course_id` | `uuid` | FK -> courses.id | 冗余存储课次，便于筛选 |
| `user_id` | `uuid` | FK -> users.id | 提交学生 |
| `submission_type` | `varchar(20)` | not null | `text/file/link` |
| `text_content` | `text` | nullable | 文本内容 |
| `file_url` | `text` | nullable | 文件地址 |
| `link_url` | `text` | nullable | 链接地址 |
| `status` | `varchar(20)` | default `submitted` | `submitted/reviewed` |
| `review_comment` | `text` | nullable | 教师评语 |
| `submitted_at` | `timestamp` | not null | 提交时间 |
| `updated_at` | `timestamp` | not null | 更新时间 |

建议索引：

- `idx_submissions_assignment_id`
- `idx_submissions_course_id`
- `idx_submissions_user_id`
- `idx_submissions_status`
- `idx_submissions_submitted_at`

约束建议：

- `submission_type = 'text'` 时，`text_content` 必填
- `submission_type = 'file'` 时，`file_url` 必填
- `submission_type = 'link'` 时，`link_url` 必填

---

### 3.2.6 `download_logs`

| 字段名 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| `id` | `uuid` | PK | 下载日志 ID |
| `user_id` | `uuid` | FK -> users.id | 下载用户 |
| `resource_id` | `uuid` | FK -> resources.id | 下载资源 |
| `course_id` | `uuid` | FK -> courses.id | 所属课程 |
| `downloaded_at` | `timestamp` | not null | 下载时间 |

建议索引：

- `idx_download_logs_user_id`
- `idx_download_logs_resource_id`
- `idx_download_logs_course_id`
- `idx_download_logs_downloaded_at`

---

## 3.3 表关系

```text
users 1 --- n submissions
users 1 --- n download_logs

courses 1 --- n resources
courses 1 --- n assignments
courses 1 --- n submissions
courses 1 --- n download_logs

assignments 1 --- n submissions
resources 1 --- n download_logs
```

---

## 3.4 枚举值建议

### 用户角色

- `teacher`
- `student`
- `admin`

### 课程状态

- `draft`
- `published`

### 资源类型

- `pptx`
- `docx`
- `html`
- `pdf`
- `mp4`
- `png`
- `txt`
- `py`
- `db`
- `xlsx`
- `zip`

### 作业提交方式

- `text`
- `file`
- `link`

### 作业提交状态

- `submitted`
- `reviewed`

---

## 3.5 建表优先级

### P0

- `users`
- `courses`
- `resources`
- `assignments`
- `submissions`
- `download_logs`

### P1

- `tags`
- `course_tag_relations`
- `resource_preview_cache`

P1 不属于当前 MVP 必做。

---

## 4. 推荐开发顺序

### 第一批

- `users`
- `courses`
- `resources`
- 登录页
- 首页
- 课程列表页
- 课程详情页

### 第二批

- 资源预览页
- HTML 在线执行容器
- 下载日志

### 第三批

- `assignments`
- `submissions`
- 学生作业提交
- 我的作业页
- 后台提交记录页

### 第四批

- 后台课程管理
- 后台资源管理
- 后台作业管理

---

## 5. 交付建议

这个拆解文档已经足够支持下一步三种工作流：

1. UI 设计师根据页面清单出高保真稿
2. 后端工程师按接口表和数据表建模
3. 前端工程师按页面和模块顺序开始搭页面骨架

如果继续推进，下一步最合适的是再生成一份：

- `页面级交互原型说明`
- 或 `数据库 SQL 草案`
- 或 `前后端开发任务拆分表`


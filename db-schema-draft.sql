-- AI 编程课程资源学习平台
-- PostgreSQL 数据库 SQL 草案
-- Version: MVP Draft v1
--
-- 说明：
-- 1. 本草案基于 Prd.md 与 PRD-Implementation-Breakdown.md
-- 2. 目标数据库：PostgreSQL 14+
-- 3. 当前范围覆盖 MVP 核心表：
--    users / courses / resources / assignments / submissions / download_logs
-- 4. 采用 uuid + jsonb + check constraint 方案
-- 5. 纯静态 HTML 在线执行只在业务层控制，本 SQL 仅负责结构与约束

BEGIN;

-- ------------------------------------------------------------
-- 0. Extensions
-- ------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ------------------------------------------------------------
-- 1. Utility function
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------
-- 2. users
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role VARCHAR(20) NOT NULL,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_users_role
    CHECK (role IN ('teacher', 'student', 'admin')),
  CONSTRAINT chk_users_status
    CHECK (status IN ('active', 'disabled'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- 3. courses
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_no INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  full_title VARCHAR(255) NOT NULL,
  summary TEXT,
  grade_level VARCHAR(50) NOT NULL,
  duration_minutes INT,
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  tech_stack_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  learning_goals_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  prerequisites_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  cover_image_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_courses_lesson_no
    CHECK (lesson_no > 0),
  CONSTRAINT chk_courses_duration_minutes
    CHECK (duration_minutes IS NULL OR duration_minutes > 0),
  CONSTRAINT chk_courses_status
    CHECK (status IN ('draft', 'published')),
  CONSTRAINT chk_courses_tags_json_is_array
    CHECK (jsonb_typeof(tags_json) = 'array'),
  CONSTRAINT chk_courses_tech_stack_json_is_array
    CHECK (jsonb_typeof(tech_stack_json) = 'array'),
  CONSTRAINT chk_courses_learning_goals_json_is_array
    CHECK (jsonb_typeof(learning_goals_json) = 'array'),
  CONSTRAINT chk_courses_prerequisites_json_is_array
    CHECK (jsonb_typeof(prerequisites_json) = 'array')
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_courses_lesson_no ON courses(lesson_no);
CREATE INDEX IF NOT EXISTS idx_courses_status ON courses(status);
CREATE INDEX IF NOT EXISTS idx_courses_sort_order ON courses(sort_order);
CREATE INDEX IF NOT EXISTS idx_courses_grade_level ON courses(grade_level);

DROP TRIGGER IF EXISTS trg_courses_updated_at ON courses;
CREATE TRIGGER trg_courses_updated_at
BEFORE UPDATE ON courses
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- 4. resources
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  resource_type VARCHAR(30) NOT NULL,
  category VARCHAR(50) NOT NULL,
  summary TEXT,
  file_url TEXT NOT NULL,
  preview_url TEXT,
  thumbnail_url TEXT,
  file_size BIGINT,
  is_runnable_html BOOLEAN NOT NULL DEFAULT FALSE,
  requires_runtime BOOLEAN NOT NULL DEFAULT FALSE,
  runtime_notes_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_downloadable BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_resources_resource_type
    CHECK (
      resource_type IN (
        'pptx', 'docx', 'html', 'pdf', 'mp4',
        'png', 'jpg', 'txt', 'py', 'db', 'xlsx', 'zip'
      )
    ),
  CONSTRAINT chk_resources_file_size
    CHECK (file_size IS NULL OR file_size >= 0),
  CONSTRAINT chk_resources_runtime_notes_json_is_array
    CHECK (jsonb_typeof(runtime_notes_json) = 'array'),
  CONSTRAINT chk_resources_html_runtime
    CHECK (
      is_runnable_html = FALSE
      OR resource_type = 'html'
    )
);

CREATE INDEX IF NOT EXISTS idx_resources_course_id ON resources(course_id);
CREATE INDEX IF NOT EXISTS idx_resources_resource_type ON resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_resources_category ON resources(category);
CREATE INDEX IF NOT EXISTS idx_resources_is_runnable_html ON resources(is_runnable_html);
CREATE INDEX IF NOT EXISTS idx_resources_sort_order ON resources(sort_order);

DROP TRIGGER IF EXISTS trg_resources_updated_at ON resources;
CREATE TRIGGER trg_resources_updated_at
BEFORE UPDATE ON resources
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- 5. assignments
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  submission_types_json JSONB NOT NULL DEFAULT '["text","file","link"]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  due_at TIMESTAMPTZ,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_assignments_submission_types_json_is_array
    CHECK (jsonb_typeof(submission_types_json) = 'array')
);

CREATE INDEX IF NOT EXISTS idx_assignments_course_id ON assignments(course_id);
CREATE INDEX IF NOT EXISTS idx_assignments_is_active ON assignments(is_active);
CREATE INDEX IF NOT EXISTS idx_assignments_sort_order ON assignments(sort_order);
CREATE INDEX IF NOT EXISTS idx_assignments_due_at ON assignments(due_at);

DROP TRIGGER IF EXISTS trg_assignments_updated_at ON assignments;
CREATE TRIGGER trg_assignments_updated_at
BEFORE UPDATE ON assignments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- 6. submissions
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  submission_type VARCHAR(20) NOT NULL,
  text_content TEXT,
  file_url TEXT,
  link_url TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'submitted',
  review_comment TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_submissions_submission_type
    CHECK (submission_type IN ('text', 'file', 'link')),
  CONSTRAINT chk_submissions_status
    CHECK (status IN ('submitted', 'reviewed')),
  CONSTRAINT chk_submissions_payload_by_type
    CHECK (
      (submission_type = 'text' AND text_content IS NOT NULL AND btrim(text_content) <> '' AND file_url IS NULL AND link_url IS NULL)
      OR
      (submission_type = 'file' AND file_url IS NOT NULL AND btrim(file_url) <> '' AND text_content IS NULL AND link_url IS NULL)
      OR
      (submission_type = 'link' AND link_url IS NOT NULL AND btrim(link_url) <> '' AND text_content IS NULL AND file_url IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_course_id ON submissions(course_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_submitted_at ON submissions(submitted_at DESC);

DROP TRIGGER IF EXISTS trg_submissions_updated_at ON submissions;
CREATE TRIGGER trg_submissions_updated_at
BEFORE UPDATE ON submissions
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- 7. download_logs
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS download_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_download_logs_user_id ON download_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_download_logs_resource_id ON download_logs(resource_id);
CREATE INDEX IF NOT EXISTS idx_download_logs_course_id ON download_logs(course_id);
CREATE INDEX IF NOT EXISTS idx_download_logs_downloaded_at ON download_logs(downloaded_at DESC);

-- ------------------------------------------------------------
-- 8. Optional view helpers
-- ------------------------------------------------------------

CREATE OR REPLACE VIEW v_course_resource_counts AS
SELECT
  c.id AS course_id,
  c.lesson_no,
  c.title,
  COUNT(r.id) AS resource_count
FROM courses c
LEFT JOIN resources r ON r.course_id = c.id
GROUP BY c.id, c.lesson_no, c.title;

CREATE OR REPLACE VIEW v_assignment_submission_counts AS
SELECT
  a.id AS assignment_id,
  a.course_id,
  a.title,
  COUNT(s.id) AS submission_count
FROM assignments a
LEFT JOIN submissions s ON s.assignment_id = a.id
GROUP BY a.id, a.course_id, a.title;

-- ------------------------------------------------------------
-- 9. Seed comment examples
-- ------------------------------------------------------------

COMMENT ON TABLE users IS '平台用户表：教师、学生、管理员';
COMMENT ON TABLE courses IS '课程表：11课课程主数据';
COMMENT ON TABLE resources IS '资源表：课件、设计、任务单、HTML、视频等';
COMMENT ON TABLE assignments IS '作业表：每课可配置一个或多个作业';
COMMENT ON TABLE submissions IS '学生作业提交表';
COMMENT ON TABLE download_logs IS '资源下载日志表';

COMMIT;


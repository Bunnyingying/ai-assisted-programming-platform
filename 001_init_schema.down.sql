-- AI 编程课程资源学习平台
-- Migration: 001_init_schema.down.sql
-- Target: PostgreSQL 14+

BEGIN;

DROP VIEW IF EXISTS v_assignment_submission_counts;
DROP VIEW IF EXISTS v_course_resource_counts;

DROP TRIGGER IF EXISTS trg_submissions_updated_at ON submissions;
DROP TRIGGER IF EXISTS trg_assignments_updated_at ON assignments;
DROP TRIGGER IF EXISTS trg_resources_updated_at ON resources;
DROP TRIGGER IF EXISTS trg_courses_updated_at ON courses;
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;

DROP TABLE IF EXISTS download_logs;
DROP TABLE IF EXISTS submissions;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS resources;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS users;

DROP FUNCTION IF EXISTS set_updated_at();

COMMIT;


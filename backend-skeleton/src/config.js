import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(backendRoot, '..');
const courseSourceRoot = path.resolve(workspaceRoot, 'course-sourse');

export const config = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL || '',
  frontendRoot: path.resolve(workspaceRoot, 'frontend-skeleton'),
  uploadRoot: path.resolve(backendRoot, 'uploads'),
  coursePackRoots: [
    path.resolve(
      courseSourceRoot,
      'submit-ai-course-files',
      'ai-course-dev-resource-pack-v1.0-20260430'
    ),
    path.resolve(courseSourceRoot, 'drafts-course-files')
  ],
  allowDevAuth: process.env.ALLOW_DEV_AUTH !== 'false',
  devUsers: {
    admin: '00000000-0000-0000-0000-000000000001',
    teacher: '00000000-0000-0000-0000-000000000002',
    student: '00000000-0000-0000-0000-000000000003'
  }
};

export function hasDatabaseConfig() {
  return Boolean(
    config.databaseUrl ||
      process.env.PGHOST ||
      process.env.PGUSER ||
      process.env.PGDATABASE
  );
}

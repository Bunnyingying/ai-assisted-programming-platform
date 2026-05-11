import { config, hasDatabaseConfig } from '../config.js';
import { pingDatabase } from '../db/pool.js';
import { useMockData } from '../mock/store.js';
import { ok } from './response.js';

export async function healthHandler() {
  let database = 'not_configured';

  if (hasDatabaseConfig()) {
    try {
      database = (await pingDatabase()) ? 'connected' : 'unknown';
    } catch (error) {
      database = `error:${error.message}`;
    }
  }

  return ok({
    status: 'ok',
    database,
    data_mode: useMockData() ? 'mock' : 'postgres',
    port: config.port,
    frontend_root: config.frontendRoot,
    course_pack_roots: config.coursePackRoots
  });
}

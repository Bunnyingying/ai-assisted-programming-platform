import pg from 'pg';
import { config, hasDatabaseConfig } from '../config.js';
import { HttpError } from '../shared/http-error.js';

const { Pool } = pg;

let pool;

function createPool() {
  if (!hasDatabaseConfig()) {
    throw new HttpError(
      503,
      'PostgreSQL is not configured',
      'Set DATABASE_URL or PGHOST/PGUSER/PGDATABASE before starting the backend.'
    );
  }

  const options = config.databaseUrl
    ? { connectionString: config.databaseUrl }
    : {};

  return new Pool({
    max: 10,
    idleTimeoutMillis: 30000,
    ...options
  });
}

export function getPool() {
  if (!pool) {
    pool = createPool();
  }
  return pool;
}

export async function query(text, values = []) {
  return getPool().query(text, values);
}

export async function pingDatabase() {
  const result = await query('SELECT 1 AS ok');
  return result.rows[0]?.ok === 1;
}

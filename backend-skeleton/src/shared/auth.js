import { config } from '../config.js';
import { findUserByEmail, findUserById } from '../db/repositories/users-repository.js';
import { HttpError } from './http-error.js';

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function tokenToLookup(token) {
  if (!token) return null;
  if (token.startsWith('dev-user:')) {
    return { type: 'id', value: token.slice('dev-user:'.length) };
  }
  if (token.startsWith('email:')) {
    return { type: 'email', value: token.slice('email:'.length) };
  }
  if (token === 'demo-admin') return { type: 'id', value: config.devUsers.admin };
  if (token === 'demo-teacher') return { type: 'id', value: config.devUsers.teacher };
  if (token === 'demo-student') return { type: 'id', value: config.devUsers.student };
  return { type: 'id', value: token };
}

export async function resolveRequestUser(req, options = {}) {
  const token = extractBearerToken(req);
  const lookup = tokenToLookup(token);

  if (!lookup && config.allowDevAuth) {
    return findUserById(config.devUsers.student);
  }

  if (!lookup) {
    if (options.optional) return null;
    throw new HttpError(401, 'Authentication required');
  }

  const user =
    lookup.type === 'email'
      ? await findUserByEmail(lookup.value)
      : await findUserById(lookup.value);

  if (!user) {
    if (options.optional) return null;
    throw new HttpError(401, 'Invalid user token');
  }

  if (user.status !== 'active') {
    throw new HttpError(403, 'User account is disabled');
  }

  return user;
}

export function requireRoles(user, roles) {
  if (!user) {
    throw new HttpError(401, 'Authentication required');
  }

  if (!roles.includes(user.role)) {
    throw new HttpError(403, 'Insufficient permissions');
  }
}

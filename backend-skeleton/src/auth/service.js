import {
  findUserByEmail,
  listDownloadsByUser,
  listSubmissionsByUser
} from '../db/repositories/users-repository.js';
import { assert, HttpError } from '../shared/http-error.js';

function mapUser(user) {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    status: user.status
  };
}

export async function login({ email, password }) {
  assert(email, 400, 'email is required');
  assert(password, 400, 'password is required');

  const user = await findUserByEmail(email);
  if (!user) {
    throw new HttpError(401, 'Invalid email or password');
  }

  if (user.status !== 'active') {
    throw new HttpError(403, 'User account is disabled');
  }

  return {
    token: `dev-user:${user.id}`,
    user: mapUser(user),
    mode: 'development'
  };
}

export async function getCurrentUser(user) {
  return mapUser(user);
}

export async function listMyDownloads(user, query) {
  return listDownloadsByUser(user.id, query);
}

export async function listMySubmissions(user, query) {
  return listSubmissionsByUser(user.id, query);
}

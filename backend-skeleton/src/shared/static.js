import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.db': 'application/octet-stream',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.gif': 'image/gif',
  '.htm': 'text/html; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.zip': 'application/zip'
};

function isSafeChildPath(root, targetPath) {
  const relative = path.relative(root, targetPath);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
}

function tryResolveInRoot(root, relativePath) {
  const targetPath = path.resolve(root, relativePath);
  if (!isSafeChildPath(root, targetPath)) return null;
  return targetPath;
}

async function firstExistingPath(targets) {
  for (const target of targets) {
    if (!target) continue;
    try {
      const stat = await fsp.stat(target);
      if (stat.isFile()) return target;
    } catch {
      continue;
    }
  }
  return null;
}

async function resolveCourseAsset(pathname) {
  const prefixes = ['/files/', '/runtime/', '/media/'];
  const prefix = prefixes.find((item) => pathname.startsWith(item));
  if (!prefix) return null;

  const relativePath = decodeURIComponent(pathname.slice(prefix.length));
  const candidates = config.coursePackRoots.map((root) =>
    tryResolveInRoot(root, relativePath)
  );

  return firstExistingPath(candidates);
}

async function resolveUploadAsset(pathname) {
  if (!pathname.startsWith('/uploads/')) return null;
  const relativePath = decodeURIComponent(pathname.slice('/uploads/'.length));
  return firstExistingPath([tryResolveInRoot(config.uploadRoot, relativePath)]);
}

async function resolveFrontendAsset(pathname) {
  const requestedPath = pathname === '/' ? 'index.html' : pathname.slice(1);
  const explicitAsset = tryResolveInRoot(config.frontendRoot, decodeURIComponent(requestedPath));
  const foundAsset = await firstExistingPath([explicitAsset]);
  if (foundAsset) return foundAsset;

  if (!path.extname(requestedPath)) {
    return firstExistingPath([path.resolve(config.frontendRoot, 'index.html')]);
  }

  return null;
}

function writeFileResponse(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = contentTypes[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

export async function serveStaticRequest(pathname, res) {
  const filePath =
    (await resolveCourseAsset(pathname)) ||
    (await resolveUploadAsset(pathname)) ||
    (await resolveFrontendAsset(pathname));

  if (!filePath) {
    return false;
  }

  writeFileResponse(res, filePath);
  return true;
}

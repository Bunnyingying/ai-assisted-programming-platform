import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { HttpError } from './http-error.js';

async function readBuffer(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function splitMultipartParts(buffer, boundary) {
  const boundaryBuffer = Buffer.from(`--${boundary}`);
  const parts = [];
  let cursor = buffer.indexOf(boundaryBuffer);

  while (cursor !== -1) {
    cursor += boundaryBuffer.length;

    if (buffer[cursor] === 45 && buffer[cursor + 1] === 45) {
      break;
    }

    if (buffer[cursor] === 13 && buffer[cursor + 1] === 10) {
      cursor += 2;
    }

    const nextBoundary = buffer.indexOf(boundaryBuffer, cursor);
    if (nextBoundary === -1) {
      break;
    }

    let part = buffer.subarray(cursor, nextBoundary);
    if (part[part.length - 2] === 13 && part[part.length - 1] === 10) {
      part = part.subarray(0, part.length - 2);
    }

    parts.push(part);
    cursor = nextBoundary;
  }

  return parts;
}

function parseContentDisposition(headerValue) {
  const nameMatch = headerValue.match(/name="([^"]+)"/i);
  const fileNameMatch = headerValue.match(/filename="([^"]*)"/i);
  return {
    fieldName: nameMatch?.[1] || null,
    fileName: fileNameMatch?.[1] || null
  };
}

function sanitizeFileName(fileName) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
}

async function persistUploadedFile(fileName, content) {
  const uploadDir = path.resolve(config.uploadRoot, 'submissions');
  await fs.mkdir(uploadDir, { recursive: true });
  const safeName = sanitizeFileName(fileName || 'upload.bin');
  const storedName = `${Date.now()}-${randomUUID()}-${safeName}`;
  const targetPath = path.resolve(uploadDir, storedName);
  await fs.writeFile(targetPath, content);
  return `/uploads/submissions/${storedName}`;
}

async function parseMultipartBody(req, contentType) {
  const boundaryMatch = contentType.match(/boundary=([^;]+)/i);
  if (!boundaryMatch) {
    throw new HttpError(400, 'Invalid multipart form-data request');
  }

  const buffer = await readBuffer(req);
  const parts = splitMultipartParts(buffer, boundaryMatch[1]);
  const payload = {};

  for (const part of parts) {
    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd === -1) continue;

    const rawHeaders = part.subarray(0, headerEnd).toString('utf8');
    const content = part.subarray(headerEnd + 4);
    const headerLines = rawHeaders.split('\r\n');
    const dispositionLine = headerLines.find((line) =>
      line.toLowerCase().startsWith('content-disposition:')
    );

    if (!dispositionLine) continue;

    const disposition = parseContentDisposition(dispositionLine);
    if (!disposition.fieldName) continue;

    if (disposition.fileName) {
      if (!content.length) continue;
      payload.file_url = await persistUploadedFile(disposition.fileName, content);
      payload.file_name = disposition.fileName;
      payload.file_size = content.length;
      continue;
    }

    payload[disposition.fieldName] = content.toString('utf8');
  }

  return payload;
}

export async function parseRequestBody(req) {
  const contentType = req.headers['content-type'] || '';

  if (contentType.includes('multipart/form-data')) {
    return parseMultipartBody(req, contentType);
  }

  const raw = (await readBuffer(req)).toString('utf8').trim();
  if (!raw) return {};

  if (contentType.includes('application/json')) {
    return JSON.parse(raw);
  }

  if (contentType.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(raw));
  }

  return { raw };
}

export async function parseJsonBody(req) {
  return parseRequestBody(req);
}

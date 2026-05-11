export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export function assert(condition, status, message, details = null) {
  if (!condition) {
    throw new HttpError(status, message, details);
  }
}

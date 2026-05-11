export function ok(body = {}, status = 200) {
  return { status, body };
}

export function created(body = {}) {
  return { status: 201, body };
}

export function noContent() {
  return { status: 204, body: null };
}

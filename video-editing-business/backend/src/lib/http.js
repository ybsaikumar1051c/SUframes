export class HttpError extends Error {
  constructor(status, detail) {
    super(typeof detail === 'string' ? detail : 'HTTP error');
    this.name = 'HttpError';
    this.status = status;
    this.detail = detail;
  }
}

export function notFound(detail = 'Not found') {
  return new HttpError(404, detail);
}

export function ok(c, data, status = 200) {
  return c.json(data, status);
}

/** Read JSON body; throws 400 on invalid JSON. Empty body -> {}. */
export async function readJson(c) {
  const text = await c.req.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Invalid JSON body');
  }
}

/** Parse an integer path param; 404 if invalid. */
export function parseId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) throw new HttpError(404, 'Not found');
  return n;
}

export function parsePagination(c) {
  let page = parseInt(c.req.query('page') || '1', 10);
  let pageSize = parseInt(c.req.query('page_size') || '20', 10);
  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(pageSize) || pageSize < 1) pageSize = 20;
  if (pageSize > 100) pageSize = 100;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

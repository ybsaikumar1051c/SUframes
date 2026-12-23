import { HttpError } from './http.js';

// In-memory sliding window per isolate (best effort; Workers isolates are not shared).
const buckets = new Map();
let lastSweep = 0;

function clientIp(c) {
  const h = c.req.header('CF-Connecting-IP') || c.req.header('x-forwarded-for') || '';
  return h.split(',')[0].trim() || 'unknown';
}

function sweep(now) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, v] of buckets) if (!v.length || v[v.length - 1] < now - 3600_000) buckets.delete(k);
}

export function rateLimit({ name = 'default', key, limit = 10, windowSec = 60 } = {}) {
  const prefix = name || key || 'default';
  return async (c, next) => {
    const ip = clientIp(c);
    const id = `${prefix}:${ip}`;
    // Optional Cloudflare Rate Limiting binding
    if (c.env?.RATE_LIMITER?.limit) {
      try {
        const { success } = await c.env.RATE_LIMITER.limit({ key: id });
        if (!success) throw new HttpError(429, 'Too many requests, please try again later.');
      } catch (e) {
        if (e instanceof HttpError) throw e;
      }
    }
    const now = Date.now();
    sweep(now);
    const windowStart = now - windowSec * 1000;
    const arr = (buckets.get(id) || []).filter((t) => t > windowStart);
    if (arr.length >= limit) {
      buckets.set(id, arr);
      const retry = Math.max(1, Math.ceil((arr[0] + windowSec * 1000 - now) / 1000));
      c.header('Retry-After', String(retry));
      return c.json({ detail: 'Too many requests, please try again later.' }, 429, { 'Retry-After': String(retry) });
    }
    arr.push(now);
    buckets.set(id, arr);
    await next();
  };
}

export { clientIp };

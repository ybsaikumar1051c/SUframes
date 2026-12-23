import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { ZodError } from 'zod';
import { HttpError } from './lib/http.js';
import { dbMiddleware } from './lib/db.js';

import auth from './routes/auth.js';
import settings from './routes/settings.js';
import uploads from './routes/uploads.js';
import dashboard from './routes/dashboard.js';
import publicRoutes from './routes/public.js';
import services from './routes/services.js';
import pricing from './routes/pricing.js';
import portfolio from './routes/portfolio.js';
import enquiries from './routes/enquiries.js';
import orders from './routes/orders.js';
import testimonials from './routes/testimonials.js';

const app = new Hono();

const DEFAULT_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

function allowedOrigins(env) {
  const list = String(env?.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (env?.FRONTEND_URL) list.push(String(env.FRONTEND_URL).trim().replace(/\/+$/, ''));
  return new Set([...DEFAULT_ORIGINS, ...list]);
}

app.use('*', secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }));
app.use(
  '*',
  cors({
    origin: (origin, c) => {
      if (!origin) return null;
      const set = allowedOrigins(c.env);
      return set.has('*') || set.has(origin) ? origin : null;
    },
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  })
);
app.use('*', dbMiddleware);

app.get('/', (c) => c.json({ name: 'suframes-api', status: 'ok' }));

for (const r of [publicRoutes, auth, settings, uploads, dashboard, services, pricing, portfolio, enquiries, orders, testimonials]) {
  app.route('/api', r);
}

function zodDetail(err) {
  return err.issues.map((i) => {
    const field = i.path.length ? String(i.path[i.path.length - 1]) : '';
    const msg = i.message && i.message !== 'Required' ? i.message : field ? `${field} is required` : 'Invalid input';
    return { msg, loc: ['body', ...i.path] };
  });
}

app.onError((err, c) => {
  if (err instanceof ZodError || err?.name === 'ZodError') {
    return c.json({ detail: zodDetail(err) }, 422);
  }
  if (err instanceof HttpError) {
    return c.json({ detail: err.detail }, err.status);
  }
  // Hono's own HTTPException (e.g. body limit)
  if (typeof err?.getResponse === 'function' && err?.status) {
    return c.json({ detail: err.message || 'Request error' }, err.status);
  }
  // Postgres unique violation / FK violation → friendly errors
  if (err?.code === '23505') return c.json({ detail: 'A record with the same unique value already exists' }, 409);
  if (err?.code === '23503') return c.json({ detail: 'Related record not found or still in use' }, 409);
  if (err?.code === '23514' || err?.code === '22P02' || err?.code === '22007' || err?.code === '22008') {
    return c.json({ detail: 'Invalid value for one or more fields' }, 422);
  }
  console.error('Unhandled error:', err?.stack || err);
  return c.json({ detail: 'Internal server error' }, 500);
});

app.notFound((c) => c.json({ detail: 'Not found' }, 404));

export default app;

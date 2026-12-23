import postgres from 'postgres';
import { HttpError } from './http.js';

function connectionString(env) {
  return env?.HYPERDRIVE?.connectionString || env?.DATABASE_URL;
}

/** Returns a per-request postgres.js client (cached on the context, closed after the response). */
export function getSql(c) {
  let sql = c.get('sql');
  if (sql) return sql;
  const url = connectionString(c.env);
  if (!url) throw new HttpError(500, 'Database is not configured (set DATABASE_URL)');
  sql = postgres(url, { max: 1, fetch_types: false, prepare: false, idle_timeout: 5, connect_timeout: 10 });
  c.set('sql', sql);
  return sql;
}

/** Middleware: closes the request's client (if one was created) after the handler finishes. */
export async function dbMiddleware(c, next) {
  try {
    await next();
  } finally {
    const sql = c.get('sql');
    if (sql) {
      const p = sql.end({ timeout: 5 }).catch(() => {});
      try {
        c.executionCtx.waitUntil(p);
      } catch {
        /* no execution context (tests) */
      }
    }
  }
}

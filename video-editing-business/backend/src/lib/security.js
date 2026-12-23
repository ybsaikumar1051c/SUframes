import { SignJWT, jwtVerify } from 'jose';
import { getSql } from './db.js';

const ITERATIONS = 100000; // Cloudflare Workers caps PBKDF2 at 100k iterations
const SALT_BYTES = 16;
const KEY_BITS = 256;
const enc = new TextEncoder();

function toB64(bytes) {
  let s = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s);
}

function fromB64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, KEY_BITS);
  return new Uint8Array(bits);
}

/** Hash a password → "pbkdf2$100000$<salt_b64>$<hash_b64>" */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toB64(salt)}$${toB64(hash)}`;
}

export async function verifyPassword(password, stored) {
  try {
    if (!stored || typeof stored !== 'string') return false;
    const [scheme, iterStr, saltB64, hashB64] = stored.split('$');
    if (scheme !== 'pbkdf2') return false;
    const iterations = parseInt(iterStr, 10);
    if (!Number.isInteger(iterations) || iterations < 1 || iterations > ITERATIONS) return false;
    const expected = fromB64(hashB64);
    const actual = await derive(password, fromB64(saltB64), iterations);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(String(str)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** URL-safe random token (hex). */
export function randomToken(bytes = 32) {
  const arr = crypto.getRandomValues(new Uint8Array(bytes));
  return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function jwtKey(env) {
  const secret = env?.JWT_SECRET;
  if (!secret || secret.length < 16) throw new Error('JWT_SECRET is not configured (min 16 chars)');
  return enc.encode(secret);
}

function expireMinutes(env) {
  const n = parseInt(env?.JWT_EXPIRE_MINUTES || '480', 10);
  return Number.isFinite(n) && n > 0 ? n : 480;
}

export async function createToken(admin, env) {
  const expires_in = expireMinutes(env) * 60;
  const access_token = await new SignJWT({ ver: Number(admin.token_version) || 0 })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(admin.id))
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expires_in)
    .sign(jwtKey(env));
  return { access_token, expires_in };
}

const unauthorized = (c, detail = 'Not authenticated') =>
  c.json({ detail }, 401, { 'WWW-Authenticate': 'Bearer' });

/** Hono middleware: requires a valid admin Bearer token; sets c.get('admin'). */
export async function requireAdmin(c, next) {
  const auth = c.req.header('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  if (!m) return unauthorized(c);
  let payload;
  try {
    ({ payload } = await jwtVerify(m[1].trim(), jwtKey(c.env), { algorithms: ['HS256'] }));
  } catch (e) {
    if (e?.code === 'ERR_JWT_EXPIRED') return unauthorized(c, 'Session expired, please log in again');
    return unauthorized(c);
  }
  const id = parseInt(payload.sub, 10);
  if (!Number.isInteger(id)) return unauthorized(c);
  const sql = getSql(c);
  const [admin] = await sql`SELECT * FROM admins WHERE id = ${id}`;
  if (!admin || !admin.is_active) return unauthorized(c);
  if (Number(admin.token_version) !== Number(payload.ver)) {
    return unauthorized(c, 'Session expired, please log in again');
  }
  c.set('admin', admin);
  await next();
}

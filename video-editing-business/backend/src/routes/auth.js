import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { HttpError, readJson } from '../lib/http.js';
import { rateLimit } from '../lib/rateLimit.js';
import { hashPassword, verifyPassword, createToken, requireAdmin, sha256Hex, randomToken } from '../lib/security.js';
import { sendPasswordReset } from '../lib/email.js';
import { toAdmin } from '../lib/serialize.js';

const r = new Hono();

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address').max(255);
const passwordSchema = z.string().min(8, 'Password must be at least 8 characters').max(200);
const optText = (max) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? null : v), z.string().trim().max(max).nullable().optional());

const loginSchema = z.object({ email: z.string().trim().toLowerCase().max(255), password: z.string().min(1).max(200) });
const forgotSchema = z.object({ email: z.string().trim().toLowerCase().max(255) });
const resetSchema = z.object({ token: z.string().min(10).max(200), password: passwordSchema });
const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120).optional(),
  email: emailSchema.optional(),
  phone: optText(40),
  avatar_url: optText(2000),
});
const changePwSchema = z.object({ current_password: z.string().min(1).max(200), new_password: passwordSchema });

const INVALID = 'Invalid email or password';
const FORGOT_MSG = 'If an account exists for that email, a password reset link has been sent.';

async function bootstrapAdmin(sql, env) {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) return;
  const [{ count }] = await sql`SELECT COUNT(*)::int AS count FROM admins`;
  if (count > 0) return;
  const hash = await hashPassword(env.ADMIN_PASSWORD);
  await sql`
    INSERT INTO admins (email, password_hash, name)
    VALUES (${String(env.ADMIN_EMAIL).trim().toLowerCase()}, ${hash}, 'Admin')
    ON CONFLICT (email) DO NOTHING`;
  console.log('[auth] bootstrap admin created from ADMIN_EMAIL');
}

r.post('/admin/login', rateLimit({ name: 'login', limit: 10, windowSec: 60 }), async (c) => {
  const body = loginSchema.parse(await readJson(c));
  const sql = getSql(c);
  await bootstrapAdmin(sql, c.env);
  const [admin] = await sql`SELECT * FROM admins WHERE email = ${body.email}`;
  if (!admin || !admin.is_active || !(await verifyPassword(body.password, admin.password_hash))) {
    throw new HttpError(401, INVALID);
  }
  const [updated] = await sql`UPDATE admins SET last_login_at = NOW() WHERE id = ${admin.id} RETURNING *`;
  const token = await createToken(updated, c.env);
  return c.json({ ...token, token_type: 'bearer', admin: toAdmin(updated) });
});

r.post('/admin/logout', requireAdmin, async (c) => {
  const admin = c.get('admin');
  await getSql(c)`UPDATE admins SET token_version = token_version + 1 WHERE id = ${admin.id}`;
  return c.json({ message: 'Logged out' });
});

r.post('/admin/forgot-password', rateLimit({ name: 'forgot', limit: 5, windowSec: 60 }), async (c) => {
  const { email } = forgotSchema.parse(await readJson(c));
  const sql = getSql(c);
  const [admin] = await sql`SELECT * FROM admins WHERE email = ${email} AND is_active = TRUE`;
  if (admin) {
    const token = randomToken(32);
    const hash = await sha256Hex(token);
    await sql`
      UPDATE admins SET reset_token_hash = ${hash}, reset_token_expires = NOW() + INTERVAL '30 minutes'
      WHERE id = ${admin.id}`;
    const base = String(c.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
    const link = `${base}/admin/reset-password?token=${encodeURIComponent(token)}`;
    const p = sendPasswordReset(c.env, admin, link).catch((e) => console.error('reset email failed', e?.message));
    try {
      c.executionCtx.waitUntil(p);
    } catch {
      await p;
    }
  }
  return c.json({ message: FORGOT_MSG });
});

r.post('/admin/reset-password', rateLimit({ name: 'reset', limit: 10, windowSec: 60 }), async (c) => {
  const { token, password } = resetSchema.parse(await readJson(c));
  const sql = getSql(c);
  const hash = await sha256Hex(token);
  const [admin] = await sql`
    SELECT id FROM admins
    WHERE reset_token_hash = ${hash} AND reset_token_expires > NOW() AND is_active = TRUE`;
  if (!admin) throw new HttpError(400, 'This reset link is invalid or has expired');
  const pw = await hashPassword(password);
  await sql`
    UPDATE admins SET password_hash = ${pw}, reset_token_hash = NULL, reset_token_expires = NULL,
      token_version = token_version + 1
    WHERE id = ${admin.id}`;
  return c.json({ message: 'Password has been reset. Please log in with your new password.' });
});

r.get('/admin/profile', requireAdmin, (c) => c.json(toAdmin(c.get('admin'))));

r.put('/admin/profile', requireAdmin, async (c) => {
  const body = profileSchema.parse(await readJson(c));
  const admin = c.get('admin');
  const sql = getSql(c);
  if (body.email && body.email !== admin.email) {
    const [exists] = await sql`SELECT id FROM admins WHERE email = ${body.email} AND id <> ${admin.id}`;
    if (exists) throw new HttpError(409, 'That email is already in use');
  }
  const next = {
    name: body.name ?? admin.name,
    email: body.email ?? admin.email,
    phone: body.phone === undefined ? admin.phone : body.phone,
    avatar_url: body.avatar_url === undefined ? admin.avatar_url : body.avatar_url,
  };
  const [updated] = await sql`
    UPDATE admins SET name = ${next.name}, email = ${next.email}, phone = ${next.phone}, avatar_url = ${next.avatar_url}
    WHERE id = ${admin.id} RETURNING *`;
  return c.json(toAdmin(updated));
});

r.put('/admin/profile/password', requireAdmin, async (c) => {
  const { current_password, new_password } = changePwSchema.parse(await readJson(c));
  const admin = c.get('admin');
  if (!(await verifyPassword(current_password, admin.password_hash))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  const pw = await hashPassword(new_password);
  await getSql(c)`
    UPDATE admins SET password_hash = ${pw}, token_version = token_version + 1,
      reset_token_hash = NULL, reset_token_expires = NULL
    WHERE id = ${admin.id}`;
  return c.json({ message: 'Password updated. Please log in again.' });
});

export default r;

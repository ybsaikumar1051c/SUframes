import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { HttpError, readJson } from '../lib/http.js';
import { requireAdmin } from '../lib/security.js';
import { getAllSettings, getAllSocialLinks, getPublicSettings } from '../lib/settings.js';
import { emailEnabled, notifyAdminNewEnquiry, sendCustomerConfirmation } from '../lib/email.js';

const r = new Hono();

const KEY_RE = /^[a-z0-9_]{1,100}$/;
const PLATFORMS = ['instagram', 'youtube', 'facebook', 'twitter', 'linkedin', 'whatsapp', 'website', 'other'];

const urlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .max(2000)
  .refine((u) => /^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[+0-9()\-\s]+)$/i.test(u), {
    message: 'URL must start with http://, https://, mailto: or tel:',
  });

const socialSchema = z.object({
  platform: z.enum(PLATFORMS, { errorMap: () => ({ message: `Platform must be one of: ${PLATFORMS.join(', ')}` }) }),
  label: z.string().trim().max(100).optional().nullable(),
  url: urlSchema,
  sort_order: z.coerce.number().int().min(0).max(100000).optional(),
  is_active: z.boolean().optional(),
});
const socialListSchema = z.array(socialSchema).max(50);

async function fullAdminSettings(sql) {
  const [settings, social] = await Promise.all([getAllSettings(sql), getAllSocialLinks(sql)]);
  return { ...settings, social_links: social };
}

r.get('/settings', async (c) => {
  c.header('Cache-Control', 'no-store');
  return c.json(await getPublicSettings(getSql(c)));
});

r.get('/admin/settings', requireAdmin, async (c) => c.json(await fullAdminSettings(getSql(c))));

r.put('/admin/settings', requireAdmin, async (c) => {
  const body = await readJson(c);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, 'Body must be an object');
  const entries = Object.entries(body).filter(([k, v]) => k !== 'social_links' && v !== undefined);
  for (const [k] of entries) {
    if (!KEY_RE.test(k)) throw new HttpError(422, [{ msg: `Invalid setting key: ${k}`, loc: ['body', k] }]);
  }
  if (entries.length > 200) throw new HttpError(422, [{ msg: 'Too many settings in one request', loc: ['body'] }]);
  const sql = getSql(c);
  if (entries.length) {
    await sql.begin(async (tx) => {
      for (const [k, v] of entries) {
        await tx`
          INSERT INTO website_settings (key, value) VALUES (${k}, ${tx.json(v)})
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
      }
    });
  }
  return c.json(await fullAdminSettings(sql));
});

r.get('/admin/social-links', requireAdmin, async (c) => c.json(await getAllSocialLinks(getSql(c))));

r.put('/admin/social-links', requireAdmin, async (c) => {
  const raw = await readJson(c);
  const list = socialListSchema.parse(Array.isArray(raw) ? raw : raw?.social_links ?? raw?.links ?? raw);
  const sql = getSql(c);
  await sql.begin(async (tx) => {
    await tx`DELETE FROM social_links`;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const label = s.label || s.platform.charAt(0).toUpperCase() + s.platform.slice(1);
      await tx`
        INSERT INTO social_links (platform, label, url, sort_order, is_active)
        VALUES (${s.platform}, ${label}, ${s.url}, ${s.sort_order ?? i}, ${s.is_active ?? true})`;
    }
  });
  return c.json(await getAllSocialLinks(sql));
});


// Send sample emails to check the email setup. Both go to the logged-in admin's address.
r.post('/admin/email/test', requireAdmin, async (c) => {
  const env = c.env;
  const provider = env.SMTP_USER && env.SMTP_PASS ? 'smtp' : env.RESEND_API_KEY ? 'resend' : null;
  if (!emailEnabled(env)) {
    throw new HttpError(400, 'Email is not configured. Set SMTP_USER and SMTP_PASS (Gmail app password) or RESEND_API_KEY.');
  }
  const admin = c.get('admin');
  const st = await getAllSettings(getSql(c)).catch(() => ({}));
  const sample = {
    id: 0, tracking_code: 'SUF-' + Math.random().toString(36).slice(2, 8).toUpperCase(), name: admin?.name || 'Customer', email: admin?.email,
    whatsapp: st.whatsapp_number || '', service_name: 'Instagram Reels Editing', video_duration: '2 minutes of raw footage for a 30 second reel',
    requirements: 'Please edit my travel footage into an Instagram reel with captions, smooth transitions and trending music.', attachments: [],
  };
  const [toAdmin, toCustomer] = await Promise.all([
    notifyAdminNewEnquiry({ ...env, ADMIN_NOTIFY_EMAIL: admin?.email }, sample, st),
    sendCustomerConfirmation(env, sample, st),
  ]);
  if (!toAdmin && !toCustomer) throw new HttpError(502, 'Sending failed. Check the email credentials (see Worker logs).');
  return c.json({ ok: toAdmin && toCustomer, provider, sent_to: admin?.email, admin_email: toAdmin, customer_email: toCustomer });
});

export default r;

import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { HttpError, parsePagination } from '../lib/http.js';
import { rateLimit } from '../lib/rateLimit.js';
import { cloudinaryEnabled, uploadFile } from '../lib/cloudinary.js';
import { notifyAdminNewEnquiry, sendCustomerConfirmation } from '../lib/email.js';
import { toEnquiry, toOrder } from '../lib/serialize.js';
import { trackingCode } from '../lib/utils.js';
import { getAllSettings } from '../lib/settings.js';

const r = new Hono();

const ENQUIRY_STATUS = ['new', 'contacted', 'quotation_sent', 'in_progress', 'completed', 'cancelled'];
const EDITABLE_STATUS = ['new', 'contacted'];
const DELIVERY_VISIBLE = ['completed', 'delivered'];

const MAX_FILES = 3;
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = {
  'image/jpeg': 'image',
  'image/jpg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'application/pdf': 'raw',
  'text/plain': 'raw',
  'application/msword': 'raw',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'raw',
};
const EXT_KIND = { jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', pdf: 'raw', txt: 'raw', doc: 'raw', docx: 'raw' };

// ---------------- validation helpers ----------------
function minDeliveryDate() {
  // Allow "today" in timezones behind UTC: earliest accepted = yesterday (UTC).
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

const emptyToNull = (v) => (v === undefined || v === null || (typeof v === 'string' && v.trim() === '') ? null : v);

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .url('Enter a valid URL')
  .refine((v) => /^https?:\/\//i.test(v), 'URL must start with http:// or https://');

const optionalUrl = z.preprocess(emptyToNull, httpUrl.nullable()).optional();

const optionalDate = z
  .preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date')
      .refine((v) => v >= minDeliveryDate(), 'Expected delivery date cannot be in the past')
      .nullable(),
  )
  .optional();

const optionalBudget = z
  .preprocess(
    (v) => (typeof v === 'string' ? v.replace(/[,\s₹]/g, '') : v),
    z.preprocess(emptyToNull, z.coerce.number({ invalid_type_error: 'Enter a valid amount' }).min(0, 'Amount cannot be negative').max(10000000, 'Amount is too large').nullable()),
  )
  .optional();

const optionalText = (max) =>
  z.preprocess(emptyToNull, z.string().trim().max(max).nullable()).optional();

const requirementsSchema = z
  .string()
  .trim()
  .min(10, 'Please describe your requirements (at least 10 characters)')
  .max(5000);

const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(255),
  whatsapp: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{7,20}$/, 'Enter a valid WhatsApp number')
    .refine((v) => v.replace(/\D/g, '').length >= 7, 'Enter a valid WhatsApp number'),
  service_id: z.preprocess(emptyToNull, z.coerce.number().int().positive().nullable()).optional(),
  service_name: optionalText(150),
  video_duration: optionalText(80),
  requirements: requirementsSchema,
  reference_url: optionalUrl,
  expected_delivery: optionalDate,
  budget: optionalBudget,
});

const trackSchema = z.object({
  tracking_code: z.string().trim().min(4).max(20),
  email: z.string().trim().min(3).max(255),
});

const trackUpdateSchema = trackSchema.extend({
  requirements: requirementsSchema.optional(),
  reference_url: optionalUrl,
  expected_delivery: optionalDate,
  video_duration: optionalText(80),
  budget: optionalBudget,
});

const adminUpdateSchema = z.object({
  status: z.enum(ENQUIRY_STATUS).optional(),
  admin_notes: z.preprocess(emptyToNull, z.string().max(10000).nullable()).optional(),
});

function parseId(c) {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Enquiry not found');
  return id;
}

function firstValue(v) {
  if (Array.isArray(v)) v = v[0];
  return typeof v === 'string' ? v : undefined;
}

function collectFiles(body) {
  const out = [];
  for (const key of ['files', 'files[]', 'file', 'attachments']) {
    const v = body[key];
    const list = Array.isArray(v) ? v : v ? [v] : [];
    for (const f of list) {
      if (f && typeof f === 'object' && typeof f.arrayBuffer === 'function' && f.size > 0) out.push(f);
    }
  }
  return out;
}

function fileKind(file) {
  const type = (file.type || '').toLowerCase();
  if (ALLOWED_MIME[type]) return ALLOWED_MIME[type];
  const ext = (file.name || '').split('.').pop()?.toLowerCase();
  // Some browsers send an empty / generic type for .doc/.docx/.txt; fall back to extension.
  if ((!type || type === 'application/octet-stream') && ext && EXT_KIND[ext]) return EXT_KIND[ext];
  return null;
}

function waitUntil(c, promise) {
  const p = Promise.resolve(promise).catch((err) => console.error('background task failed', err));
  try {
    c.executionCtx.waitUntil(p);
  } catch {
    /* no execution context */
  }
}

function trackResponse(enquiryRow, orderRow) {
  const e = toEnquiry(enquiryRow);
  let order = null;
  if (orderRow) {
    const o = toOrder(orderRow);
    order = {
      status: o.status,
      deadline: o.deadline,
      delivery_link: DELIVERY_VISIBLE.includes(o.status) ? o.delivery_link : null,
      agreed_amount: o.agreed_amount,
      advance_paid: o.advance_paid,
      remaining_amount: o.remaining_amount,
      currency: o.currency,
    };
  }
  return {
    tracking_code: e.tracking_code,
    name: e.name,
    service_name: e.service_name,
    video_duration: e.video_duration,
    requirements: e.requirements,
    reference_url: e.reference_url,
    expected_delivery: e.expected_delivery,
    budget: e.budget,
    status: e.status,
    created_at: e.created_at,
    updated_at: e.updated_at,
    can_edit: EDITABLE_STATUS.includes(e.status),
    order,
  };
}

async function findTracked(sql, code, email) {
  const [row] = await sql`
    select * from enquiries
    where upper(tracking_code) = upper(${code}) and lower(email) = lower(${email})
    limit 1`;
  return row;
}

async function latestOrder(sql, enquiryId) {
  const [row] = await sql`
    select * from orders where enquiry_id = ${enquiryId}
    order by created_at desc, id desc limit 1`;
  return row || null;
}

// ---------------- Public: submit ----------------
r.post('/enquiries', rateLimit({ name: 'enquiry', key: 'enquiry', limit: 5, windowSec: 60 }), async (c) => {
  let body;
  try {
    body = await c.req.parseBody({ all: true });
  } catch {
    throw new HttpError(400, 'Invalid form data');
  }

  // Honeypot: bots fill hidden "website" field → pretend success, save nothing.
  const honeypot = firstValue(body.website);
  if (honeypot && honeypot.trim() !== '') {
    return c.json(
      { id: 0, tracking_code: 'SUF-' + Math.random().toString(36).slice(2, 8).toUpperCase(), message: 'Thank you! We received your request.' },
      201,
    );
  }

  const fields = {};
  for (const k of ['name', 'email', 'whatsapp', 'service_id', 'service_name', 'video_duration', 'requirements', 'reference_url', 'expected_delivery', 'budget']) {
    const v = firstValue(body[k]);
    if (v !== undefined) fields[k] = v;
  }
  const data = enquirySchema.parse(fields);

  const files = collectFiles(body);
  if (files.length > MAX_FILES) throw new HttpError(422, `You can attach up to ${MAX_FILES} files`);
  const kinds = files.map((f) => {
    if (f.size > MAX_FILE_BYTES) throw new HttpError(422, `"${f.name}" is larger than 4 MB`);
    const kind = fileKind(f);
    if (!kind) throw new HttpError(422, `"${f.name}" is not an allowed file type (jpg, png, webp, pdf, txt, doc, docx)`);
    return kind;
  });

  const sql = getSql(c);

  let serviceName = data.service_name ?? null;
  let serviceId = data.service_id ?? null;
  if (serviceId) {
    const [s] = await sql`select title from services where id = ${serviceId}`;
    if (s) serviceName = s.title;
    else serviceId = null;
  }

  const attachments = [];
  if (files.length && cloudinaryEnabled(c.env)) {
    const results = await Promise.allSettled(
      files.map((f, i) => uploadFile(c.env, f, { resource_type: kinds[i], folder: 'enquiries' })),
    );
    results.forEach((res, i) => {
      if (res.status === 'fulfilled' && res.value?.url) {
        attachments.push({
          url: res.value.url,
          public_id: res.value.public_id,
          name: files[i].name || `attachment-${i + 1}`,
          resource_type: res.value.resource_type || kinds[i],
        });
      } else {
        console.error('Enquiry attachment upload failed', files[i].name, res.reason);
      }
    });
  }

  const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() || null;

  let row;
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = trackingCode();
    try {
      [row] = await sql`
        insert into enquiries (
          name, email, whatsapp, service_id, service_name, video_duration, requirements,
          reference_url, expected_delivery, attachments, ip_address, tracking_code, budget
        ) values (
          ${data.name}, ${data.email}, ${data.whatsapp}, ${serviceId}, ${serviceName},
          ${data.video_duration ?? null}, ${data.requirements}, ${data.reference_url ?? null},
          ${data.expected_delivery ?? null}, ${JSON.stringify(attachments)}::jsonb,
          ${ip ? ip.slice(0, 64) : null}, ${code}, ${data.budget ?? null}
        ) returning *`;
      break;
    } catch (err) {
      if (err?.code === '23505' && attempt < 5) continue;
      throw err;
    }
  }
  if (!row) throw new HttpError(500, 'Could not save your request, please try again');

  const enquiryOut = toEnquiry(row);
  waitUntil(
    c,
    getAllSettings(sql)
      .catch(() => ({}))
      // Email the studio and the customer; one failing does not stop the other.
      .then((st) => Promise.allSettled([
        notifyAdminNewEnquiry(c.env, enquiryOut, st),
        sendCustomerConfirmation(c.env, enquiryOut, st),
      ])),
  );

  return c.json(
    {
      id: row.id,
      tracking_code: row.tracking_code,
      message: 'Thank you! We received your request and will contact you shortly.',
    },
    201,
  );
});

// ---------------- Public: tracking ----------------
const trackLimiter = rateLimit({ name: 'enquiry-track', key: 'enquiry-track', limit: 10, windowSec: 60 });

r.post('/enquiries/track', trackLimiter, async (c) => {
  const { tracking_code, email } = trackSchema.parse(await c.req.json());
  const sql = getSql(c);
  const row = await findTracked(sql, tracking_code, email);
  if (!row) throw new HttpError(404, 'Request not found');
  return c.json(trackResponse(row, await latestOrder(sql, row.id)));
});

r.put('/enquiries/track', trackLimiter, async (c) => {
  const { tracking_code, email, ...rest } = trackUpdateSchema.parse(await c.req.json());
  const sql = getSql(c);
  const row = await findTracked(sql, tracking_code, email);
  if (!row) throw new HttpError(404, 'Request not found');
  if (!EDITABLE_STATUS.includes(row.status)) throw new HttpError(409, 'This request can no longer be edited');

  const obj = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) obj[k] = v;
  let updated = row;
  if (Object.keys(obj).length) {
    [updated] = await sql`
      update enquiries set ${sql(obj, Object.keys(obj))}
      where id = ${row.id} and status in ('new', 'contacted')
      returning *`;
    if (!updated) throw new HttpError(409, 'This request can no longer be edited');
  }
  return c.json(trackResponse(updated, await latestOrder(sql, row.id)));
});

// ---------------- Admin ----------------
r.get('/admin/enquiries', requireAdmin, async (c) => {
  const sql = getSql(c);
  const { page, pageSize, offset } = parsePagination(c);
  const status = c.req.query('status');
  const q = (c.req.query('q') || '').trim();
  if (status && !ENQUIRY_STATUS.includes(status)) throw new HttpError(400, 'Invalid status filter');
  const like = `%${q}%`;
  const where = () => sql`
    where true
      ${status ? sql`and status = ${status}` : sql``}
      ${
        q
          ? sql`and (name ilike ${like} or email ilike ${like} or whatsapp ilike ${like}
              or tracking_code ilike ${like} or coalesce(service_name, '') ilike ${like})`
          : sql``
      }`;
  const [[{ total }], rows, countRows] = await Promise.all([
    sql`select count(*)::int as total from enquiries ${where()}`,
    sql`
      select * from enquiries ${where()}
      order by created_at desc, id desc
      limit ${pageSize} offset ${offset}`,
    // Per-status totals for the filter tabs, so the admin UI needs one request instead of one per status.
    sql`select status, count(*)::int as n from enquiries group by status`,
  ]);
  const status_counts = { all: 0 };
  for (const s of ENQUIRY_STATUS) status_counts[s] = 0;
  for (const r of countRows) {
    status_counts[r.status] = r.n;
    status_counts.all += r.n;
  }
  return c.json({ items: rows.map(toEnquiry), total, page, page_size: pageSize, status_counts });
});

r.get('/admin/enquiries/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const [row] = await sql`select * from enquiries where id = ${id}`;
  if (!row) throw new HttpError(404, 'Enquiry not found');
  return c.json(toEnquiry(row));
});

r.put('/admin/enquiries/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const data = adminUpdateSchema.parse(await c.req.json());
  const obj = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) obj[k] = v;
  if (Object.keys(obj).length === 0) throw new HttpError(400, 'No fields to update');
  const [row] = await sql`update enquiries set ${sql(obj, Object.keys(obj))} where id = ${id} returning *`;
  if (!row) throw new HttpError(404, 'Enquiry not found');
  return c.json(toEnquiry(row));
});

r.delete('/admin/enquiries/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const rows = await sql`delete from enquiries where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Enquiry not found');
  return c.json({ message: 'Enquiry deleted' });
});

r.post('/admin/enquiries/:id/convert', requireAdmin, async (c) => {
  const sql = getSql(c);
  const admin = c.get('admin');
  const id = parseId(c);
  const [enq] = await sql`select * from enquiries where id = ${id}`;
  if (!enq) throw new HttpError(404, 'Enquiry not found');

  const [setting] = await sql`select value from website_settings where key = 'currency'`;
  let cur = setting?.value;
  if (typeof cur === 'string' && cur.startsWith('"')) {
    try {
      cur = JSON.parse(cur);
    } catch {
      /* ignore */
    }
  }
  const currency = typeof cur === 'string' && cur.trim() ? cur.trim().toUpperCase().slice(0, 10) : 'INR';

  let serviceId = enq.service_id;
  if (serviceId) {
    const [s] = await sql`select id from services where id = ${serviceId}`;
    if (!s) serviceId = null;
  }

  const order = await sql.begin(async (tx) => {
    const [o] = await tx`
      insert into orders (
        enquiry_id, customer_name, customer_email, customer_whatsapp,
        service_id, service_name, currency, deadline, status
      ) values (
        ${enq.id}, ${enq.name}, ${enq.email}, ${enq.whatsapp},
        ${serviceId}, ${enq.service_name}, ${currency}, (select expected_delivery from enquiries where id = ${enq.id}), 'pending'
      ) returning *`;
    await tx`
      update enquiries set status = 'in_progress'
      where id = ${enq.id} and status in ('new', 'contacted', 'quotation_sent')`;
    await tx`
      insert into order_status_history (order_id, old_status, new_status, note, changed_by)
      values (${o.id}, ${null}, 'pending', ${'Created from enquiry ' + enq.tracking_code}, ${admin?.id ?? null})`;
    return o;
  });

  return c.json(toOrder(order), 201);
});

export default r;

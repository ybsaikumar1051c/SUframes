import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { HttpError } from '../lib/http.js';
import { toPackage } from '../lib/serialize.js';

const r = new Hono();

const nullableId = z
  .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
  .transform((v) => (v === '' || v === null ? null : v));

const packageSchema = z.object({
  service_id: nullableId.optional(),
  group_name: z.string().trim().min(1).max(150),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(5000).default(''),
  price: z.coerce.number().min(0).max(9999999999),
  discount_percent: z.coerce.number().min(0).max(100).default(0),
  currency: z.string().trim().min(1).max(10).default('INR'),
  is_starting_price: z.boolean().default(false),
  features: z.array(z.string().trim().max(300)).max(50).default([]),
  delivery_time: z.string().trim().max(80).nullable().optional(),
  revisions: z.string().trim().max(80).nullable().optional(),
  note: z.string().trim().max(2000).nullable().optional(),
  is_popular: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
});

const packagePartial = z.object({
  service_id: nullableId.optional(),
  group_name: z.string().trim().min(1).max(150).optional(),
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(5000).optional(),
  price: z.coerce.number().min(0).max(9999999999).optional(),
  discount_percent: z.coerce.number().min(0).max(100).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  is_starting_price: z.boolean().optional(),
  features: z.array(z.string().trim().max(300)).max(50).optional(),
  delivery_time: z.string().trim().max(80).nullable().optional(),
  revisions: z.string().trim().max(80).nullable().optional(),
  note: z.string().trim().max(2000).nullable().optional(),
  is_popular: z.boolean().optional(),
  is_active: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
});

const currencySchema = z.object({
  currency: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.string().regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter code (e.g. INR, USD)')),
  currency_symbol: z.string().trim().min(1).max(8),
});

function parseId(c) {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Pricing package not found');
  return id;
}

function toDbObject(sql, data) {
  const obj = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) obj[k] = v;
  if ('features' in obj) obj.features = JSON.stringify(obj.features ?? []);
  if (obj.currency) obj.currency = obj.currency.toUpperCase();
  return obj;
}

async function assertService(sql, serviceId) {
  if (serviceId == null) return;
  const [s] = await sql`select id from services where id = ${serviceId}`;
  if (!s) throw new HttpError(422, 'Selected service does not exist');
}

// ---------------- Public ----------------
r.get('/pricing', async (c) => {
  const sql = getSql(c);
  const raw = c.req.query('service_id');
  const serviceId = raw ? Number(raw) : null;
  const rows =
    serviceId && Number.isInteger(serviceId)
      ? await sql`select * from pricing_packages where is_active = true and service_id = ${serviceId} order by sort_order, id`
      : await sql`select * from pricing_packages where is_active = true order by sort_order, id`;
  return c.json(rows.map(toPackage));
});

// ---------------- Admin ----------------
r.get('/admin/pricing', requireAdmin, async (c) => {
  const sql = getSql(c);
  const rows = await sql`select * from pricing_packages order by sort_order, id`;
  return c.json(rows.map(toPackage));
});

// Must be registered before '/admin/pricing/:id'
r.put('/admin/pricing/currency', requireAdmin, async (c) => {
  const sql = getSql(c);
  const { currency, currency_symbol } = currencySchema.parse(await c.req.json());
  await sql.begin(async (tx) => {
    await tx`update pricing_packages set currency = ${currency}`;
    await tx`update services set currency = ${currency}`;
    await tx`
      insert into website_settings (key, value, updated_at)
      values ('currency', ${JSON.stringify(currency)}::jsonb, now()), ('currency_symbol', ${JSON.stringify(currency_symbol)}::jsonb, now())
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
  });
  return c.json({ currency, currency_symbol, message: 'Currency updated' });
});

r.get('/admin/pricing/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const [row] = await sql`select * from pricing_packages where id = ${id}`;
  if (!row) throw new HttpError(404, 'Pricing package not found');
  return c.json(toPackage(row));
});

r.post('/admin/pricing', requireAdmin, async (c) => {
  const sql = getSql(c);
  const data = packageSchema.parse(await c.req.json());
  if (data.service_id === undefined) data.service_id = null;
  await assertService(sql, data.service_id);
  const obj = toDbObject(sql, data);
  const [row] = await sql`insert into pricing_packages ${sql(obj, Object.keys(obj))} returning *`;
  return c.json(toPackage(row), 201);
});

r.put('/admin/pricing/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const data = packagePartial.parse(await c.req.json());
  const obj = toDbObject(sql, data);
  if (Object.keys(obj).length === 0) throw new HttpError(400, 'No fields to update');
  if ('service_id' in obj) await assertService(sql, obj.service_id);
  const [row] = await sql`update pricing_packages set ${sql(obj, Object.keys(obj))} where id = ${id} returning *`;
  if (!row) throw new HttpError(404, 'Pricing package not found');
  return c.json(toPackage(row));
});

r.delete('/admin/pricing/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const rows = await sql`delete from pricing_packages where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Pricing package not found');
  return c.json({ message: 'Pricing package deleted' });
});

export default r;

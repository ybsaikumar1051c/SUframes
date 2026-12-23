import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { HttpError } from '../lib/http.js';
import { toService, toPackage } from '../lib/serialize.js';
import { slugify } from '../lib/utils.js';

const r = new Hono();

const optText = (max) => z.string().trim().max(max);
const nullableUrl = z
  .union([z.string().trim().url().max(2000), z.literal(''), z.null()])
  .transform((v) => (v ? v : null));

const serviceSchema = z.object({
  title: z.string().trim().min(2).max(150),
  slug: z.string().trim().max(160).optional().nullable(),
  short_description: optText(300).default(''),
  description: optText(20000).default(''),
  icon: optText(60).default('Film'),
  image_url: nullableUrl.optional(),
  starting_price: z.coerce.number().min(0).max(9999999999).default(0),
  currency: z.string().trim().min(1).max(10).default('INR'),
  delivery_time: z.string().trim().max(80).nullable().optional(),
  features: z.array(z.string().trim().max(300)).max(50).default([]),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

const servicePartial = serviceSchema.partial().extend({
  title: z.string().trim().min(2).max(150).optional(),
  short_description: optText(300).optional(),
  description: optText(20000).optional(),
  icon: optText(60).optional(),
  starting_price: z.coerce.number().min(0).max(9999999999).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  features: z.array(z.string().trim().max(300)).max(50).optional(),
  sort_order: z.coerce.number().int().optional(),
  is_active: z.boolean().optional(),
});

function parseId(c) {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Service not found');
  return id;
}

async function uniqueSlug(sql, base, excludeId = null) {
  const root = slugify(base || '') || 'service';
  let candidate = root;
  for (let i = 2; i < 1000; i++) {
    const rows = excludeId
      ? await sql`select 1 from services where slug = ${candidate} and id <> ${excludeId} limit 1`
      : await sql`select 1 from services where slug = ${candidate} limit 1`;
    if (rows.length === 0) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

function toDbObject(sql, data) {
  const obj = { ...data };
  if ('features' in obj) obj.features = JSON.stringify(obj.features ?? []);
  if ('currency' in obj && obj.currency) obj.currency = obj.currency.toUpperCase();
  return obj;
}

// ---------------- Public ----------------
r.get('/services', async (c) => {
  const sql = getSql(c);
  const rows = await sql`select * from services where is_active = true order by sort_order, id`;
  return c.json(rows.map(toService));
});

r.get('/services/:slug', async (c) => {
  const sql = getSql(c);
  const slug = c.req.param('slug');
  const [row] = await sql`select * from services where slug = ${slug} and is_active = true limit 1`;
  if (!row) throw new HttpError(404, 'Service not found');
  const pkgs = await sql`
    select * from pricing_packages
    where service_id = ${row.id} and is_active = true
    order by sort_order, id`;
  return c.json({ ...toService(row), packages: pkgs.map(toPackage) });
});

// ---------------- Admin ----------------
r.get('/admin/services', requireAdmin, async (c) => {
  const sql = getSql(c);
  const rows = await sql`select * from services order by sort_order, id`;
  return c.json(rows.map(toService));
});

r.get('/admin/services/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const [row] = await sql`select * from services where id = ${id}`;
  if (!row) throw new HttpError(404, 'Service not found');
  return c.json(toService(row));
});

r.post('/admin/services', requireAdmin, async (c) => {
  const sql = getSql(c);
  const data = serviceSchema.parse(await c.req.json());
  data.slug = await uniqueSlug(sql, data.slug || data.title);
  if (data.image_url === undefined) data.image_url = null;
  const obj = toDbObject(sql, data);
  const [row] = await sql`insert into services ${sql(obj, Object.keys(obj))} returning *`;
  return c.json(toService(row), 201);
});

r.put('/admin/services/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const data = servicePartial.parse(await c.req.json());
  const obj = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) obj[k] = v;
  if (Object.keys(obj).length === 0) throw new HttpError(400, 'No fields to update');

  const [existing] = await sql`select id from services where id = ${id}`;
  if (!existing) throw new HttpError(404, 'Service not found');

  if ('slug' in obj) {
    if (obj.slug) obj.slug = await uniqueSlug(sql, obj.slug, id);
    else if (obj.title) obj.slug = await uniqueSlug(sql, obj.title, id);
    else delete obj.slug;
  }
  const dbObj = toDbObject(sql, obj);
  const [row] = await sql`update services set ${sql(dbObj, Object.keys(dbObj))} where id = ${id} returning *`;
  return c.json(toService(row));
});

r.delete('/admin/services/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const rows = await sql`delete from services where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Service not found');
  return c.json({ message: 'Service deleted' });
});

export default r;

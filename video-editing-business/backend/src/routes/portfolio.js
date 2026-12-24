import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { HttpError, readJson } from '../lib/http.js';
import { cloudinaryEnabled, deleteMedia, uploadFile } from '../lib/cloudinary.js';
import { downloadThumbnail } from '../lib/linkThumbnail.js';
import { toCategory, toVideo } from '../lib/serialize.js';
import { slugify } from '../lib/utils.js';

const r = new Hono();

const ASPECT = ['16:9', '9:16', '1:1', '4:5'];

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .url()
  .refine((v) => /^https?:\/\//i.test(v), 'URL must start with http:// or https://');
const nullableUrl = z
  .union([httpUrl, z.literal(''), z.null()])
  .transform((v) => (v ? v : null));
const nullableStr = (max) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .transform((v) => (v ? v : null));
const nullableId = z
  .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
  .transform((v) => (v === '' || v === null ? null : v));
const nullableDuration = z
  .union([z.coerce.number().int().min(0).max(1000000), z.literal(''), z.null()])
  .transform((v) => (v === '' || v === null ? null : v));

const categorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  sort_order: z.coerce.number().int().default(0),
});
const categoryPartial = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  sort_order: z.coerce.number().int().optional(),
});

const videoSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(''),
  category_id: nullableId.optional(),
  video_url: httpUrl,
  video_public_id: nullableStr(255).optional(),
  thumbnail_url: nullableUrl.optional(),
  thumbnail_public_id: nullableStr(255).optional(),
  duration_seconds: nullableDuration.optional(),
  aspect_ratio: z.enum(ASPECT).default('16:9'),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().optional(),
});
const videoPartial = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  category_id: nullableId.optional(),
  video_url: httpUrl.optional(),
  video_public_id: nullableStr(255).optional(),
  thumbnail_url: nullableUrl.optional(),
  thumbnail_public_id: nullableStr(255).optional(),
  duration_seconds: nullableDuration.optional(),
  aspect_ratio: z.enum(ASPECT).optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
});
const reorderSchema = z.object({
  ids: z.array(z.coerce.number().int().positive()).max(1000),
});

function parseId(c, label) {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, `${label} not found`);
  return id;
}

function clean(data) {
  const obj = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) obj[k] = v;
  return obj;
}

async function uniqueCategorySlug(sql, name, excludeId = null) {
  const root = slugify(name || '') || 'category';
  let candidate = root;
  for (let i = 2; i < 1000; i++) {
    const rows = excludeId
      ? await sql`select 1 from video_categories where slug = ${candidate} and id <> ${excludeId} limit 1`
      : await sql`select 1 from video_categories where slug = ${candidate} limit 1`;
    if (rows.length === 0) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

async function assertNameFree(sql, name, excludeId = null) {
  const rows = excludeId
    ? await sql`select 1 from video_categories where lower(name) = lower(${name}) and id <> ${excludeId} limit 1`
    : await sql`select 1 from video_categories where lower(name) = lower(${name}) limit 1`;
  if (rows.length) throw new HttpError(409, 'A category with this name already exists');
}

async function assertCategory(sql, id) {
  if (id == null) return;
  const [row] = await sql`select id from video_categories where id = ${id}`;
  if (!row) throw new HttpError(422, 'Selected category does not exist');
}

async function fetchVideo(sql, id) {
  const [row] = await sql`
    select v.*, vc.name as category_name, vc.slug as category_slug
    from portfolio_videos v
    left join video_categories vc on vc.id = v.category_id
    where v.id = ${id}`;
  return row;
}

async function listCategories(sql) {
  return sql`
    select vc.*,
      (select count(*)::int from portfolio_videos v where v.category_id = vc.id and v.is_active = true) as video_count
    from video_categories vc
    order by vc.sort_order, vc.id`;
}

// ---------------- Public ----------------
r.get('/categories', async (c) => {
  const sql = getSql(c);
  const rows = await listCategories(sql);
  return c.json(rows.map(toCategory));
});

r.get('/portfolio', async (c) => {
  const sql = getSql(c);
  const category = c.req.query('category') || null;
  const featured = c.req.query('featured') === 'true';
  const rows = await sql`
    select v.*, vc.name as category_name, vc.slug as category_slug
    from portfolio_videos v
    left join video_categories vc on vc.id = v.category_id
    where v.is_active = true
      ${category ? sql`and vc.slug = ${category}` : sql``}
      ${featured ? sql`and v.is_featured = true` : sql``}
    order by v.sort_order, v.id`;
  return c.json(rows.map(toVideo));
});

// ---------------- Admin: categories ----------------
r.get('/admin/categories', requireAdmin, async (c) => {
  const sql = getSql(c);
  const rows = await listCategories(sql);
  return c.json(rows.map(toCategory));
});

r.post('/admin/categories', requireAdmin, async (c) => {
  const sql = getSql(c);
  const data = categorySchema.parse(await c.req.json());
  await assertNameFree(sql, data.name);
  const slug = await uniqueCategorySlug(sql, data.name);
  const [row] = await sql`
    insert into video_categories (name, slug, sort_order)
    values (${data.name}, ${slug}, ${data.sort_order})
    returning *, 0 as video_count`;
  return c.json(toCategory(row), 201);
});

r.put('/admin/categories/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c, 'Category');
  const obj = clean(categoryPartial.parse(await c.req.json()));
  if (Object.keys(obj).length === 0) throw new HttpError(400, 'No fields to update');
  const [existing] = await sql`select id from video_categories where id = ${id}`;
  if (!existing) throw new HttpError(404, 'Category not found');
  if (obj.name) {
    await assertNameFree(sql, obj.name, id);
    obj.slug = await uniqueCategorySlug(sql, obj.name, id);
  }
  await sql`update video_categories set ${sql(obj, Object.keys(obj))} where id = ${id}`;
  const [row] = await sql`
    select vc.*,
      (select count(*)::int from portfolio_videos v where v.category_id = vc.id and v.is_active = true) as video_count
    from video_categories vc where vc.id = ${id}`;
  return c.json(toCategory(row));
});

r.delete('/admin/categories/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c, 'Category');
  const rows = await sql`delete from video_categories where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Category not found');
  return c.json({ message: 'Category deleted' });
});

// ---------------- Admin: portfolio ----------------
r.get('/admin/portfolio', requireAdmin, async (c) => {
  const sql = getSql(c);
  const rows = await sql`
    select v.*, vc.name as category_name, vc.slug as category_slug
    from portfolio_videos v
    left join video_categories vc on vc.id = v.category_id
    order by v.sort_order, v.id`;
  return c.json(rows.map(toVideo));
});

// Must be registered before '/admin/portfolio/:id'
r.put('/admin/portfolio/reorder', requireAdmin, async (c) => {
  const sql = getSql(c);
  const { ids } = reorderSchema.parse(await c.req.json());
  await sql.begin(async (tx) => {
    for (let i = 0; i < ids.length; i++) {
      await tx`update portfolio_videos set sort_order = ${i} where id = ${ids[i]}`;
    }
  });
  return c.json({ message: 'Order updated' });
});

// Copy the cover image of a YouTube / Instagram / Vimeo / Drive / Facebook link to Cloudinary.
r.post('/admin/portfolio/thumbnail-from-link', requireAdmin, async (c) => {
  const { url } = z.object({ url: httpUrl }).parse(await readJson(c));
  if (!cloudinaryEnabled(c.env)) throw new HttpError(503, 'Media uploads are not configured (set CLOUDINARY_* secrets)');
  const file = await downloadThumbnail(url);
  if (!file) throw new HttpError(404, 'Could not get a thumbnail from this link. Please upload one instead.');
  const up = await uploadFile(c.env, file, { resource_type: 'image', folder: 'portfolio' });
  return c.json({ url: up.url, public_id: up.public_id });
});

r.get('/admin/portfolio/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c, 'Video');
  const row = await fetchVideo(sql, id);
  if (!row) throw new HttpError(404, 'Video not found');
  return c.json(toVideo(row));
});

r.post('/admin/portfolio', requireAdmin, async (c) => {
  const sql = getSql(c);
  const data = clean(videoSchema.parse(await c.req.json()));
  if (!('category_id' in data)) data.category_id = null;
  await assertCategory(sql, data.category_id);
  if (data.sort_order === undefined) {
    const [{ next }] = await sql`select coalesce(max(sort_order), -1) + 1 as next from portfolio_videos`;
    data.sort_order = Number(next) || 0;
  }
  const [inserted] = await sql`insert into portfolio_videos ${sql(data, Object.keys(data))} returning id`;
  const row = await fetchVideo(sql, inserted.id);
  return c.json(toVideo(row), 201);
});

r.put('/admin/portfolio/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c, 'Video');
  const obj = clean(videoPartial.parse(await c.req.json()));
  if (Object.keys(obj).length === 0) throw new HttpError(400, 'No fields to update');
  if ('category_id' in obj) await assertCategory(sql, obj.category_id);
  const rows = await sql`update portfolio_videos set ${sql(obj, Object.keys(obj))} where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Video not found');
  const row = await fetchVideo(sql, id);
  return c.json(toVideo(row));
});

r.delete('/admin/portfolio/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c, 'Video');
  const [row] = await sql`delete from portfolio_videos where id = ${id} returning *`;
  if (!row) throw new HttpError(404, 'Video not found');
  if (cloudinaryEnabled(c.env)) {
    const tasks = [];
    if (row.video_public_id) tasks.push(deleteMedia(c.env, row.video_public_id, 'video'));
    if (row.thumbnail_public_id) tasks.push(deleteMedia(c.env, row.thumbnail_public_id, 'image'));
    if (tasks.length) {
      const p = Promise.allSettled(tasks).catch(() => {});
      try {
        c.executionCtx.waitUntil(p);
      } catch {
        /* no execution context (tests) */
      }
    }
  }
  return c.json({ message: 'Video deleted' });
});

export default r;

import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { HttpError } from '../lib/http.js';
import { toTestimonial } from '../lib/serialize.js';

const r = new Hono();

const nullableUrl = z
  .union([z.string().trim().url().max(2000), z.literal(''), z.null()])
  .transform((v) => (v ? v : null));
const nullableStr = (max) =>
  z.union([z.string().trim().max(max), z.null()]).transform((v) => (v ? v : null));

const testimonialSchema = z.object({
  customer_name: z.string().trim().min(1).max(120),
  customer_role: nullableStr(150).optional(),
  avatar_url: nullableUrl.optional(),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  review: z.string().trim().min(1).max(5000),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
  sort_order: z.coerce.number().int().default(0),
});
const testimonialPartial = z.object({
  customer_name: z.string().trim().min(1).max(120).optional(),
  customer_role: nullableStr(150).optional(),
  avatar_url: nullableUrl.optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  review: z.string().trim().min(1).max(5000).optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
});

function parseId(c) {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Testimonial not found');
  return id;
}

function clean(data) {
  const obj = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) obj[k] = v;
  return obj;
}

r.get('/testimonials', async (c) => {
  const sql = getSql(c);
  const featured = c.req.query('featured') === 'true';
  const rows = await sql`
    select * from testimonials
    where is_active = true ${featured ? sql`and is_featured = true` : sql``}
    order by sort_order, id`;
  return c.json(rows.map(toTestimonial));
});

r.get('/admin/testimonials', requireAdmin, async (c) => {
  const sql = getSql(c);
  const rows = await sql`select * from testimonials order by sort_order, id`;
  return c.json(rows.map(toTestimonial));
});

r.get('/admin/testimonials/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const [row] = await sql`select * from testimonials where id = ${id}`;
  if (!row) throw new HttpError(404, 'Testimonial not found');
  return c.json(toTestimonial(row));
});

r.post('/admin/testimonials', requireAdmin, async (c) => {
  const sql = getSql(c);
  const obj = clean(testimonialSchema.parse(await c.req.json()));
  const [row] = await sql`insert into testimonials ${sql(obj, Object.keys(obj))} returning *`;
  return c.json(toTestimonial(row), 201);
});

r.put('/admin/testimonials/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const obj = clean(testimonialPartial.parse(await c.req.json()));
  if (Object.keys(obj).length === 0) throw new HttpError(400, 'No fields to update');
  const [row] = await sql`update testimonials set ${sql(obj, Object.keys(obj))} where id = ${id} returning *`;
  if (!row) throw new HttpError(404, 'Testimonial not found');
  return c.json(toTestimonial(row));
});

r.delete('/admin/testimonials/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const rows = await sql`delete from testimonials where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Testimonial not found');
  return c.json({ message: 'Testimonial deleted' });
});

export default r;

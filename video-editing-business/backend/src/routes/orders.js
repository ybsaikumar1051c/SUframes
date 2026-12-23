import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { HttpError, parsePagination } from '../lib/http.js';
import { toOrder, toHistory } from '../lib/serialize.js';

const r = new Hono();

const ORDER_STATUS = ['pending', 'in_progress', 'review', 'revision', 'completed', 'delivered', 'cancelled'];

const nullableStr = (max) =>
  z.union([z.string().trim().max(max), z.null()]).transform((v) => (v ? v : null));
const nullableEmail = z
  .union([z.string().trim().toLowerCase().email().max(255), z.literal(''), z.null()])
  .transform((v) => (v ? v : null));
const nullableUrl = z
  .union([
    z.string().trim().max(2000).url().refine((v) => /^https?:\/\//i.test(v), 'URL must start with http:// or https://'),
    z.literal(''),
    z.null(),
  ])
  .transform((v) => (v ? v : null));
const nullableId = z
  .union([z.coerce.number().int().positive(), z.literal(''), z.null()])
  .transform((v) => (v === '' || v === null ? null : v));
const nullableDate = z
  .union([z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'), z.literal(''), z.null()])
  .transform((v) => (v ? v : null));
const money = z.coerce.number().min(0).max(9999999999);

const orderFields = {
  enquiry_id: nullableId.optional(),
  customer_name: z.string().trim().min(1).max(120),
  customer_email: nullableEmail.optional(),
  customer_whatsapp: nullableStr(40).optional(),
  service_id: nullableId.optional(),
  service_name: nullableStr(150).optional(),
  agreed_amount: money.default(0),
  advance_paid: money.default(0),
  currency: z.string().trim().min(1).max(10).transform((v) => v.toUpperCase()).optional(),
  deadline: nullableDate.optional(),
  status: z.enum(ORDER_STATUS).default('pending'),
  delivery_link: nullableUrl.optional(),
  admin_notes: nullableStr(10000).optional(),
};

const orderSchema = z.object({ ...orderFields, status_note: nullableStr(2000).optional() });
const orderPartial = z.object({
  enquiry_id: orderFields.enquiry_id,
  customer_name: z.string().trim().min(1).max(120).optional(),
  customer_email: orderFields.customer_email,
  customer_whatsapp: orderFields.customer_whatsapp,
  service_id: orderFields.service_id,
  service_name: orderFields.service_name,
  agreed_amount: money.optional(),
  advance_paid: money.optional(),
  currency: orderFields.currency,
  deadline: orderFields.deadline,
  status: z.enum(ORDER_STATUS).optional(),
  delivery_link: orderFields.delivery_link,
  admin_notes: orderFields.admin_notes,
  status_note: nullableStr(2000).optional(),
});

const AMOUNT_ERROR = 'Advance paid cannot be greater than the agreed amount';

function parseId(c) {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Order not found');
  return id;
}

function clean(data) {
  const obj = {};
  for (const [k, v] of Object.entries(data)) if (v !== undefined) obj[k] = v;
  return obj;
}

async function defaultCurrency(sql) {
  const [row] = await sql`select value from website_settings where key = 'currency'`;
  let v = row?.value;
  if (typeof v === 'string' && v.startsWith('"')) {
    try { v = JSON.parse(v); } catch { /* ignore */ }
  }
  return typeof v === 'string' && v.trim() ? v.trim().toUpperCase() : 'INR';
}

async function resolveRefs(sql, obj) {
  if (obj.service_id != null) {
    const [s] = await sql`select title from services where id = ${obj.service_id}`;
    if (!s) throw new HttpError(422, 'Selected service does not exist');
    if (!obj.service_name) obj.service_name = s.title;
  }
  if (obj.enquiry_id != null) {
    const [e] = await sql`select id from enquiries where id = ${obj.enquiry_id}`;
    if (!e) throw new HttpError(422, 'Linked enquiry does not exist');
  }
}

async function loadOrderDetail(sql, id) {
  const [row] = await sql`select * from orders where id = ${id}`;
  if (!row) return null;
  const history = await sql`
    select * from order_status_history where order_id = ${id} order by created_at desc, id desc`;
  return { ...toOrder(row), history: history.map(toHistory) };
}

r.get('/admin/orders', requireAdmin, async (c) => {
  const sql = getSql(c);
  const { page, pageSize, offset } = parsePagination(c);
  const status = c.req.query('status');
  const q = (c.req.query('q') || '').trim();
  if (status && !ORDER_STATUS.includes(status)) throw new HttpError(400, 'Invalid status filter');
  const like = `%${q}%`;
  const where = () => sql`
    where true
      ${status ? sql`and status = ${status}` : sql``}
      ${
        q
          ? sql`and (customer_name ilike ${like} or coalesce(customer_email,'') ilike ${like}
              or coalesce(customer_whatsapp,'') ilike ${like} or coalesce(service_name,'') ilike ${like})`
          : sql``
      }`;
  const [{ total }] = await sql`select count(*)::int as total from orders ${where()}`;
  const rows = await sql`
    select * from orders ${where()}
    order by created_at desc, id desc
    limit ${pageSize} offset ${offset}`;
  return c.json({ items: rows.map(toOrder), total, page, page_size: pageSize });
});

r.get('/admin/orders/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const order = await loadOrderDetail(sql, parseId(c));
  if (!order) throw new HttpError(404, 'Order not found');
  return c.json(order);
});

r.post('/admin/orders', requireAdmin, async (c) => {
  const sql = getSql(c);
  const admin = c.get('admin');
  const { status_note, ...data } = orderSchema.parse(await c.req.json());
  const obj = clean(data);
  if (obj.advance_paid > obj.agreed_amount) throw new HttpError(422, AMOUNT_ERROR);
  if (!obj.currency) obj.currency = await defaultCurrency(sql);
  await resolveRefs(sql, obj);

  const id = await sql.begin(async (tx) => {
    const [row] = await tx`insert into orders ${tx(obj, Object.keys(obj))} returning id, status`;
    await tx`
      insert into order_status_history (order_id, old_status, new_status, note, changed_by)
      values (${row.id}, ${null}, ${row.status}, ${status_note || 'Order created'}, ${admin?.id ?? null})`;
    return row.id;
  });
  return c.json(await loadOrderDetail(sql, id), 201);
});

r.put('/admin/orders/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const admin = c.get('admin');
  const id = parseId(c);
  const { status_note, ...data } = orderPartial.parse(await c.req.json());
  const obj = clean(data);
  if (Object.keys(obj).length === 0 && !status_note) throw new HttpError(400, 'No fields to update');

  const [existing] = await sql`select * from orders where id = ${id}`;
  if (!existing) throw new HttpError(404, 'Order not found');

  const agreed = obj.agreed_amount ?? Number(existing.agreed_amount);
  const advance = obj.advance_paid ?? Number(existing.advance_paid);
  if (advance > agreed) throw new HttpError(422, AMOUNT_ERROR);
  if ('service_id' in obj && obj.service_id !== existing.service_id) {
    if (!('service_name' in obj)) obj.service_name = null;
  }
  await resolveRefs(sql, obj);

  const statusChanged = obj.status && obj.status !== existing.status;
  await sql.begin(async (tx) => {
    if (Object.keys(obj).length) {
      await tx`update orders set ${tx(obj, Object.keys(obj))} where id = ${id}`;
    }
    if (statusChanged) {
      await tx`
        insert into order_status_history (order_id, old_status, new_status, note, changed_by)
        values (${id}, ${existing.status}, ${obj.status}, ${status_note || null}, ${admin?.id ?? null})`;
    }
  });
  return c.json(await loadOrderDetail(sql, id));
});

r.delete('/admin/orders/:id', requireAdmin, async (c) => {
  const sql = getSql(c);
  const id = parseId(c);
  const rows = await sql`delete from orders where id = ${id} returning id`;
  if (rows.length === 0) throw new HttpError(404, 'Order not found');
  return c.json({ message: 'Order deleted' });
});

export default r;

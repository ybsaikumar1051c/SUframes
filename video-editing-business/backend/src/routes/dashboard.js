import { Hono } from 'hono';
import { getSql } from '../lib/db.js';
import { requireAdmin } from '../lib/security.js';
import { toEnquiry, toOrder, money } from '../lib/serialize.js';

const r = new Hono();

const ENQUIRY_STATUSES = ['new', 'contacted', 'quotation_sent', 'in_progress', 'completed', 'cancelled'];
const ORDER_STATUSES = ['pending', 'in_progress', 'review', 'revision', 'completed', 'delivered', 'cancelled'];

r.get('/admin/dashboard', requireAdmin, async (c) => {
  const sql = getSql(c);
  const [counts, enqByStatus, ordByStatus, byMonth, recent, upcoming] = await Promise.all([
    sql`
      SELECT
        (SELECT COUNT(*)::int FROM enquiries) AS total_enquiries,
        (SELECT COUNT(*)::int FROM enquiries WHERE status = 'new') AS new_enquiries,
        (SELECT COUNT(*)::int FROM orders WHERE status IN ('pending','in_progress','review','revision')) AS pending_orders,
        (SELECT COUNT(*)::int FROM orders WHERE status IN ('completed','delivered')) AS completed_orders,
        (SELECT COUNT(*)::int FROM services) AS total_services,
        (SELECT COUNT(*)::int FROM portfolio_videos) AS total_portfolio_videos,
        (SELECT COUNT(*)::int FROM testimonials) AS total_testimonials,
        (SELECT COALESCE(SUM(agreed_amount), 0) FROM orders WHERE status IN ('completed','delivered')) AS total_revenue,
        (SELECT COALESCE(SUM(remaining_amount), 0) FROM orders WHERE status <> 'cancelled') AS outstanding_amount`,
    sql`SELECT status, COUNT(*)::int AS count FROM enquiries GROUP BY status`,
    sql`SELECT status, COUNT(*)::int AS count FROM orders GROUP BY status`,
    sql`
      SELECT to_char(m.month, 'YYYY-MM') AS month, COUNT(e.id)::int AS count
      FROM generate_series(date_trunc('month', NOW()) - INTERVAL '5 months', date_trunc('month', NOW()), INTERVAL '1 month') AS m(month)
      LEFT JOIN enquiries e ON date_trunc('month', e.created_at) = m.month
      GROUP BY m.month ORDER BY m.month`,
    sql`SELECT * FROM enquiries ORDER BY created_at DESC, id DESC LIMIT 5`,
    sql`
      SELECT * FROM orders
      WHERE deadline IS NOT NULL AND status NOT IN ('completed','delivered','cancelled')
      ORDER BY deadline ASC, id ASC LIMIT 5`,
  ]);
  const k = counts[0];
  const toMap = (rows) => Object.fromEntries(rows.map((x) => [x.status, x.count]));
  const em = toMap(enqByStatus);
  const om = toMap(ordByStatus);
  return c.json({
    total_enquiries: k.total_enquiries,
    new_enquiries: k.new_enquiries,
    pending_orders: k.pending_orders,
    completed_orders: k.completed_orders,
    total_services: k.total_services,
    total_portfolio_videos: k.total_portfolio_videos,
    total_testimonials: k.total_testimonials,
    total_revenue: money(k.total_revenue),
    outstanding_amount: money(k.outstanding_amount),
    enquiries_by_status: ENQUIRY_STATUSES.map((s) => ({ status: s, count: em[s] || 0 })),
    orders_by_status: ORDER_STATUSES.map((s) => ({ status: s, count: om[s] || 0 })),
    enquiries_by_month: byMonth.map((x) => ({ month: x.month, count: x.count })),
    recent_enquiries: recent.map(toEnquiry),
    upcoming_deadlines: upcoming.map(toOrder),
  });
});

export default r;

import { Hono } from 'hono';
import { getSql } from '../lib/db.js';
import { getPublicSettings } from '../lib/settings.js';
import { toService, toPackage, toCategory, toVideo, toTestimonial } from '../lib/serialize.js';

const r = new Hono();

r.get('/health', (c) => c.json({ status: 'ok' }));

r.get('/bootstrap', async (c) => {
  const sql = getSql(c);
  const [settings, services, pricing, categories, portfolio, testimonials] = await Promise.all([
    getPublicSettings(sql),
    sql`SELECT * FROM services WHERE is_active = TRUE ORDER BY sort_order, id`,
    sql`SELECT * FROM pricing_packages WHERE is_active = TRUE ORDER BY sort_order, id`,
    sql`
      SELECT vc.*, COUNT(pv.id)::int AS video_count
      FROM video_categories vc
      LEFT JOIN portfolio_videos pv ON pv.category_id = vc.id AND pv.is_active = TRUE
      GROUP BY vc.id ORDER BY vc.sort_order, vc.id`,
    sql`
      SELECT pv.*, vc.name AS category_name, vc.slug AS category_slug
      FROM portfolio_videos pv
      LEFT JOIN video_categories vc ON vc.id = pv.category_id
      WHERE pv.is_active = TRUE ORDER BY pv.sort_order, pv.id`,
    sql`SELECT * FROM testimonials WHERE is_active = TRUE ORDER BY sort_order, id`,
  ]);
  c.header('Cache-Control', 'no-store');
  return c.json({
    settings,
    services: services.map(toService),
    pricing: pricing.map(toPackage),
    categories: categories.map(toCategory),
    portfolio: portfolio.map(toVideo),
    testimonials: testimonials.map(toTestimonial),
  });
});

export default r;

import { toSocial } from './serialize.js';

/** All website_settings as a flat {key: value} object. */
export async function getAllSettings(sql) {
  const rows = await sql`SELECT key, value FROM website_settings ORDER BY key`;
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export async function getActiveSocialLinks(sql) {
  const rows = await sql`SELECT * FROM social_links WHERE is_active = TRUE ORDER BY sort_order, id`;
  return rows.map(toSocial);
}

export async function getAllSocialLinks(sql) {
  const rows = await sql`SELECT * FROM social_links ORDER BY sort_order, id`;
  return rows.map(toSocial);
}

/** Public settings payload: settings + active social_links. */
export async function getPublicSettings(sql) {
  const [settings, social] = await Promise.all([getAllSettings(sql), getActiveSocialLinks(sql)]);
  return { ...settings, social_links: social };
}

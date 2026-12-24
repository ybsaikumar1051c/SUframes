// Row → JSON shape converters (see CONTRACT.md "Object shapes").
// postgres.js returns NUMERIC/BIGINT as strings, DATE/TIMESTAMPTZ as Date objects.

export const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
export const int = (v) => (v === null || v === undefined || v === '' ? null : parseInt(v, 10));
export const money = (v) => (v === null || v === undefined || v === '' ? 0 : Math.round(Number(v) * 100) / 100);

export function iso(v) {
  if (v === null || v === undefined) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function dateOnly(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

function arr(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try {
      const p = JSON.parse(v);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  }
  return [];
}

const stamps = (r) => ({ created_at: iso(r.created_at), updated_at: iso(r.updated_at) });

export function toService(r) {
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    slug: r.slug,
    short_description: r.short_description ?? '',
    description: r.description ?? '',
    icon: r.icon,
    image_url: r.image_url ?? null,
    starting_price: money(r.starting_price),
    currency: r.currency,
    delivery_time: r.delivery_time ?? null,
    features: arr(r.features),
    sort_order: r.sort_order ?? 0,
    is_active: !!r.is_active,
    ...stamps(r),
  };
}

export function finalPrice(price, discount) {
  const p = Number(price) || 0;
  const d = Number(discount) || 0;
  return Math.round(p * (1 - d / 100) * 100) / 100;
}

export function toPackage(r) {
  if (!r) return null;
  return {
    id: r.id,
    service_id: r.service_id ?? null,
    group_name: r.group_name,
    name: r.name,
    description: r.description ?? '',
    price: money(r.price),
    discount_percent: money(r.discount_percent),
    final_price: finalPrice(r.price, r.discount_percent),
    currency: r.currency,
    is_starting_price: !!r.is_starting_price,
    features: arr(r.features),
    delivery_time: r.delivery_time ?? null,
    revisions: r.revisions ?? null,
    note: r.note ?? null,
    is_popular: !!r.is_popular,
    is_active: !!r.is_active,
    sort_order: r.sort_order ?? 0,
    ...stamps(r),
  };
}

export function toCategory(r) {
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    sort_order: r.sort_order ?? 0,
    video_count: int(r.video_count) ?? 0,
    ...stamps(r),
  };
}

export function toVideo(r) {
  if (!r) return null;
  let category = null;
  if (r.category && typeof r.category === 'object') category = r.category;
  else if (r.category_id && (r.category_name || r.category_slug)) {
    category = { id: r.category_id, name: r.category_name ?? null, slug: r.category_slug ?? null };
  }
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? '',
    category_id: r.category_id ?? null,
    category,
    video_url: r.video_url,
    video_public_id: r.video_public_id ?? null,
    thumbnail_url: r.thumbnail_url ?? null,
    thumbnail_public_id: r.thumbnail_public_id ?? null,
    duration_seconds: int(r.duration_seconds),
    aspect_ratio: r.aspect_ratio,
    is_featured: !!r.is_featured,
    is_active: !!r.is_active,
    sort_order: r.sort_order ?? 0,
    ...stamps(r),
  };
}

export function toTestimonial(r) {
  if (!r) return null;
  return {
    id: r.id,
    customer_name: r.customer_name,
    customer_role: r.customer_role ?? null,
    avatar_url: r.avatar_url ?? null,
    rating: int(r.rating) ?? 5,
    review: r.review,
    is_featured: !!r.is_featured,
    is_active: !!r.is_active,
    sort_order: r.sort_order ?? 0,
    ...stamps(r),
  };
}

export function toSocial(r) {
  if (!r) return null;
  return {
    id: r.id,
    platform: r.platform,
    label: r.label,
    url: r.url,
    sort_order: r.sort_order ?? 0,
    is_active: !!r.is_active,
    ...stamps(r),
  };
}

export function toEnquiry(r) {
  if (!r) return null;
  return {
    id: r.id,
    tracking_code: r.tracking_code,
    name: r.name,
    email: r.email,
    whatsapp: r.whatsapp,
    service_id: r.service_id ?? null,
    service_name: r.service_name ?? null,
    video_duration: r.video_duration ?? null,
    requirements: r.requirements,
    reference_url: r.reference_url ?? null,
    expected_delivery: dateOnly(r.expected_delivery),
    budget: num(r.budget),
    attachments: arr(r.attachments),
    status: r.status,
    admin_notes: r.admin_notes ?? null,
    ...stamps(r),
  };
}

export function toOrder(r) {
  if (!r) return null;
  return {
    id: r.id,
    enquiry_id: r.enquiry_id ?? null,
    customer_name: r.customer_name,
    customer_email: r.customer_email ?? null,
    customer_whatsapp: r.customer_whatsapp ?? null,
    service_id: r.service_id ?? null,
    service_name: r.service_name ?? null,
    agreed_amount: money(r.agreed_amount),
    advance_paid: money(r.advance_paid),
    remaining_amount: money(r.remaining_amount),
    currency: r.currency,
    deadline: dateOnly(r.deadline),
    status: r.status,
    delivery_link: r.delivery_link ?? null,
    admin_notes: r.admin_notes ?? null,
    ...stamps(r),
  };
}

export function toHistory(r) {
  if (!r) return null;
  return {
    id: r.id,
    old_status: r.old_status ?? null,
    new_status: r.new_status,
    note: r.note ?? null,
    changed_by: r.changed_by ?? null,
    created_at: iso(r.created_at),
  };
}

export function toAdmin(r) {
  if (!r) return null;
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    phone: r.phone ?? null,
    avatar_url: r.avatar_url ?? null,
    last_login_at: iso(r.last_login_at),
    created_at: iso(r.created_at),
  };
}

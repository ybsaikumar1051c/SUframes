import { escapeHtml } from './utils.js';

export async function sendEmail(env, { to, subject, html }) {
  if (!to) {
    console.log(`[email] skipped (no recipient): ${subject}`);
    return false;
  }
  if (!env?.RESEND_API_KEY) {
    console.log(`[email] (RESEND_API_KEY not set) to=${to} subject=${subject}\n${html}`);
    return false;
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM || 'SUframes <onboarding@resend.dev>',
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
      }),
    });
    if (!res.ok) {
      console.error('[email] Resend error', res.status, await res.text().catch(() => ''));
      return false;
    }
    return true;
  } catch (e) {
    console.error('[email] send failed', e?.message);
    return false;
  }
}

const row = (label, value) =>
  `<tr><td style="padding:6px 12px;color:#666;vertical-align:top"><b>${escapeHtml(label)}</b></td>` +
  `<td style="padding:6px 12px;white-space:pre-wrap">${escapeHtml(value ?? '-')}</td></tr>`;

/**
 * @param env
 * @param enquiry  enquiry object (serialized or row)
 * @param fallbackTo optional address (e.g. settings.email) if ADMIN_NOTIFY_EMAIL unset
 */
export async function notifyAdminNewEnquiry(env, enquiry, fallbackTo) {
  const e = enquiry || {};
  console.log(`[enquiry] new ${e.tracking_code} from ${e.name} <${e.email}> service=${e.service_name || '-'}`);
  const to = env?.ADMIN_NOTIFY_EMAIL || fallbackTo;
  const attachments = Array.isArray(e.attachments) ? e.attachments : [];
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:640px">
    <h2 style="margin:0 0 12px">New enquiry ${escapeHtml(e.tracking_code)}</h2>
    <table style="border-collapse:collapse;width:100%;font-size:14px">
      ${row('Tracking code', e.tracking_code)}
      ${row('Name', e.name)}
      ${row('Email', e.email)}
      ${row('WhatsApp', e.whatsapp)}
      ${row('Service', e.service_name)}
      ${row('Video duration', e.video_duration)}
      ${row('Expected delivery', e.expected_delivery)}
      ${row('Reference URL', e.reference_url)}
      ${row('Requirements', e.requirements)}
      ${row('Attachments', attachments.map((a) => a.url).join('\n') || '-')}
    </table>
    ${env?.FRONTEND_URL ? `<p><a href="${escapeHtml(env.FRONTEND_URL)}/admin/enquiries">Open admin panel</a></p>` : ''}
  </div>`;
  return sendEmail(env, { to, subject: `New enquiry ${e.tracking_code || ''} - ${e.name || ''}`.trim(), html });
}

export async function sendPasswordReset(env, admin, link) {
  if (!env?.RESEND_API_KEY) console.log(`[password-reset] link for ${admin?.email}: ${link}`);
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px">
    <h2>Reset your admin password</h2>
    <p>Hi ${escapeHtml(admin?.name || 'Admin')},</p>
    <p>Click the link below to set a new password. It expires in 30 minutes.</p>
    <p><a href="${escapeHtml(link)}" style="display:inline-block;padding:10px 18px;background:#8b5cf6;color:#fff;border-radius:8px;text-decoration:none">Reset password</a></p>
    <p style="color:#666;font-size:12px">If you did not request this, you can ignore this email.</p>
  </div>`;
  return sendEmail(env, { to: admin?.email, subject: 'Reset your admin password', html });
}

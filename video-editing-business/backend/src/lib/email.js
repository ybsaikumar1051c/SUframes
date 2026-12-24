import { escapeHtml } from './utils.js';

/*
 * Email delivery. Two providers, picked by which secrets are set:
 *   1. SMTP (e.g. Gmail): SMTP_USER + SMTP_PASS  [+ SMTP_HOST, SMTP_PORT]
 *      Gmail needs an App Password (Google account > Security > 2-Step Verification > App passwords).
 *      Can email any address without owning a domain.
 *   2. Resend: RESEND_API_KEY [+ MAIL_FROM]. Without a verified domain, Resend only
 *      delivers to the Resend account's own address, so customer emails need a domain.
 * With neither set, emails are only logged.
 */

const isSmtp = (env) => !!(env?.SMTP_USER && env?.SMTP_PASS);
export const emailEnabled = (env) => isSmtp(env) || !!env?.RESEND_API_KEY;

/** "Name <a@b.c>" -> { name, email } */
function parseAddress(s) {
  const m = /^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/.exec(s || '');
  return m ? { name: m[1].replace(/^"|"$/g, '') || undefined, email: m[2] } : { email: String(s || '').trim() };
}

/*
 * Sender display name. A name that looks like a domain ("SU.FRAMES") but is sent from
 * gmail.com reads as spoofing to spam filters, so dots are replaced with spaces.
 */
const displayName = (name) => String(name || 'SU FRAMES').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();

/** Hostname we greet the SMTP server with; the library default "[127.0.0.1]" is a spam signal. */
const ehloName = (env) => {
  try { return new URL(env.FRONTEND_URL).hostname; } catch { return 'suframes.vercel.app'; }
};

async function sendViaSmtp(env, { to, subject, html, text, replyTo, fromName }) {
  const { WorkerMailer } = await import('worker-mailer');
  const port = Number(env.SMTP_PORT || 465);
  const from = { name: displayName(fromName || parseAddress(env.MAIL_FROM).name), email: env.SMTP_USER };
  // Reply-To equal to the sender adds nothing and is a mild spam signal.
  const reply = replyTo && String(replyTo).toLowerCase() !== String(env.SMTP_USER).toLowerCase() ? replyTo : undefined;
  await WorkerMailer.send(
    {
      host: env.SMTP_HOST || 'smtp.gmail.com',
      port,
      secure: port === 465,
      startTls: port !== 465,
      credentials: { username: env.SMTP_USER, password: String(env.SMTP_PASS).replace(/\s+/g, '') },
      authType: 'plain',
      name: ehloName(env),
      socketTimeoutMs: 15000,
      responseTimeoutMs: 15000,
    },
    { from, to, subject, html, text, ...(reply ? { reply } : {}) },
  );
}

async function sendViaResend(env, { to, subject, html, text, replyTo, fromName }) {
  const base = parseAddress(env.MAIL_FROM || 'SU.FRAMES <onboarding@resend.dev>');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: `${displayName(fromName || base.name)} <${base.email}>`,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => '')}`);
}

export async function sendEmail(env, msg) {
  const { to, subject } = msg;
  if (!to) {
    console.log(`[email] skipped (no recipient): ${subject}`);
    return false;
  }
  if (!emailEnabled(env)) {
    console.log(`[email] (no email provider configured) to=${to} subject=${subject}`);
    return false;
  }
  try {
    if (isSmtp(env)) await sendViaSmtp(env, msg);
    else await sendViaResend(env, msg);
    console.log(`[email] sent to=${to} subject=${subject}`);
    return true;
  } catch (e) {
    console.error('[email] send failed', to, e?.message || e);
    return false;
  }
}

// ---------------------------------------------------------------- templates

const GOLD = '#d4a53c';

function layout(title, bodyHtml, businessName = 'SU.FRAMES') {
  return `<!doctype html><html><body style="margin:0;background:#0b0a08;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#e9e4d8">
  <div style="max-width:600px;margin:0 auto;background:#15130f;border:1px solid #3a3122;border-radius:16px;overflow:hidden">
    <div style="padding:22px 28px;border-bottom:1px solid #3a3122">
      <div style="font-size:22px;font-weight:bold;letter-spacing:1px;color:#fff">${escapeHtml(businessName)}</div>
    </div>
    <div style="padding:28px">
      <h1 style="margin:0 0 16px;font-size:22px;color:#fff">${escapeHtml(title)}</h1>
      ${bodyHtml}
    </div>
  </div>
  </body></html>`;
}

const button = (href, label) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;background:${GOLD};color:#0b0a08;border-radius:999px;text-decoration:none;font-weight:bold">${escapeHtml(label)}</a>`;

const row = (label, value) =>
  `<tr><td style="padding:8px 12px;color:#9a917f;vertical-align:top;white-space:nowrap"><b>${escapeHtml(label)}</b></td>` +
  `<td style="padding:8px 12px;white-space:pre-wrap;color:#e9e4d8">${escapeHtml(value || '-')}</td></tr>`;

const money = (amount, settings = {}) => {
  if (amount === null || amount === undefined || amount === '') return null;
  const n = Number(amount);
  if (!Number.isFinite(n)) return null;
  const symbol = typeof settings.currency_symbol === 'string' && settings.currency_symbol ? settings.currency_symbol : '₹';
  return `${symbol}${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

const waLink = (num) => {
  const d = String(num || '').replace(/\D/g, '');
  return d ? `https://wa.me/${d}` : null;
};

/**
 * Email to the studio about a new enquiry.
 * Recipient: ADMIN_NOTIFY_EMAIL, else the contact email from website settings.
 */
export async function notifyAdminNewEnquiry(env, enquiry, settings = {}) {
  const e = enquiry || {};
  console.log(`[enquiry] new ${e.tracking_code} from ${e.name} <${e.email}> service=${e.service_name || '-'}`);
  const to = env?.ADMIN_NOTIFY_EMAIL || (typeof settings.email === 'string' ? settings.email : undefined);
  const attachments = Array.isArray(e.attachments) ? e.attachments : [];
  const customerWa = waLink(e.whatsapp);
  const body = `
    <p style="margin:0 0 16px;color:#c9c1b0">A new request was submitted on the website.</p>
    <table style="border-collapse:collapse;width:100%;font-size:14px;background:#0f0e0b;border-radius:12px">
      ${row('Tracking code', e.tracking_code)}
      ${row('Name', e.name)}
      ${row('Email', e.email)}
      ${row('WhatsApp', e.whatsapp)}
      ${row('Service', e.service_name)}
      ${row('Video duration', e.video_duration)}
      ${row('Expected delivery', e.expected_delivery)}
      ${row("Customer's budget", money(e.budget, settings) ? `${money(e.budget, settings)} (customer's offer)` : 'Not given')}
      ${row('Reference URL', e.reference_url)}
      ${row('Requirements', e.requirements)}
      ${row('Attachments', attachments.map((a) => a.url).join('\n'))}
    </table>
    <p style="margin:24px 0 0">
      ${env?.FRONTEND_URL ? button(`${env.FRONTEND_URL}/admin/enquiries?id=${e.id}`, 'Open in admin panel') : ''}
      ${customerWa ? `&nbsp; <a href="${customerWa}" style="color:${GOLD}">Reply on WhatsApp</a>` : ''}
    </p>
    <p style="margin:16px 0 0;font-size:12px;color:#7d7566">Reply to this email to answer the customer directly.</p>`;
  return sendEmail(env, {
    to,
    replyTo: e.email || undefined,
    subject: `New request ${e.tracking_code || ''} - ${e.name || ''}`.trim(),
    html: layout(`New request ${e.tracking_code || ''}`, body, settings.business_name),
    text: `New request ${e.tracking_code}\nName: ${e.name}\nEmail: ${e.email}\nWhatsApp: ${e.whatsapp}\nService: ${e.service_name || '-'}\nCustomer's budget: ${money(e.budget, settings) || 'Not given'}\n\n${e.requirements || ''}`,
  });
}

/**
 * Confirmation email to the customer.
 * Deliberately written like a plain personal reply: spam filters score designed
 * "your tracking code + big Track button + link" emails like delivery scams, so this
 * uses simple text, one link whose visible text matches its address, no button,
 * and a personal subject line.
 */
export async function sendCustomerConfirmation(env, enquiry, settings = {}) {
  const e = enquiry || {};
  if (!e.email) return false;
  const business = settings.business_name || 'SU.FRAMES';
  const firstName = String(e.name || '').trim().split(/\s+/)[0] || 'there';
  const site = env?.FRONTEND_URL || '';
  const siteHost = (() => { try { return new URL(site).host; } catch { return ''; } })();
  const trackUrl = site ? `${site}/track?code=${encodeURIComponent(e.tracking_code || '')}` : '';
  const phone = typeof settings.phone === 'string' && settings.phone.trim()
    ? settings.phone.trim()
    : settings.whatsapp_number ? `+${String(settings.whatsapp_number).replace(/\D/g, '')}` : '';
  const replyTo = env?.ADMIN_NOTIFY_EMAIL || (typeof settings.email === 'string' ? settings.email : undefined);
  const about = e.service_name ? ` about ${escapeHtml(e.service_name)}` : '';

  const html = `<!doctype html><html><body style="margin:0;padding:16px;background:#ffffff">
<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222222;max-width:560px">
<p style="margin:0 0 14px">Hi ${escapeHtml(firstName)},</p>
<p style="margin:0 0 14px">Thank you for contacting ${escapeHtml(business)}${about}. We have received your details and will get back to you within a few hours with a quote.</p>
<p style="margin:0 0 14px">Your reference number is <b>${escapeHtml(e.tracking_code)}</b>.${trackUrl ? ` You can check the status of your request any time at <a href="${escapeHtml(trackUrl)}" style="color:#8f6620">${escapeHtml(siteHost)}</a> using this number and your email address.` : ''}</p>
<p style="margin:0 0 14px">If you would like to talk sooner, just reply to this email${phone ? ` or message us on WhatsApp at ${escapeHtml(phone)}` : ''}.</p>
<p style="margin:0">Thanks,<br>Team ${escapeHtml(business)}</p>
</div></body></html>`;

  const text = [
    `Hi ${firstName},`,
    '',
    `Thank you for contacting ${business}${e.service_name ? ` about ${e.service_name}` : ''}. We have received your details and will get back to you within a few hours with a quote.`,
    '',
    `Your reference number is ${e.tracking_code}.${trackUrl ? ` You can check the status of your request any time at ${trackUrl} using this number and your email address.` : ''}`,
    '',
    `If you would like to talk sooner, just reply to this email${phone ? ` or message us on WhatsApp at ${phone}` : ''}.`,
    '',
    'Thanks,',
    `Team ${business}`,
  ].join('\n');

  return sendEmail(env, {
    to: e.email,
    replyTo,
    fromName: business,
    subject: `Thanks for contacting ${business}, ${firstName}`,
    html,
    text,
  });
}

export async function sendPasswordReset(env, admin, link) {
  if (!emailEnabled(env)) console.log(`[password-reset] link for ${admin?.email}: ${link}`);
  const body = `
    <p style="margin:0 0 16px;color:#c9c1b0">Hi ${escapeHtml(admin?.name || 'Admin')},</p>
    <p style="margin:0 0 20px;color:#c9c1b0">Click the button below to set a new password. It expires in 30 minutes.</p>
    <p>${button(link, 'Reset password')}</p>
    <p style="margin:20px 0 0;color:#7d7566;font-size:12px">If you did not request this, you can ignore this email.</p>`;
  return sendEmail(env, { to: admin?.email, subject: 'Reset your admin password', html: layout('Reset your admin password', body) });
}

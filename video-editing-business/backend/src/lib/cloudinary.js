import { HttpError } from './http.js';

const PREFIX = 'suframes';

export function cloudinaryEnabled(env) {
  return !!(env?.CLOUDINARY_CLOUD_NAME && env?.CLOUDINARY_API_KEY && env?.CLOUDINARY_API_SECRET);
}

function assertEnabled(env) {
  if (!cloudinaryEnabled(env)) {
    throw new HttpError(503, 'Media uploads are not configured (set CLOUDINARY_* secrets)');
  }
}

/** "portfolio" → "suframes/portfolio" (sanitized). */
export function resolveFolder(folder) {
  const clean = String(folder || 'uploads')
    .toLowerCase()
    .replace(/^suframes\/?/, '')
    .replace(/[^a-z0-9_\-/]/g, '')
    .replace(/\/{2,}/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .slice(0, 80);
  return `${PREFIX}/${clean || 'uploads'}`;
}

function normType(resource_type) {
  return ['image', 'video', 'raw', 'auto'].includes(resource_type) ? resource_type : 'auto';
}

async function sha1Hex(str) {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Cloudinary signature: SHA-1 of sorted "k=v&k2=v2" + api_secret. */
export async function signParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return sha1Hex(toSign + apiSecret);
}

export async function signUpload(env, { resource_type = 'image', folder } = {}) {
  assertEnabled(env);
  const rt = normType(resource_type);
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = resolveFolder(folder);
  const signature = await signParams({ folder: fullFolder, timestamp }, env.CLOUDINARY_API_SECRET);
  return {
    mode: 'cloudinary',
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder: fullFolder,
    resource_type: rt,
    upload_url: `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${rt}/upload`,
  };
}

/** Upload a File/Blob from the Worker → {url, public_id, resource_type}. */
export async function uploadFile(env, file, { resource_type = 'auto', folder } = {}) {
  assertEnabled(env);
  const rt = normType(resource_type);
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = resolveFolder(folder);
  const signature = await signParams({ folder: fullFolder, timestamp }, env.CLOUDINARY_API_SECRET);
  const form = new FormData();
  form.append('file', file, file?.name || 'upload');
  form.append('api_key', env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('folder', fullFolder);
  form.append('signature', signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${rt}/upload`, {
    method: 'POST',
    body: form,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok || !data.secure_url) {
    console.error('Cloudinary upload failed', res.status, data?.error?.message);
    throw new HttpError(502, `Upload failed: ${data?.error?.message || 'media service error'}`);
  }
  return { url: data.secure_url, public_id: data.public_id, resource_type: data.resource_type || rt };
}

/** Best-effort delete; never throws. */
export async function deleteMedia(env, public_id, resource_type = 'image') {
  if (!public_id || !cloudinaryEnabled(env)) return false;
  try {
    const rt = ['image', 'video', 'raw'].includes(resource_type) ? resource_type : 'image';
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await signParams({ public_id, timestamp }, env.CLOUDINARY_API_SECRET);
    const form = new FormData();
    form.append('public_id', public_id);
    form.append('timestamp', String(timestamp));
    form.append('api_key', env.CLOUDINARY_API_KEY);
    form.append('signature', signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${rt}/destroy`, {
      method: 'POST',
      body: form,
    });
    return res.ok;
  } catch (e) {
    console.error('Cloudinary delete failed', e?.message);
    return false;
  }
}

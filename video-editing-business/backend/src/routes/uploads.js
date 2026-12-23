import { Hono } from 'hono';
import { z } from 'zod';
import { HttpError, readJson } from '../lib/http.js';
import { requireAdmin } from '../lib/security.js';
import { cloudinaryEnabled, signUpload, uploadFile } from '../lib/cloudinary.js';

const r = new Hono();

const NOT_CONFIGURED = 'Media uploads are not configured (set CLOUDINARY_* secrets)';
const MB = 1024 * 1024;

const RULES = {
  image: {
    max: 10 * MB,
    exts: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    mimes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    label: 'Images must be JPG, PNG, WEBP or GIF up to 10 MB',
  },
  video: {
    max: 95 * MB,
    exts: ['mp4', 'webm', 'mov'],
    mimes: ['video/mp4', 'video/webm', 'video/quicktime'],
    label: 'Videos must be MP4, WEBM or MOV up to 95 MB (use direct upload for larger files)',
  },
};

const signatureSchema = z.object({
  resource_type: z.enum(['image', 'video']).default('image'),
  folder: z.string().trim().max(80).regex(/^[a-zA-Z0-9_\-/]*$/, 'Invalid folder').optional(),
});

r.post('/admin/uploads/signature', requireAdmin, async (c) => {
  const body = signatureSchema.parse(await readJson(c));
  if (!cloudinaryEnabled(c.env)) throw new HttpError(503, NOT_CONFIGURED);
  return c.json(await signUpload(c.env, { resource_type: body.resource_type, folder: body.folder }));
});

r.post('/admin/uploads', requireAdmin, async (c) => {
  if (!cloudinaryEnabled(c.env)) throw new HttpError(503, NOT_CONFIGURED);
  let form;
  try {
    form = await c.req.formData();
  } catch {
    throw new HttpError(400, 'Expected multipart/form-data');
  }
  const file = form.get('file');
  if (!file || typeof file === 'string') throw new HttpError(422, [{ msg: 'File is required', loc: ['body', 'file'] }]);
  const kindRaw = String(form.get('kind') || '').toLowerCase();
  const type = String(file.type || '').toLowerCase();
  const kind = kindRaw === 'video' || kindRaw === 'image' ? kindRaw : type.startsWith('video/') ? 'video' : 'image';
  const rule = RULES[kind];
  const name = String(file.name || '');
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  if (type === 'image/svg+xml' || ext === 'svg') throw new HttpError(415, 'SVG files are not allowed');
  if (!rule.mimes.includes(type) && !rule.exts.includes(ext)) throw new HttpError(415, rule.label);
  if (ext && !rule.exts.includes(ext)) throw new HttpError(415, rule.label);
  if (!file.size) throw new HttpError(422, [{ msg: 'File is empty', loc: ['body', 'file'] }]);
  if (file.size > rule.max) throw new HttpError(413, rule.label);
  const folderRaw = String(form.get('folder') || (kind === 'video' ? 'videos' : 'images'));
  const result = await uploadFile(c.env, file, { resource_type: kind, folder: folderRaw });
  return c.json(result);
});

export default r;

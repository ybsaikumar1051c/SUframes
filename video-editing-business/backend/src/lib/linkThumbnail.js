// Find the cover image of a video link (Instagram, YouTube, Vimeo, Google Drive, Facebook or
// any page with an og:image) so it can be copied to Cloudinary as the portfolio thumbnail.
// Instagram/Facebook image links are signed and expire, which is why we keep our own copy.

const PREVIEW_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function metaImage(html) {
  for (const prop of ['og:image:secure_url', 'og:image', 'twitter:image']) {
    const esc = prop.replace(/:/g, '\\:');
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${esc}["'][^>]*content=["']([^"']+)["']`, 'i').exec(html);
    const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${esc}["']`, 'i').exec(html);
    const hit = (a || b)?.[1];
    if (hit && /^https?:\/\//i.test(decodeEntities(hit))) return decodeEntities(hit);
  }
  return null;
}

async function pageImage(url, ua = PREVIEW_UA) {
  const res = await fetch(url, {
    headers: { 'User-Agent': ua, Accept: 'text/html,application/xhtml+xml', 'Accept-Language': 'en' },
    redirect: 'follow',
  });
  if (!res.ok) return null;
  const html = (await res.text()).slice(0, 800_000);
  return metaImage(html);
}

/** Returns candidate image URLs, best first. */
export async function findThumbnailCandidates(link) {
  let u;
  try {
    u = new URL(String(link).trim());
  } catch {
    return [];
  }
  if (!/^https?:$/.test(u.protocol)) return [];
  const host = u.hostname.replace(/^(www\.|m\.)/, '');
  const parts = u.pathname.split('/').filter(Boolean);

  if (['youtu.be', 'youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host)) {
    let id = host === 'youtu.be' ? parts[0] : u.searchParams.get('v');
    if (!id && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) id = parts[1];
    if (!id || !/^[\w-]{6,20}$/.test(id)) return [];
    return [`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`];
  }

  if (host === 'instagram.com') {
    const i = parts.findIndex((p) => ['reel', 'reels', 'p', 'tv'].includes(p));
    const id = i >= 0 ? parts[i + 1] : null;
    if (!id || !/^[\w-]+$/.test(id)) return [];
    const kind = parts[i] === 'reels' ? 'reel' : parts[i];
    const out = [];
    for (const page of [`https://www.instagram.com/${kind}/${id}/`, `https://www.instagram.com/p/${id}/`]) {
      const img = await pageImage(page).catch(() => null);
      if (img) out.push(img);
      if (out.length) break;
    }
    return out;
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = parts.find((p) => /^\d{5,}$/.test(p));
    if (!id) return [];
    const res = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${id}`)}&width=1280`);
    if (!res.ok) return [];
    const data = await res.json().catch(() => ({}));
    return data.thumbnail_url ? [data.thumbnail_url] : [];
  }

  if (host === 'drive.google.com') {
    const i = parts.indexOf('d');
    const id = (i >= 0 && parts[i + 1]) || u.searchParams.get('id');
    return id ? [`https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1280`] : [];
  }

  // Facebook and anything else: the page's preview image.
  const img = (await pageImage(u.href).catch(() => null)) || (await pageImage(u.href, BROWSER_UA).catch(() => null));
  return img ? [img] : [];
}

/** Download the first candidate that is a real image → File, or null. */
export async function downloadThumbnail(link) {
  const candidates = await findThumbnailCandidates(link);
  for (const src of candidates) {
    try {
      const res = await fetch(src, { headers: { 'User-Agent': BROWSER_UA }, redirect: 'follow' });
      const type = (res.headers.get('content-type') || '').split(';')[0].toLowerCase();
      if (!res.ok || !type.startsWith('image/') || type === 'image/svg+xml') continue;
      const buf = await res.arrayBuffer();
      // YouTube serves a tiny grey placeholder when maxresdefault does not exist.
      if (buf.byteLength < 2000 || buf.byteLength > 10 * 1024 * 1024) continue;
      const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
      return new File([buf], `thumbnail.${ext}`, { type });
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

// Recognise video links from YouTube, Instagram, Vimeo, Google Drive and Facebook so they
// can be played through the platform's own embed player. Anything else (Cloudinary, a
// direct .mp4/.webm/.mov link) returns null and is played with a normal <video> element.

function parse(url) {
  try {
    return new URL(String(url || '').trim())
  } catch {
    return null
  }
}

/** @returns {{ provider: string, src: string, thumb?: string } | null} */
export function getEmbed(url) {
  const u = parse(url)
  if (!u) return null
  const host = u.hostname.replace(/^(www\.|m\.)/, '')
  const parts = u.pathname.split('/').filter(Boolean)

  // YouTube: watch?v=, youtu.be/ID, /shorts/ID, /embed/ID, /live/ID
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtube-nocookie.com') {
    let id = host === 'youtu.be' ? parts[0] : u.searchParams.get('v')
    if (!id && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) id = parts[1]
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null
    return {
      provider: 'youtube',
      src: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    }
  }

  // Instagram: /reel/ID, /reels/ID, /p/ID, /tv/ID (optionally prefixed by a username)
  if (host === 'instagram.com') {
    const i = parts.findIndex((p) => ['reel', 'reels', 'p', 'tv'].includes(p))
    const id = i >= 0 ? parts[i + 1] : null
    if (!id || !/^[\w-]+$/.test(id)) return null
    const kind = parts[i] === 'reels' ? 'reel' : parts[i]
    return { provider: 'instagram', src: `https://www.instagram.com/${kind}/${id}/embed/` }
  }

  // Vimeo: vimeo.com/ID or player.vimeo.com/video/ID
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = parts.find((p) => /^\d{5,}$/.test(p))
    if (!id) return null
    return { provider: 'vimeo', src: `https://player.vimeo.com/video/${id}?autoplay=1&playsinline=1` }
  }

  // Google Drive: /file/d/ID/view or open?id=ID
  if (host === 'drive.google.com') {
    const i = parts.indexOf('d')
    const id = (i >= 0 && parts[i + 1]) || u.searchParams.get('id')
    if (!id) return null
    return { provider: 'drive', src: `https://drive.google.com/file/d/${id}/preview` }
  }

  // Facebook videos / reels / fb.watch
  if (host === 'facebook.com' || host === 'fb.watch') {
    return {
      provider: 'facebook',
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u.href)}&show_text=false&autoplay=true`,
    }
  }

  return null
}

export const isEmbedUrl = (url) => !!getEmbed(url)

export const PROVIDER_NAMES = {
  youtube: 'YouTube', instagram: 'Instagram', vimeo: 'Vimeo', drive: 'Google Drive', facebook: 'Facebook',
}

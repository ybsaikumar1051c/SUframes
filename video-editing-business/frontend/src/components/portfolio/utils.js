import { cldTransform, cldVideoPoster } from '../../services/upload'
import { getEmbed } from '../../services/videoLinks'

export function formatDuration(sec) {
  const n = Math.round(Number(sec))
  if (!Number.isFinite(n) || n <= 0) return null
  const h = Math.floor(n / 3600)
  const m = Math.floor((n % 3600) / 60)
  const s = String(n % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export function posterFor(video, width = 800) {
  if (!video) return null
  if (video.thumbnail_url) return cldTransform(video.thumbnail_url, `f_auto,q_auto,w_${width}`)
  return cldVideoPoster(video.video_url, width) || getEmbed(video.video_url)?.thumb || null
}

/** Card aspect classes: portrait videos get taller cards (capped so the grid stays balanced). */
export function cardAspect(ratio) {
  switch (ratio) {
    case '9:16': return 'aspect-[3/4] sm:aspect-[4/5] lg:aspect-[3/4]'
    case '4:5': return 'aspect-[4/5]'
    case '1:1': return 'aspect-square'
    default: return 'aspect-video'
  }
}

/** Lightbox player box sizing per ratio (fits within viewport). */
export function playerAspect(ratio) {
  switch (ratio) {
    case '9:16': return { aspectRatio: '9 / 16', maxWidth: 'min(100%, calc((100dvh - 220px) * 9 / 16))' }
    case '4:5': return { aspectRatio: '4 / 5', maxWidth: 'min(100%, calc((100dvh - 220px) * 4 / 5))' }
    case '1:1': return { aspectRatio: '1 / 1', maxWidth: 'min(100%, calc(100dvh - 220px))' }
    default: return { aspectRatio: '16 / 9', maxWidth: 'min(100%, calc((100dvh - 220px) * 16 / 9))' }
  }
}

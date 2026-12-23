import axios from 'axios'
import adminApi from './adminApi'

const LIMITS = {
  image: { max: 10 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] },
  video: { max: 500 * 1024 * 1024, types: ['video/mp4', 'video/webm', 'video/quicktime'] },
}

/**
 * Upload a media file. Prefers direct browser → Cloudinary signed upload; falls back to the server endpoint.
 * @returns {Promise<{url:string, public_id:string, resource_type:string}>}
 */
export async function uploadMedia(file, kind = 'image', onProgress, folder) {
  const rule = LIMITS[kind]
  if (!rule) throw new Error('Unsupported upload type')
  if (!rule.types.includes(file.type)) throw new Error(`Unsupported file type: ${file.type || 'unknown'}`)
  if (file.size > rule.max) throw new Error(`File too large (max ${Math.round(rule.max / 1024 / 1024)} MB)`)

  const progress = (e) => onProgress && e.total && onProgress(Math.round((e.loaded / e.total) * 100))

  const sig = await adminApi.uploadSignature(kind, folder)
  if (sig?.mode === 'cloudinary') {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('api_key', sig.api_key)
    fd.append('timestamp', sig.timestamp)
    fd.append('signature', sig.signature)
    fd.append('folder', sig.folder)
    const { data } = await axios.post(sig.upload_url, fd, { onUploadProgress: progress, timeout: 0 })
    return { url: data.secure_url, public_id: data.public_id, resource_type: data.resource_type }
  }
  return adminApi.uploadViaServer(file, kind, progress)
}

/** Cloudinary URL transform helper: inserts e.g. "f_auto,q_auto,w_800" for optimized delivery. */
export function cldTransform(url, transform = 'f_auto,q_auto') {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url
  return url.replace('/upload/', `/upload/${transform}/`)
}

/** Derive a poster image from a Cloudinary video URL. */
export function cldVideoPoster(url, width = 800) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) return null
  return url.replace('/video/upload/', `/video/upload/so_1,w_${width},f_jpg,q_auto/`).replace(/\.(mp4|webm|mov)$/i, '.jpg')
}

export default uploadMedia

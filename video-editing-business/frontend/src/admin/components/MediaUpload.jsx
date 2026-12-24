import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, Film, Link2, RefreshCw, Trash2, UploadCloud, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import { uploadMedia, cldTransform } from '../../services/upload'
import { getErrorMessage } from '../../services/api'
import { getEmbed, PROVIDER_NAMES } from '../../services/videoLinks'

const ASPECTS = { video: 'aspect-video', square: 'aspect-square', portrait: 'aspect-[9/16] max-h-[420px]' }

export default function MediaUpload({ kind = 'image', value, onChange, label, folder, aspect = 'video', hint }) {
  const inputRef = useRef(null)
  const [drag, setDrag] = useState(false)
  const [progress, setProgress] = useState(null)
  const [urlText, setUrlText] = useState('')
  const uploading = progress !== null
  const accept = kind === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/jpeg,image/png,image/webp,image/gif'
  const Icon = kind === 'video' ? Film : ImagePlus
  const embed = kind === 'video' ? getEmbed(value) : null

  const handleFile = async (file) => {
    if (!file || uploading) return
    setProgress(0)
    try {
      const res = await uploadMedia(file, kind, (p) => setProgress(p), folder)
      onChange?.({ url: res.url, public_id: res.public_id ?? null, resource_type: res.resource_type || kind })
      toast.success(`${kind === 'video' ? 'Video' : 'Image'} uploaded`)
    } catch (err) {
      toast.error(err?.response ? getErrorMessage(err) : err?.message || getErrorMessage(err))
    } finally {
      setProgress(null)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const onDrop = (e) => {
    e.preventDefault(); setDrag(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  const applyUrl = () => {
    const u = urlText.trim()
    if (!u) return
    if (!/^https?:\/\//i.test(u)) { toast.error('Please enter a valid http(s) URL'); return }
    onChange?.({ url: u, public_id: null, resource_type: kind })
    setUrlText('')
  }

  return (
    <div>
      {label && <span className="label">{label}</span>}
      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />

      <AnimatePresence mode="wait" initial={false}>
        {value && !uploading ? (
          <motion.div key="preview" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-900">
            <div className={`${ASPECTS[aspect] || ASPECTS.video} w-full mx-auto bg-black/40`}>
              {embed ? (
                <div className="relative grid h-full w-full place-items-center overflow-hidden">
                  {embed.thumb && <img src={embed.thumb} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />}
                  <div className="relative px-4 text-center">
                    <Film className="mx-auto h-8 w-8 text-brand-400" aria-hidden="true" />
                    <p className="mt-2 text-sm font-semibold">{PROVIDER_NAMES[embed.provider]} video linked</p>
                    <p className="mt-1 text-xs text-white/60">It plays in {PROVIDER_NAMES[embed.provider]}'s player on the website.</p>
                    <a href={value} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-brand-300 hover:underline">Open link <ExternalLink className="h-3 w-3" /></a>
                  </div>
                </div>
              ) : kind === 'video'
                ? <video src={value} muted controls playsInline preload="metadata" className="h-full w-full object-contain" />
                : <img src={cldTransform(value, 'f_auto,q_auto,w_900')} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="flex flex-wrap gap-2 p-2 border-t border-white/10 bg-ink-900/90">
              <button type="button" className="btn-ghost min-h-[44px] flex-1" onClick={() => inputRef.current?.click()}>
                <RefreshCw size={16} /> Replace
              </button>
              <button type="button" className="btn-ghost min-h-[44px] flex-1 hover:!text-red-400" onClick={() => onChange?.(null)}>
                <Trash2 size={16} /> Remove
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="drop" type="button" disabled={uploading}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            className={`w-full rounded-2xl border-2 border-dashed px-4 py-8 sm:py-10 flex flex-col items-center justify-center text-center transition
              ${drag ? 'border-brand-400 bg-brand-500/10' : 'border-white/15 hover:border-brand-500/50 hover:bg-white/[0.03]'}`}
          >
            {uploading ? (
              <div className="w-full max-w-xs">
                <UploadCloud className="mx-auto text-brand-300 animate-bounce" size={30} />
                <p className="mt-3 text-sm text-white/70">Uploading… {progress}%</p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div className="h-full rounded-full bg-brand-gradient" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ ease: 'easeOut' }} />
                </div>
              </div>
            ) : (
              <>
                <motion.div animate={drag ? { scale: 1.15 } : { scale: 1 }} className="h-12 w-12 grid place-items-center rounded-xl bg-brand-500/15 text-brand-300">
                  <Icon size={24} />
                </motion.div>
                <p className="mt-3 text-sm font-medium">
                  <span className="text-brand-300">Click to upload</span> <span className="hidden sm:inline">or drag &amp; drop</span>
                </p>
                <p className="mt-1 text-xs text-white/45">{hint || (kind === 'video' ? 'MP4, WebM or MOV' : 'JPG, PNG, WebP or GIF · up to 10 MB')}</p>
              </>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      <div className="mt-2 flex gap-2">
        <div className="relative flex-1 min-w-0">
          <Link2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
          <input
            className="input !pl-9 text-sm" placeholder="or paste URL" value={urlText}
            onChange={(e) => setUrlText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyUrl() } }}
          />
        </div>
        <button type="button" className="btn-ghost min-h-[44px] border border-white/10" onClick={applyUrl} disabled={!urlText.trim()}>Use</button>
      </div>
    </div>
  )
}

import { forwardRef, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Play, Star, Clock } from 'lucide-react'
import { formatDuration, posterFor, cardAspect } from './utils'
import { isEmbedUrl } from '../../services/videoLinks'

const canHover = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches

const VideoCard = forwardRef(function VideoCard({ video, index = 0, onOpen, reduced }, ref) {
  const [hovered, setHovered] = useState(false)
  const [previewReady, setPreviewReady] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const timer = useRef(null)
  const vidRef = useRef(null)
  const wrapRef = useRef(null)
  const poster = posterFor(video, 720)
  const duration = formatDuration(video.duration_seconds)

  const enter = () => {
    if (!canHover() || !video.video_url || isEmbedUrl(video.video_url)) return
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHovered(true), 180)
  }
  const leave = () => {
    clearTimeout(timer.current)
    setHovered(false)
    setPreviewReady(false)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  // Pause preview if the card scrolls out of view.
  useEffect(() => {
    if (!hovered || !wrapRef.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { vidRef.current?.pause(); setHovered(false); setPreviewReady(false) }
    }, { threshold: 0.1 })
    io.observe(wrapRef.current)
    return () => io.disconnect()
  }, [hovered])

  useEffect(() => {
    if (hovered && vidRef.current) {
      const p = vidRef.current.play()
      if (p && p.catch) p.catch(() => {})
    }
  }, [hovered])

  return (
    <motion.article
      ref={ref}
      layout={!reduced}
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 260, damping: 28, delay: reduced ? 0 : Math.min(index % 9, 8) * 0.04 }}
      className="group relative"
    >
      <motion.button
        ref={wrapRef}
        type="button"
        onClick={() => onOpen?.(video)}
        onPointerEnter={enter}
        onPointerLeave={leave}
        whileHover={reduced ? undefined : { y: -6 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className={`relative block w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-ink-800 text-left ${cardAspect(video.aspect_ratio)} transition-[border-color,box-shadow] duration-500 hover:border-brand-500/50 hover:shadow-glow-lg focus-visible:shadow-glow-lg`}
        aria-label={`Play ${video.title || 'video'}`}
      >
        {/* Thumbnail */}
        {poster && !imgFailed ? (
          <img
            src={poster}
            alt={video.title || 'Portfolio video thumbnail'}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-brand-600/50 via-indigo-700/40 to-accent-600/40">
            <div className="absolute inset-0 bg-grid opacity-40" />
          </div>
        )}

        {/* Hover preview (desktop only, created lazily) */}
        {hovered && (
          <video
            ref={vidRef}
            src={video.video_url}
            muted
            loop
            playsInline
            preload="none"
            autoPlay
            onPlaying={() => setPreviewReady(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${previewReady ? 'opacity-100' : 'opacity-0'}`}
          />
        )}

        {/* Overlays */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/20 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-70" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-500/0 to-accent-500/0 transition-colors duration-500 group-hover:from-brand-500/10 group-hover:to-accent-500/10" />

        {/* Top badges */}
        <div className="absolute left-3 right-3 top-3 flex items-start justify-between gap-2">
          {video.category?.name ? (
            <span className="chip backdrop-blur-md bg-ink-950/50 border-white/15 text-white/90">{video.category.name}</span>
          ) : <span />}
          {video.is_featured && (
            <span className="chip border-amber-400/30 bg-amber-400/15 text-amber-200 backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" /> Featured
            </span>
          )}
        </div>

        {/* Play button */}
        <div className={`pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-300 ${previewReady ? 'opacity-0' : 'opacity-100'}`}>
          <span className="relative grid h-16 w-16 place-items-center sm:h-[72px] sm:w-[72px]">
            {!reduced && <span className="absolute inset-0 rounded-full bg-brand-500/40 animate-ping [animation-duration:2.2s]" />}
            <span className="absolute inset-0 rounded-full bg-brand-gradient shadow-glow-lg transition-transform duration-500 group-hover:scale-110" />
            <Play className="relative ml-1 h-6 w-6 fill-white text-white" />
          </span>
        </div>

        {/* Bottom info */}
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
          <div className="flex items-end justify-between gap-3">
            <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-white sm:text-lg transition-transform duration-500 group-hover:-translate-y-0.5">
              {video.title || 'Untitled project'}
            </h3>
            {duration && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ink-950/60 px-2.5 py-1 text-xs font-medium text-white/85 backdrop-blur-md border border-white/10">
                <Clock className="h-3 w-3" /> {duration}
              </span>
            )}
          </div>
        </div>
      </motion.button>
    </motion.article>
  )
})

export default VideoCard

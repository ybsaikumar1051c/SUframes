import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, X, Clock } from 'lucide-react'
import { formatDuration, posterFor, playerAspect } from './utils'
import { getEmbed } from '../../services/videoLinks'

const slide = {
  enter: (dir) => ({ opacity: 0, x: dir * 80, scale: 0.96 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir) => ({ opacity: 0, x: dir * -80, scale: 0.96 }),
}

// YouTube / Instagram / Vimeo / Drive / Facebook links play inside the platform's own player.
function EmbedPlayer({ video, embed }) {
  const [loaded, setLoaded] = useState(false)
  const insta = embed.provider === 'instagram'
  // Instagram's embed adds a header and footer around the video, so give it a taller box.
  const style = insta
    ? { aspectRatio: '9 / 13', maxWidth: 'min(100%, 400px, calc((100dvh - 200px) * 9 / 13))' }
    : playerAspect(video.aspect_ratio)
  return (
    <div
      className={`relative mx-auto w-full overflow-hidden rounded-2xl sm:rounded-3xl shadow-glow-lg ring-1 ring-white/10 ${insta ? 'bg-white' : 'bg-black'}`}
      style={style}
    >
      {!loaded && (
        <div className="absolute inset-0 grid place-items-center bg-ink-900">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-brand-400" aria-hidden="true" />
        </div>
      )}
      <iframe
        key={embed.src}
        src={embed.src}
        title={video.title || 'Video'}
        onLoad={() => setLoaded(true)}
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-write"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  )
}

function Player({ video, onSwipe }) {
  const embed = getEmbed(video.video_url)
  if (embed) return <EmbedPlayer video={video} embed={embed} />
  return <FilePlayer video={video} onSwipe={onSwipe} />
}

function FilePlayer({ video, onSwipe }) {
  const ref = useRef(null)
  const boxRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [showOverlay, setShowOverlay] = useState(true)

  // Try to autoplay with sound; fall back to overlay button if blocked.
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const p = v.play()
    if (p && p.catch) p.catch(() => setShowOverlay(true))
  }, [video.id])

  // Pause if the player scrolls out of view (e.g. small landscape screens).
  useEffect(() => {
    if (!boxRef.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) ref.current?.pause() }, { threshold: 0.2 })
    io.observe(boxRef.current)
    return () => io.disconnect()
  }, [])

  const toggle = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}) } else v.pause()
  }

  const fullscreen = () => {
    const v = ref.current
    if (!v) return
    if (document.fullscreenElement) { document.exitFullscreen?.(); return }
    if (v.requestFullscreen) v.requestFullscreen().catch(() => v.webkitEnterFullscreen?.())
    else if (v.webkitRequestFullscreen) v.webkitRequestFullscreen()
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen()
  }

  return (
    <motion.div
      ref={boxRef}
      drag="x"
      dragDirectionLock
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.25}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 500) onSwipe(info.offset.x < 0 ? 1 : -1)
      }}
      className="relative mx-auto w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-black shadow-glow-lg ring-1 ring-white/10 touch-pan-y"
      style={playerAspect(video.aspect_ratio)}
    >
      <video
        ref={ref}
        key={video.id}
        src={video.video_url}
        poster={posterFor(video, 1280) || undefined}
        controls
        playsInline
        autoPlay
        preload="metadata"
        onPlay={() => { setPlaying(true); setShowOverlay(false) }}
        onPause={() => { setPlaying(false); setShowOverlay(true) }}
        onEnded={() => setShowOverlay(true)}
        className="h-full w-full bg-black object-contain"
      />
      <AnimatePresence>
        {showOverlay && !playing && (
          <motion.button
            type="button"
            onClick={toggle}
            aria-label="Play video"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.3 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="absolute left-1/2 top-1/2 -ml-10 -mt-10 grid h-20 w-20 place-items-center rounded-full bg-brand-gradient shadow-glow-lg"
          >
            <Play className="ml-1 h-8 w-8 fill-white text-white" />
          </motion.button>
        )}
      </AnimatePresence>
      <div className="absolute right-3 top-3 flex gap-2">
        <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}
          className="grid h-11 w-11 place-items-center rounded-full bg-ink-950/60 text-white backdrop-blur-md border border-white/15 hover:bg-ink-950/80 transition">
          {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
        </button>
        <button type="button" onClick={fullscreen} aria-label="Fullscreen"
          className="grid h-11 w-11 place-items-center rounded-full bg-ink-950/60 text-white backdrop-blur-md border border-white/15 hover:bg-ink-950/80 transition">
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </motion.div>
  )
}

export default function VideoLightbox({ videos, index, onClose, onNavigate }) {
  const open = index != null && index >= 0 && index < videos.length
  const video = open ? videos[index] : null
  const [dir, setDir] = useState(1)
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const lastFocus = useRef(null)
  const multi = videos.length > 1

  const go = useCallback((d) => {
    if (!multi || index == null) return
    setDir(d)
    onNavigate((index + d + videos.length) % videos.length)
  }, [multi, index, videos.length, onNavigate])

  // Body scroll lock + focus management
  useEffect(() => {
    if (!open) return
    lastFocus.current = document.activeElement
    const { overflow, paddingRight } = document.body.style
    const sbw = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`
    const t = setTimeout(() => closeRef.current?.focus(), 50)
    return () => {
      clearTimeout(t)
      document.body.style.overflow = overflow
      document.body.style.paddingRight = paddingRight
      lastFocus.current?.focus?.({ preventScroll: true })
    }
  }, [open])

  // Keyboard: Esc, arrows, Tab trap
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      else if (e.key === 'ArrowRight' && e.target.tagName !== 'VIDEO') go(1)
      else if (e.key === 'ArrowLeft' && e.target.tagName !== 'VIDEO') go(-1)
      else if (e.key === 'Tab' && dialogRef.current) {
        const f = dialogRef.current.querySelectorAll('button, [href], video, [tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, go])

  if (typeof document === 'undefined') return null
  const duration = video ? formatDuration(video.duration_seconds) : null

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="lightbox"
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={video?.title || 'Video player'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[100] flex flex-col overflow-y-auto overscroll-contain"
        >
          <div className="fixed inset-0 bg-ink-950/90 backdrop-blur-xl" onClick={onClose} aria-hidden="true" />
          <div className="pointer-events-none fixed left-1/2 top-1/3 h-[50vh] w-[70vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600/20 blur-[120px]" />

          {/* Top bar */}
          <div className="relative z-10 flex items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
            <span className="text-sm text-white/50 tabular-nums">{multi ? `${index + 1} / ${videos.length}` : ''}</span>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close"
              className="grid h-11 w-11 place-items-center rounded-full glass hover:bg-white/10 transition">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative z-10 flex flex-1 items-center justify-center px-3 py-4 sm:px-16 lg:px-24">
            {multi && (
              <button type="button" onClick={() => go(-1)} aria-label="Previous video"
                className="absolute left-2 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full glass hover:bg-white/10 hover:shadow-glow transition sm:grid lg:left-6">
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
            <div className="w-full max-w-5xl">
              <AnimatePresence mode="wait" custom={dir} initial={false}>
                <motion.div
                  key={video.id ?? index}
                  custom={dir}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ type: 'spring', stiffness: 260, damping: 30 }}
                >
                  <Player video={video} onSwipe={go} />
                  <div className="mx-auto mt-4 max-w-3xl px-1 text-center sm:mt-6">
                    <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
                      {video.category?.name && <span className="chip border-brand-500/30 bg-brand-500/10 text-brand-300">{video.category.name}</span>}
                      {duration && <span className="chip"><Clock className="h-3 w-3" />{duration}</span>}
                    </div>
                    <h3 className="font-display text-xl font-semibold sm:text-2xl">{video.title || 'Untitled project'}</h3>
                    {video.description && <p className="mt-2 text-sm leading-relaxed text-white/60 sm:text-base">{video.description}</p>}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
            {multi && (
              <button type="button" onClick={() => go(1)} aria-label="Next video"
                className="absolute right-2 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full glass hover:bg-white/10 hover:shadow-glow transition sm:grid lg:right-6">
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Mobile nav */}
          {multi && (
            <div className="relative z-10 flex items-center justify-center gap-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:hidden">
              <button type="button" onClick={() => go(-1)} aria-label="Previous video" className="grid h-12 w-12 place-items-center rounded-full glass">
                <ChevronLeft className="h-6 w-6" />
              </button>
              <span className="text-xs text-white/40">Swipe to browse</span>
              <button type="button" onClick={() => go(1)} aria-label="Next video" className="grid h-12 w-12 place-items-center rounded-full glass">
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

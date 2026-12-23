import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, ChevronDown, MousePointer2, Play, Scissors, Sparkles, Wand2 } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import MagneticButton from '../ui/MagneticButton'
import useHashNav from '../ui/useHashNav'
import useReducedEffects from '../../hooks/useReducedEffects'
import { cldTransform, cldVideoPoster } from '../../services/upload'

const EASE = [0.22, 1, 0.36, 1]
const isVideo = (url = '') => /\.(mp4|webm|mov|m3u8)(\?|$)/i.test(url) || /\/video\/upload\//.test(url)

function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine) and (min-width: 1024px)')
    const set = () => setFine(mq.matches)
    set()
    mq.addEventListener?.('change', set)
    return () => mq.removeEventListener?.('change', set)
  }, [])
  return fine
}

/* ---------- Counter ---------- */
function Counter({ value = 0, suffix = '', reduced }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const [display, setDisplay] = useState(reduced ? Number(value) || 0 : 0)
  useEffect(() => {
    const target = Number(value) || 0
    if (!inView) return undefined
    if (reduced) { setDisplay(target); return undefined }
    const controls = animate(0, target, { duration: 2, ease: EASE, onUpdate: (v) => setDisplay(v) })
    return () => controls.stop()
  }, [inView, value, reduced])
  const decimals = Number(value) % 1 !== 0 ? 1 : 0
  return (
    <span ref={ref} className="tabular-nums">
      {display.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  )
}

/* ---------- Heading with word stagger ---------- */
function AnimatedHeading({ text }) {
  const words = String(text).split(/\s+/).filter(Boolean)
  return (
    <motion.h1
      className="font-display font-bold leading-[1.05] tracking-tight text-4xl sm:text-5xl md:text-6xl xl:text-7xl 2xl:text-[5.25rem]"
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.25 } } }}
      aria-label={text}
    >
      {words.map((w, i) => {
        const gradient = /^editing/i.test(w.replace(/[^a-z]/gi, ''))
        return (
          <span key={`${w}-${i}`} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom" aria-hidden="true">
            <motion.span
              className={`inline-block ${gradient ? 'text-gradient bg-[length:200%_auto] animate-gradient-x' : ''}`}
              variants={{
                hidden: { y: '110%', opacity: 0, rotate: 4 },
                show: { y: '0%', opacity: 1, rotate: 0, transition: { duration: 0.8, ease: EASE } },
              }}
            >
              {w}
            </motion.span>
            {i < words.length - 1 && '\u00A0'}
          </span>
        )
      })}
    </motion.h1>
  )
}

/* ---------- Background ---------- */
function Background({ reduced, bgUrl }) {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {bgUrl && (
        isVideo(bgUrl) ? (
          <video
            className="absolute inset-0 h-full w-full object-cover opacity-40"
            src={bgUrl}
            poster={cldVideoPoster(bgUrl, 1280) || undefined}
            muted
            autoPlay={!reduced}
            loop
            playsInline
            preload="metadata"
          />
        ) : (
          <img className="absolute inset-0 h-full w-full object-cover opacity-40" src={cldTransform(bgUrl, 'f_auto,q_auto,w_1920')} alt="" decoding="async" fetchpriority="high" />
        )
      )}
      {bgUrl && <div className="absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/60 to-ink-950" />}

      {/* gradient mesh blobs */}
      <motion.div
        className="absolute -top-40 -left-40 h-[34rem] w-[34rem] rounded-full bg-brand-600/30 blur-[110px]"
        animate={reduced ? undefined : { x: [0, 80, -20, 0], y: [0, 40, 90, 0], scale: [1, 1.15, 0.95, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute top-1/4 -right-40 h-[30rem] w-[30rem] rounded-full bg-accent-500/25 blur-[110px]"
        animate={reduced ? undefined : { x: [0, -90, 20, 0], y: [0, 60, -30, 0], scale: [1, 0.9, 1.1, 1] }}
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-40 left-1/3 h-[26rem] w-[26rem] rounded-full bg-fuchsia-600/20 blur-[110px]"
        animate={reduced ? undefined : { x: [0, 60, -60, 0], y: [0, -50, 0, 0] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink-950" />
    </div>
  )
}

/* ---------- Floating editor elements ---------- */
const CLIPS = [
  { w: '22%', c: 'from-brand-500 to-indigo-500' },
  { w: '14%', c: 'from-accent-500 to-cyan-400' },
  { w: '28%', c: 'from-fuchsia-500 to-brand-500' },
  { w: '18%', c: 'from-indigo-500 to-accent-500' },
]

function Timeline({ reduced }) {
  return (
    <div className="glass-strong rounded-2xl p-3 sm:p-4 w-full shadow-glow-lg">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
        </div>
        <span className="text-[10px] font-mono text-white/45">00:01:24:12</span>
      </div>
      <div className="relative space-y-2">
        {[0, 1].map((row) => (
          <div key={row} className="flex gap-1.5 h-7">
            {CLIPS.map((clip, i) => (
              <div
                key={i}
                className={`rounded-md bg-gradient-to-r ${clip.c} ${row ? 'opacity-60' : 'opacity-90'} relative overflow-hidden`}
                style={{ width: row ? CLIPS[(i + 2) % 4].w : clip.w }}
              >
                <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_10px,rgba(255,255,255,0.12)_10px_11px)]" />
              </div>
            ))}
          </div>
        ))}
        <Waveform reduced={reduced} bars={36} className="h-7" />
        <motion.div
          className="absolute -top-2 -bottom-1 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
          initial={{ left: '8%' }}
          animate={reduced ? undefined : { left: ['8%', '88%', '8%'] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
        >
          <span className="absolute -top-1 -left-[5px] h-3 w-3 rotate-45 rounded-sm bg-white" />
        </motion.div>
      </div>
    </div>
  )
}

function Waveform({ reduced, bars = 24, className = '' }) {
  return (
    <div className={`flex items-center gap-[3px] ${className}`}>
      {Array.from({ length: bars }).map((_, i) => {
        const base = 0.3 + ((Math.sin(i * 1.7) + 1) / 2) * 0.7
        return (
          <motion.span
            key={i}
            className="flex-1 rounded-full bg-gradient-to-t from-accent-500 to-brand-400 origin-center h-full"
            style={{ scaleY: base }}
            animate={reduced ? undefined : { scaleY: [base, Math.max(0.15, 1 - base), base] }}
            transition={{ duration: 1.1 + (i % 5) * 0.18, repeat: Infinity, ease: 'easeInOut', delay: (i % 7) * 0.08 }}
          />
        )
      })}
    </div>
  )
}

function FloatCard({ children, className = '', depth = 1, mx, my, scrollY, reduced, delay = 0, floatDur = 6 }) {
  const px = useTransform(mx, (v) => v * 24 * depth)
  const py = useTransform(my, (v) => v * 24 * depth)
  const sy = useTransform(scrollY, [0, 800], [0, -120 * depth])
  const y = useTransform([py, sy], ([a, b]) => a + b)
  return (
    <motion.div className={`absolute ${className}`} style={{ x: px, y }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.85, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.8 + delay, ease: EASE }}
      >
        <motion.div
          animate={reduced ? undefined : { y: [0, -10, 0] }}
          transition={{ duration: floatDur, repeat: Infinity, ease: 'easeInOut', delay }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

function FloatingElements({ reduced, mx, my, scrollY }) {
  const common = { mx, my, scrollY, reduced }
  return (
    <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
      {/* timeline */}
      <FloatCard {...common} depth={0.6} className="right-[2%] xl:right-[4%] bottom-[16%] w-[min(420px,36vw)]" delay={0.1}>
        <Timeline reduced={reduced} />
      </FloatCard>
      {/* color grade */}
      <FloatCard {...common} depth={1.2} className="right-[24%] xl:right-[28%] top-[20%]" delay={0.3} floatDur={7}>
        <div className="glass-strong rounded-2xl p-3 w-44 shadow-glow">
          <div className="flex items-center gap-2 text-[11px] text-white/70 mb-2"><Wand2 size={12} /> Color Grade</div>
          <div className="grid grid-cols-3 gap-1.5">
            {['from-orange-400 to-rose-500', 'from-teal-400 to-cyan-600', 'from-brand-400 to-indigo-600'].map((g) => (
              <span key={g} className={`h-10 rounded-lg bg-gradient-to-br ${g}`} />
            ))}
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <span className="block h-full w-2/3 rounded-full bg-gradient-to-r from-orange-400 via-brand-400 to-cyan-400" />
          </div>
        </div>
      </FloatCard>
      {/* rendering chip */}
      <FloatCard {...common} depth={1.6} className="right-[4%] top-[22%]" delay={0.5} floatDur={5}>
        <div className="glass-strong rounded-full pl-2 pr-4 py-2 flex items-center gap-2.5 shadow-glow">
          <span className="relative grid place-items-center h-7 w-7 rounded-full bg-green-500/20">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            {!reduced && <span className="absolute inset-0 rounded-full bg-green-400/30 animate-ping" />}
          </span>
          <div className="text-xs">
            <div className="font-semibold">Rendering 98%</div>
            <div className="mt-1 h-1 w-28 rounded-full bg-white/10 overflow-hidden">
              <motion.span
                className="block h-full rounded-full bg-brand-gradient"
                initial={{ width: '20%' }}
                animate={{ width: '98%' }}
                transition={{ duration: 3, delay: 1.2, ease: EASE }}
              />
            </div>
          </div>
        </div>
      </FloatCard>
      {/* icons */}
      <FloatCard {...common} depth={2} className="right-[40%] bottom-[12%]" delay={0.7} floatDur={4.5}>
        <span className="grid place-items-center h-12 w-12 rounded-2xl glass-strong text-brand-300 shadow-glow"><Scissors size={20} /></span>
      </FloatCard>
      <FloatCard {...common} depth={1.4} className="right-[18%] top-[48%]" delay={0.9} floatDur={5.5}>
        <span className="flex items-center gap-1.5 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-semibold text-ink-950 shadow-glow">
          <MousePointer2 size={12} className="fill-ink-950" /> Editor
        </span>
      </FloatCard>
      <FloatCard {...common} depth={0.9} className="right-[40%] top-[62%]" delay={1.1} floatDur={6.5}>
        <span className="grid place-items-center h-10 w-10 rounded-xl glass-strong text-accent-300"><Play size={16} className="fill-current" /></span>
      </FloatCard>
    </div>
  )
}

/* ---------- Mobile mini editor ---------- */
function MobileEditor({ reduced }) {
  return (
    <motion.div
      className="lg:hidden mt-12 w-full max-w-md mx-auto"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 1, ease: EASE }}
      aria-hidden="true"
    >
      <Timeline reduced={reduced} />
    </motion.div>
  )
}

export default function Hero() {
  const { settings, loading } = useSite()
  const reduced = useReducedEffects()
  const fine = useFinePointer()
  const go = useHashNav()
  const sectionRef = useRef(null)

  const { scrollY } = useScroll()
  const contentY = useTransform(scrollY, [0, 600], [0, reduced ? 0 : 80])
  const contentOpacity = useTransform(scrollY, [0, 500], [1, reduced ? 1 : 0.2])

  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const mx = useSpring(rawX, { stiffness: 60, damping: 20 })
  const my = useSpring(rawY, { stiffness: 60, damping: 20 })
  const onMove = (e) => {
    if (!fine || reduced || !sectionRef.current) return
    const r = sectionRef.current.getBoundingClientRect()
    rawX.set((e.clientX - r.left) / r.width - 0.5)
    rawY.set((e.clientY - r.top) / r.height - 0.5)
  }

  const heading = settings.hero_heading || 'Your Vision. Our Editing. Your Story.'
  const subtitle = settings.hero_subtitle || 'Professional video editing for creators, brands and businesses — reels, YouTube, ads, weddings and more, delivered fast with cinematic quality.'
  const badge = settings.hero_badge || 'Premium Video Editing Studio'
  const stats = Array.isArray(settings.stats) ? settings.stats : []

  return (
    <section
      id="home"
      ref={sectionRef}
      onPointerMove={onMove}
      className="relative isolate overflow-hidden min-h-[100svh] flex flex-col justify-center pt-[calc(env(safe-area-inset-top)+6.5rem)] pb-20 lg:pb-24"
    >
      <Background reduced={reduced} bgUrl={settings.hero_background_url} />
      {fine && <FloatingElements reduced={reduced} mx={mx} my={my} scrollY={scrollY} />}

      <motion.div className="container-x relative w-full" style={{ y: contentY, opacity: contentOpacity }}>
        <div className="max-w-3xl lg:max-w-[52%] xl:max-w-[56%] text-center lg:text-left mx-auto lg:mx-0">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="inline-flex"
          >
            <span className="chip relative overflow-hidden border-brand-500/30 bg-brand-500/10 text-brand-300 py-1.5 px-3.5 text-[11px] sm:text-xs uppercase tracking-[0.18em]">
              <Sparkles size={13} className="text-brand-300" />
              {badge}
              {!reduced && <span className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/15 to-transparent" />}
            </span>
          </motion.div>

          <div className="mt-6">
            <AnimatedHeading key={heading} text={heading} />
          </div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.75, ease: EASE }}
            className="mt-6 text-base sm:text-lg xl:text-xl text-white/65 leading-relaxed max-w-2xl mx-auto lg:mx-0"
          >
            {subtitle}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9, ease: EASE }}
            className="mt-9 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4"
          >
            <MagneticButton href="/#contact" onClick={(e) => go('/#contact', e)} className="btn-primary group text-base px-7 py-3.5">
              {settings.hero_primary_cta || 'Get Started'}
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </MagneticButton>
            <a href="/#portfolio" onClick={(e) => go('/#portfolio', e)} className="btn-secondary group text-base px-7 py-3.5">
              <span className="grid place-items-center h-7 w-7 -ml-2 rounded-full bg-white/10 group-hover:bg-brand-500 transition-colors">
                <Play size={13} className="fill-current ml-0.5" />
              </span>
              {settings.hero_secondary_cta || 'Explore Our Work'}
            </a>
          </motion.div>

          {(loading && !stats.length) ? (
            <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto lg:mx-0">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl bg-white/5 animate-pulse" />)}
            </div>
          ) : stats.length > 0 && (
            <motion.dl
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 1.05 } } }}
              className={`mt-12 grid grid-cols-2 ${stats.length >= 4 ? 'sm:grid-cols-4' : stats.length === 3 ? 'sm:grid-cols-3' : ''} gap-3 sm:gap-4 max-w-2xl mx-auto lg:mx-0`}
            >
              {stats.slice(0, 4).map((s, i) => (
                <motion.div
                  key={`${s.label}-${i}`}
                  variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}
                  className="glass rounded-2xl px-4 py-3.5 text-center lg:text-left"
                >
                  <dd className="font-display text-2xl sm:text-3xl font-bold text-white">
                    <Counter value={s.value} suffix={s.suffix || ''} reduced={reduced} />
                  </dd>
                  <dt className="mt-0.5 text-xs sm:text-sm text-white/55 leading-snug">{s.label}</dt>
                </motion.div>
              ))}
            </motion.dl>
          )}
        </div>

        {!fine && <MobileEditor reduced={reduced} />}
      </motion.div>

      <motion.a
        href="/#services"
        onClick={(e) => go('/#services', e)}
        className="absolute bottom-[calc(env(safe-area-inset-bottom)+1.25rem)] left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-white/40 hover:text-white/80 transition-colors min-h-[44px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        aria-label="Scroll to services"
      >
        <span className="relative flex h-9 w-5 justify-center rounded-full border border-white/25">
          <motion.span
            className="mt-1.5 h-2 w-1 rounded-full bg-white/70"
            animate={reduced ? undefined : { y: [0, 12, 0], opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </span>
        <ChevronDown size={14} className="-mt-1" />
      </motion.a>
    </section>
  )
}

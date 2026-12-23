import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Quote, Star, MessageSquareHeart } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import Reveal, { staggerContainer, staggerItem } from '../ui/Reveal'
import { Skeleton } from '../ui/Spinner'
import { cldTransform } from '../../services/upload'
import useReducedEffects from '../../hooks/useReducedEffects'

const MARQUEE_CSS = `
@keyframes suf-marquee { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
.suf-marquee-track { animation: suf-marquee var(--dur, 60s) linear infinite; will-change: transform; }
.suf-marquee-track.rev { animation-direction: reverse; }
.suf-marquee:hover .suf-marquee-track { animation-play-state: paused; }
.suf-marquee { -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
`

const GRADIENTS = ['from-brand-500 to-accent-500', 'from-fuchsia-500 to-brand-600', 'from-accent-500 to-cyan-400', 'from-indigo-500 to-brand-400', 'from-pink-500 to-orange-400']

function initials(name = '') {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '★'
}

function Stars({ rating = 5, size = 'h-4 w-4', animate = true }) {
  const r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)))
  return (
    <div className="flex gap-0.5" aria-label={`${r} out of 5 stars`} role="img">
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={`relative ${size}`}>
          <Star className={`absolute inset-0 ${size} text-white/15`} />
          {i < r && (
            <motion.span
              className="absolute inset-0"
              initial={animate ? { scale: 0, rotate: -45, opacity: 0 } : false}
              whileInView={{ scale: 1, rotate: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ type: 'spring', stiffness: 400, damping: 14, delay: animate ? 0.1 + i * 0.08 : 0 }}
            >
              <Star className={`${size} fill-amber-400 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]`} />
            </motion.span>
          )}
        </span>
      ))}
    </div>
  )
}

function Avatar({ t, i }) {
  const [failed, setFailed] = useState(false)
  if (t.avatar_url && !failed) {
    return (
      <img src={cldTransform(t.avatar_url, 'f_auto,q_auto,w_96,h_96,c_fill,g_face')} alt={t.customer_name || 'Customer'}
        loading="lazy" decoding="async" onError={() => setFailed(true)}
        className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-brand-500/40" />
    )
  }
  return (
    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br ${GRADIENTS[i % GRADIENTS.length]} font-display text-sm font-bold text-white ring-2 ring-white/10`}>
      {initials(t.customer_name)}
    </span>
  )
}

function Card({ t, i, className = '', animateStars = true }) {
  return (
    <figure className={`glass relative flex h-full flex-col overflow-hidden rounded-3xl p-6 transition duration-300 hover:border-brand-500/40 hover:bg-white/[0.06] ${className}`}>
      <Quote className="absolute right-5 top-5 h-10 w-10 text-brand-500/20" aria-hidden="true" />
      <Stars rating={t.rating ?? 5} animate={animateStars} />
      <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed text-white/75">
        “{t.review}”
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <Avatar t={t} i={i} />
        <div className="min-w-0">
          <div className="truncate font-semibold text-white">{t.customer_name || 'Happy client'}</div>
          {t.customer_role && <div className="truncate text-sm text-white/50">{t.customer_role}</div>}
        </div>
      </figcaption>
    </figure>
  )
}

function MarqueeRow({ items, reverse, duration }) {
  return (
    <div className="suf-marquee overflow-hidden py-2">
      <div className={`suf-marquee-track flex w-max ${reverse ? 'rev' : ''}`} style={{ '--dur': `${duration}s` }}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 gap-6 pr-6" aria-hidden={copy === 1 || undefined}>
            {items.map((t, i) => (
              <div key={`${copy}-${t.id ?? i}`} className="w-[360px] xl:w-[400px] shrink-0">
                <Card t={t} i={i} animateStars={false} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function MobileCarousel({ items, reduced }) {
  const [[idx, dir], setState] = useState([0, 1])
  const [paused, setPaused] = useState(false)
  const n = items.length
  const go = (d) => setState(([i]) => [(i + d + n) % n, d])

  useEffect(() => {
    if (reduced || paused || n < 2) return
    const t = setInterval(() => setState(([i]) => [(i + 1) % n, 1]), 6000)
    return () => clearInterval(t)
  }, [reduced, paused, n])

  const t = items[idx % n] || items[0]
  return (
    <div className="md:hidden">
      <div className="relative overflow-hidden px-1">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={t.id ?? idx}
            custom={dir}
            variants={{
              enter: (d) => ({ opacity: 0, x: d * 60, scale: 0.95 }),
              center: { opacity: 1, x: 0, scale: 1 },
              exit: (d) => ({ opacity: 0, x: d * -60, scale: 0.95 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            drag={n > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.3}
            dragDirectionLock
            onDragStart={() => setPaused(true)}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60 || info.velocity.x < -400) go(1)
              else if (info.offset.x > 60 || info.velocity.x > 400) go(-1)
            }}
            className="touch-pan-y cursor-grab active:cursor-grabbing"
          >
            <Card t={t} i={idx} />
          </motion.div>
        </AnimatePresence>
      </div>
      {n > 1 && (
        <div className="mt-4 flex justify-center" role="tablist" aria-label="Testimonials">
          {items.map((_, i) => (
            <button key={i} type="button" role="tab" aria-selected={i === idx} aria-label={`Show testimonial ${i + 1}`}
              onClick={() => { setPaused(true); setState([i, i > idx ? 1 : -1]) }}
              className="grid h-11 w-8 place-items-center">
              <span className={`block h-2 rounded-full transition-all duration-300 ${i === idx ? 'w-6 bg-brand-gradient' : 'w-2 bg-white/25'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Testimonials() {
  const { settings = {}, testimonials = [], loading } = useSite()
  const reduced = useReducedEffects()
  const heading = settings.section_headings?.testimonials || {}
  const items = useMemo(() => (testimonials || []).filter((t) => t && t.review && t.is_active !== false), [testimonials])

  const avg = items.length ? items.reduce((s, t) => s + (Number(t.rating) || 5), 0) / items.length : 0

  // Desktop marquee rows: fill each row so the loop looks seamless.
  const rows = useMemo(() => {
    if (!items.length) return [[], []]
    const half = items.length >= 6 ? Math.ceil(items.length / 2) : items.length
    const a = items.slice(0, half)
    const b = items.length >= 6 ? items.slice(half) : [...items].reverse()
    const fill = (arr) => { let out = [...arr]; while (out.length < 5) out = out.concat(arr); return out }
    return [fill(a), fill(b)]
  }, [items])

  return (
    <section id="testimonials" className="section-y relative overflow-hidden">
      <style>{MARQUEE_CSS}</style>
      <div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[800px] max-w-[140vw] -translate-x-1/2 rounded-full bg-brand-600/10 blur-[120px]" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="Testimonials"
          title={heading.title || <>Loved by <span className="text-gradient">Creators</span></>}
          subtitle={heading.subtitle || 'Real feedback from clients who trusted us with their stories.'}
        />

        {items.length > 0 && (
          <Reveal direction="scale" className="mx-auto -mt-4 mb-12 flex w-fit flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full glass px-5 py-3 sm:px-6">
            <span className="font-display text-2xl font-bold text-gradient">{avg.toFixed(1)}</span>
            <Stars rating={avg} size="h-5 w-5" />
            <span className="text-sm text-white/55">from {items.length} review{items.length === 1 ? '' : 's'}</span>
          </Reveal>
        )}
      </div>

      {loading && !items.length ? (
        <div className="container-x grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className={`h-56 rounded-3xl ${i ? 'hidden md:block' : ''}`} />)}
        </div>
      ) : !items.length ? (
        <div className="container-x">
          <Reveal className="glass mx-auto flex max-w-md flex-col items-center rounded-3xl px-6 py-14 text-center">
            <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/15 text-brand-300"><MessageSquareHeart className="h-7 w-7" /></span>
            <h3 className="text-lg font-semibold">Reviews coming soon</h3>
            <p className="mt-2 text-sm text-white/55">Be one of our first happy clients.</p>
          </Reveal>
        </div>
      ) : (
        <>
          <div className="container-x">
            <MobileCarousel items={items} reduced={reduced} />
          </div>

          {reduced || items.length < 3 ? (
            <motion.div
              variants={staggerContainer(0.08)} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.15 }}
              className="container-x hidden gap-6 md:grid md:grid-cols-2 lg:grid-cols-3"
            >
              {items.slice(0, 9).map((t, i) => (
                <motion.div key={t.id ?? i} variants={staggerItem}><Card t={t} i={i} /></motion.div>
              ))}
            </motion.div>
          ) : (
            <div className="hidden space-y-4 md:block">
              <MarqueeRow items={rows[0]} duration={Math.max(40, rows[0].length * 9)} />
              <MarqueeRow items={rows[1]} reverse duration={Math.max(44, rows[1].length * 10)} />
            </div>
          )}
        </>
      )}
    </section>
  )
}

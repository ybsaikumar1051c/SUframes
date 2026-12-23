import { useEffect, useRef, useState } from 'react'
import { motion, useInView, animate } from 'framer-motion'
import { CheckCircle2, Play, Scissors, Layers, Music2 } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import Reveal, { staggerContainer, staggerItem } from '../ui/Reveal'
import useReducedEffects from '../../hooks/useReducedEffects'

const DEFAULT_CONTENT = 'We are a team of passionate video editors helping creators, businesses and brands tell their stories.\nFrom YouTube videos and reels to wedding films and corporate promos, we turn raw footage into polished, engaging content.'
const DEFAULT_POINTS = ['Experienced professional editors', 'Fast turnaround times', 'Unlimited creative ideas', 'Platform-optimized exports']
const DEFAULT_STATS = [
  { label: 'Videos Edited', value: 1200, suffix: '+' },
  { label: 'Happy Clients', value: 350, suffix: '+' },
  { label: 'Years Experience', value: 5, suffix: '+' },
  { label: 'Satisfaction', value: 99, suffix: '%' },
]

function Counter({ value, suffix = '', reduced }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const target = Number(value) || 0
  const [n, setN] = useState(reduced ? target : 0)
  useEffect(() => {
    if (!inView) return
    if (reduced) { setN(target); return }
    const c = animate(0, target, { duration: 1.8, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(v) })
    return () => c.stop()
  }, [inView, target, reduced])
  const shown = target % 1 === 0 ? Math.round(n).toLocaleString() : n.toFixed(1)
  return <span ref={ref}>{shown}{suffix}</span>
}

function Composition({ reduced }) {
  const bars = [40, 72, 55, 88, 64, 30, 76, 50, 92, 44, 68, 36]
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl glass">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(139,92,246,0.35),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(59,130,246,0.3),transparent_55%)]" />
      <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
      {/* preview window */}
      <div className="absolute left-[8%] right-[8%] top-[10%] h-[48%] rounded-2xl border border-white/10 bg-ink-900/70 overflow-hidden">
        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/5">
          <span className="h-2 w-2 rounded-full bg-red-400/80" /><span className="h-2 w-2 rounded-full bg-yellow-400/80" /><span className="h-2 w-2 rounded-full bg-green-400/80" />
        </div>
        <div className="grid h-[calc(100%-28px)] place-items-center">
          <motion.div
            animate={reduced ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            className="grid h-14 w-14 place-items-center rounded-full bg-brand-gradient shadow-glow-lg"
          >
            <Play className="ml-1 h-6 w-6 text-white" fill="currentColor" aria-hidden="true" />
          </motion.div>
        </div>
      </div>
      {/* timeline */}
      <div className="absolute left-[8%] right-[8%] bottom-[10%] h-[26%] rounded-2xl border border-white/10 bg-ink-900/70 p-3 flex flex-col justify-center gap-2">
        <div className="flex items-end gap-1 h-1/2">
          {bars.map((h, i) => (
            <motion.span
              key={i}
              className="flex-1 rounded-sm bg-gradient-to-t from-brand-600 to-accent-400"
              style={{ height: `${h}%` }}
              animate={reduced ? undefined : { height: [`${h}%`, `${Math.max(20, 100 - h)}%`, `${h}%`] }}
              transition={{ duration: 2 + (i % 4) * 0.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
        </div>
        <div className="relative h-3 rounded-full bg-white/5">
          <span className="absolute left-0 top-0 h-full w-1/3 rounded-full bg-brand-500/50" />
          <span className="absolute left-[38%] top-0 h-full w-1/4 rounded-full bg-accent-500/50" />
          {!reduced && (
            <motion.span
              className="absolute top-[-6px] h-[24px] w-0.5 bg-white shadow-[0_0_10px_white]"
              animate={{ left: ['0%', '100%'] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
            />
          )}
        </div>
      </div>
      {/* floating tool chips */}
      {[{ Icon: Scissors, cls: 'right-[4%] top-[50%]' }, { Icon: Layers, cls: 'left-[3%] top-[44%]' }, { Icon: Music2, cls: 'right-[18%] top-[4%]' }].map(({ Icon, cls }, i) => (
        <motion.div
          key={i}
          aria-hidden="true"
          className={`absolute ${cls} grid h-10 w-10 place-items-center rounded-xl glass-strong shadow-glow`}
          animate={reduced ? undefined : { y: [0, -8, 0] }}
          transition={{ duration: 3 + i, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Icon className="h-5 w-5 text-brand-300" />
        </motion.div>
      ))}
    </div>
  )
}

export default function About() {
  const { settings } = useSite()
  const reduced = useReducedEffects()
  const heading = settings.section_headings?.about || {}
  const paragraphs = String(settings.about_content || DEFAULT_CONTENT).split(/\n+/).map((p) => p.trim()).filter(Boolean)
  const points = Array.isArray(settings.about_points) && settings.about_points.length ? settings.about_points : DEFAULT_POINTS
  const stats = Array.isArray(settings.stats) && settings.stats.length ? settings.stats : DEFAULT_STATS

  return (
    <section id="about" className="relative section-y overflow-hidden">
      <div className="container-x relative">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal direction="left" className="order-2 lg:order-1">
            <div className="relative">
              <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] bg-brand-gradient opacity-20 blur-2xl" />
              {settings.about_image_url ? (
                <img
                  src={settings.about_image_url}
                  alt={settings.about_heading || 'About us'}
                  loading="lazy"
                  className="relative aspect-[4/3] w-full rounded-3xl object-cover border border-white/10"
                />
              ) : (
                <Composition reduced={reduced} />
              )}
            </div>
          </Reveal>
          <div className="order-1 lg:order-2">
            <SectionHeading
              align="left"
              className="!mb-6"
              eyebrow={heading.title || 'About Us'}
              title={settings.about_heading || 'Crafting stories, frame by frame'}
              subtitle={heading.subtitle}
            />
            <div className="space-y-4">
              {paragraphs.map((p, i) => (
                <Reveal key={i} delay={0.05 * i}>
                  <p className="text-base sm:text-lg text-white/65 leading-relaxed">{p}</p>
                </Reveal>
              ))}
            </div>
            <motion.ul
              variants={staggerContainer(0.08, 0.1)}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.3 }}
              className="mt-8 grid gap-3 sm:grid-cols-2"
            >
              {points.map((pt, i) => (
                <motion.li key={i} variants={staggerItem} className="flex items-start gap-3 text-white/80">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden="true" />
                  <span>{pt}</span>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </div>

        <motion.div
          variants={staggerContainer(0.1)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mt-16 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6"
        >
          {stats.map((s, i) => (
            <motion.div key={i} variants={staggerItem} className="glass rounded-2xl p-5 sm:p-6 text-center card-hover">
              <div className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-gradient">
                <Counter value={s.value} suffix={s.suffix} reduced={reduced} />
              </div>
              <div className="mt-2 text-sm sm:text-base text-white/60">{s.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

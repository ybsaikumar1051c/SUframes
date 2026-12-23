import { useRef } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import DynamicIcon from '../ui/DynamicIcon'
import { staggerContainer } from '../ui/Reveal'
import useReducedEffects from '../../hooks/useReducedEffects'

const FALLBACK = [
  { title: 'Choose Your Service', description: 'Pick the editing service and package that fits your project and budget.', icon: 'MousePointerClick' },
  { title: 'Share Your Videos and Requirements', description: 'Send your raw footage, references and creative brief in minutes.', icon: 'Upload' },
  { title: 'Our Editors Start Working', description: 'Our expert editors craft your story with pro-grade cuts, color and sound.', icon: 'Clapperboard' },
  { title: 'Receive Your Final Edited Video', description: 'Get a polished, ready-to-publish video delivered on time, with revisions.', icon: 'Send' },
]

const item = {
  hidden: { opacity: 0, y: 40, scale: 0.9 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 200, damping: 22 } },
}

export default function HowItWorks() {
  const { settings = {} } = useSite()
  const reduced = useReducedEffects()
  const heading = settings.section_headings?.how_it_works || {}
  const steps = Array.isArray(settings.how_it_works) && settings.how_it_works.length ? settings.how_it_works.slice(0, 6) : FALLBACK
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.55'] })
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 })
  const lgCols = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' }[steps.length] || 'lg:grid-cols-4'
  const inset = `${50 / steps.length}%` // line runs between first and last icon centers

  return (
    <section id="how-it-works" className="section-y relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-40 mask-fade-b" />
      <div className="pointer-events-none absolute right-0 top-1/3 h-80 w-80 rounded-full bg-accent-500/10 blur-[110px]" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="Process"
          title={heading.title || <>How It <span className="text-gradient">Works</span></>}
          subtitle={heading.subtitle || 'From raw footage to scroll-stopping content in four simple steps.'}
        />

        <div ref={ref} className="relative">
          {/* Desktop horizontal line */}
          <div className="absolute top-10 hidden h-[2px] lg:block" style={{ left: inset, right: inset }} aria-hidden="true">
            <div className="absolute inset-0 rounded-full bg-white/10" />
            <motion.div className="absolute inset-0 origin-left rounded-full bg-brand-gradient shadow-glow" style={{ scaleX: reduced ? 1 : progress }} />
            {!reduced && (
              <div className="absolute inset-0 overflow-hidden">
                <motion.div className="absolute inset-0" animate={{ x: ['-5%', '100%'] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}>
                  <span className="absolute -top-[5px] left-0 h-3 w-3 rounded-full bg-white shadow-[0_0_16px_4px_rgba(168,85,247,0.9)]" />
                </motion.div>
              </div>
            )}
          </div>

          {/* Mobile vertical line */}
          <div className="absolute bottom-10 left-8 top-10 w-[2px] lg:hidden sm:left-10" aria-hidden="true">
            <div className="absolute inset-0 rounded-full bg-white/10" />
            <motion.div className="absolute inset-0 origin-top rounded-full bg-brand-gradient" style={{ scaleY: reduced ? 1 : progress }} />
            {!reduced && (
              <div className="absolute inset-0 overflow-hidden">
                <motion.div className="absolute inset-0" animate={{ y: ['-5%', '100%'] }} transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}>
                  <span className="absolute -left-[5px] top-0 h-3 w-3 rounded-full bg-white shadow-[0_0_16px_4px_rgba(168,85,247,0.9)]" />
                </motion.div>
              </div>
            )}
          </div>

          <motion.ol
            variants={staggerContainer(0.15)}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className={`relative grid grid-cols-1 gap-10 lg:gap-8 ${lgCols}`}
          >
            {steps.map((s, i) => (
              <motion.li key={i} variants={item} className="group relative flex gap-5 lg:flex-col lg:items-center lg:text-center">
                <div className="relative shrink-0">
                  {!reduced && (
                    <motion.span
                      className="absolute inset-0 rounded-full bg-brand-500/40 blur-xl"
                      animate={{ opacity: [0.35, 0.8, 0.35], scale: [0.9, 1.15, 0.9] }}
                      transition={{ duration: 3, repeat: Infinity, delay: i * 0.5, ease: 'easeInOut' }}
                    />
                  )}
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                    className="relative grid h-16 w-16 place-items-center rounded-full bg-brand-gradient p-[2px] shadow-glow sm:h-20 sm:w-20"
                  >
                    <div className="grid h-full w-full place-items-center rounded-full bg-ink-900">
                      <DynamicIcon name={s.icon} className="h-7 w-7 text-brand-300 transition-colors duration-300 group-hover:text-white sm:h-8 sm:w-8" />
                    </div>
                  </motion.div>
                  <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full border border-white/15 bg-ink-800 font-display text-xs font-bold text-white shadow-glow">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="glass flex-1 rounded-2xl p-5 transition duration-300 group-hover:border-brand-500/40 group-hover:bg-white/[0.06] lg:mt-6 lg:w-full">
                  <span className="text-xs font-semibold uppercase tracking-widest text-brand-300/80">Step {i + 1}</span>
                  <h3 className="mt-1 text-lg font-semibold leading-snug sm:text-xl">{s.title}</h3>
                  {s.description && <p className="mt-2 text-sm leading-relaxed text-white/60">{s.description}</p>}
                </div>
              </motion.li>
            ))}
          </motion.ol>
        </div>
      </div>
    </section>
  )
}

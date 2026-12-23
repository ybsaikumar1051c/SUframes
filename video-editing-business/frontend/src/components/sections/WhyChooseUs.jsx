import { useRef } from 'react'
import { motion } from 'framer-motion'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import DynamicIcon from '../ui/DynamicIcon'
import { staggerContainer, staggerItem } from '../ui/Reveal'
import useReducedEffects from '../../hooks/useReducedEffects'

const FALLBACK = [
  { title: 'Professional Editing', description: 'Industry-grade cuts, pacing and storytelling crafted by experienced editors.', icon: 'Clapperboard' },
  { title: 'Affordable Pricing', description: 'Transparent packages that fit creators, startups and brands alike.', icon: 'BadgeIndianRupee' },
  { title: 'Fast Delivery', description: 'Quick turnaround without cutting corners on quality.', icon: 'Zap' },
  { title: 'Creative Designs', description: 'Motion graphics, titles and transitions that make your content pop.', icon: 'Sparkles' },
  { title: 'Revisions Available', description: 'We refine until you love it.', icon: 'RefreshCcw' },
  { title: 'Customer Support', description: 'Friendly, responsive communication on WhatsApp and email.', icon: 'Headphones' },
  { title: 'Quality Output', description: 'Crisp exports optimized for every platform, up to 4K.', icon: 'MonitorPlay' },
]

// Bento spans for a 4-col grid on large screens (7 items fill 3 rows nicely)
const SPANS = [
  'lg:col-span-2 lg:row-span-2',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-2',
  'lg:col-span-1',
  'lg:col-span-1',
  'lg:col-span-2',
]

function Card({ item, index, reduced }) {
  const ref = useRef(null)
  const big = index === 0
  const onMove = (e) => {
    if (reduced || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`)
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <motion.div
      ref={ref}
      variants={staggerItem}
      onPointerMove={onMove}
      whileHover={reduced ? undefined : { y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className={`group relative overflow-hidden rounded-3xl glass p-6 sm:p-7 ${SPANS[index % SPANS.length]} ${big ? 'sm:col-span-2' : ''}`}
    >
      {/* spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(212,165,60,0.18), transparent 45%)' }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-brand-500/10 blur-3xl transition group-hover:bg-brand-500/25" />
      <div className={`relative flex h-full flex-col ${big ? 'justify-between gap-10' : 'gap-4'}`}>
        <div className={`grid place-items-center rounded-2xl bg-brand-gradient shadow-glow ${big ? 'h-16 w-16' : 'h-12 w-12'} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
          <DynamicIcon name={item.icon} className={big ? 'h-8 w-8 text-white' : 'h-6 w-6 text-white'} />
        </div>
        <div>
          <span className="text-xs font-mono text-white/30">{String(index + 1).padStart(2, '0')}</span>
          <h3 className={`mt-1 font-semibold ${big ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>{item.title}</h3>
          {item.description && <p className={`mt-2 text-white/60 leading-relaxed ${big ? 'text-base sm:text-lg max-w-md' : 'text-sm sm:text-base'}`}>{item.description}</p>}
        </div>
      </div>
    </motion.div>
  )
}

export default function WhyChooseUs() {
  const { settings } = useSite()
  const reduced = useReducedEffects()
  const items = Array.isArray(settings.why_choose_us) && settings.why_choose_us.length ? settings.why_choose_us : FALLBACK
  const heading = settings.section_headings?.why_choose_us || {}

  return (
    <section id="why-us" className="relative section-y overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[min(90vw,800px)] -translate-x-1/2 rounded-full bg-brand-600/10 blur-[120px]" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="Why SU.FRAMES"
          title={heading.title || 'Why Choose Us'}
          subtitle={heading.subtitle || 'Everything you need to turn raw footage into scroll-stopping stories.'}
        />
        <motion.div
          variants={staggerContainer(0.08)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[minmax(180px,auto)] gap-4 sm:gap-5"
        >
          {items.map((item, i) => (
            <Card key={`${item.title}-${i}`} item={item} index={i} reduced={reduced} />
          ))}
        </motion.div>
      </div>
    </section>
  )
}

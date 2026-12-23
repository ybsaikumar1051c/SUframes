import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Clock, Film } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import DynamicIcon from '../ui/DynamicIcon'
import { Skeleton } from '../ui/Spinner'
import { staggerContainer, staggerItem } from '../ui/Reveal'
import { formatPrice } from '../../services/format'
import { cldTransform } from '../../services/upload'
import useReducedEffects from '../../hooks/useReducedEffects'

const GRADIENTS = [
  'from-brand-600 via-indigo-600 to-accent-600',
  'from-fuchsia-600 via-brand-600 to-indigo-700',
  'from-accent-600 via-cyan-600 to-brand-600',
  'from-indigo-600 via-brand-500 to-fuchsia-600',
]

export function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)')
    const set = () => setFine(mq.matches)
    set()
    mq.addEventListener?.('change', set)
    return () => mq.removeEventListener?.('change', set)
  }, [])
  return fine
}

export function ServiceCard({ service, index = 0, currency }) {
  const ref = useRef(null)
  const fine = useFinePointer()
  const reduced = useReducedEffects()
  const interactive = fine && !reduced

  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const gx = useMotionValue(50)
  const gy = useMotionValue(50)
  const srx = useSpring(rx, { stiffness: 200, damping: 20 })
  const sry = useSpring(ry, { stiffness: 200, damping: 20 })
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, rgba(139,92,246,0.22), transparent 45%)`
  const border = useMotionTemplate`radial-gradient(260px circle at ${gx}% ${gy}%, rgba(167,139,250,0.9), transparent 60%)`

  const onMove = (e) => {
    if (!interactive || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    gx.set(px * 100); gy.set(py * 100)
    ry.set((px - 0.5) * 10); rx.set(-(py - 0.5) * 10)
  }
  const onLeave = () => { rx.set(0); ry.set(0) }

  const cur = service.currency || currency
  const hasPrice = service.starting_price !== null && service.starting_price !== undefined && service.starting_price !== ''
  const img = service.image_url ? cldTransform(service.image_url, 'f_auto,q_auto,w_640,c_fill,ar_16:10') : null
  const orderTo = `/?service=${service.id}#contact`

  return (
    <motion.article
      variants={staggerItem}
      className="group relative h-full [perspective:1000px]"
    >
      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={interactive ? { rotateX: srx, rotateY: sry, transformStyle: 'preserve-3d' } : undefined}
        className="relative h-full rounded-3xl p-px bg-white/10 transition-shadow duration-500 hover:shadow-glow-lg"
      >
        {/* spotlight border */}
        {interactive && (
          <motion.div className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ background: border }} />
        )}
        <div className="relative h-full flex flex-col rounded-[calc(1.5rem-1px)] bg-ink-900/95 overflow-hidden">
          {interactive && (
            <motion.div className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ background: spotlight }} />
          )}
          {/* media */}
          <div className="relative aspect-[16/10] overflow-hidden">
            {img ? (
              <img
                src={img}
                alt={service.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
            ) : (
              <div className={`h-full w-full bg-gradient-to-br ${GRADIENTS[index % GRADIENTS.length]} relative grid place-items-center`}>
                <div className="absolute inset-0 bg-grid opacity-40" />
                <div className="absolute -bottom-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
                <span className="relative grid place-items-center h-16 w-16 rounded-2xl bg-white/15 backdrop-blur border border-white/20 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
                  <DynamicIcon name={service.icon} size={30} className="text-white" />
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/10 to-transparent" />
            {service.image_url && (
              <span className="absolute top-3 left-3 grid place-items-center h-10 w-10 rounded-xl glass-strong">
                <DynamicIcon name={service.icon} size={18} className="text-brand-300" />
              </span>
            )}
            {service.delivery_time && (
              <span className="absolute top-3 right-3 chip glass-strong !bg-ink-900/70 text-white/85">
                <Clock size={12} /> {service.delivery_time}
              </span>
            )}
          </div>

          <div className="relative z-20 flex flex-1 flex-col p-5 sm:p-6 -mt-6">
            <h3 className="text-lg sm:text-xl font-semibold leading-snug">{service.title}</h3>
            {service.short_description && (
              <p className="mt-2 text-sm text-white/60 leading-relaxed line-clamp-3">{service.short_description}</p>
            )}
            <div className="mt-auto pt-5">
              {hasPrice && (
                <p className="text-sm text-white/50">
                  Starting at{' '}
                  <span className="font-display text-xl font-bold text-white">{formatPrice(service.starting_price, cur)}</span>
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link to={`/services/${service.slug}`} className="btn-secondary !px-3 !py-2.5 text-sm">
                  View Details <ArrowUpRight size={15} />
                </Link>
                <Link to={orderTo} className="btn-primary !px-3 !py-2.5 text-sm">
                  Order Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.article>
  )
}

export default function Services() {
  const { settings, services, loading } = useSite()
  const h = settings.section_headings?.services || {}
  const list = Array.isArray(services) ? services : []

  return (
    <section id="services" className="relative section-y scroll-mt-20 overflow-hidden">
      <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 h-[30rem] w-[min(60rem,100%)] rounded-full bg-brand-600/10 blur-[120px]" aria-hidden="true" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="What We Do"
          title={h.title || 'Editing Services Built for Results'}
          subtitle={h.subtitle || 'From short-form reels to cinematic films — pick a service and we will handle the rest.'}
        />

        {loading && !list.length ? (
          <div className="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-3xl border border-white/10 overflow-hidden">
                <Skeleton className="aspect-[16/10] !rounded-none" />
                <div className="p-6 space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-10 w-full mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : !list.length ? (
          <div className="glass rounded-3xl p-10 text-center max-w-lg mx-auto">
            <Film className="mx-auto text-brand-300" size={36} />
            <p className="mt-4 text-white/70">Our services are being updated. Please check back soon or contact us directly.</p>
            <Link to="/#contact" className="btn-primary mt-6">Contact Us <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <motion.div
            className="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            variants={staggerContainer(0.08)}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
          >
            {list.map((s, i) => (
              <ServiceCard key={s.id} service={s} index={i} currency={settings.currency} />
            ))}
          </motion.div>
        )}
      </div>
    </section>
  )
}

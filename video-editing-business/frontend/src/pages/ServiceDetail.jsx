import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Clock, Home as HomeIcon, MessageCircle, SearchX } from 'lucide-react'
import { useSite } from '../context/SiteContext'
import publicApi from '../services/publicApi'
import { formatPrice, whatsappLink } from '../services/format'
import { cldTransform } from '../services/upload'
import DynamicIcon from '../components/ui/DynamicIcon'
import Reveal, { staggerContainer } from '../components/ui/Reveal'
import SectionHeading from '../components/ui/SectionHeading'
import MagneticButton from '../components/ui/MagneticButton'
import { Skeleton } from '../components/ui/Spinner'
import { ServiceCard } from '../components/sections/Services'
import { PackageCard } from '../components/sections/Pricing'
import useHashNav from '../components/ui/useHashNav'
import useReducedEffects from '../hooks/useReducedEffects'

const EASE = [0.22, 1, 0.36, 1]

function DetailSkeleton() {
  return (
    <div className="container-x pt-32 pb-20 space-y-6">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-12 w-3/4 max-w-xl" />
      <Skeleton className="h-5 w-full max-w-2xl" />
      <Skeleton className="aspect-[21/9] w-full rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
      </div>
    </div>
  )
}

function NotFoundState() {
  return (
    <div className="container-x min-h-[80svh] grid place-items-center pt-28 pb-16">
      <Helmet><title>Service not found</title></Helmet>
      <Reveal direction="scale" className="glass rounded-3xl p-8 sm:p-12 text-center max-w-md">
        <SearchX size={44} className="mx-auto text-brand-300" />
        <h1 className="mt-5 text-2xl sm:text-3xl font-bold">Service not found</h1>
        <p className="mt-3 text-white/60">The service you are looking for doesn’t exist or is no longer available.</p>
        <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/" className="btn-primary"><HomeIcon size={16} /> Back Home</Link>
          <Link to="/#services" className="btn-secondary">All Services</Link>
        </div>
      </Reveal>
    </div>
  )
}

export default function ServiceDetail() {
  const { slug } = useParams()
  const { settings, services, pricing, loading: siteLoading } = useSite()
  const reduced = useReducedEffects()
  const go = useHashNav()
  const fallback = useMemo(() => (services || []).find((s) => s.slug === slug) || null, [services, slug])
  const [fetched, setFetched] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ok | notfound | error

  useEffect(() => {
    let alive = true
    setStatus('loading')
    setFetched(null)
    publicApi.service(slug)
      .then((data) => { if (alive) { setFetched(data); setStatus('ok') } })
      .catch((err) => { if (alive) setStatus(err?.response?.status === 404 ? 'notfound' : 'error') })
    return () => { alive = false }
  }, [slug])

  const service = fetched || fallback
  const packages = useMemo(() => {
    if (!service) return []
    const own = Array.isArray(service.packages) ? service.packages : (pricing || []).filter((p) => String(p.service_id) === String(service.id))
    return own
  }, [service, pricing])
  const related = useMemo(
    () => (services || []).filter((s) => service && s.id !== service.id).slice(0, 4),
    [services, service],
  )

  if (status === 'notfound') return <NotFoundState />
  if (!service) {
    if (status === 'loading' || (status === 'error' && siteLoading)) return <DetailSkeleton />
    return <NotFoundState />
  }

  const cur = service.currency || settings.currency
  const features = Array.isArray(service.features) ? service.features : []
  const orderTo = `/?service=${service.id}#contact`
  const wa = whatsappLink(settings.whatsapp_number, `Hi! I'm interested in ${service.title}.`)
  const hasPrice = service.starting_price !== null && service.starting_price !== undefined && service.starting_price !== ''
  const desc = service.short_description || String(service.description || '').slice(0, 160)
  const brand = settings.business_name || 'SU.FRAMES'

  return (
    <article className="relative overflow-hidden">
      <Helmet>
        <title>{`${service.title} | ${brand}`}</title>
        {desc && <meta name="description" content={desc} />}
        <meta property="og:title" content={`${service.title} | ${brand}`} />
        {desc && <meta property="og:description" content={desc} />}
        {service.image_url && <meta property="og:image" content={service.image_url} />}
      </Helmet>

      {/* Hero banner */}
      <header className="relative isolate pt-[calc(env(safe-area-inset-top)+7rem)] pb-14 sm:pb-20">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          {service.image_url && (
            <img src={cldTransform(service.image_url, 'f_auto,q_auto,w_1600')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" decoding="async" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-ink-950/60 via-ink-950/80 to-ink-950" />
          <motion.div
            className="absolute -top-32 -left-32 h-[28rem] w-[28rem] rounded-full bg-brand-600/30 blur-[110px]"
            animate={reduced ? undefined : { x: [0, 60, 0], y: [0, 40, 0] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute top-0 right-0 h-80 w-80 rounded-full bg-accent-500/20 blur-[110px]" />
          <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        </div>

        <div className="container-x">
          <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}>
            <Link to="/#services" className="inline-flex items-center gap-2 min-h-[44px] text-sm text-white/60 hover:text-white transition-colors">
              <ArrowLeft size={16} /> All services
            </Link>
          </motion.div>

          <div className="mt-4 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <motion.span
                initial={{ opacity: 0, scale: 0.8, rotate: -10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                className="grid place-items-center h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-brand-gradient shadow-glow-lg"
              >
                <DynamicIcon name={service.icon} size={28} className="text-white" />
              </motion.span>
              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
                className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.05] break-words"
              >
                {service.title}
              </motion.h1>
              {service.short_description && (
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
                  className="mt-5 text-base sm:text-lg text-white/65 max-w-2xl leading-relaxed"
                >
                  {service.short_description}
                </motion.p>
              )}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
              className="glass-strong rounded-3xl p-6 sm:p-7 shadow-glow"
            >
              {hasPrice && (
                <>
                  <p className="text-xs uppercase tracking-widest text-white/45">Starting at</p>
                  <p className="mt-1 font-display text-4xl font-bold">{formatPrice(service.starting_price, cur)}</p>
                </>
              )}
              {service.delivery_time && (
                <p className={`${hasPrice ? 'mt-4' : ''} flex items-center gap-2 text-sm text-white/70`}>
                  <Clock size={16} className="text-brand-300" /> Delivery: <span className="text-white font-medium">{service.delivery_time}</span>
                </p>
              )}
              <div className="mt-6 grid gap-3">
                <MagneticButton href={orderTo} onClick={(e) => go(orderTo, e)} className="btn-primary w-full">
                  Order Now <ArrowRight size={16} />
                </MagneticButton>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full">
                    <MessageCircle size={16} /> Ask on WhatsApp
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Body */}
      <section className="container-x pb-16 sm:pb-24">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          {service.image_url && (
            <Reveal direction="scale" className="lg:col-span-2">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 aspect-[16/9] sm:aspect-[21/9]">
                <img
                  src={cldTransform(service.image_url, 'f_auto,q_auto,w_1600')}
                  alt={service.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/60 to-transparent" />
              </div>
            </Reveal>
          )}

          <Reveal className="glass rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-semibold">About this service</h2>
            <div className="mt-4 text-white/70 leading-relaxed whitespace-pre-line break-words">
              {service.description || service.short_description || 'Contact us to learn more about this service.'}
            </div>
          </Reveal>

          <Reveal delay={0.1} className="glass rounded-3xl p-6 sm:p-8">
            <h2 className="text-2xl font-semibold">What’s included</h2>
            {features.length ? (
              <motion.ul
                className="mt-5 space-y-3.5"
                variants={staggerContainer(0.07, 0.1)}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.3 }}
              >
                {features.map((f, i) => (
                  <motion.li
                    key={i}
                    variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE } } }}
                    className="flex items-start gap-3 text-white/80"
                  >
                    <motion.span
                      variants={{ hidden: { scale: 0, rotate: -45 }, show: { scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 400, damping: 15 } } }}
                      className="mt-0.5 grid place-items-center h-6 w-6 shrink-0 rounded-full bg-brand-gradient shadow-glow"
                    >
                      <Check size={13} strokeWidth={3} />
                    </motion.span>
                    <span>{f}</span>
                  </motion.li>
                ))}
              </motion.ul>
            ) : (
              <p className="mt-4 text-white/55">Every project is tailored — share your requirements and we’ll customise the deliverables.</p>
            )}
          </Reveal>
        </div>
      </section>

      {packages.length > 0 && (
        <section className="relative section-y !pt-0">
          <div className="container-x">
            <SectionHeading eyebrow="Packages" title={`${service.title} Plans`} subtitle={settings.pricing_note || undefined} />
            <div className={`grid gap-6 pt-4 items-stretch ${packages.length >= 3 ? 'md:grid-cols-2 lg:grid-cols-3' : packages.length === 2 ? 'md:grid-cols-2 max-w-4xl mx-auto' : 'max-w-md mx-auto'}`}>
              {packages.map((p, i) => (
                <PackageCard key={p.id} pkg={{ ...p, service_id: p.service_id || service.id }} index={i} currency={cur} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-x pb-16">
        <Reveal direction="scale">
          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 sm:p-12 text-center">
            <div className="absolute inset-0 bg-grid opacity-30" aria-hidden="true" />
            <h2 className="relative text-2xl sm:text-4xl font-bold">Ready to start your {service.title} project?</h2>
            <p className="relative mt-3 text-ink-900/80 max-w-xl mx-auto">Tell us about your video and get a quick response from our team.</p>
            <Link to={orderTo} className="relative mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-ink-950 text-brand-200 font-semibold px-7 py-3 min-h-[44px] hover:scale-[1.03] active:scale-[0.98] transition-transform">
              Order Now <ArrowRight size={16} />
            </Link>
          </div>
        </Reveal>
      </section>

      {related.length > 0 && (
        <section className="section-y !pt-8">
          <div className="container-x">
            <SectionHeading eyebrow="Explore More" title="Related Services" />
            <motion.div
              className="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4"
              variants={staggerContainer(0.08)}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
            >
              {related.map((s, i) => <ServiceCard key={s.id} service={s} index={i} currency={settings.currency} />)}
            </motion.div>
          </div>
        </section>
      )}
    </article>
  )
}

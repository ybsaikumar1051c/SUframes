import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, Clock, Crown, RefreshCw, Tag } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import Reveal from '../ui/Reveal'
import { Skeleton } from '../ui/Spinner'
import { formatPrice } from '../../services/format'

const EASE = [0.22, 1, 0.36, 1]

export function PackageCard({ pkg, currency, index = 0 }) {
  const cur = pkg.currency || currency
  const discount = Number(pkg.discount_percent) || 0
  const price = Number(pkg.price)
  const final = pkg.final_price ?? (Number.isFinite(price) ? Math.round(price * (1 - discount / 100) * 100) / 100 : null)
  const features = Array.isArray(pkg.features) ? pkg.features : []
  const params = new URLSearchParams()
  if (pkg.service_id) params.set('service', pkg.service_id)
  params.set('package', pkg.id)
  const to = `/?${params.toString()}#contact`
  const popular = !!pkg.is_popular

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      exit={{ opacity: 0, y: -20, scale: 0.96, transition: { duration: 0.2 } }}
      transition={{ duration: 0.5, delay: index * 0.07, ease: EASE }}
      className={`relative h-full ${popular ? 'z-10' : ''}`}
    >
      <div
        className={`group relative h-full rounded-3xl p-px transition-all duration-500 hover:-translate-y-1 ${
          popular ? 'lg:scale-[1.04] bg-gradient-to-b from-brand-400 via-indigo-500/60 to-accent-500/40 shadow-glow-lg' : 'bg-white/10 hover:bg-white/20'
        }`}
      >
        {popular && (
          <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-gradient px-3.5 py-1 text-xs font-semibold shadow-glow">
            <Crown size={13} /> Most Popular
          </span>
        )}
        <div className={`relative h-full flex flex-col rounded-[calc(1.5rem-1px)] p-6 sm:p-7 overflow-hidden ${popular ? 'bg-ink-900' : 'bg-ink-900/95'}`}>
          {popular && <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-64 rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />}
          <div className="relative flex items-start justify-between gap-3">
            <h3 className="text-xl font-semibold">{pkg.name}</h3>
            {discount > 0 && (
              <span className="chip shrink-0 border-green-400/30 bg-green-500/10 text-green-300 font-semibold">
                <Tag size={11} /> -{discount % 1 === 0 ? discount : discount.toFixed(1)}%
              </span>
            )}
          </div>
          {pkg.description && <p className="relative mt-2 text-sm text-white/55 leading-relaxed">{pkg.description}</p>}

          <div className="relative mt-6">
            {pkg.is_starting_price && <p className="text-xs uppercase tracking-widest text-white/45 mb-1">Starting at</p>}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-4xl sm:text-[2.6rem] font-bold leading-none">{formatPrice(final, cur)}</span>
              {discount > 0 && Number.isFinite(price) && (
                <span className="text-base text-white/40 line-through">{formatPrice(price, cur)}</span>
              )}
            </div>
          </div>

          {(pkg.delivery_time || pkg.revisions !== null && pkg.revisions !== undefined && pkg.revisions !== '') && (
            <div className="relative mt-5 flex flex-wrap gap-2">
              {pkg.delivery_time && <span className="chip"><Clock size={12} /> {pkg.delivery_time}</span>}
              {pkg.revisions !== null && pkg.revisions !== undefined && pkg.revisions !== '' && (
                <span className="chip"><RefreshCw size={12} /> {/revision|unlimited/i.test(String(pkg.revisions)) ? pkg.revisions : `${pkg.revisions} ${String(pkg.revisions) === '1' ? 'revision' : 'revisions'}`}</span>
              )}
            </div>
          )}

          {features.length > 0 && (
            <ul className="relative mt-6 space-y-3 text-sm">
              {features.map((f, i) => (
                <li key={i} className="flex items-start gap-3 text-white/75">
                  <span className={`mt-0.5 grid place-items-center h-5 w-5 shrink-0 rounded-full ${popular ? 'bg-brand-gradient' : 'bg-brand-500/20 text-brand-300'}`}>
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          )}

          {pkg.note && <p className="relative mt-5 text-xs text-white/45 italic">{pkg.note}</p>}

          <div className="relative mt-auto pt-7">
            <Link to={to} className={`${popular ? 'btn-primary' : 'btn-secondary'} w-full group/btn`}>
              Choose Plan <ArrowRight size={16} className="transition-transform group-hover/btn:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default function Pricing() {
  const { settings, pricing, loading } = useSite()
  const h = settings.section_headings?.pricing || {}
  const list = Array.isArray(pricing) ? pricing : []

  const groups = useMemo(() => {
    const map = new Map()
    list.forEach((p) => {
      const g = (p.group_name || 'Packages').trim() || 'Packages'
      if (!map.has(g)) map.set(g, [])
      map.get(g).push(p)
    })
    return [...map.entries()].map(([name, items]) => ({ name, items }))
  }, [list])

  const [activeName, setActiveName] = useState(null)
  useEffect(() => {
    if (groups.length && !groups.some((g) => g.name === activeName)) setActiveName(groups[0].name)
  }, [groups, activeName])
  const active = groups.find((g) => g.name === activeName) || groups[0]

  const cols = active?.items.length >= 4 ? 'md:grid-cols-2 xl:grid-cols-4' : active?.items.length === 3 ? 'md:grid-cols-2 lg:grid-cols-3' : active?.items.length === 2 ? 'md:grid-cols-2 max-w-4xl mx-auto' : 'max-w-md mx-auto'

  return (
    <section id="pricing" className="relative section-y scroll-mt-20 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-50 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-accent-500/10 blur-[120px]" aria-hidden="true" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="Pricing"
          title={h.title || 'Simple, Transparent Pricing'}
          subtitle={h.subtitle || 'Choose a plan that fits your content. No hidden fees.'}
        />

        {loading && !list.length ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-3xl border border-white/10 p-7 space-y-4">
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-10 w-2/3" />
                {[0, 1, 2, 3].map((j) => <Skeleton key={j} className="h-4 w-full" />)}
                <Skeleton className="h-12 w-full !rounded-full" />
              </div>
            ))}
          </div>
        ) : !groups.length ? (
          <div className="glass rounded-3xl p-10 text-center max-w-lg mx-auto">
            <Tag className="mx-auto text-brand-300" size={34} />
            <p className="mt-4 text-white/70">Custom pricing available — tell us about your project and we will send a quote.</p>
            <Link to="/#contact" className="btn-primary mt-6">Get a Quote <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <>
            {groups.length > 1 && (
              <Reveal className="mb-10 sm:mb-14 flex justify-center">
                <div className="max-w-full overflow-x-auto no-scrollbar">
                  <div role="tablist" aria-label="Pricing categories" className="glass inline-flex gap-1 rounded-full p-1.5 whitespace-nowrap">
                    {groups.map((g) => {
                      const sel = g.name === active?.name
                      return (
                        <button
                          key={g.name}
                          role="tab"
                          aria-selected={sel}
                          type="button"
                          onClick={() => setActiveName(g.name)}
                          className={`relative min-h-[44px] rounded-full px-4 sm:px-5 text-sm font-medium transition-colors ${sel ? 'text-white' : 'text-white/60 hover:text-white'}`}
                        >
                          {sel && (
                            <motion.span
                              layoutId="pricing-tab"
                              className="absolute inset-0 rounded-full bg-brand-gradient shadow-glow"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            />
                          )}
                          <span className="relative">{g.name}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </Reveal>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={active?.name}
                role="tabpanel"
                className={`grid gap-6 lg:gap-7 pt-4 items-stretch ${cols}`}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}
              >
                {active?.items.map((p, i) => (
                  <PackageCard key={p.id} pkg={p} index={i} currency={settings.currency} />
                ))}
              </motion.div>
            </AnimatePresence>
          </>
        )}

        {settings.pricing_note && (
          <Reveal className="mt-10 text-center">
            <p className="text-sm text-white/50 max-w-2xl mx-auto">{settings.pricing_note}</p>
          </Reveal>
        )}
      </div>
    </section>
  )
}

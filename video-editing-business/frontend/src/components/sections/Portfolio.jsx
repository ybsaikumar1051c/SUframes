import { useCallback, useMemo, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { Film, Plus } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import Reveal from '../ui/Reveal'
import { Skeleton } from '../ui/Spinner'
import useReducedEffects from '../../hooks/useReducedEffects'
import VideoCard from '../portfolio/VideoCard'
import VideoLightbox from '../portfolio/VideoLightbox'

const PAGE = 9

export default function Portfolio() {
  const { settings = {}, categories = [], portfolio = [], loading } = useSite()
  const reduced = useReducedEffects()
  const heading = settings.section_headings?.portfolio || {}
  const [active, setActive] = useState('all')
  const [visible, setVisible] = useState(PAGE)
  const [openIndex, setOpenIndex] = useState(null)

  const videos = useMemo(() => (portfolio || []).filter((v) => v && v.video_url && v.is_active !== false), [portfolio])

  const chips = useMemo(() => {
    const cats = (categories || []).filter((c) => videos.some((v) => v.category_id === c.id || v.category?.slug === c.slug))
    return [{ id: 'all', name: 'All', slug: 'all' }, ...cats]
  }, [categories, videos])

  const filtered = useMemo(() => {
    if (active === 'all') {
      // Featured first (stable), otherwise keep API sort order.
      return videos.map((v, i) => [v, i]).sort((a, b) => (Number(!!b[0].is_featured) - Number(!!a[0].is_featured)) || a[1] - b[1]).map(([v]) => v)
    }
    const cat = chips.find((c) => String(c.id) === String(active))
    return videos.filter((v) => v.category_id === cat?.id || (cat?.slug && v.category?.slug === cat.slug))
  }, [videos, active, chips])

  const shown = filtered.slice(0, visible)
  const selectChip = (id) => { setActive(id); setVisible(PAGE) }
  const onNavigate = useCallback((i) => setOpenIndex(i), [])
  const onClose = useCallback(() => setOpenIndex(null), [])

  return (
    <section id="portfolio" className="section-y relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] max-w-[140vw] -translate-x-1/2 rounded-full bg-brand-600/10 blur-[120px]" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="Portfolio"
          title={heading.title || <>Our <span className="text-gradient">Latest Work</span></>}
          subtitle={heading.subtitle || 'A selection of edits crafted for creators, brands and businesses.'}
        />

        {/* Filter chips */}
        {chips.length > 1 && (
          <Reveal direction="fade" className="-mx-4 mb-10 sm:mx-0">
            <LayoutGroup id="portfolio-filters">
              <div role="tablist" aria-label="Filter videos by category"
                className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
                {chips.map((c) => {
                  const on = String(active) === String(c.id)
                  return (
                    <button
                      key={c.id}
                      role="tab"
                      aria-selected={on}
                      type="button"
                      onClick={() => selectChip(c.id)}
                      className={`relative min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-5 text-sm font-medium transition-colors ${on ? 'text-white' : 'text-white/60 hover:text-white'}`}
                    >
                      {on && (
                        <motion.span
                          layoutId="portfolio-pill"
                          className="absolute inset-0 rounded-full bg-brand-gradient shadow-glow"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                      {!on && <span className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.03]" />}
                      <span className="relative">{c.name}</span>
                    </button>
                  )
                })}
              </div>
            </LayoutGroup>
          </Reveal>
        )}

        {/* Grid */}
        {loading && !videos.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className={`rounded-2xl sm:rounded-3xl ${i % 3 === 1 ? 'aspect-[4/5]' : 'aspect-video'}`} />
            ))}
          </div>
        ) : !filtered.length ? (
          <Reveal className="glass mx-auto flex max-w-md flex-col items-center rounded-3xl px-6 py-14 text-center">
            <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-500/15 text-brand-300"><Film className="h-7 w-7" /></span>
            <h3 className="text-lg font-semibold">New work coming soon</h3>
            <p className="mt-2 text-sm text-white/55">We're curating our latest projects. Check back shortly.</p>
          </Reveal>
        ) : (
          <motion.div layout={!reduced} className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((v, i) => (
                <VideoCard key={v.id ?? i} video={v} index={i} reduced={reduced} onOpen={() => setOpenIndex(i)} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {filtered.length > visible && (
          <div className="mt-12 flex justify-center">
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setVisible((n) => n + PAGE)}
              className="btn-secondary group"
            >
              <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
              Load more <span className="text-white/45">({filtered.length - visible})</span>
            </motion.button>
          </div>
        )}
      </div>

      <VideoLightbox videos={filtered} index={openIndex} onClose={onClose} onNavigate={onNavigate} />
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import MagneticButton from '../ui/MagneticButton'
import useHashNav from '../ui/useHashNav'

const LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'services', label: 'Services' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'about', label: 'About Us' },
  { id: 'contact', label: 'Contact' },
]

export function BrandMark({ settings, size = 'md', showText = true }) {
  const name = settings.business_name || 'SU.FRAMES'
  const tagline = settings.tagline || 'Shoot / Edit / Create'
  const dims = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-10 w-10' : 'h-11 w-11 sm:h-[52px] sm:w-[52px]'
  const [main, rest] = name.includes('.') ? [name.split('.')[0], name.slice(name.indexOf('.'))] : [name, '']
  return (
    <span className="group flex items-center gap-3 min-w-0">
      <span className={`relative ${dims} shrink-0 rounded-full p-[2px] bg-gradient-to-br from-brand-200 via-brand-500 to-brand-700 shadow-[0_0_24px_-4px_rgba(212,165,60,0.55)] transition-shadow duration-500 group-hover:shadow-[0_0_34px_-2px_rgba(228,191,95,0.75)]`}>
        <span className="block h-full w-full overflow-hidden rounded-full bg-ink-950">
          {settings.logo_url ? (
            <img
              src={settings.logo_url.replace('/upload/', '/upload/c_fill,g_center,w_160,h_160,f_auto,q_auto/')}
              alt={name}
              width="48"
              height="48"
              className="h-full w-full scale-[1.28] object-cover transition-transform duration-700 group-hover:scale-[1.36]"
              decoding="async"
            />
          ) : (
            <span className="grid h-full w-full place-items-center bg-brand-gradient">
              <span className="ml-0.5 h-0 w-0 border-y-[6px] border-y-transparent border-l-[10px] border-l-ink-950" />
            </span>
          )}
        </span>
      </span>
      {showText && (
        <span className="flex min-w-0 flex-col leading-none">
          <span className="font-display text-xl sm:text-2xl font-semibold tracking-[0.08em] truncate">
            <span className="text-white">{main}</span>
            <span className="text-gold">{rest}</span>
          </span>
          <span className="mt-1 hidden sm:block text-[9px] font-medium uppercase tracking-[0.35em] text-brand-300/70 truncate">
            {tagline}
          </span>
        </span>
      )}
    </span>
  )
}

function useActiveSection(enabled) {
  const [active, setActive] = useState('home')
  useEffect(() => {
    if (!enabled) return undefined
    let obs
    const setup = () => {
      const els = LINKS.map((l) => document.getElementById(l.id)).filter(Boolean)
      if (!els.length) return false
      obs = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)
          if (visible[0]) setActive(visible[0].target.id)
        },
        { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.01, 0.2] },
      )
      els.forEach((el) => obs.observe(el))
      return true
    }
    let timer
    if (!setup()) timer = setTimeout(setup, 400)
    return () => { clearTimeout(timer); obs?.disconnect() }
  }, [enabled])
  return active
}

function Hamburger({ open }) {
  const t = { type: 'spring', stiffness: 320, damping: 24 }
  return (
    <span className="relative block h-4 w-6" aria-hidden="true">
      <motion.span className="absolute left-0 top-0 h-0.5 w-6 rounded bg-white" animate={open ? { y: 7, rotate: 45 } : { y: 0, rotate: 0 }} transition={t} />
      <motion.span className="absolute left-0 top-[7px] h-0.5 w-6 rounded bg-white" animate={open ? { opacity: 0, x: 8 } : { opacity: 1, x: 0 }} transition={t} />
      <motion.span className="absolute left-0 top-[14px] h-0.5 w-6 rounded bg-white" animate={open ? { y: -7, rotate: -45 } : { y: 0, rotate: 0 }} transition={t} />
    </span>
  )
}

export default function Navbar() {
  const { settings } = useSite()
  const { pathname } = useLocation()
  const go = useHashNav()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const isHome = pathname === '/'
  const active = useActiveSection(isHome)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // close on route change
  useEffect(() => { setOpen(false) }, [pathname])

  // body scroll lock + Escape
  useEffect(() => {
    if (!open) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const onResize = () => window.innerWidth >= 1024 && setOpen(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [open])

  const navTo = (to) => (e) => { setOpen(false); go(to, e) }
  const solid = scrolled || open || !isHome

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)]"
      >
        <div className={`transition-all duration-500 ${solid ? 'py-2' : 'py-3 sm:py-4'}`}>
          <div className="container-x">
            <nav
              aria-label="Main navigation"
              className={`relative flex items-center justify-between gap-3 rounded-2xl px-3 sm:px-4 transition-all duration-500 ${
                solid
                  ? 'h-14 sm:h-16 bg-ink-900/70 backdrop-blur-xl border border-white/10 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]'
                  : 'h-16 sm:h-[72px] bg-transparent border border-transparent'
              }`}
            >
              <Link to="/#home" onClick={navTo('/#home')} className="flex items-center min-h-[44px] min-w-0" aria-label={`${settings.business_name || 'SU.FRAMES'} home`}>
                <BrandMark settings={settings} />
              </Link>

              <ul className="hidden lg:flex items-center gap-1">
                {LINKS.map((l) => {
                  const isActive = isHome && active === l.id
                  return (
                    <li key={l.id}>
                      <Link
                        to={`/#${l.id}`}
                        onClick={navTo(`/#${l.id}`)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`relative inline-flex items-center min-h-[44px] px-3 xl:px-4 text-sm font-medium transition-colors ${
                          isActive ? 'text-white' : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="nav-pill"
                            className="absolute inset-x-1 inset-y-1.5 -z-0 rounded-full bg-white/[0.08] border border-white/10"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          >
                            <span className="absolute left-1/2 -bottom-[7px] h-[2px] w-6 -translate-x-1/2 rounded-full bg-brand-gradient shadow-glow" />
                          </motion.span>
                        )}
                        <span className="relative">{l.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>

              <div className="flex items-center gap-2">
                <Link
                  to="/track"
                  className={`hidden md:inline-flex items-center gap-1.5 min-h-[44px] px-3 text-sm font-medium rounded-full transition-colors ${
                    pathname === '/track' ? 'text-white' : 'text-white/65 hover:text-white'
                  }`}
                >
                  <Search size={15} /> Track Request
                </Link>
                <MagneticButton
                  href="/#contact"
                  onClick={navTo('/#contact')}
                  className="btn-primary hidden sm:inline-flex !px-5 !py-2.5 text-sm"
                >
                  Get Started <ArrowRight size={16} />
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => setOpen((o) => !o)}
                  className="lg:hidden grid place-items-center h-11 w-11 rounded-xl hover:bg-white/5 transition"
                  aria-label={open ? 'Close menu' : 'Open menu'}
                  aria-expanded={open}
                  aria-controls="mobile-menu"
                >
                  <Hamburger open={open} />
                </button>
              </div>
            </nav>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            className="fixed inset-0 z-40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25, delay: 0.1 } }}
          >
            <div className="absolute inset-0 bg-ink-950/95 backdrop-blur-2xl" onClick={() => setOpen(false)} />
            <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-600/30 blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 -left-24 h-72 w-72 rounded-full bg-accent-500/20 blur-3xl" />
            <motion.nav
              aria-label="Mobile navigation"
              className="relative h-full overflow-y-auto pt-[calc(env(safe-area-inset-top)+5.5rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)] container-x flex flex-col"
              initial="hidden"
              animate="show"
              exit="hidden"
              variants={{ hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } }, show: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } } }}
            >
              <ul className="flex flex-col gap-1">
                {LINKS.map((l, i) => {
                  const isActive = isHome && active === l.id
                  return (
                    <motion.li
                      key={l.id}
                      variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 26 } } }}
                    >
                      <Link
                        to={`/#${l.id}`}
                        onClick={navTo(`/#${l.id}`)}
                        className={`group flex items-center justify-between min-h-[56px] py-2 border-b border-white/5 font-display text-3xl sm:text-4xl font-semibold transition-colors ${
                          isActive ? 'text-gradient' : 'text-white/85 hover:text-white'
                        }`}
                      >
                        <span className="flex items-baseline gap-3">
                          <span className="text-xs font-sans text-white/30 tabular-nums">0{i + 1}</span>
                          {l.label}
                        </span>
                        <ArrowRight size={22} className="text-white/30 transition-transform group-hover:translate-x-1 group-hover:text-white" />
                      </Link>
                    </motion.li>
                  )
                })}
              </ul>
              <motion.div
                className="mt-8 grid gap-3 sm:grid-cols-2"
                variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
              >
                <Link to="/track" onClick={() => setOpen(false)} className="btn-secondary w-full">
                  <Search size={16} /> Track Request
                </Link>
                <Link to="/#contact" onClick={navTo('/#contact')} className="btn-primary w-full">
                  Get Started <ArrowRight size={16} />
                </Link>
              </motion.div>
              {(settings.email || settings.phone) && (
                <motion.div className="mt-auto pt-10 text-sm text-white/45 space-y-1" variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}>
                  {settings.email && <a href={`mailto:${settings.email}`} className="block break-all hover:text-white">{settings.email}</a>}
                  {settings.phone && <a href={`tel:${settings.phone}`} className="block hover:text-white">{settings.phone}</a>}
                </motion.div>
              )}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

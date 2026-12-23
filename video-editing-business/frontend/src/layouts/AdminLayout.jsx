import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  LayoutDashboard, Inbox, ClipboardList, Layers, Tags, Film, MessageSquareQuote, Home, Settings, Contact,
  UserCircle, ExternalLink, LogOut, Menu, X, ChevronsLeft, ChevronsRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { PageLoader } from '../components/ui/Spinner'

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/services', label: 'Services', icon: Layers },
  { to: '/admin/pricing', label: 'Pricing', icon: Tags },
  { to: '/admin/portfolio', label: 'Portfolio', icon: Film },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { to: '/admin/homepage', label: 'Homepage Content', icon: Home },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
  { to: '/admin/contact', label: 'Contact & Social', icon: Contact },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle },
]

// Download every admin module's code in the background after the first page shows,
// so switching modules never waits on a network round trip for JavaScript.
const PREFETCH = [
  () => import('../admin/pages/Dashboard.jsx'), () => import('../admin/pages/Enquiries.jsx'),
  () => import('../admin/pages/Orders.jsx'), () => import('../admin/pages/Services.jsx'),
  () => import('../admin/pages/Pricing.jsx'), () => import('../admin/pages/Portfolio.jsx'),
  () => import('../admin/pages/Testimonials.jsx'), () => import('../admin/pages/HomepageContent.jsx'),
  () => import('../admin/pages/Settings.jsx'), () => import('../admin/pages/ContactSettings.jsx'),
  () => import('../admin/pages/Profile.jsx'),
]
function prefetchAdminPages() {
  const run = () => PREFETCH.reduce((p, f) => p.then(() => f().catch(() => {})), Promise.resolve())
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 })
  else setTimeout(run, 1500)
}

const initials = (name = '', email = '') => {
  const src = name.trim() || email.split('@')[0] || 'A'
  return src.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()
}

function Brand({ collapsed }) {
  return (
    <Link to="/admin/dashboard" className="flex items-center gap-3 px-2 min-h-[44px]">
      <span className="relative h-9 w-9 shrink-0 rounded-xl bg-brand-gradient shadow-glow grid place-items-center">
        <span className="ml-0.5 h-0 w-0 border-y-[6px] border-y-transparent border-l-[10px] border-l-white" />
      </span>
      {!collapsed && (
        <span className="font-display font-bold text-lg whitespace-nowrap">SU<span className="text-gradient">frames</span></span>
      )}
    </Link>
  )
}

function NavList({ collapsed, onNavigate, layoutId, onLogout }) {
  const item = 'relative flex items-center gap-3 rounded-xl px-3 min-h-[44px] text-sm font-medium transition-colors'
  return (
    <nav className="flex-1 flex flex-col gap-1 overflow-y-auto no-scrollbar py-2" aria-label="Admin">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to} to={to} onClick={onNavigate} title={collapsed ? label : undefined}
          className={({ isActive }) => `${item} ${isActive ? 'text-white' : 'text-white/55 hover:text-white hover:bg-white/5'} ${collapsed ? 'justify-center' : ''}`}
        >
          {({ isActive }) => (
            <>
              {isActive && (layoutId ? (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-500/25 to-accent-500/10 border border-brand-500/30"
                  transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                >
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-gradient" />
                </motion.span>
              ) : (
                // Mobile drawer: static highlight. A shared-layout (layoutId) element inside the
                // closing drawer kept its exit animation from finishing, leaving an invisible
                // full-screen layer that swallowed every tap after switching modules.
                <span className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-500/25 to-accent-500/10 border border-brand-500/30">
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-gradient" />
                </span>
              ))}
              <Icon size={19} className={`relative shrink-0 ${isActive ? 'text-brand-300' : ''}`} />
              {!collapsed && <span className="relative truncate">{label}</span>}
            </>
          )}
        </NavLink>
      ))}
      <div className="my-2 border-t border-white/10" />
      <a href="/" target="_blank" rel="noopener noreferrer" title={collapsed ? 'View Website' : undefined}
        className={`${item} text-white/55 hover:text-white hover:bg-white/5 ${collapsed ? 'justify-center' : ''}`}>
        <ExternalLink size={19} className="shrink-0" />{!collapsed && <span>View Website</span>}
      </a>
      <button type="button" onClick={onLogout} title={collapsed ? 'Logout' : undefined}
        className={`${item} text-white/55 hover:text-red-300 hover:bg-red-500/10 ${collapsed ? 'justify-center' : ''}`}>
        <LogOut size={19} className="shrink-0" />{!collapsed && <span>Logout</span>}
      </button>
    </nav>
  )
}

export default function AdminLayout() {
  const { admin, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const reduce = useReducedMotion()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('suf_admin_sidebar') === '1')
  const [drawer, setDrawer] = useState(false)

  const current = NAV.find((n) => location.pathname.startsWith(n.to))
  const title = current?.label || 'Admin'

  useEffect(() => { prefetchAdminPages() }, [])
  useEffect(() => { localStorage.setItem('suf_admin_sidebar', collapsed ? '1' : '0') }, [collapsed])
  useEffect(() => { setDrawer(false) }, [location.pathname])
  useEffect(() => { document.title = `${title} · SU.FRAMES Admin` }, [title])
  useEffect(() => {
    if (!drawer) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setDrawer(false) }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey) }
  }, [drawer])

  const handleLogout = async () => {
    setDrawer(false)
    await logout()
    toast.success('Signed out')
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-ink-950 text-white">
      {/* ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden" aria-hidden>
        <div className="absolute -top-40 -left-40 h-[480px] w-[480px] rounded-full bg-brand-600/10 blur-3xl" />
        <div className="absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-accent-600/10 blur-3xl" />
      </div>

      {/* desktop sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 84 : 264 }}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        className="hidden lg:flex fixed inset-y-0 left-0 z-30 flex-col glass-strong !border-y-0 !border-l-0 p-3"
      >
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} py-2`}>
          <Brand collapsed={collapsed} />
        </div>
        <NavList collapsed={collapsed} layoutId="admin-nav-desktop" onLogout={handleLogout} />
        <button type="button" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="mt-2 flex items-center justify-center gap-2 rounded-xl min-h-[44px] text-white/50 hover:text-white hover:bg-white/5 text-sm">
          {collapsed ? <ChevronsRight size={18} /> : <><ChevronsLeft size={18} /> Collapse</>}
        </button>
      </motion.aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <motion.div
            key="admin-drawer"
            className="lg:hidden fixed inset-0 z-50"
            initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 1, pointerEvents: 'none', transition: { duration: 0.22 } }}
          >
            <motion.div className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setDrawer(false)} />
            <motion.aside
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'tween', ease: [0.22, 1, 0.36, 1], duration: 0.22 }}
              className="absolute inset-y-0 left-0 w-[82vw] max-w-[300px] flex flex-col bg-ink-900 border-r border-brand-300/15 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] will-change-transform"
            >
              <div className="flex items-center justify-between py-2">
                <Brand />
                <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className="h-11 w-11 grid place-items-center rounded-xl hover:bg-white/10">
                  <X size={20} />
                </button>
              </div>
              <NavList onNavigate={() => setDrawer(false)} onLogout={handleLogout} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* main */}
      <div className={`relative transition-[padding] duration-300 ${collapsed ? 'lg:pl-[84px]' : 'lg:pl-[264px]'}`}>
        <header className="sticky top-0 z-20 glass-strong !bg-ink-950/75 !border-x-0 !border-t-0 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-3 h-16 px-3 sm:px-6">
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu"
              className="lg:hidden h-11 w-11 -ml-1 grid place-items-center rounded-xl hover:bg-white/10">
              <Menu size={22} />
            </button>
            <AnimatePresence mode="wait">
              <motion.h1 key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="flex-1 min-w-0 truncate text-base sm:text-lg font-semibold">
                {title}
              </motion.h1>
            </AnimatePresence>
            <Link to="/admin/profile" className="flex items-center gap-3 rounded-xl pl-2 pr-1 min-h-[44px] hover:bg-white/5">
              <span className="hidden sm:block text-right leading-tight">
                <span className="block text-sm font-medium truncate max-w-[160px]">{admin?.name || 'Admin'}</span>
                <span className="block text-xs text-white/45 truncate max-w-[160px]">{admin?.email}</span>
              </span>
              {admin?.avatar_url ? (
                <img src={admin.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover ring-2 ring-brand-500/40" />
              ) : (
                <span className="h-9 w-9 rounded-full bg-brand-gradient grid place-items-center text-sm font-bold ring-2 ring-brand-500/30">
                  {initials(admin?.name, admin?.email)}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="relative px-4 sm:px-6 py-5 sm:py-8 max-w-[1500px] mx-auto pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <motion.div
            key={location.pathname}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <Suspense fallback={<PageLoader />}><Outlet /></Suspense>
          </motion.div>
        </main>
      </div>
    </div>
  )
}

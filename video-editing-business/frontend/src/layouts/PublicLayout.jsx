import { Outlet, useLocation } from 'react-router-dom'
import { Suspense, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Helmet } from 'react-helmet-async'
import Navbar from '../components/layout/Navbar.jsx'
import Footer from '../components/layout/Footer.jsx'
import WhatsAppFloat from '../components/layout/WhatsAppFloat.jsx'
import { useSite } from '../context/SiteContext'
import { PageLoader } from '../components/ui/Spinner'

export default function PublicLayout() {
  const { settings } = useSite()
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) { setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 60); return }
    }
    window.scrollTo({ top: 0 })
  }, [pathname, hash])

  const title = settings.seo_title || 'SU.FRAMES | Professional Video Editing Services'
  const desc = settings.seo_description || 'Professional video editing that makes your content stand out.'
  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={desc} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        {settings.og_image_url && <meta property="og:image" content={settings.og_image_url} />}
      </Helmet>
      <Navbar />
      <motion.main
        key={pathname}
        className="flex-1"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </motion.main>
      <Footer />
      <WhatsAppFloat />
    </div>
  )
}

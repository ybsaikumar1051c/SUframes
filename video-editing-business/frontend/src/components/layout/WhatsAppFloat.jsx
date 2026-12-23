import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import { whatsappLink } from '../../services/format'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

export default function WhatsAppFloat() {
  const { settings } = useSite()
  const reduced = usePrefersReducedMotion()
  const [visible, setVisible] = useState(false)
  const href = whatsappLink(settings.whatsapp_number, settings.whatsapp_message || 'Hi! I would like to discuss a video editing project.')

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 240)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!href) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed z-40 group"
          style={{ right: 'max(1rem, env(safe-area-inset-right))', bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
          initial={{ opacity: 0, scale: 0.5, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 20 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        >
          <span className="pointer-events-none absolute right-full top-1/2 mr-3 hidden -translate-y-1/2 whitespace-nowrap rounded-xl glass-strong px-3 py-2 text-sm text-white opacity-0 translate-x-2 transition duration-200 md:block group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100">
            Chat with us on WhatsApp
          </span>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with us on WhatsApp"
            className="relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-green-400 to-emerald-600 text-white shadow-[0_8px_30px_-6px_rgba(34,197,94,0.7)] transition-transform hover:scale-110 active:scale-95"
          >
            {!reduced && <span aria-hidden="true" className="absolute inset-0 rounded-full bg-green-500/60 animate-ping" style={{ animationDuration: '2.2s' }} />}
            <MessageCircle className="relative h-7 w-7" aria-hidden="true" />
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

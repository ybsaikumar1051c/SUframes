import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import { Home, Search } from 'lucide-react'
import useReducedEffects from '../hooks/useReducedEffects'

function Perforations() {
  return (
    <div aria-hidden="true" className="flex justify-between gap-2 px-3">
      {Array.from({ length: 10 }).map((_, i) => <span key={i} className="h-3 w-4 sm:h-4 sm:w-6 rounded-sm bg-ink-950" />)}
    </div>
  )
}

export default function NotFound() {
  const reduced = useReducedEffects()
  const glitch = reduced ? undefined : { x: [0, -3, 3, -1, 0, 0, 0], opacity: [0.8, 0.6, 0.8, 0.7, 0.8, 0.8, 0.8] }
  return (
    <div className="relative grid min-h-[80vh] place-items-center overflow-hidden px-4 pt-28 pb-20">
      <Helmet><title>Page not found | SU.FRAMES</title><meta name="robots" content="noindex" /></Helmet>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/3 h-80 w-[min(90vw,640px)] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]" />

      <div className="relative w-full max-w-2xl text-center">
        <motion.div
          initial={{ opacity: 0, rotate: -4, y: 30 }}
          animate={{ opacity: 1, rotate: -2, y: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 14 }}
          className="mx-auto w-full max-w-lg rounded-2xl bg-white/10 py-2 shadow-glow-lg"
        >
          <Perforations />
          <div className="relative mx-3 my-2 overflow-hidden rounded-lg bg-ink-900 py-8 sm:py-12">
            <div aria-hidden="true" className="absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.03)_0px,rgba(255,255,255,0.03)_1px,transparent_1px,transparent_3px)]" />
            {!reduced && (
              <motion.div
                aria-hidden="true"
                className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-brand-400/10 to-transparent"
                animate={{ top: ['-20%', '110%'] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              />
            )}
            <div className="relative select-none font-display text-[5.5rem] leading-none font-bold sm:text-[9rem]">
              <motion.span aria-hidden="true" className="absolute inset-0 text-red-500/70 mix-blend-screen" animate={glitch} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 0.8 }}>404</motion.span>
              <motion.span aria-hidden="true" className="absolute inset-0 text-cyan-400/70 mix-blend-screen" animate={glitch ? { ...glitch, x: [0, 3, -3, 1, 0, 0, 0] } : undefined} transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 0.8 }}>404</motion.span>
              <span className="relative text-gradient">404</span>
            </div>
            <div className="relative mt-2 font-mono text-xs tracking-[0.3em] text-white/40">FRAME NOT FOUND · TC 00:04:04:00</div>
          </div>
          <Perforations />
        </motion.div>

        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-10 text-2xl sm:text-3xl md:text-4xl font-bold">
          This scene ended up on the cutting room floor
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-3 text-white/60">
          The page you're looking for doesn't exist or has been moved.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="btn-primary"><Home className="h-5 w-5" aria-hidden="true" /> Back to home</Link>
          <Link to="/track" className="btn-secondary"><Search className="h-5 w-5" aria-hidden="true" /> Track a request</Link>
        </motion.div>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { TrendingDown, TrendingUp } from 'lucide-react'

const COLORS = {
  violet: 'from-violet-500/25 to-violet-500/0 text-violet-300 ring-violet-500/30',
  blue: 'from-blue-500/25 to-blue-500/0 text-blue-300 ring-blue-500/30',
  emerald: 'from-emerald-500/25 to-emerald-500/0 text-emerald-300 ring-emerald-500/30',
  amber: 'from-amber-500/25 to-amber-500/0 text-amber-300 ring-amber-500/30',
  rose: 'from-rose-500/25 to-rose-500/0 text-rose-300 ring-rose-500/30',
  cyan: 'from-cyan-500/25 to-cyan-500/0 text-cyan-300 ring-cyan-500/30',
}

function useCountUp(target, enabled) {
  const isNum = typeof target === 'number' && Number.isFinite(target)
  const [v, setV] = useState(isNum && enabled ? 0 : target)
  const raf = useRef()
  useEffect(() => {
    if (!isNum || !enabled) { setV(target); return undefined }
    const start = performance.now(); const dur = 1100
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur)
      const e = 1 - Math.pow(1 - p, 3)
      setV(target * e)
      if (p < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target, enabled, isNum])
  return isNum ? (Number.isInteger(target) ? Math.round(v) : Math.round(v * 100) / 100) : v
}

/** value may be a number (animated) or a preformatted string; pass `format` fn to format animated numbers. */
export default function StatCard({ icon: Icon, label, value, prefix = '', suffix = '', trend, color = 'violet', delay = 0, format }) {
  const reduce = useReducedMotion()
  const shown = useCountUp(value, !reduce)
  const display = typeof shown === 'number' ? (format ? format(shown) : shown.toLocaleString('en-IN')) : (shown ?? '—')
  const c = COLORS[color] || COLORS.violet
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      whileHover={reduce ? undefined : { y: -3 }}
      className="relative overflow-hidden glass rounded-2xl p-4 sm:p-5"
    >
      <div className={`pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-gradient-to-br ${c.split(' ').slice(0, 2).join(' ')} blur-2xl`} />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm leading-snug text-white/55 break-words">{label}</p>
          <p className="mt-1.5 text-xl sm:text-2xl md:text-3xl font-bold font-display tabular-nums truncate">
            {prefix}{display}{suffix}
          </p>
          {trend !== undefined && trend !== null && (
            <p className={`mt-1 inline-flex items-center gap-1 text-xs ${Number(trend) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {Number(trend) >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {typeof trend === 'number' ? `${Math.abs(trend)}%` : trend}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`shrink-0 h-10 w-10 sm:h-11 sm:w-11 rounded-xl grid place-items-center bg-white/5 ring-1 ${c.split(' ').slice(2).join(' ')}`}>
            <Icon size={20} />
          </div>
        )}
      </div>
    </motion.div>
  )
}

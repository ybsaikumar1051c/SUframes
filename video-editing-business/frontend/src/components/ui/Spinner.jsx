import { motion } from 'framer-motion'

export default function Spinner({ size = 20, className = '' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-2 border-white/20 border-t-brand-400 animate-spin ${className}`}
      style={{ width: size, height: size }}
    />
  )
}

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className="min-h-[60vh] w-full grid place-items-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-14 w-14">
          <motion.span
            className="absolute inset-0 rounded-2xl bg-brand-gradient"
            animate={{ rotate: [0, 90, 180, 270, 360], borderRadius: ['30%', '50%', '30%', '50%', '30%'] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <span className="absolute inset-[6px] rounded-xl bg-ink-950 grid place-items-center">
            <span className="ml-1 h-0 w-0 border-y-[7px] border-y-transparent border-l-[11px] border-l-white" />
          </span>
        </div>
        <span className="text-sm text-white/50 tracking-widest uppercase">{label}</span>
      </div>
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-white/5 ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
    </div>
  )
}

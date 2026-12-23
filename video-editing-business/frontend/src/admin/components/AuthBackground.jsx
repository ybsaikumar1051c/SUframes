import { motion, useReducedMotion } from 'framer-motion'
import { Clapperboard, Film, Play, Scissors, Music2, Sparkles } from 'lucide-react'

const FLOATERS = [
  { Icon: Play, x: '8%', y: '18%', size: 34, d: 9 },
  { Icon: Film, x: '84%', y: '14%', size: 40, d: 11 },
  { Icon: Scissors, x: '14%', y: '76%', size: 30, d: 10 },
  { Icon: Clapperboard, x: '80%', y: '72%', size: 38, d: 12 },
  { Icon: Music2, x: '50%', y: '8%', size: 26, d: 8 },
  { Icon: Sparkles, x: '92%', y: '45%', size: 24, d: 7 },
]

function FilmStrip({ className, reverse, reduce }) {
  const frames = Array.from({ length: 14 })
  return (
    <div className={`absolute left-0 right-0 h-16 overflow-hidden opacity-[0.12] ${className}`} aria-hidden>
      <motion.div
        className="flex gap-2 w-max"
        animate={reduce ? undefined : { x: reverse ? ['-50%', '0%'] : ['0%', '-50%'] }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      >
        {[...frames, ...frames].map((_, i) => (
          <div key={i} className="relative h-16 w-24 shrink-0 rounded-md border border-white/60 bg-white/5">
            <div className="absolute inset-x-1 top-1 flex justify-between">{[0, 1, 2, 3].map((j) => <span key={j} className="h-1.5 w-2.5 rounded-sm bg-white/70" />)}</div>
            <div className="absolute inset-x-1 bottom-1 flex justify-between">{[0, 1, 2, 3].map((j) => <span key={j} className="h-1.5 w-2.5 rounded-sm bg-white/70" />)}</div>
          </div>
        ))}
      </motion.div>
    </div>
  )
}

function Timeline({ reduce }) {
  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[min(640px,90vw)] opacity-30 hidden sm:block" aria-hidden>
      <div className="space-y-1.5">
        {[['10%', '35%', 'bg-brand-500'], ['30%', '50%', 'bg-accent-500'], ['5%', '25%', 'bg-fuchsia-500']].map(([l, w, c], i) => (
          <div key={i} className="relative h-2.5 rounded-full bg-white/5">
            <div className={`absolute h-full rounded-full ${c}`} style={{ left: l, width: w }} />
          </div>
        ))}
      </div>
      <motion.div
        className="absolute -top-2 -bottom-2 w-0.5 bg-white shadow-[0_0_12px_white]"
        animate={reduce ? { left: '40%' } : { left: ['0%', '100%'] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  )
}

export default function AuthBackground() {
  const reduce = useReducedMotion()
  const blob = (cls, anim, dur) => (
    <motion.div
      className={`absolute rounded-full blur-3xl ${cls}`}
      animate={reduce ? undefined : anim}
      transition={{ duration: dur, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
    />
  )
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-ink-950" aria-hidden>
      {blob('h-[55vmax] w-[55vmax] -top-[15vmax] -left-[10vmax] bg-brand-600/30', { x: [0, 120, -40], y: [0, 80, 140], scale: [1, 1.15, 0.95] }, 18)}
      {blob('h-[45vmax] w-[45vmax] -bottom-[15vmax] -right-[10vmax] bg-accent-600/25', { x: [0, -100, 40], y: [0, -90, -30], scale: [1, 0.9, 1.1] }, 20)}
      {blob('h-[30vmax] w-[30vmax] top-1/3 left-1/2 bg-fuchsia-600/15', { x: [0, -160, 80], y: [0, 60, -60] }, 16)}
      <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
      <FilmStrip className="top-10 -rotate-3" reduce={reduce} />
      <FilmStrip className="bottom-28 rotate-2" reverse reduce={reduce} />
      <Timeline reduce={reduce} />
      {FLOATERS.map(({ Icon, x, y, size, d }, i) => (
        <motion.div
          key={i}
          className="absolute text-white/20 hidden sm:block"
          style={{ left: x, top: y }}
          animate={reduce ? undefined : { y: [0, -24, 0], rotate: [0, i % 2 ? 12 : -12, 0], opacity: [0.15, 0.35, 0.15] }}
          transition={{ duration: d, repeat: Infinity, ease: 'easeInOut', delay: i * 0.6 }}
        >
          <Icon size={size} />
        </motion.div>
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-ink-950/30 via-transparent to-ink-950/70" />
    </div>
  )
}

/** Animated SU.FRAMES logo mark used on auth pages. */
export function LogoMark({ size = 56 }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className="relative mx-auto" style={{ width: size, height: size }}
      initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.15 }}
    >
      <motion.span
        className="absolute inset-0 rounded-2xl bg-brand-gradient shadow-glow-lg"
        animate={reduce ? undefined : { rotate: [0, 8, -8, 0], borderRadius: ['30%', '42%', '30%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />
      <span className="absolute inset-[5px] rounded-[14px] bg-ink-950/85 grid place-items-center">
        <motion.span
          initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}
          className="ml-1 h-0 w-0 border-y-[10px] border-y-transparent border-l-[16px] border-l-white"
        />
      </span>
    </motion.div>
  )
}

/** Glass card wrapper that springs in; pass shake={n} (incrementing) to shake. */
export function AuthCard({ children, shakeKey = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      className="w-full max-w-md"
    >
      <motion.div
        key={shakeKey}
        animate={shakeKey ? { x: [0, -12, 12, -8, 8, -4, 4, 0] } : undefined}
        transition={{ duration: 0.5 }}
        className="relative glass-strong rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/50"
      >
        <div className="pointer-events-none absolute inset-0 rounded-3xl glow-border opacity-60" />
        <div className="relative">{children}</div>
      </motion.div>
    </motion.div>
  )
}

/** Floating-label input with leading icon and optional trailing node. */
export function FloatingInput({ icon: Icon, label, id, type = 'text', value, onChange, trailing, error, ...props }) {
  return (
    <div>
      <div className="relative">
        {Icon && <Icon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/40 peer-focus:text-brand-300 z-10" />}
        <input
          id={id} type={type} value={value} onChange={onChange} placeholder=" "
          aria-invalid={!!error}
          className={`peer input !h-14 !pt-5 !pb-1.5 ${Icon ? '!pl-11' : ''} ${trailing ? '!pr-12' : ''} ${error ? '!border-red-500/70' : ''}`}
          {...props}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute ${Icon ? 'left-11' : 'left-4'} top-1/2 -translate-y-1/2 text-white/45 text-[15px] transition-all duration-200
            peer-focus:top-3.5 peer-focus:text-[11px] peer-focus:text-brand-300
            peer-[:not(:placeholder-shown)]:top-3.5 peer-[:not(:placeholder-shown)]:text-[11px]`}
        >
          {label}
        </label>
        {trailing && <div className="absolute right-1 top-1/2 -translate-y-1/2">{trailing}</div>}
      </div>
    </div>
  )
}

/** 0-4 password strength score + meter. */
export function passwordScore(pw = '') {
  let s = 0
  if (pw.length >= 8) s++
  if (pw.length >= 12) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++
  return Math.min(4, s)
}

export function StrengthMeter({ password }) {
  if (!password) return null
  const s = passwordScore(password)
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong']
  const colors = ['bg-rose-500', 'bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500']
  return (
    <div className="mt-2">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1.5 flex-1 rounded-full bg-white/10 overflow-hidden">
            <motion.div className={`h-full ${colors[s]}`} initial={{ width: 0 }} animate={{ width: i < s ? '100%' : '0%' }} transition={{ duration: 0.3, delay: i * 0.05 }} />
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-white/50">Strength: <span className="text-white/80">{labels[s]}</span>{password.length < 8 && ' · min 8 characters'}</p>
    </div>
  )
}

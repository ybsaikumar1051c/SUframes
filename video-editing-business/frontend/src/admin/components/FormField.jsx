import { forwardRef, useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

export function Label({ htmlFor, children, className = '' }) {
  return <label htmlFor={htmlFor} className={`label ${className}`}>{children}</label>
}

export function FieldError({ children }) {
  return (
    <AnimatePresence initial={false}>
      {children ? (
        <motion.p
          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
          className="mt-1.5 text-xs text-red-400"
          role="alert"
        >
          {children}
        </motion.p>
      ) : null}
    </AnimatePresence>
  )
}

function Hint({ children }) {
  return children ? <p className="mt-1.5 text-xs text-white/45">{children}</p> : null
}

const errCls = (error) => (error ? '!border-red-500/70 focus:!ring-red-500/30' : '')

export const Input = forwardRef(function Input({ label, error, hint, className = '', id, ...props }, ref) {
  const autoId = useId()
  const fid = id || autoId
  return (
    <div className={className}>
      {label && <Label htmlFor={fid}>{label}</Label>}
      <input
        ref={ref}
        id={fid}
        className={`input ${errCls(error)}`}
        aria-invalid={!!error}
        // Stop the mouse wheel from silently changing amounts while scrolling the form
        onWheel={props.type === 'number' ? (e) => e.currentTarget.blur() : undefined}
        {...props}
      />
      <FieldError>{error}</FieldError>
      {!error && <Hint>{hint}</Hint>}
    </div>
  )
})

export const Textarea = forwardRef(function Textarea({ label, error, hint, className = '', id, rows = 4, ...props }, ref) {
  const autoId = useId()
  const fid = id || autoId
  return (
    <div className={className}>
      {label && <Label htmlFor={fid}>{label}</Label>}
      <textarea ref={ref} id={fid} rows={rows} className={`input resize-y min-h-[96px] ${errCls(error)}`} aria-invalid={!!error} {...props} />
      <FieldError>{error}</FieldError>
      {!error && <Hint>{hint}</Hint>}
    </div>
  )
})

export const Select = forwardRef(function Select({ label, error, hint, className = '', id, options = [], placeholder, ...props }, ref) {
  const autoId = useId()
  const fid = id || autoId
  return (
    <div className={className}>
      {label && <Label htmlFor={fid}>{label}</Label>}
      <div className="relative">
        <select ref={ref} id={fid} className={`input appearance-none pr-10 cursor-pointer ${errCls(error)}`} aria-invalid={!!error} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={String(o.value)} value={o.value} className="bg-ink-900">{o.label}</option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/50" />
      </div>
      <FieldError>{error}</FieldError>
      {!error && <Hint>{hint}</Hint>}
    </div>
  )
})

export function Toggle({ checked = false, onChange, label, description, disabled = false, className = '' }) {
  const id = useId()
  return (
    <div className={`flex ${description ? "items-start" : "items-center"} justify-between gap-4 min-h-[44px] ${disabled ? 'opacity-50' : ''} ${className}`}>
      {(label || description) && (
        <label htmlFor={id} className={`flex-1 cursor-pointer select-none ${description ? "pt-1" : ""}`}>
          {label && <span className="block text-sm font-medium text-white/85">{label}</span>}
          {description && <span className="block text-xs text-white/45 mt-0.5">{description}</span>}
        </label>
      )}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={!!checked}
        aria-label={typeof label === 'string' ? label : undefined}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className="shrink-0 h-11 w-14 grid place-items-center disabled:cursor-not-allowed"
      >
        <span className={`relative flex h-7 w-12 items-center rounded-full p-1 transition-colors duration-300 ${checked ? 'bg-brand-gradient shadow-glow justify-end' : 'bg-white/10 justify-start'}`}>
          <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} className="h-5 w-5 rounded-full bg-white shadow" />
        </span>
      </button>
    </div>
  )
}

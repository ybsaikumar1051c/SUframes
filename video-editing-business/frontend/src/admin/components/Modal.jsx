import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

const SIZES = { sm: 'md:max-w-md', md: 'md:max-w-lg', lg: 'md:max-w-2xl', xl: 'md:max-w-4xl' }

export default function Modal({ open, onClose, title, size = 'md', footer, children }) {
  const panelRef = useRef(null)
  // Keep the latest onClose without re-running the open/close effect on every parent render.
  // (Parents pass inline arrow functions; depending on them re-ran this effect on each keystroke
  // and moved focus off the field being typed in.)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const pressedOnBackdrop = useRef(false)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      // Escape inside an open <select> or IME composition shouldn't close the dialog
      if (e.isComposing || e.target?.tagName === 'SELECT') return
      onCloseRef.current?.()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus the dialog once when it opens, unless something inside already has focus.
    const t = setTimeout(() => {
      const panel = panelRef.current
      if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true })
    }, 50)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
      clearTimeout(t)
    }
  }, [open])

  if (typeof document === 'undefined') return null
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center md:p-4">
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onPointerDown={(e) => { pressedOnBackdrop.current = e.target === e.currentTarget }}
            onClick={(e) => { if (pressedOnBackdrop.current && e.target === e.currentTarget) onCloseRef.current?.(); pressedOnBackdrop.current = false }}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            className={`relative w-full ${SIZES[size] || SIZES.md} glass-strong shadow-2xl shadow-black/60 outline-none
              rounded-t-3xl md:rounded-2xl flex flex-col max-h-[92dvh] md:max-h-[85dvh]`}
            initial={{ opacity: 0, y: 60, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 60, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            <div className="md:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-white/20" />
            <div className="flex items-center justify-between gap-3 px-5 md:px-6 pt-3 md:pt-5 pb-3 border-b border-white/10">
              <h2 className="text-lg font-semibold truncate">{title}</h2>
              <button
                type="button" onClick={() => onCloseRef.current?.()} aria-label="Close"
                className="h-11 w-11 -mr-2 grid place-items-center rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 md:px-6 py-5">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 px-5 md:px-6 py-4 border-t border-white/10 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

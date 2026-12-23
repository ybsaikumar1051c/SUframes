import { useRef } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

/** Button/link that subtly follows the cursor. Pass `href` for anchors, `to` handled by caller via `as`. */
export default function MagneticButton({ children, className = 'btn-primary', strength = 0.3, href, onClick, type = 'button', ...rest }) {
  const ref = useRef(null)
  const reduced = usePrefersReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 250, damping: 18, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 250, damping: 18, mass: 0.4 })

  const onMove = (e) => {
    if (reduced || e.pointerType === 'touch' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const reset = () => { x.set(0); y.set(0) }

  const Comp = href ? motion.a : motion.button
  return (
    <Comp
      ref={ref}
      href={href}
      type={href ? undefined : type}
      onClick={onClick}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.96 }}
      className={className}
      {...rest}
    >
      {children}
    </Comp>
  )
}

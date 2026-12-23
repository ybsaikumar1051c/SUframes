import { motion } from 'framer-motion'

export default function GlassCard({ children, className = '', hover = true, ...rest }) {
  return (
    <motion.div
      className={`glass rounded-2xl sm:rounded-3xl p-6 ${hover ? 'card-hover' : ''} ${className}`}
      {...rest}
    >
      {children}
    </motion.div>
  )
}

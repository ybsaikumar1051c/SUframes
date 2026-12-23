import { motion } from 'framer-motion'
import { Inbox } from 'lucide-react'

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center text-center py-14 px-6"
    >
      <motion.div
        animate={{ y: [0, -6, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="h-16 w-16 rounded-2xl grid place-items-center bg-brand-500/10 border border-brand-500/20 text-brand-300 mb-4"
      >
        <Icon size={28} />
      </motion.div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {message && <p className="mt-1 text-sm text-white/50 max-w-sm">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  )
}

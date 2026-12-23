import { motion } from 'framer-motion'

export default function PageHeader({ title, subtitle, actions }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6"
    >
      <div className="min-w-0">
        <h1 className="text-2xl md:text-3xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm md:text-base text-white/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 [&>*]:min-h-[44px]">{actions}</div>}
    </motion.div>
  )
}

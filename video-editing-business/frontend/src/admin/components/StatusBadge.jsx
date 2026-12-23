import { statusLabel } from '../../services/format'

const COLORS = {
  new: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  contacted: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  quotation_sent: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  in_progress: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  pending: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  review: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  revision: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  delivered: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
}
const DOTS = {
  new: 'bg-blue-400', contacted: 'bg-cyan-400', quotation_sent: 'bg-indigo-400', in_progress: 'bg-amber-400',
  pending: 'bg-yellow-400', review: 'bg-violet-400', revision: 'bg-orange-400', completed: 'bg-emerald-400',
  delivered: 'bg-teal-400', cancelled: 'bg-rose-400',
}

export default function StatusBadge({ status = '', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${COLORS[status] || 'bg-white/5 text-white/70 border-white/10'} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[status] || 'bg-white/50'}`} />
      {statusLabel(status)}
    </span>
  )
}

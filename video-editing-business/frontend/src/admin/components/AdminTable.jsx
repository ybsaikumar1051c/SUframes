import { motion } from 'framer-motion'
import { Skeleton } from '../../components/ui/Spinner'

export default function AdminTable({ columns = [], rows = [], loading = false, empty = null, onRowClick, rowKey = 'id' }) {
  const keyOf = (row, i) => (typeof rowKey === 'function' ? rowKey(row) : row?.[rowKey] ?? i)
  const cell = (col, row) => (col.render ? col.render(row) : row?.[col.key] ?? '—')

  if (loading) {
    return (
      <div className="glass rounded-2xl p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    )
  }
  if (!rows.length) return <div className="glass rounded-2xl">{empty}</div>

  const clickable = onRowClick ? 'cursor-pointer' : ''
  return (
    <>
      {/* desktop / tablet */}
      <div className="hidden md:block glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-white/45">
                {columns.map((c) => <th key={c.key} className={`px-4 py-3 font-medium ${c.className || ''}`}>{c.header}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <motion.tr
                  key={keyOf(row, i)}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors ${clickable}`}
                >
                  {columns.map((c) => <td key={c.key} className={`px-4 py-3 align-middle ${c.className || ''}`}>{cell(c, row)}</td>)}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* mobile cards */}
      <div className="md:hidden space-y-3">
        {rows.map((row, i) => (
          <motion.div
            key={keyOf(row, i)}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={`glass rounded-2xl p-4 space-y-2 active:bg-white/[0.06] ${clickable}`}
          >
            {columns.filter((c) => !c.hideOnMobile).map((c, ci) => (
              <div key={c.key} className={ci === 0 ? 'text-base font-medium' : 'flex items-start justify-between gap-3 text-sm'}>
                {ci !== 0 && c.header && <span className="text-white/45 shrink-0">{c.header}</span>}
                <div className={ci === 0 ? '' : 'text-right min-w-0 break-words'}>{cell(c, row)}</div>
              </div>
            ))}
          </motion.div>
        ))}
      </div>
    </>
  )
}

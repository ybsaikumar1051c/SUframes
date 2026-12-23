import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'

export default function ListEditor({ label, value = [], onChange, placeholder = 'Enter item', addLabel = 'Add item' }) {
  const items = Array.isArray(value) ? value : []
  const [keys, setKeys] = useState(() => items.map((_, i) => `k${i}-${Math.random()}`))
  // keep keys array in sync with external length changes
  const k = keys.length === items.length ? keys : items.map((_, i) => keys[i] || `k${i}-${Math.random()}`)

  const update = (next, nextKeys) => { setKeys(nextKeys); onChange?.(next) }
  const setAt = (i, v) => update(items.map((x, j) => (j === i ? v : x)), k)
  const remove = (i) => update(items.filter((_, j) => j !== i), k.filter((_, j) => j !== i))
  const add = () => update([...items, ''], [...k, `k${Date.now()}-${Math.random()}`])
  const move = (i, d) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const a = [...items]; const b = [...k]
    ;[a[i], a[j]] = [a[j], a[i]]; [b[i], b[j]] = [b[j], b[i]]
    update(a, b)
  }

  const btn = 'h-11 w-11 shrink-0 grid place-items-center rounded-xl text-white/55 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition'
  return (
    <div>
      {label && <span className="label">{label}</span>}
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {items.map((item, i) => (
            <motion.li
              key={k[i]} layout
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              className="flex items-center gap-1"
            >
              <span className="hidden sm:grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/5 text-xs text-white/40">{i + 1}</span>
              <input className="input flex-1 min-w-0" value={item} placeholder={placeholder} onChange={(e) => setAt(i, e.target.value)} />
              <button type="button" className={btn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={16} /></button>
              <button type="button" className={btn} onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down"><ArrowDown size={16} /></button>
              <button type="button" className={`${btn} hover:!text-red-400 hover:!bg-red-500/10`} onClick={() => remove(i)} aria-label="Remove"><Trash2 size={16} /></button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <button type="button" onClick={add} className="btn-ghost mt-2 min-h-[44px] text-brand-300 hover:text-brand-200">
        <Plus size={16} /> {addLabel}
      </button>
    </div>
  )
}

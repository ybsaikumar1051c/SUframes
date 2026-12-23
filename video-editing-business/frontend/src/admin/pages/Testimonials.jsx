import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Plus, Search, Star, Pencil, Trash2, MessageSquareQuote, Loader2, Eye, EyeOff } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import MediaUpload from '../components/MediaUpload'
import { Input, Textarea, Toggle, Label } from '../components/FormField'
import useAdminData from '../hooks/useAdminData'

const EMPTY = { customer_name: '', customer_role: '', avatar_url: '', rating: 5, review: '', is_featured: false, is_active: true, sort_order: 0 }

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'

function Stars({ value = 0, size = 'h-4 w-4' }) {
  return (
    <div className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-white/20'}`} />
      ))}
    </div>
  )
}

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <motion.button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          whileTap={{ scale: 0.85 }}
          whileHover={{ scale: 1.12 }}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          className="grid place-items-center h-11 w-11 rounded-xl hover:bg-white/5"
        >
          <Star className={`h-7 w-7 transition ${n <= (hover || value) ? 'fill-amber-400 text-amber-400' : 'text-white/25'}`} />
        </motion.button>
      ))}
    </div>
  )
}

function Avatar({ t, className = 'h-12 w-12' }) {
  return t.avatar_url ? (
    <img src={t.avatar_url} alt="" loading="lazy" className={`${className} rounded-full object-cover border border-white/10`} />
  ) : (
    <span className={`${className} grid place-items-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 font-semibold text-ink-950`}>{initials(t.customer_name)}</span>
  )
}

export default function Testimonials() {
  const { data, setData, loading, reload } = useAdminData(() => adminApi.testimonials.list(), [])
  const list = Array.isArray(data) ? data : data?.items || []
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null) // object with or without id
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    const sorted = [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
    if (!s) return sorted
    return sorted.filter((t) => [t.customer_name, t.customer_role, t.review].some((v) => (v || '').toLowerCase().includes(s)))
  }, [list, q])

  const replace = (item) => setData((d) => {
    const arr = Array.isArray(d) ? d : d?.items || []
    const exists = arr.some((x) => x.id === item.id)
    const next = exists ? arr.map((x) => (x.id === item.id ? item : x)) : [...arr, item]
    return Array.isArray(d) ? next : { ...(d || {}), items: next }
  })

  const quickToggle = async (t, field) => {
    setBusyId(`${t.id}-${field}`)
    const optimistic = { ...t, [field]: !t[field] }
    replace(optimistic)
    try {
      const updated = await adminApi.testimonials.update(t.id, { [field]: !t[field] })
      replace(updated?.id ? updated : optimistic)
      toast.success(field === 'is_featured' ? (optimistic.is_featured ? 'Marked as featured' : 'Removed from featured') : (optimistic.is_active ? 'Now visible on website' : 'Hidden from website'))
    } catch (e) {
      replace(t)
      toast.error(getErrorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  const openNew = () => { setErrors({}); setEditing({ ...EMPTY, sort_order: list.length }) }
  const openEdit = (t) => { setErrors({}); setEditing({ ...EMPTY, ...t, customer_role: t.customer_role || '', avatar_url: t.avatar_url || '' }) }

  const save = async () => {
    const e = {}
    if (!editing.customer_name.trim()) e.customer_name = 'Customer name is required'
    if (!editing.review.trim()) e.review = 'Review text is required'
    setErrors(e)
    if (Object.keys(e).length) return
    setSaving(true)
    const body = {
      customer_name: editing.customer_name.trim(),
      customer_role: editing.customer_role.trim() || null,
      avatar_url: editing.avatar_url || null,
      rating: Number(editing.rating) || 5,
      review: editing.review.trim(),
      is_featured: !!editing.is_featured,
      is_active: !!editing.is_active,
      sort_order: Number(editing.sort_order) || 0,
    }
    try {
      const res = editing.id ? await adminApi.testimonials.update(editing.id, body) : await adminApi.testimonials.create(body)
      if (res?.id) replace(res)
      else reload()
      toast.success(editing.id ? 'Testimonial updated' : 'Testimonial added')
      setEditing(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.testimonials.remove(toDelete.id)
      setData((d) => {
        const arr = Array.isArray(d) ? d : d?.items || []
        const next = arr.filter((x) => x.id !== toDelete.id)
        return Array.isArray(d) ? next : { ...(d || {}), items: next }
      })
      toast.success('Testimonial deleted')
      setToDelete(null)
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  const ed = (k) => (e) => setEditing((s) => ({ ...s, [k]: e.target.value }))

  return (
    <div>
      <PageHeader
        title="Testimonials"
        subtitle="Customer reviews shown on your website"
        actions={<button type="button" className="btn-primary w-full sm:w-auto" onClick={openNew}><Plus className="h-4 w-4" /> Add testimonial</button>}
      />

      <div className="relative mb-6 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
        <input className="input pl-10" type="search" placeholder="Search by name, role or review…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search testimonials" />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="glass rounded-2xl p-5 space-y-4 animate-pulse">
              <div className="flex items-center gap-3"><div className="h-12 w-12 rounded-full bg-white/10" /><div className="flex-1 space-y-2"><div className="h-4 w-1/2 bg-white/10 rounded" /><div className="h-3 w-1/3 bg-white/5 rounded" /></div></div>
              <div className="space-y-2"><div className="h-3 bg-white/5 rounded" /><div className="h-3 bg-white/5 rounded" /><div className="h-3 w-2/3 bg-white/5 rounded" /></div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquareQuote}
          title={q ? 'No matching testimonials' : 'No testimonials yet'}
          message={q ? 'Try a different search term.' : 'Add your first customer review to build trust with visitors.'}
          action={!q && <button type="button" className="btn-primary" onClick={openNew}><Plus className="h-4 w-4" /> Add testimonial</button>}
        />
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
          <AnimatePresence>
            {filtered.map((t, i) => (
              <motion.article
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: Math.min(i * 0.04, 0.3) }}
                className={`glass rounded-2xl p-5 flex flex-col transition hover:border-brand-500/30 ${t.is_active ? '' : 'opacity-60'}`}
              >
                <div className="flex items-start gap-3">
                  <Avatar t={t} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold truncate">{t.customer_name}</h3>
                    {t.customer_role && <p className="text-sm text-white/50 truncate">{t.customer_role}</p>}
                    <div className="mt-1"><Stars value={t.rating} /></div>
                  </div>
                </div>
                <p className="mt-4 text-sm text-white/75 line-clamp-4 flex-1">“{t.review}”</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {t.is_featured && <span className="chip !border-amber-400/30 !bg-amber-400/10 !text-amber-300"><Star className="h-3 w-3 fill-current" />Featured</span>}
                  <span className={`chip ${t.is_active ? '!border-emerald-400/30 !bg-emerald-400/10 !text-emerald-300' : ''}`}>{t.is_active ? 'Active' : 'Hidden'}</span>
                </div>
                <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-2">
                  <button
                    type="button"
                    title={t.is_featured ? 'Unfeature' : 'Feature'}
                    aria-label={t.is_featured ? 'Remove from featured' : 'Mark as featured'}
                    disabled={busyId === `${t.id}-is_featured`}
                    onClick={() => quickToggle(t, 'is_featured')}
                    className={`grid place-items-center h-11 w-11 rounded-xl border transition ${t.is_featured ? 'border-amber-400/40 bg-amber-400/10 text-amber-300' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'}`}
                  >
                    {busyId === `${t.id}-is_featured` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className={`h-4 w-4 ${t.is_featured ? 'fill-current' : ''}`} />}
                  </button>
                  <button
                    type="button"
                    title={t.is_active ? 'Hide' : 'Show'}
                    aria-label={t.is_active ? 'Hide from website' : 'Show on website'}
                    disabled={busyId === `${t.id}-is_active`}
                    onClick={() => quickToggle(t, 'is_active')}
                    className={`grid place-items-center h-11 w-11 rounded-xl border transition ${t.is_active ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'}`}
                  >
                    {busyId === `${t.id}-is_active` ? <Loader2 className="h-4 w-4 animate-spin" /> : t.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <div className="flex-1" />
                  <button type="button" className="btn-ghost min-h-[44px]" onClick={() => openEdit(t)}><Pencil className="h-4 w-4" /> Edit</button>
                  <button type="button" aria-label="Delete testimonial" className="grid place-items-center h-11 w-11 rounded-xl border border-white/10 bg-white/5 text-white/60 hover:text-red-400 hover:border-red-500/40 transition" onClick={() => setToDelete(t)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <Modal
        open={!!editing}
        onClose={() => !saving && setEditing(null)}
        title={editing?.id ? 'Edit testimonial' : 'Add testimonial'}
        size="lg"
        footer={
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 w-full">
            <button type="button" className="btn-ghost min-h-[44px]" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="button" className="btn-primary" onClick={save} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving…' : editing?.id ? 'Save changes' : 'Add testimonial'}
            </button>
          </div>
        }
      >
        {editing && (
          <form onSubmit={(e) => { e.preventDefault(); save() }} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
              <MediaUpload kind="image" label="Avatar" folder="testimonials" aspect="square" value={editing.avatar_url} onChange={(r) => setEditing((s) => ({ ...s, avatar_url: r?.url || '' }))} />
              <div className="space-y-4">
                <Input label="Customer name" value={editing.customer_name} onChange={ed('customer_name')} error={errors.customer_name} required />
                <Input label="Role / company" value={editing.customer_role} onChange={ed('customer_role')} placeholder="YouTuber, 250K subscribers" />
              </div>
            </div>
            <div>
              <Label>Rating</Label>
              <StarPicker value={Number(editing.rating) || 5} onChange={(n) => setEditing((s) => ({ ...s, rating: n }))} />
            </div>
            <Textarea label="Review" rows={5} value={editing.review} onChange={ed('review')} error={errors.review} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Toggle checked={!!editing.is_featured} onChange={(v) => setEditing((s) => ({ ...s, is_featured: v }))} label="Featured" description="Highlight on the homepage" />
              <Toggle checked={!!editing.is_active} onChange={(v) => setEditing((s) => ({ ...s, is_active: v }))} label="Active" description="Visible on the website" />
            </div>
            <Input label="Sort order" type="number" inputMode="numeric" value={editing.sort_order} onChange={ed('sort_order')} hint="Lower numbers appear first" />
            <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete testimonial?"
        message={toDelete ? `The review from ${toDelete.customer_name} will be permanently removed.` : ''}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  )
}

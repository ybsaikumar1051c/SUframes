import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Plus, Search, Pencil, Trash2, Layers, Clock } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { formatPrice } from '../../services/format'
import { cldTransform } from '../../services/upload'
import DynamicIcon from '../../components/ui/DynamicIcon'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Input, Textarea, Toggle } from '../components/FormField'
import MediaUpload from '../components/MediaUpload'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import ListEditor from '../components/ListEditor'
import useAdminData from '../hooks/useAdminData'

const ICON_SUGGESTIONS = [
  'Clapperboard', 'Film', 'Video', 'Scissors', 'Sparkles', 'Wand2', 'Youtube', 'Instagram',
  'Smartphone', 'Music', 'Mic', 'Palette', 'Layers', 'Camera', 'MonitorPlay', 'Zap', 'Heart', 'Briefcase',
]

const EMPTY = {
  title: '', slug: '', short_description: '', description: '', icon: 'Clapperboard', image_url: '',
  starting_price: '', currency: 'INR', delivery_time: '', features: [], sort_order: 0, is_active: true,
}

function toForm(s) {
  if (!s) return { ...EMPTY }
  return {
    ...EMPTY,
    ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, s[k] ?? EMPTY[k]])),
    starting_price: s.starting_price ?? '',
    features: Array.isArray(s.features) ? s.features : [],
  }
}

function Skeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass rounded-2xl p-4 animate-pulse">
          <div className="aspect-video rounded-xl bg-white/5" />
          <div className="mt-4 h-4 w-2/3 rounded bg-white/10" />
          <div className="mt-2 h-3 w-1/3 rounded bg-white/5" />
        </div>
      ))}
    </div>
  )
}

export default function Services() {
  const { data, setData, loading, error, reload } = useAdminData(() => adminApi.services.list(), [])
  const services = Array.isArray(data) ? data : data?.items || []
  const [q, setQ] = useState('')
  const [brokenImgs, setBrokenImgs] = useState({})
  const [editing, setEditing] = useState(null) // null | 'new' | service
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = [...services].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
    if (!term) return list
    return list.filter((s) => [s.title, s.slug, s.short_description].some((v) => String(v || '').toLowerCase().includes(term)))
  }, [services, q])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const openNew = () => {
    setForm({ ...EMPTY, sort_order: services.length })
    setErrors({})
    setEditing('new')
  }
  const openEdit = (s) => {
    setForm(toForm(s))
    setErrors({})
    setEditing(s)
  }
  const close = () => !saving && setEditing(null)

  const save = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!form.title.trim()) errs.title = 'Title is required'
    if (form.short_description.length > 300) errs.short_description = 'Max 300 characters'
    if (form.starting_price !== '' && Number(form.starting_price) < 0) errs.starting_price = 'Must be 0 or more'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const body = {
      ...form,
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      starting_price: form.starting_price === '' ? null : Number(form.starting_price),
      sort_order: Number(form.sort_order) || 0,
      features: form.features.map((f) => f.trim()).filter(Boolean),
      currency: (form.currency || 'INR').toUpperCase(),
    }
    setSaving(true)
    try {
      if (editing === 'new') {
        const created = await adminApi.services.create(body)
        setData((d) => [...(Array.isArray(d) ? d : []), created])
        toast.success('Service created')
      } else {
        const updated = await adminApi.services.update(editing.id, body)
        setData((d) => (Array.isArray(d) ? d.map((s) => (s.id === updated.id ? updated : s)) : d))
        toast.success('Service updated')
      }
      setEditing(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (s, value) => {
    setData((d) => d.map((x) => (x.id === s.id ? { ...x, is_active: value } : x)))
    try {
      await adminApi.services.update(s.id, { is_active: value })
      toast.success(value ? 'Service enabled' : 'Service hidden')
    } catch (err) {
      setData((d) => d.map((x) => (x.id === s.id ? { ...x, is_active: !value } : x)))
      toast.error(getErrorMessage(err))
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await adminApi.services.remove(toDelete.id)
      setData((d) => d.filter((x) => x.id !== toDelete.id))
      toast.success('Service deleted')
      setToDelete(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Services"
        subtitle="Manage the services shown on your website."
        description="Manage the services shown on your website."
        actions={
          <button type="button" onClick={openNew} className="btn-primary min-h-[44px]">
            <Plus className="h-4 w-4" /> Add service
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search services..."
          className="input min-h-[44px] pl-9"
          aria-label="Search services"
        />
      </div>

      {loading ? (
        <Skeleton />
      ) : error ? (
        <EmptyState
          icon={Layers}
          title="Couldn't load services"
          message={getErrorMessage(error)}
          action={<button className="btn-secondary min-h-[44px]" onClick={reload}>Retry</button>}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={q ? 'No matching services' : 'No services yet'}
          message={q ? 'Try a different search term.' : 'Add your first service to show it on the website.'}
          action={!q && <button className="btn-primary min-h-[44px]" onClick={openNew}><Plus className="h-4 w-4" /> Add service</button>}
        />
      ) : (
        <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false}>
            {filtered.map((s) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25 }}
                className={`glass flex flex-col overflow-hidden rounded-2xl transition ${s.is_active ? '' : 'opacity-60'}`}
              >
                <button type="button" onClick={() => openEdit(s)} className="group relative block aspect-video w-full overflow-hidden bg-ink-800 text-left">
                  {s.image_url && !brokenImgs[s.id] ? (
                    <img src={cldTransform(s.image_url, 'f_auto,q_auto,w_600')} alt="" loading="lazy" onError={() => setBrokenImgs((b) => ({ ...b, [s.id]: true }))} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-600/30 to-accent-500/20">
                      <DynamicIcon name={s.icon} className="h-12 w-12 text-brand-400" />
                    </div>
                  )}
                  <span className="chip absolute left-3 top-3 bg-ink-950/70">#{s.sort_order ?? 0}</span>
                </button>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-400">
                      <DynamicIcon name={s.icon} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display font-semibold text-white">{s.title}</h3>
                      <p className="truncate text-xs text-white/50">/{s.slug}</p>
                    </div>
                  </div>
                  {s.short_description && <p className="line-clamp-2 text-sm text-white/60">{s.short_description}</p>}
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-gradient">
                      {s.starting_price != null ? `From ${formatPrice(s.starting_price, s.currency)}` : 'Custom pricing'}
                    </span>
                    {s.delivery_time && (
                      <span className="chip"><Clock className="h-3 w-3" /> {s.delivery_time}</span>
                    )}
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                    <Toggle checked={!!s.is_active} onChange={(v) => toggleActive(s, v)} label={s.is_active ? 'Active' : 'Hidden'} />
                    <div className="flex gap-1">
                      <button type="button" onClick={() => openEdit(s)} className="btn-ghost h-11 w-11 justify-center p-0" aria-label={`Edit ${s.title}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => setToDelete(s)} className="btn-ghost h-11 w-11 justify-center p-0 text-red-400 hover:text-red-300" aria-label={`Delete ${s.title}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      <Modal
        open={!!editing}
        onClose={close}
        title={editing === 'new' ? 'Add service' : 'Edit service'}
        size="lg"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary min-h-[44px]" onClick={close} disabled={saving}>Cancel</button>
            <button type="submit" form="service-form" className="btn-primary min-h-[44px]" disabled={saving}>
              {saving ? 'Saving...' : editing === 'new' ? 'Create service' : 'Save changes'}
            </button>
          </div>
        }
      >
        <form id="service-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Title *" value={form.title} onChange={set('title')} error={errors.title} placeholder="e.g. YouTube Video Editing" />
            <Input label="Slug" value={form.slug} onChange={set('slug')} hint="Optional — auto-generated from title" placeholder="youtube-video-editing" />
          </div>
          <Textarea
            label="Short description"
            value={form.short_description}
            onChange={set('short_description')}
            maxLength={300}
            rows={2}
            error={errors.short_description}
            hint={`${form.short_description.length}/300`}
          />
          <Textarea label="Full description" value={form.description} onChange={set('description')} rows={4} />

          <div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <Input label="Icon (lucide name)" value={form.icon} onChange={set('icon')} placeholder="Clapperboard" />
              </div>
              <div className="mb-[2px] flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500/15 text-brand-400">
                <DynamicIcon name={form.icon} className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ICON_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, icon: name }))}
                  title={name}
                  aria-label={`Use icon ${name}`}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                    form.icon === name ? 'border-brand-500 bg-brand-500/20 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  <DynamicIcon name={name} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <MediaUpload
            kind="image"
            folder="services"
            aspect="video"
            label="Image (optional)"
            hint="Shown on the service card. If empty, the icon is used."
            value={form.image_url}
            onChange={(r) => setForm((f) => ({ ...f, image_url: r?.url || '' }))}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Starting price" type="number" min="0" step="0.01" inputMode="decimal" value={form.starting_price} onChange={set('starting_price')} error={errors.starting_price} />
            <Input label="Currency" value={form.currency} onChange={set('currency')} maxLength={3} placeholder="INR" />
            <Input label="Delivery time" value={form.delivery_time} onChange={set('delivery_time')} placeholder="2-3 days" />
          </div>

          <ListEditor label="Features" value={form.features} onChange={(v) => setForm((f) => ({ ...f, features: v }))} placeholder="e.g. Color grading" addLabel="Add feature" />

          <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
            <Input label="Sort order" type="number" value={form.sort_order} onChange={set('sort_order')} />
            <Toggle checked={!!form.is_active} onChange={(v) => setForm((f) => ({ ...f, is_active: v }))} label="Active" description="Visible on the public website" />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete service?"
        message={`"${toDelete?.title}" will be permanently deleted. Any pricing packages linked to it will be unlinked (not deleted).`}
        confirmText="Delete"
      />
    </div>
  )
}

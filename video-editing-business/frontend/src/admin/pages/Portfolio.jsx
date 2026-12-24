import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, Reorder, useDragControls } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Plus, Pencil, Trash2, Star, GripVertical, ListOrdered, Save, X, FolderCog, Film, Wand2, Play, Check,
} from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { cldTransform, cldVideoPoster } from '../../services/upload'
import { getEmbed, isEmbedUrl } from '../../services/videoLinks'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Input, Textarea, Select, Toggle } from '../components/FormField'
import MediaUpload from '../components/MediaUpload'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import useAdminData from '../hooks/useAdminData'

const ASPECTS = ['16:9', '9:16', '1:1', '4:5']
const EMPTY = {
  title: '', description: '', category_id: '', video_url: '', video_public_id: '', thumbnail_url: '',
  thumbnail_public_id: '', duration_seconds: '', aspect_ratio: '16:9', is_featured: false, is_active: true,
}
const asList = (d) => (Array.isArray(d) ? d : d?.items || [])
const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id
const fmtDuration = (s) => {
  const n = Math.round(Number(s) || 0)
  if (!n) return null
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`
}
const thumbOf = (v) => (v.thumbnail_url ? cldTransform(v.thumbnail_url, 'f_auto,q_auto,w_600') : cldVideoPoster(v.video_url, 600) || getEmbed(v.video_url)?.thumb || null)

function Thumb({ v, className = '' }) {
  const src = thumbOf(v)
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  return src && !failed ? (
    <img src={src} alt="" loading="lazy" draggable={false} onError={() => setFailed(true)} className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-600/30 to-accent-500/20">
      <Film className="h-8 w-8 text-white/40" />
    </div>
  )
}

function ReorderRow({ v, index }) {
  const controls = useDragControls()
  return (
    <Reorder.Item
      value={v}
      dragListener={false}
      dragControls={controls}
      className="glass flex select-none items-center gap-3 rounded-xl p-2 pr-3"
      whileDrag={{ scale: 1.02, boxShadow: '0 10px 40px -10px rgba(212,165,60,0.6)', zIndex: 10 }}
    >
      <button
        type="button"
        onPointerDown={(e) => { e.preventDefault(); controls.start(e) }}
        className="flex h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-white/50 hover:bg-white/5 hover:text-white active:cursor-grabbing"
        aria-label={`Drag to reorder ${v.title}`}
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <span className="w-6 text-center text-xs text-white/40">{index + 1}</span>
      <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-ink-800"><Thumb v={v} /></div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{v.title}</p>
        <p className="truncate text-xs text-white/50">{v.category?.name || 'Uncategorized'} · {v.aspect_ratio}</p>
      </div>
      {v.is_featured && <Star className="h-4 w-4 shrink-0 fill-amber-300 text-amber-300" />}
    </Reorder.Item>
  )
}

function CategoriesManager({ open, onClose, categories, setCategories, onChanged }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [editId, setEditId] = useState(null)
  const [editName, setEditName] = useState('')
  const [toDelete, setToDelete] = useState(null)

  const add = async (e) => {
    e?.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    try {
      const c = await adminApi.categories.create({ name: name.trim(), sort_order: categories.length })
      setCategories((d) => [...asList(d), { video_count: 0, ...c }])
      setName('')
      toast.success('Category added')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const rename = async (c) => {
    if (!editName.trim() || editName.trim() === c.name) return setEditId(null)
    setBusy(true)
    try {
      const u = await adminApi.categories.update(c.id, { name: editName.trim() })
      setCategories((d) => asList(d).map((x) => (x.id === c.id ? { ...x, ...u } : x)))
      setEditId(null)
      toast.success('Category renamed')
      onChanged()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }
  const remove = async () => {
    setBusy(true)
    try {
      await adminApi.categories.remove(toDelete.id)
      setCategories((d) => asList(d).filter((x) => x.id !== toDelete.id))
      setToDelete(null)
      toast.success('Category deleted')
      onChanged()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Modal open={open} onClose={onClose} title="Video categories" size="md">
        <form onSubmit={add} className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" className="input min-h-[44px] flex-1" aria-label="New category name" />
          <button type="submit" className="btn-primary min-h-[44px]" disabled={busy || !name.trim()}><Plus className="h-4 w-4" /> Add</button>
        </form>
        <ul className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {[...categories].sort(bySort).map((c) => (
              <motion.li key={c.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-2 pl-3">
                {editId === c.id ? (
                  <>
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); rename(c) } if (e.key === 'Escape') setEditId(null) }}
                      className="input h-11 flex-1 py-1"
                      aria-label="Category name"
                    />
                    <button type="button" onClick={() => rename(c)} disabled={busy} className="btn-ghost h-11 w-11 justify-center p-0 text-emerald-400" aria-label="Save"><Check className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setEditId(null)} className="btn-ghost h-11 w-11 justify-center p-0" aria-label="Cancel"><X className="h-4 w-4" /></button>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate text-sm text-white">{c.name}</span>
                    <span className="chip">{c.video_count ?? 0} videos</span>
                    <button type="button" onClick={() => { setEditId(c.id); setEditName(c.name) }} className="btn-ghost h-11 w-11 justify-center p-0" aria-label={`Rename ${c.name}`}><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setToDelete(c)} className="btn-ghost h-11 w-11 justify-center p-0 text-red-400" aria-label={`Delete ${c.name}`}><Trash2 className="h-4 w-4" /></button>
                  </>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
          {categories.length === 0 && <li className="py-6 text-center text-sm text-white/50">No categories yet.</li>}
        </ul>
      </Modal>
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => !busy && setToDelete(null)}
        onConfirm={remove}
        loading={busy}
        title="Delete category?"
        message={`"${toDelete?.name}" will be deleted.${toDelete?.video_count ? ` Its ${toDelete.video_count} video(s) will become uncategorized.` : ''}`}
        confirmText="Delete"
      />
    </>
  )
}

export default function Portfolio() {
  const { data, setData, loading, error, reload } = useAdminData(() => adminApi.portfolio.list(), [])
  const { data: catData, setData: setCatData, reload: reloadCats } = useAdminData(() => adminApi.categories.list(), [])
  const videos = useMemo(() => [...asList(data)].sort(bySort), [data])
  const categories = asList(catData)

  const [filter, setFilter] = useState('all')
  const [reorderMode, setReorderMode] = useState(false)
  const [order, setOrder] = useState([])
  const [savingOrder, setSavingOrder] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [catsOpen, setCatsOpen] = useState(false)
  const lastMetaUrl = useRef('')
  const [thumbBusy, setThumbBusy] = useState(false)
  const autoThumb = useRef({ link: '', url: '' })

  // Pull the cover image from a YouTube / Instagram / Vimeo / Drive link into the thumbnail.
  const fetchLinkThumb = async (link, { quiet = false } = {}) => {
    autoThumb.current.link = link
    setThumbBusy(true)
    try {
      const r = await adminApi.portfolio.thumbnailFromLink(link)
      autoThumb.current.url = r.url
      setForm((f) => (f.video_url === link ? { ...f, thumbnail_url: r.url, thumbnail_public_id: r.public_id || '' } : f))
      if (!quiet) toast.success('Thumbnail copied from the link')
    } catch (err) {
      if (!quiet) toast.error(getErrorMessage(err))
    } finally {
      setThumbBusy(false)
    }
  }

  useEffect(() => {
    if (!editing) return
    const link = form.video_url.trim()
    const embed = getEmbed(link)
    if (!embed || link === autoThumb.current.link) return
    // Only fill an empty thumbnail, or replace one we fetched automatically for an earlier link.
    if (form.thumbnail_url && form.thumbnail_url !== autoThumb.current.url) return
    if (editing === 'new' && (embed.provider === 'instagram' || /\/shorts\//.test(link))) {
      setForm((f) => (f.aspect_ratio === '16:9' ? { ...f, aspect_ratio: '9:16' } : f))
    }
    const t = setTimeout(() => fetchLinkThumb(link, { quiet: true }), 600)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, form.video_url])

  const filtered = filter === 'all' ? videos : videos.filter((v) => String(v.category_id ?? 'none') === filter)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const replace = (u) => setData((d) => asList(d).map((x) => (x.id === u.id ? { ...x, ...u } : x)))

  const startReorder = () => { setOrder(videos); setReorderMode(true) }
  const saveOrder = async () => {
    setSavingOrder(true)
    try {
      const ids = order.map((v) => v.id)
      await adminApi.portfolio.reorder(ids)
      setData((d) => asList(d).map((v) => ({ ...v, sort_order: ids.indexOf(v.id) })))
      setReorderMode(false)
      toast.success('Order saved')
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSavingOrder(false)
    }
  }

  const openNew = () => {
    setForm({ ...EMPTY, category_id: filter !== 'all' && filter !== 'none' ? filter : '' })
    lastMetaUrl.current = ''
    autoThumb.current = { link: '', url: '' }
    setErrors({})
    setEditing('new')
  }
  const openEdit = (v) => {
    setForm({
      ...EMPTY,
      ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, v[k] ?? EMPTY[k]])),
      category_id: v.category_id == null ? '' : String(v.category_id),
    })
    lastMetaUrl.current = v.video_url || ''
    autoThumb.current = { link: '', url: '' }
    setErrors({})
    setEditing(v)
  }
  const close = () => !saving && setEditing(null)

  // Auto-detect duration from video metadata when the URL changes
  const onMeta = (e) => {
    const url = form.video_url
    const dur = e.currentTarget.duration
    if (url === lastMetaUrl.current && form.duration_seconds !== '') return
    lastMetaUrl.current = form.video_url
    if (Number.isFinite(dur) && dur > 0) {
      const w = e.currentTarget.videoWidth
      const h = e.currentTarget.videoHeight
      setForm((f) => {
        const next = { ...f, duration_seconds: Math.round(dur) }
        if (editing === 'new' && w && h) {
          const r = w / h
          next.aspect_ratio = r > 1.3 ? '16:9' : r < 0.7 ? '9:16' : r < 0.9 ? '4:5' : '1:1'
        }
        return next
      })
    }
  }

  const autoPoster = cldVideoPoster(form.video_url, 1280)

  const save = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!form.title.trim()) errs.title = 'Title is required'
    if (!form.video_url.trim()) errs.video_url = 'Upload a video or paste a URL'
    setErrors(errs)
    if (Object.keys(errs).length) return toast.error(errs.video_url || errs.title)
    const body = {
      ...form,
      title: form.title.trim(),
      category_id: form.category_id === '' ? null : Number(form.category_id),
      duration_seconds: form.duration_seconds === '' ? null : Math.round(Number(form.duration_seconds)),
      video_public_id: form.video_public_id || null,
      thumbnail_url: form.thumbnail_url || null,
      thumbnail_public_id: form.thumbnail_public_id || null,
    }
    setSaving(true)
    try {
      if (editing === 'new') {
        const created = await adminApi.portfolio.create(body)
        setData((d) => [...asList(d), created])
        toast.success('Video added')
      } else {
        replace(await adminApi.portfolio.update(editing.id, body))
        toast.success('Video updated')
      }
      setEditing(null)
      reloadCats()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const quick = async (v, patch, msg) => {
    replace({ ...v, ...patch })
    try {
      await adminApi.portfolio.update(v.id, patch)
      if (msg) toast.success(msg)
    } catch (err) {
      replace(v)
      toast.error(getErrorMessage(err))
    }
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.portfolio.remove(toDelete.id)
      setData((d) => asList(d).filter((x) => x.id !== toDelete.id))
      setToDelete(null)
      toast.success('Video deleted')
      reloadCats()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const catOptions = [{ value: '', label: 'Uncategorized' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio"
        subtitle="Upload, organize and feature your best videos."
        description="Upload, organize and feature your best videos."
        actions={
          reorderMode ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setReorderMode(false)} className="btn-secondary min-h-[44px]" disabled={savingOrder}><X className="h-4 w-4" /> Cancel</button>
              <button type="button" onClick={saveOrder} className="btn-primary min-h-[44px]" disabled={savingOrder}><Save className="h-4 w-4" /> {savingOrder ? 'Saving...' : 'Save order'}</button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setCatsOpen(true)} className="btn-secondary min-h-[44px]"><FolderCog className="h-4 w-4" /> Categories</button>
              <button type="button" onClick={startReorder} className="btn-secondary min-h-[44px]" disabled={videos.length < 2}><ListOrdered className="h-4 w-4" /> Reorder</button>
              <button type="button" onClick={openNew} className="btn-primary min-h-[44px]"><Plus className="h-4 w-4" /> Add video</button>
            </div>
          )
        }
      />

      {!reorderMode && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: 'all', name: 'All', count: videos.length }, ...categories.map((c) => ({ id: String(c.id), name: c.name, count: videos.filter((v) => v.category_id === c.id).length })), ...(videos.some((v) => v.category_id == null) ? [{ id: 'none', name: 'Uncategorized', count: videos.filter((v) => v.category_id == null).length }] : [])].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setFilter(c.id)}
              className={`relative min-h-[44px] shrink-0 rounded-full border px-4 text-sm transition ${filter === c.id ? 'border-brand-500 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'}`}
            >
              {filter === c.id && <motion.span layoutId="portfolio-filter" className="absolute inset-0 -z-10 rounded-full bg-brand-500/25" />}
              {c.name} <span className="text-white/40">{c.count}</span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass animate-pulse overflow-hidden rounded-2xl">
              <div className="aspect-video bg-white/5" />
              <div className="space-y-2 p-4"><div className="h-4 w-2/3 rounded bg-white/10" /><div className="h-3 w-1/3 rounded bg-white/5" /></div>
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={Film} title="Couldn't load portfolio" message={getErrorMessage(error)} action={<button className="btn-secondary min-h-[44px]" onClick={reload}>Retry</button>} />
      ) : reorderMode ? (
        <div className="mx-auto max-w-3xl">
          <p className="mb-3 text-sm text-white/60">Drag the handle to reorder. This is the order shown on the website.</p>
          <Reorder.Group axis="y" values={order} onReorder={setOrder} className="space-y-2">
            {order.map((v, i) => <ReorderRow key={v.id} v={v} index={i} />)}
          </Reorder.Group>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Film}
          title={videos.length ? 'No videos in this category' : 'No videos yet'}
          message={videos.length ? 'Choose another category or add a video.' : 'Upload your first portfolio video.'}
          action={<button className="btn-primary min-h-[44px]" onClick={openNew}><Plus className="h-4 w-4" /> Add video</button>}
        />
      ) : (
        <motion.div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          <AnimatePresence initial={false}>
            {filtered.map((v) => (
              <motion.div
                key={v.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.25 }}
                className={`glass group flex flex-col overflow-hidden rounded-2xl ${v.is_active ? '' : 'opacity-60'}`}
              >
                <button type="button" onClick={() => openEdit(v)} className="relative block aspect-video w-full overflow-hidden bg-ink-800" aria-label={`Edit ${v.title}`}>
                  <Thumb v={v} className="transition duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 flex items-center justify-center bg-ink-950/0 opacity-0 transition group-hover:bg-ink-950/40 group-hover:opacity-100">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur"><Play className="h-5 w-5 fill-white text-white" /></span>
                  </span>
                  <span className="chip absolute left-2 top-2 bg-ink-950/70">{v.aspect_ratio}</span>
                  {fmtDuration(v.duration_seconds) && <span className="absolute bottom-2 right-2 rounded bg-ink-950/80 px-1.5 py-0.5 text-xs text-white">{fmtDuration(v.duration_seconds)}</span>}
                </button>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-medium text-white">{v.title}</h3>
                      <p className="truncate text-xs text-white/50">{v.category?.name || categories.find((c) => c.id === v.category_id)?.name || 'Uncategorized'}</p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.8 }}
                      onClick={() => quick(v, { is_featured: !v.is_featured }, v.is_featured ? 'Removed from featured' : 'Marked as featured')}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition hover:bg-white/5 ${v.is_featured ? 'text-amber-300' : 'text-white/30'}`}
                      aria-label={v.is_featured ? 'Unfeature' : 'Feature'}
                      title="Featured"
                    >
                      <Star className={`h-5 w-5 ${v.is_featured ? 'fill-current' : ''}`} />
                    </motion.button>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/5 pt-2">
                    <Toggle checked={!!v.is_active} onChange={(val) => quick(v, { is_active: val }, val ? 'Video visible' : 'Video hidden')} label={v.is_active ? 'Active' : 'Hidden'} />
                    <div className="flex">
                      <button type="button" onClick={() => openEdit(v)} className="btn-ghost h-11 w-11 justify-center p-0" aria-label={`Edit ${v.title}`}><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => setToDelete(v)} className="btn-ghost h-11 w-11 justify-center p-0 text-red-400" aria-label={`Delete ${v.title}`}><Trash2 className="h-4 w-4" /></button>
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
        title={editing === 'new' ? 'Add portfolio video' : 'Edit video'}
        size="xl"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary min-h-[44px]" onClick={close} disabled={saving}>Cancel</button>
            <button type="submit" form="portfolio-form" className="btn-primary min-h-[44px]" disabled={saving}>{saving ? 'Saving...' : editing === 'new' ? 'Add video' : 'Save changes'}</button>
          </div>
        }
      >
        <form id="portfolio-form" onSubmit={save} className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <MediaUpload
              kind="video"
              folder="portfolio"
              aspect="video"
              label="Video *"
              hint="MP4, WebM or MOV, or paste a YouTube / Instagram / Vimeo / Google Drive link."
              value={form.video_url}
              onChange={(r) => setForm((f) => ({ ...f, video_url: r?.url || '', video_public_id: r?.public_id || '' }))}
            />
            {errors.video_url && <p className="text-sm text-red-400">{errors.video_url}</p>}
            <Input label="Or paste video URL" value={form.video_url} onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value, video_public_id: '' }))} placeholder="https://www.instagram.com/reel/... or https://youtu.be/..." />
            {form.video_url && !isEmbedUrl(form.video_url) && (
              <video key={form.video_url} src={form.video_url} preload="metadata" muted playsInline className="hidden" onLoadedMetadata={onMeta} />
            )}
            <MediaUpload
              kind="image"
              folder="portfolio"
              aspect={form.aspect_ratio === '9:16' || form.aspect_ratio === '4:5' ? 'portrait' : form.aspect_ratio === '1:1' ? 'square' : 'video'}
              label="Thumbnail"
              hint="Optional — a frame from the video is used if empty."
              value={form.thumbnail_url}
              onChange={(r) => setForm((f) => ({ ...f, thumbnail_url: r?.url || '', thumbnail_public_id: r?.public_id || '' }))}
            />
            {isEmbedUrl(form.video_url) && (
              <button type="button" disabled={thumbBusy} onClick={() => fetchLinkThumb(form.video_url.trim())} className="btn-secondary min-h-[44px] w-full justify-center disabled:opacity-60">
                {thumbBusy
                  ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" /> Getting thumbnail from link…</>
                  : <><Wand2 className="h-4 w-4" /> Get thumbnail from link</>}
              </button>
            )}
            {autoPoster && form.thumbnail_url !== autoPoster && (
              <button type="button" onClick={() => setForm((f) => ({ ...f, thumbnail_url: autoPoster, thumbnail_public_id: '' }))} className="btn-secondary min-h-[44px] w-full justify-center">
                <Wand2 className="h-4 w-4" /> Use auto thumbnail
              </button>
            )}
          </div>
          <div className="space-y-4">
            <Input label="Title *" value={form.title} onChange={set('title')} error={errors.title} placeholder="e.g. Travel Vlog — Bali" />
            <Textarea label="Description" value={form.description} onChange={set('description')} rows={3} />
            <Select label="Category" value={form.category_id} onChange={set('category_id')} options={catOptions} />
            <div>
              <span className="label">Aspect ratio</span>
              <div className="grid grid-cols-4 gap-2">
                {ASPECTS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, aspect_ratio: a }))}
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border py-2 text-xs transition ${form.aspect_ratio === a ? 'border-brand-500 bg-brand-500/20 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:text-white'}`}
                    aria-pressed={form.aspect_ratio === a}
                  >
                    <span className="block border border-current" style={{ width: a === '16:9' ? 24 : a === '9:16' ? 10 : a === '4:5' ? 14 : 16, height: a === '16:9' ? 14 : a === '9:16' ? 18 : a === '4:5' ? 18 : 16 }} />
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <Input
              label="Duration (seconds)"
              type="number"
              min="0"
              inputMode="numeric"
              value={form.duration_seconds}
              onChange={set('duration_seconds')}
              hint={fmtDuration(form.duration_seconds) ? `= ${fmtDuration(form.duration_seconds)}` : 'Auto-detected from video'}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle checked={!!form.is_featured} onChange={(v) => setForm((f) => ({ ...f, is_featured: v }))} label="Featured" description="Show on homepage" />
              <Toggle checked={!!form.is_active} onChange={(v) => setForm((f) => ({ ...f, is_active: v }))} label="Active" description="Visible on website" />
            </div>
          </div>
        </form>
      </Modal>

      <CategoriesManager open={catsOpen} onClose={() => setCatsOpen(false)} categories={categories} setCategories={setCatData} onChanged={reload} />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete video?"
        message={`"${toDelete?.title}" will be permanently deleted, including its uploaded media.`}
        confirmText="Delete"
      />
    </div>
  )
}

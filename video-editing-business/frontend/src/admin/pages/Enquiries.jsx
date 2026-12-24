import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Search, X, Mail, Phone, MessageCircle, Copy, Check, ExternalLink, Trash2, ArrowRightLeft,
  Paperclip, Calendar, Clock, Film, FileText, Inbox, ChevronLeft, ChevronRight, Save, Link2, Wallet,
} from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { formatDate, formatDateTime, formatPrice, statusLabel, ENQUIRY_STATUSES, whatsappLink } from '../../services/format'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Textarea, Select } from '../components/FormField'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import { trackCache } from '../hooks/useAdminData'
import AdminTable from '../components/AdminTable'

const PAGE_SIZE = 20
// Last results, kept while the admin app is open, so returning to this module is instant.
const listCache = trackCache(new Map())
const countsCache = trackCache(new Map())
const listKey = (status, q, page) => JSON.stringify([status, q, page])
const isHttp = (u) => /^https?:\/\//i.test(String(u || '').trim())

function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

export function StatusTabs({ statuses, value, onChange, counts = {}, layoutId }) {
  const tabs = [{ value: '', label: 'All' }, ...statuses.map((s) => ({ value: s, label: statusLabel(s) }))]
  return (
    <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="inline-flex min-w-full gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1 sm:min-w-0">
        {tabs.map((t) => {
          const active = value === t.value
          const count = counts[t.value || 'all']
          return (
            <button
              key={t.value || 'all'}
              type="button"
              onClick={() => onChange(t.value)}
              className={`relative min-h-[44px] whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors ${
                active ? 'text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600/80 to-accent-500/70 shadow-lg"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                {t.label}
                {typeof count === 'number' && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${active ? 'bg-white/20' : 'bg-white/10'}`}>
                    {count}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Pagination({ page, total, pageSize, onChange }) {
  const pages = Math.max(1, Math.ceil((total || 0) / pageSize))
  if (pages <= 1) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row">
      <p className="text-sm text-white/50">
        Showing <span className="text-white/80">{from}–{to}</span> of <span className="text-white/80">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button type="button" className="btn-ghost min-h-[44px] min-w-[44px] border border-white/10" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="px-2 text-sm text-white/70">Page {page} / {pages}</span>
        <button type="button" className="btn-ghost min-h-[44px] min-w-[44px] border border-white/10" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
      <input
        type="search"
        className="input pl-10 pr-10"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-white/50 hover:text-white" aria-label="Clear search">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

function CopyButton({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false)
  if (!text) return null
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(text))
      setDone(true)
      toast.success('Copied')
      setTimeout(() => setDone(false), 1500)
    } catch {
      toast.error('Could not copy')
    }
  }
  return (
    <button type="button" onClick={copy} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white/50 transition hover:bg-white/5 hover:text-white" aria-label={label} title={label}>
      {done ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
    </button>
  )
}

function InfoRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/15 text-brand-400">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-wider text-white/40">{label}</p>
        <div className="mt-0.5 break-words text-sm text-white/90">{children}</div>
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />
      ))}
    </div>
  )
}

export default function Enquiries() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim())
  const [page, setPage] = useState(1)
  const [data, setData] = useState(() => listCache.get(listKey('', '', 1)) || { items: [], total: 0 })
  const [loading, setLoading] = useState(() => !listCache.has(listKey('', '', 1)))
  const [counts, setCounts] = useState(() => countsCache.get('v') || {})

  const [selected, setSelected] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [savingStatus, setSavingStatus] = useState(false)
  const [converting, setConverting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const reqId = useRef(0)

  const load = useCallback(async () => {
    const id = ++reqId.current
    const key = listKey(status, q, page)
    if (listCache.has(key)) setData(listCache.get(key))
    else setLoading(true)
    try {
      const res = await adminApi.enquiries.list({ status: status || undefined, q: q || undefined, page, page_size: PAGE_SIZE })
      const next = { items: res?.items || [], total: res?.total || 0 }
      listCache.set(key, next)
      if (id === reqId.current) {
        setData(next)
        if (res?.status_counts) { countsCache.set('v', res.status_counts); setCounts(res.status_counts) }
      }
    } catch (e) {
      if (id === reqId.current) toast.error(getErrorMessage(e))
    } finally {
      if (id === reqId.current) setLoading(false)
    }
  }, [status, q, page])

  const loadCounts = useCallback(async () => {
    try {
      // One request: the list endpoint returns per-status totals.
      const one = await adminApi.enquiries.list({ page: 1, page_size: 1 }).catch(() => null)
      if (one?.status_counts) { countsCache.set('v', one.status_counts); setCounts(one.status_counts); return }
      const keys = ['', ...ENQUIRY_STATUSES]
      const results = await Promise.all(
        keys.map((s) => adminApi.enquiries.list({ status: s || undefined, page: 1, page_size: 1 }).catch(() => null))
      )
      const next = {}
      keys.forEach((s, i) => {
        if (results[i]) next[s || 'all'] = results[i].total || 0
      })
      setCounts(next)
    } catch {
      /* counts are optional */
    }
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [status, q])

  // Auto-open via ?id=
  const paramId = searchParams.get('id')
  useEffect(() => {
    if (!paramId) return
    if (selected && String(selected.id) === String(paramId)) return
    let cancelled = false
    setDetailLoading(true)
    setSelected({ id: paramId, _partial: true })
    adminApi.enquiries
      .get(paramId)
      .then((e) => { if (!cancelled) { setSelected(e); setNotes(e?.admin_notes || '') } })
      .catch((e) => { if (!cancelled) { toast.error(getErrorMessage(e)); closeDetail() } })
      .finally(() => { if (!cancelled) setDetailLoading(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId])

  const openDetail = (row) => {
    setSelected(row)
    setNotes(row.admin_notes || '')
    setSearchParams((p) => { const n = new URLSearchParams(p); n.set('id', row.id); return n }, { replace: true })
  }

  function closeDetail() {
    setSelected(null)
    setSearchParams((p) => { const n = new URLSearchParams(p); n.delete('id'); return n }, { replace: true })
  }

  const patchLocal = (id, patch) => {
    listCache.clear() // saved lists are now out of date; the next visit refetches
    setData((d) => ({ ...d, items: d.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) }))
    setSelected((s) => (s && s.id === id ? { ...s, ...patch } : s))
  }

  const changeStatus = async (newStatus) => {
    if (!selected || newStatus === selected.status) return
    const prev = selected.status
    patchLocal(selected.id, { status: newStatus })
    setSavingStatus(true)
    try {
      const updated = await adminApi.enquiries.update(selected.id, { status: newStatus })
      if (updated?.id) patchLocal(updated.id, updated)
      toast.success(`Status set to ${statusLabel(newStatus)}`)
      loadCounts()
      if (status && status !== newStatus) setData((d) => ({ ...d, items: d.items.filter((it) => it.id !== selected.id), total: Math.max(0, d.total - 1) }))
    } catch (e) {
      patchLocal(selected.id, { status: prev })
      toast.error(getErrorMessage(e))
    } finally {
      setSavingStatus(false)
    }
  }

  const saveNotes = async () => {
    if (!selected) return
    setSavingNotes(true)
    try {
      const updated = await adminApi.enquiries.update(selected.id, { admin_notes: notes })
      patchLocal(selected.id, updated?.id ? updated : { admin_notes: notes })
      toast.success('Notes saved')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setSavingNotes(false)
    }
  }

  const convert = async () => {
    if (!selected) return
    setConverting(true)
    try {
      const order = await adminApi.enquiries.convert(selected.id)
      toast.success('Converted to order')
      navigate(`/admin/orders?id=${order?.id ?? ''}`)
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setConverting(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleting(true)
    const snapshot = data
    listCache.clear()
    setData((d) => ({ ...d, items: d.items.filter((it) => it.id !== target.id), total: Math.max(0, d.total - 1) }))
    try {
      await adminApi.enquiries.remove(target.id)
      toast.success('Enquiry deleted')
      setDeleteTarget(null)
      if (selected?.id === target.id) closeDetail()
      loadCounts()
    } catch (e) {
      setData(snapshot)
      toast.error(getErrorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  const columns = useMemo(
    () => [
      {
        key: 'tracking_code',
        header: 'Code',
        render: (r) => <span className="font-mono text-xs tracking-wider text-brand-400">{r.tracking_code || '—'}</span>,
      },
      {
        key: 'name',
        header: 'Customer',
        render: (r) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-white">{r.name}</p>
            <p className="truncate text-xs text-white/45">{r.email}</p>
          </div>
        ),
      },
      { key: 'service_name', header: 'Service', render: (r) => <span className="text-white/80">{r.service_name || '—'}</span>, hideOnMobile: true },
      { key: 'budget', header: 'Budget', render: (r) => (r.budget != null ? <span className="font-medium text-brand-300">{formatPrice(r.budget, 'INR')}</span> : <span className="text-white/30">—</span>), hideOnMobile: true },
      { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      { key: 'created_at', header: 'Received', render: (r) => <span className="text-white/60">{formatDate(r.created_at)}</span>, hideOnMobile: true },
      { key: 'expected_delivery', header: 'Expected', render: (r) => <span className="text-white/60">{formatDate(r.expected_delivery)}</span>, hideOnMobile: true },
    ],
    []
  )

  const s = selected && !selected._partial ? selected : null
  const waMsg = s ? `Hi ${s.name}, regarding your request ${s.tracking_code}…` : ''
  const wa = s ? whatsappLink(s.whatsapp, waMsg) : null

  return (
    <div className="space-y-6">
      <PageHeader title="Enquiries" subtitle="Requests submitted through the website. Track, respond and convert them into orders." />

      <div className="space-y-4">
        <StatusTabs statuses={ENQUIRY_STATUSES} value={status} onChange={setStatus} counts={counts} layoutId="enquiry-status-tab" />
        <SearchBox value={query} onChange={setQuery} placeholder="Search name, email, phone or code…" />
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <AdminTable
          columns={columns}
          rows={data.items}
          loading={loading}
          rowKey={(r) => r.id}
          onRowClick={openDetail}
          empty={
            <EmptyState
              icon={Inbox}
              title={q || status ? 'No matching enquiries' : 'No enquiries yet'}
              message={q || status ? 'Try a different search or filter.' : 'New requests from the website will appear here.'}
            />
          }
        />
        <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} onChange={setPage} />
      </motion.div>

      <Modal
        open={!!selected}
        onClose={closeDetail}
        size="lg"
        title={s ? `Enquiry ${s.tracking_code || ''}` : 'Enquiry'}
        footer={
          s && (
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost min-h-[44px] text-red-400 hover:bg-red-500/10 hover:text-red-300" onClick={() => setDeleteTarget(s)}>
                <Trash2 className="h-4 w-4" /> Delete
              </button>
              <button type="button" className="btn-primary" onClick={convert} disabled={converting}>
                <ArrowRightLeft className="h-4 w-4" /> {converting ? 'Converting…' : 'Convert to Order'}
              </button>
            </div>
          )
        }
      >
        {detailLoading || !s ? (
          <DetailSkeleton />
        ) : (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-gradient-to-br from-brand-500/10 to-accent-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold text-white">{s.name}</h3>
                <p className="text-xs text-white/50">Submitted {formatDateTime(s.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={s.status} />
                <span className="font-mono text-xs text-white/60">{s.tracking_code}</span>
                <CopyButton text={s.tracking_code} label="Copy tracking code" />
              </div>
            </div>

            {/* Status */}
            <div>
              <Select
                label="Status"
                value={s.status}
                disabled={savingStatus}
                onChange={(e) => changeStatus(e.target.value)}
                options={ENQUIRY_STATUSES.map((v) => ({ value: v, label: statusLabel(v) }))}
              />
            </div>

            {/* Contact */}
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow icon={Mail} label="Email">
                <div className="flex items-center justify-between gap-2">
                  <a href={`mailto:${s.email}`} className="truncate text-brand-400 hover:underline">{s.email}</a>
                  <CopyButton text={s.email} label="Copy email" />
                </div>
              </InfoRow>
              <InfoRow icon={Phone} label="WhatsApp">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{s.whatsapp || '—'}</span>
                  <CopyButton text={s.whatsapp} label="Copy number" />
                </div>
              </InfoRow>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600/90 px-4 font-semibold text-white transition hover:bg-emerald-600">
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
              <a href={`mailto:${s.email}?subject=${encodeURIComponent(`Your request ${s.tracking_code}`)}`} className="btn-secondary flex-1 rounded-xl">
                <Mail className="h-4 w-4" /> Email customer
              </a>
            </div>

            {/* Project */}
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoRow icon={Film} label="Service">{s.service_name || '—'}</InfoRow>
              <InfoRow icon={Clock} label="Video duration">{s.video_duration || '—'}</InfoRow>
              <InfoRow icon={Calendar} label="Expected delivery">{formatDate(s.expected_delivery)}</InfoRow>
              <InfoRow icon={Wallet} label="Customer's budget">{s.budget != null ? <span className="font-semibold text-brand-300">{formatPrice(s.budget, 'INR')}</span> : 'Not given'}</InfoRow>
              <InfoRow icon={Link2} label="Reference">
                {isHttp(s.reference_url) ? (
                  <a href={s.reference_url.trim()} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 text-brand-400 hover:underline">
                    <span className="truncate">{s.reference_url}</span> <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  s.reference_url || '—'
                )}
              </InfoRow>
            </div>

            <InfoRow icon={FileText} label="Requirements">
              <p className="whitespace-pre-wrap leading-relaxed text-white/85">{s.requirements || '—'}</p>
            </InfoRow>

            {Array.isArray(s.attachments) && s.attachments.length > 0 && (
              <div>
                <p className="label">Attachments</p>
                <ul className="space-y-2">
                  {s.attachments.map((a, i) => (
                    <li key={a.public_id || a.url || i}>
                      {isHttp(a.url) ? (
                        <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white/85 transition hover:border-brand-500/40 hover:bg-white/5">
                          <Paperclip className="h-4 w-4 shrink-0 text-brand-400" />
                          <span className="flex-1 truncate">{a.name || `Attachment ${i + 1}`}</span>
                          <ExternalLink className="h-4 w-4 shrink-0 text-white/40" />
                        </a>
                      ) : (
                        <span className="flex min-h-[44px] items-center gap-3 rounded-xl border border-white/10 px-3 text-sm text-white/60">
                          <Paperclip className="h-4 w-4" /> {a.name || `Attachment ${i + 1}`}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <Textarea
                label="Internal notes"
                hint="Only visible to admins."
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Quotation details, call notes, follow-ups…"
              />
              <div className="flex justify-end">
                <button type="button" className="btn-secondary rounded-xl" onClick={saveNotes} disabled={savingNotes || notes === (s.admin_notes || '')}>
                  <Save className="h-4 w-4" /> {savingNotes ? 'Saving…' : 'Save notes'}
                </button>
              </div>
            </div>
            <p className="text-xs text-white/35">Last updated {formatDateTime(s.updated_at)}</p>
          </motion.div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete enquiry?"
        message={deleteTarget ? `This permanently deletes ${deleteTarget.name}'s request ${deleteTarget.tracking_code || ''}. This cannot be undone.` : ''}
        confirmText="Delete"
        loading={deleting}
      />

    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Plus, Pencil, Trash2, Mail, Phone, MessageCircle, ExternalLink, Calendar, Film, Wallet,
  ClipboardList, AlertTriangle, History, Link2, CircleDollarSign, PiggyBank,
} from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { formatPrice, formatDate, formatDateTime, statusLabel, ORDER_STATUSES, whatsappLink } from '../../services/format'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Input, Textarea, Select } from '../components/FormField'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import EmptyState from '../components/EmptyState'
import AdminTable from '../components/AdminTable'
import { trackCache } from '../hooks/useAdminData'
import { StatusTabs, Pagination, SearchBox } from './Enquiries'

const PAGE_SIZE = 20
// Last results, kept while the admin app is open, so returning to this module is instant.
const listCache = trackCache(new Map())
const listKey = (status, q, page) => JSON.stringify([status, q, page])
const CLOSED = ['completed', 'delivered', 'cancelled']
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD', 'CAD', 'SGD']
const isHttp = (u) => /^https?:\/\//i.test(String(u || '').trim())
const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function isOverdue(o) {
  if (!o?.deadline || CLOSED.includes(o.status)) return false
  const d = new Date(`${String(o.deadline).slice(0, 10)}T23:59:59`)
  return !Number.isNaN(d.getTime()) && d < new Date()
}

function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

const EMPTY_FORM = {
  customer_name: '', customer_email: '', customer_whatsapp: '', service_id: '', service_name: '',
  agreed_amount: '', advance_paid: '', currency: 'INR', deadline: '', status: 'pending', status_note: '',
  delivery_link: '', admin_notes: '',
}

function PaymentBar({ agreed, advance, currency, compact = false }) {
  const pct = agreed > 0 ? Math.min(100, Math.max(0, (advance / agreed) * 100)) : 0
  return (
    <div className={compact ? 'space-y-1' : 'space-y-2'}>
      {!compact && (
        <div className="flex items-center justify-between text-xs text-white/55">
          <span>Payment progress</span>
          <span className="font-medium text-white/80">{Math.round(pct)}%</span>
        </div>
      )}
      <div className={`overflow-hidden rounded-full bg-white/10 ${compact ? 'h-1.5' : 'h-2.5'}`}>
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-400"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      {!compact && (
        <div className="flex justify-between text-xs text-white/45">
          <span>{formatPrice(advance, currency)} paid</span>
          <span>{formatPrice(Math.max(0, agreed - advance), currency)} remaining</span>
        </div>
      )}
    </div>
  )
}

function Timeline({ history }) {
  if (!history?.length) {
    return <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-sm text-white/45">No status changes recorded yet.</p>
  }
  const items = [...history].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  return (
    <ol className="relative ml-3">
      <motion.span
        className="absolute left-0 top-1 w-px origin-top bg-gradient-to-b from-brand-500 via-accent-500/60 to-transparent"
        style={{ bottom: 4 }}
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
      {items.map((h, i) => (
        <motion.li
          key={h.id ?? i}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 + i * 0.07 }}
          className="relative pb-5 pl-6 last:pb-0"
        >
          <span className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-ink-900 ${i === 0 ? 'bg-brand-400 shadow-[0_0_12px_rgba(228,191,95,0.8)]' : 'bg-white/40'}`} />
          <div className="flex flex-wrap items-center gap-2">
            {h.old_status && (
              <>
                <StatusBadge status={h.old_status} />
                <span className="text-white/35">→</span>
              </>
            )}
            <StatusBadge status={h.new_status} />
          </div>
          {h.note && <p className="mt-1.5 whitespace-pre-wrap text-sm text-white/75">{h.note}</p>}
          <p className="mt-1 text-xs text-white/40">
            {formatDateTime(h.created_at)}
            {h.changed_by ? ` · ${h.changed_by}` : ''}
          </p>
        </motion.li>
      ))}
    </ol>
  )
}

function SummaryTile({ icon: Icon, label, value, tone }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass flex items-center gap-3 rounded-2xl p-4"
    >
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider text-white/45">{label}</p>
        <p className="truncate font-display text-lg font-semibold text-white">{value}</p>
      </div>
    </motion.div>
  )
}

export default function Orders() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim())
  const [page, setPage] = useState(1)
  const [data, setDataRaw] = useState(() => listCache.get(listKey('', '', 1)) || { items: [], total: 0 })
  // Any local edit makes the saved lists stale; the next visit refetches them.
  const setData = useCallback((v) => { listCache.clear(); setDataRaw(v) }, [])
  const [loading, setLoading] = useState(() => !listCache.has(listKey('', '', 1)))
  const [services, setServices] = useState([])
  const reqId = useRef(0)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [quickStatus, setQuickStatus] = useState('')
  const [quickNote, setQuickNote] = useState('')
  const [quickSaving, setQuickSaving] = useState(false)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    const id = ++reqId.current
    const key = listKey(status, q, page)
    if (listCache.has(key)) setDataRaw(listCache.get(key))
    else setLoading(true)
    try {
      const res = await adminApi.orders.list({ status: status || undefined, q: q || undefined, page, page_size: PAGE_SIZE })
      const next = { items: res?.items || [], total: res?.total || 0 }
      listCache.set(key, next)
      if (id === reqId.current) setDataRaw(next)
    } catch (e) {
      if (id === reqId.current) toast.error(getErrorMessage(e))
    } finally {
      if (id === reqId.current) setLoading(false)
    }
  }, [status, q, page])

  useEffect(() => { load() }, [load])
  useEffect(() => { setPage(1) }, [status, q])
  useEffect(() => {
    adminApi.services.list().then((r) => setServices(Array.isArray(r) ? r : r?.items || [])).catch(() => {})
  }, [])

  const openDetailById = useCallback(async (id) => {
    setDetailLoading(true)
    setDetail((d) => (d && String(d.id) === String(id) ? d : { id, _partial: true }))
    try {
      const o = await adminApi.orders.get(id)
      setDetail(o)
      setQuickStatus(o?.status || '')
      setQuickNote('')
    } catch (e) {
      toast.error(getErrorMessage(e))
      setDetail(null)
      setSearchParams((p) => { const n = new URLSearchParams(p); n.delete('id'); return n }, { replace: true })
    } finally {
      setDetailLoading(false)
    }
  }, [setSearchParams])

  const paramId = searchParams.get('id')
  useEffect(() => {
    if (paramId) openDetailById(paramId)
    else setDetail(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId])

  const openDetail = (row) => {
    setSearchParams((p) => { const n = new URLSearchParams(p); n.set('id', row.id); return n }, { replace: true })
  }
  const closeDetail = () => {
    setDetail(null)
    setSearchParams((p) => { const n = new URLSearchParams(p); n.delete('id'); return n }, { replace: true })
  }

  const upsertLocal = (o) => {
    if (!o?.id) return
    setData((d) => {
      const exists = d.items.some((it) => it.id === o.id)
      return exists
        ? { ...d, items: d.items.map((it) => (it.id === o.id ? { ...it, ...o } : it)) }
        : { items: [o, ...d.items], total: d.total + 1 }
    })
  }

  // ---------- form ----------
  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setFormOpen(true)
  }
  const openEdit = (o) => {
    setEditing(o)
    setForm({
      customer_name: o.customer_name || '',
      customer_email: o.customer_email || '',
      customer_whatsapp: o.customer_whatsapp || '',
      service_id: o.service_id ?? '',
      service_name: o.service_name || '',
      agreed_amount: o.agreed_amount ?? '',
      advance_paid: o.advance_paid ?? '',
      currency: o.currency || 'INR',
      deadline: o.deadline ? String(o.deadline).slice(0, 10) : '',
      status: o.status || 'pending',
      status_note: '',
      delivery_link: o.delivery_link || '',
      admin_notes: o.admin_notes || '',
    })
    setErrors({})
    setFormOpen(true)
  }
  const setField = (k) => (e) => {
    const v = e?.target ? e.target.value : e
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }
  const onServiceChange = (e) => {
    const id = e.target.value
    const svc = services.find((s) => String(s.id) === String(id))
    setForm((f) => ({ ...f, service_id: id, service_name: svc ? svc.title : f.service_name }))
  }

  const remainingLive = Math.max(0, num(form.agreed_amount) - num(form.advance_paid))
  const statusChanged = editing ? form.status !== editing.status : false

  const validate = () => {
    const er = {}
    if (!form.customer_name.trim()) er.customer_name = 'Customer name is required'
    if (form.customer_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customer_email.trim())) er.customer_email = 'Enter a valid email'
    if (form.agreed_amount === '' || num(form.agreed_amount) < 0) er.agreed_amount = 'Enter a valid amount'
    if (num(form.advance_paid) < 0) er.advance_paid = 'Cannot be negative'
    else if (num(form.advance_paid) > num(form.agreed_amount)) er.advance_paid = 'Advance cannot exceed agreed amount'
    if (form.delivery_link && !isHttp(form.delivery_link)) er.delivery_link = 'Must start with http:// or https://'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const submit = async (e) => {
    e?.preventDefault?.()
    if (!validate()) return
    setSaving(true)
    const body = {
      customer_name: form.customer_name.trim(),
      customer_email: form.customer_email.trim() || null,
      customer_whatsapp: form.customer_whatsapp.trim() || null,
      service_id: form.service_id ? Number(form.service_id) || form.service_id : null,
      service_name: form.service_name.trim() || null,
      agreed_amount: num(form.agreed_amount),
      advance_paid: num(form.advance_paid),
      currency: form.currency || 'INR',
      deadline: form.deadline || null,
      status: form.status,
      delivery_link: form.delivery_link.trim() || null,
      admin_notes: form.admin_notes,
    }
    if ((!editing || statusChanged) && form.status_note.trim()) body.status_note = form.status_note.trim()
    try {
      const saved = editing ? await adminApi.orders.update(editing.id, body) : await adminApi.orders.create(body)
      upsertLocal(saved)
      toast.success(editing ? 'Order updated' : 'Order created')
      setFormOpen(false)
      if (detail && saved?.id === detail.id) openDetailById(saved.id)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  // ---------- quick status ----------
  const applyQuickStatus = async () => {
    if (!detail || !quickStatus || quickStatus === detail.status) return
    const prev = detail.status
    setQuickSaving(true)
    setDetail((d) => ({ ...d, status: quickStatus }))
    upsertLocal({ id: detail.id, status: quickStatus })
    try {
      const body = { status: quickStatus }
      if (quickNote.trim()) body.status_note = quickNote.trim()
      await adminApi.orders.update(detail.id, body)
      toast.success(`Status set to ${statusLabel(quickStatus)}`)
      setQuickNote('')
      const fresh = await adminApi.orders.get(detail.id)
      setDetail(fresh)
      upsertLocal(fresh)
    } catch (e) {
      setDetail((d) => ({ ...d, status: prev }))
      upsertLocal({ id: detail.id, status: prev })
      setQuickStatus(prev)
      toast.error(getErrorMessage(e))
    } finally {
      setQuickSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    const target = deleteTarget
    const snapshot = data
    setDeleting(true)
    setData((d) => ({ ...d, items: d.items.filter((it) => it.id !== target.id), total: Math.max(0, d.total - 1) }))
    try {
      await adminApi.orders.remove(target.id)
      toast.success('Order deleted')
      setDeleteTarget(null)
      if (detail?.id === target.id) closeDetail()
    } catch (e) {
      setData(snapshot)
      toast.error(getErrorMessage(e))
    } finally {
      setDeleting(false)
    }
  }

  // ---------- summary ----------
  const summary = useMemo(() => {
    const cur = data.items[0]?.currency || 'INR'
    const mixed = data.items.some((o) => (o.currency || 'INR') !== cur)
    const agg = data.items.reduce(
      (a, o) => {
        if (o.status === 'cancelled') return a
        a.agreed += num(o.agreed_amount)
        a.advance += num(o.advance_paid)
        a.remaining += num(o.remaining_amount ?? num(o.agreed_amount) - num(o.advance_paid))
        return a
      },
      { agreed: 0, advance: 0, remaining: 0 }
    )
    return { ...agg, currency: cur, mixed }
  }, [data.items])

  const columns = useMemo(
    () => [
      {
        key: 'customer_name',
        header: 'Customer',
        render: (o) => (
          <div className="min-w-0">
            <p className="truncate font-medium text-white">{o.customer_name}</p>
            <p className="truncate text-xs text-white/45">{o.service_name || '—'}</p>
          </div>
        ),
      },
      { key: 'service_name', header: 'Service', hideOnMobile: true, render: (o) => <span className="text-white/80">{o.service_name || '—'}</span> },
      { key: 'agreed_amount', header: 'Agreed', render: (o) => <span className="font-medium text-white">{formatPrice(o.agreed_amount, o.currency)}</span> },
      {
        key: 'advance_paid',
        header: 'Advance',
        hideOnMobile: true,
        render: (o) => (
          <div className="w-28 space-y-1">
            <span className="text-emerald-300/90">{formatPrice(o.advance_paid, o.currency)}</span>
            <PaymentBar compact agreed={num(o.agreed_amount)} advance={num(o.advance_paid)} currency={o.currency} />
          </div>
        ),
      },
      {
        key: 'remaining_amount',
        header: 'Remaining',
        hideOnMobile: true,
        render: (o) => <span className={num(o.remaining_amount) > 0 ? 'text-amber-300' : 'text-white/50'}>{formatPrice(o.remaining_amount, o.currency)}</span>,
      },
      {
        key: 'deadline',
        header: 'Deadline',
        render: (o) =>
          isOverdue(o) ? (
            <span className="inline-flex items-center gap-1 font-medium text-red-400">
              <AlertTriangle className="h-3.5 w-3.5" /> {formatDate(o.deadline)}
            </span>
          ) : (
            <span className="text-white/60">{formatDate(o.deadline)}</span>
          ),
      },
      { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    ],
    []
  )

  const d = detail && !detail._partial ? detail : null
  const wa = d ? whatsappLink(d.customer_whatsapp, `Hi ${d.customer_name}, regarding your order for ${d.service_name || 'your video'}…`) : null

  return (
    <div className="space-y-6">
      <PageHeader
        title="Orders"
        subtitle="Track confirmed projects, payments and deadlines."
        actions={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New order
          </button>
        }
      />

      <div className="space-y-4">
        <StatusTabs statuses={ORDER_STATUSES} value={status} onChange={setStatus} layoutId="order-status-tab" />
        <SearchBox value={query} onChange={setQuery} placeholder="Search customer, email, phone or service…" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryTile icon={CircleDollarSign} label="Total agreed" value={loading ? '…' : formatPrice(summary.agreed, summary.currency)} tone="bg-brand-500/15 text-brand-400" />
        <SummaryTile icon={PiggyBank} label="Advance collected" value={loading ? '…' : formatPrice(summary.advance, summary.currency)} tone="bg-emerald-500/15 text-emerald-400" />
        <SummaryTile icon={Wallet} label="Remaining" value={loading ? '…' : formatPrice(summary.remaining, summary.currency)} tone="bg-amber-500/15 text-amber-400" />
      </div>
      {summary.mixed && <p className="-mt-3 text-xs text-white/40">Totals combine multiple currencies on this page.</p>}

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <AdminTable
          columns={columns}
          rows={data.items}
          loading={loading}
          rowKey={(o) => o.id}
          onRowClick={openDetail}
          empty={
            <EmptyState
              icon={ClipboardList}
              title={q || status ? 'No matching orders' : 'No orders yet'}
              message={q || status ? 'Try a different search or filter.' : 'Create an order or convert an enquiry to get started.'}
              action={!q && !status ? <button type="button" className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> New order</button> : null}
            />
          }
        />
        <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} onChange={setPage} />
      </motion.div>

      {/* Detail */}
      <Modal
        open={!!detail && !formOpen}
        onClose={closeDetail}
        size="lg"
        title={d ? `Order #${d.id}` : 'Order'}
        footer={
          d && (
            <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" className="btn-ghost min-h-[44px] text-red-400 hover:bg-red-500/10 hover:text-red-300" onClick={() => setDeleteTarget(d)}>
                <Trash2 className="h-4 w-4" /> Delete
              </button>
              <button type="button" className="btn-primary" onClick={() => openEdit(d)}>
                <Pencil className="h-4 w-4" /> Edit order
              </button>
            </div>
          )
        }
      >
        {detailLoading && !d ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />)}
          </div>
        ) : d ? (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-gradient-to-br from-brand-500/10 to-accent-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold text-white">{d.customer_name}</h3>
                <p className="flex items-center gap-1.5 text-sm text-white/60"><Film className="h-3.5 w-3.5" /> {d.service_name || '—'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={d.status} />
                {isOverdue(d) && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-300">
                    <AlertTriangle className="h-3.5 w-3.5" /> Overdue
                  </span>
                )}
              </div>
            </div>

            {/* Quick status */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <p className="mb-3 text-sm font-medium text-white/80">Quick status update</p>
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <Select
                  value={quickStatus}
                  onChange={(e) => setQuickStatus(e.target.value)}
                  options={ORDER_STATUSES.map((v) => ({ value: v, label: statusLabel(v) }))}
                  aria-label="Order status"
                />
                <button type="button" className="btn-primary rounded-xl" disabled={quickSaving || quickStatus === d.status} onClick={applyQuickStatus}>
                  {quickSaving ? 'Updating…' : 'Update'}
                </button>
              </div>
              <AnimatePresence initial={false}>
                {quickStatus !== d.status && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="pt-3">
                      <Input placeholder="Optional note for this status change" value={quickNote} onChange={(e) => setQuickNote(e.target.value)} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Payment */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/40">Agreed</p>
                  <p className="font-display font-semibold text-white">{formatPrice(d.agreed_amount, d.currency)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/40">Advance</p>
                  <p className="font-display font-semibold text-emerald-300">{formatPrice(d.advance_paid, d.currency)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/40">Remaining</p>
                  <p className="font-display font-semibold text-amber-300">{formatPrice(d.remaining_amount, d.currency)}</p>
                </div>
              </div>
              <PaymentBar agreed={num(d.agreed_amount)} advance={num(d.advance_paid)} currency={d.currency} />
            </div>

            {/* Contact & info */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <Mail className="h-4 w-4 shrink-0 text-brand-400" />
                {d.customer_email ? <a href={`mailto:${d.customer_email}`} className="truncate text-sm text-brand-400 hover:underline">{d.customer_email}</a> : <span className="text-sm text-white/50">No email</span>}
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <Phone className="h-4 w-4 shrink-0 text-brand-400" />
                <span className="truncate text-sm text-white/85">{d.customer_whatsapp || 'No WhatsApp'}</span>
              </div>
              <div className={`flex items-center gap-3 rounded-xl border p-3 ${isOverdue(d) ? 'border-red-500/30 bg-red-500/5' : 'border-white/5 bg-white/[0.02]'}`}>
                <Calendar className={`h-4 w-4 shrink-0 ${isOverdue(d) ? 'text-red-400' : 'text-brand-400'}`} />
                <span className={`text-sm ${isOverdue(d) ? 'text-red-300' : 'text-white/85'}`}>Deadline: {formatDate(d.deadline)}</span>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <Link2 className="h-4 w-4 shrink-0 text-brand-400" />
                {isHttp(d.delivery_link) ? (
                  <a href={d.delivery_link} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-center gap-1 text-sm text-brand-400 hover:underline">
                    <span className="truncate">Delivery link</span> <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : (
                  <span className="text-sm text-white/50">No delivery link</span>
                )}
              </div>
            </div>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600/90 px-4 font-semibold text-white transition hover:bg-emerald-600">
                <MessageCircle className="h-4 w-4" /> Message on WhatsApp
              </a>
            )}

            {d.admin_notes && (
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                <p className="text-xs uppercase tracking-wider text-white/40">Admin notes</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-white/85">{d.admin_notes}</p>
              </div>
            )}

            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-white/80"><History className="h-4 w-4 text-brand-400" /> Status history</p>
              <Timeline history={d.history} />
            </div>
            <p className="text-xs text-white/35">Created {formatDateTime(d.created_at)} · Updated {formatDateTime(d.updated_at)}{d.enquiry_id ? ` · From enquiry #${d.enquiry_id}` : ''}</p>
          </motion.div>
        ) : null}
      </Modal>

      {/* Create / Edit */}
      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        size="lg"
        title={editing ? 'Edit order' : 'New order'}
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-ghost min-h-[44px]" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
            <button type="submit" form="order-form" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create order'}
            </button>
          </div>
        }
      >
        <form id="order-form" onSubmit={submit} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input label="Customer name *" value={form.customer_name} onChange={setField('customer_name')} error={errors.customer_name} autoComplete="off" />
            </div>
            <Input label="Email" type="email" value={form.customer_email} onChange={setField('customer_email')} error={errors.customer_email} autoComplete="off" />
            <Input label="WhatsApp" type="tel" inputMode="tel" value={form.customer_whatsapp} onChange={setField('customer_whatsapp')} hint="With country code, e.g. 919876543210" />
            <Select
              label="Service"
              value={form.service_id === null ? '' : String(form.service_id)}
              onChange={onServiceChange}
              placeholder="Select a service"
              options={services.map((s) => ({ value: String(s.id), label: s.title }))}
            />
            <Input label="Service name" value={form.service_name} onChange={setField('service_name')} hint="Auto-filled from service; editable." />
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Agreed amount *" type="number" min="0" step="0.01" inputMode="decimal" value={form.agreed_amount} onChange={setField('agreed_amount')} error={errors.agreed_amount} />
              <Input label="Advance paid" type="number" min="0" step="0.01" inputMode="decimal" value={form.advance_paid} onChange={setField('advance_paid')} error={errors.advance_paid} />
              <Select label="Currency" value={form.currency} onChange={setField('currency')} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-ink-900/70 px-4 py-3">
              <span className="flex items-center gap-2 text-sm text-white/60"><Wallet className="h-4 w-4" /> Remaining</span>
              <motion.span key={remainingLive} initial={{ scale: 0.9, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-lg font-semibold text-amber-300">
                {formatPrice(remainingLive, form.currency)}
              </motion.span>
            </div>
            <div className="mt-3">
              <PaymentBar agreed={num(form.agreed_amount)} advance={Math.min(num(form.advance_paid), num(form.agreed_amount))} currency={form.currency} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Deadline" type="date" value={form.deadline} onChange={setField('deadline')} />
            <Select label="Status" value={form.status} onChange={setField('status')} options={ORDER_STATUSES.map((v) => ({ value: v, label: statusLabel(v) }))} />
          </div>
          <AnimatePresence initial={false}>
            {(!editing || statusChanged) && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <Input label="Status note" value={form.status_note} onChange={setField('status_note')} hint="Optional — saved in the status history." />
              </motion.div>
            )}
          </AnimatePresence>
          <Input label="Delivery link" type="url" inputMode="url" placeholder="https://…" value={form.delivery_link} onChange={setField('delivery_link')} error={errors.delivery_link} hint="Shown to the customer on the tracking page once completed/delivered." />
          <Textarea label="Admin notes" rows={4} value={form.admin_notes} onChange={setField('admin_notes')} placeholder="Internal notes…" />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete order?"
        message={deleteTarget ? `This permanently deletes the order for ${deleteTarget.customer_name}, including its status history.` : ''}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  )
}

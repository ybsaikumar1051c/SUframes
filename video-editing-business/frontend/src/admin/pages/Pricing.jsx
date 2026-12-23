import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, ChevronDown, Star, Info, Coins, Tag, Check, X } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { formatPrice, currencySymbol } from '../../services/format'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import { Input, Textarea, Select, Toggle } from '../components/FormField'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'
import ListEditor from '../components/ListEditor'
import useAdminData from '../hooks/useAdminData'

const EMPTY = {
  group_name: '', service_id: '', name: '', description: '', price: '', discount_percent: 0, currency: 'INR',
  is_starting_price: false, features: [], delivery_time: '', revisions: '', note: '', is_popular: false,
  is_active: true, sort_order: 0,
}

const finalPrice = (price, discount) => {
  const p = Number(price) || 0
  const d = Math.min(100, Math.max(0, Number(discount) || 0))
  return Math.round(p * (1 - d / 100) * 100) / 100
}

const asList = (d) => (Array.isArray(d) ? d : d?.items || [])

function InlinePrice({ pkg, onSave }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(pkg.price)
  const [busy, setBusy] = useState(false)
  const ref = useRef(null)
  useEffect(() => { if (editing) ref.current?.select() }, [editing])
  useEffect(() => { if (!editing) setValue(pkg.price) }, [pkg.price, editing])

  const commit = async () => {
    const n = Number(value)
    if (!Number.isFinite(n) || n < 0) return toast.error('Enter a valid price')
    if (n === Number(pkg.price)) return setEditing(false)
    setBusy(true)
    const ok = await onSave(n)
    setBusy(false)
    if (ok) setEditing(false)
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <input
          ref={ref}
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          onWheel={(e) => e.currentTarget.blur()}
          value={value}
          disabled={busy}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit() }
            if (e.key === 'Escape') setEditing(false)
          }}
          className="input h-11 w-28 py-1"
          aria-label="Price"
        />
        <button type="button" onClick={commit} disabled={busy} className="btn-ghost h-11 w-11 justify-center p-0 text-emerald-400" aria-label="Save price"><Check className="h-4 w-4" /></button>
        <button type="button" onClick={() => setEditing(false)} disabled={busy} className="btn-ghost h-11 w-11 justify-center p-0" aria-label="Cancel"><X className="h-4 w-4" /></button>
      </div>
    )
  }
  const discounted = Number(pkg.discount_percent) > 0
  const fp = pkg.final_price ?? finalPrice(pkg.price, pkg.discount_percent)
  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      title="Click to edit price"
      className="group flex min-h-[44px] flex-col items-start rounded-lg px-2 py-1 text-left transition hover:bg-white/5"
    >
      <span className="font-display text-lg font-semibold text-white group-hover:text-brand-400">
        {pkg.is_starting_price && <span className="mr-1 text-xs font-normal text-white/50">from</span>}
        {formatPrice(fp, pkg.currency)}
      </span>
      {discounted && (
        <span className="text-xs text-white/40">
          <s>{formatPrice(pkg.price, pkg.currency)}</s> <span className="text-emerald-400">-{Number(pkg.discount_percent)}%</span>
        </span>
      )}
    </button>
  )
}

export default function Pricing() {
  const { data, setData, loading, error, reload } = useAdminData(() => adminApi.pricing.list(), [])
  const { data: servicesData } = useAdminData(() => adminApi.services.list(), [])
  const packages = asList(data)
  const services = asList(servicesData)

  const [collapsed, setCollapsed] = useState({})
  const [editing, setEditing] = useState(null) // null | 'new' | pkg
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const [cur, setCur] = useState({ currency: 'INR', currency_symbol: '₹' })
  const [curSaving, setCurSaving] = useState(false)

  const groups = useMemo(() => {
    const map = new Map()
    ;[...packages]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
      .forEach((p) => {
        const g = p.group_name || 'Ungrouped'
        if (!map.has(g)) map.set(g, [])
        map.get(g).push(p)
      })
    return [...map.entries()]
  }, [packages])
  const groupNames = groups.map(([g]) => g).filter((g) => g !== 'Ungrouped')
  const serviceName = (id) => services.find((s) => s.id === id)?.title

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const openNew = (group = '') => {
    const inGroup = packages.filter((p) => (p.group_name || '') === group)
    setForm({ ...EMPTY, group_name: group, currency: packages[0]?.currency || 'INR', sort_order: inGroup.length })
    setErrors({})
    setEditing('new')
  }
  const openEdit = (p) => {
    setForm({
      ...EMPTY,
      ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? EMPTY[k]])),
      service_id: p.service_id ?? '',
      revisions: p.revisions ?? '',
      features: Array.isArray(p.features) ? p.features : [],
    })
    setErrors({})
    setEditing(p)
  }
  const close = () => !saving && setEditing(null)

  const replace = (updated) => setData((d) => asList(d).map((x) => (x.id === updated.id ? updated : x)))

  const save = async (e) => {
    e?.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (form.price === '' || Number(form.price) < 0) errs.price = 'Enter a valid price'
    const disc = Number(form.discount_percent)
    if (!(disc >= 0 && disc <= 100)) errs.discount_percent = 'Between 0 and 100'
    setErrors(errs)
    if (Object.keys(errs).length) return
    const body = {
      ...form,
      name: form.name.trim(),
      group_name: form.group_name.trim(),
      service_id: form.service_id === '' ? null : Number(form.service_id),
      price: Number(form.price),
      discount_percent: disc || 0,
      currency: (form.currency || 'INR').toUpperCase(),
      revisions: form.revisions === '' ? null : form.revisions,
      sort_order: Number(form.sort_order) || 0,
      features: form.features.map((f) => f.trim()).filter(Boolean),
    }
    setSaving(true)
    try {
      if (editing === 'new') {
        const created = await adminApi.pricing.create(body)
        setData((d) => [...asList(d), created])
        toast.success('Package created')
      } else {
        replace(await adminApi.pricing.update(editing.id, body))
        toast.success('Package updated')
      }
      setEditing(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const quickUpdate = async (p, patch, msg) => {
    const prev = p
    replace({ ...p, ...patch, final_price: finalPrice(patch.price ?? p.price, patch.discount_percent ?? p.discount_percent) })
    try {
      replace(await adminApi.pricing.update(p.id, patch))
      if (msg) toast.success(msg)
      return true
    } catch (err) {
      replace(prev)
      toast.error(getErrorMessage(err))
      return false
    }
  }

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await adminApi.pricing.remove(toDelete.id)
      setData((d) => asList(d).filter((x) => x.id !== toDelete.id))
      toast.success('Package deleted')
      setToDelete(null)
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setDeleting(false)
    }
  }

  const openCurrency = () => {
    const c = packages[0]?.currency || 'INR'
    setCur({ currency: c, currency_symbol: currencySymbol(c).trim() })
    setCurrencyOpen(true)
  }
  const saveCurrency = async (e) => {
    e?.preventDefault()
    const code = cur.currency.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(code)) return toast.error('Use a 3-letter currency code, e.g. INR')
    setCurSaving(true)
    try {
      await adminApi.pricing.setCurrency(code, cur.currency_symbol.trim() || code)
      toast.success(`Currency changed to ${code}`)
      setCurrencyOpen(false)
      reload()
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setCurSaving(false)
    }
  }

  const fp = finalPrice(form.price, form.discount_percent)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pricing"
        subtitle="Packages, discounts and currency."
        description="Packages, discounts and currency."
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openCurrency} className="btn-secondary min-h-[44px]"><Coins className="h-4 w-4" /> Change currency</button>
            <button type="button" onClick={() => openNew('')} className="btn-primary min-h-[44px]"><Plus className="h-4 w-4" /> Add package</button>
          </div>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-brand-500/30 bg-brand-500/10 p-3 text-sm text-white/80">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
        <span>Changes appear on the public website immediately after saving. Tip: click a price to edit it inline.</span>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass animate-pulse rounded-2xl p-5">
              <div className="h-5 w-40 rounded bg-white/10" />
              <div className="mt-4 space-y-3">
                <div className="h-14 rounded-xl bg-white/5" />
                <div className="h-14 rounded-xl bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={Tag} title="Couldn't load pricing" message={getErrorMessage(error)} action={<button className="btn-secondary min-h-[44px]" onClick={reload}>Retry</button>} />
      ) : groups.length === 0 ? (
        <EmptyState icon={Tag} title="No pricing packages yet" message="Create packages like Basic, Standard and Premium." action={<button className="btn-primary min-h-[44px]" onClick={() => openNew('')}><Plus className="h-4 w-4" /> Add package</button>} />
      ) : (
        <motion.div layout className="space-y-4">
          {groups.map(([group, items]) => {
            const isCollapsed = !!collapsed[group]
            return (
              <motion.section layout key={group} className="glass overflow-hidden rounded-2xl">
                <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
                  <button
                    type="button"
                    onClick={() => setCollapsed((c) => ({ ...c, [group]: !c[group] }))}
                    className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
                    aria-expanded={!isCollapsed}
                  >
                    <motion.span animate={{ rotate: isCollapsed ? -90 : 0 }}><ChevronDown className="h-5 w-5 text-white/50" /></motion.span>
                    <span className="font-display text-lg font-semibold text-white">{group}</span>
                    <span className="chip">{items.length}</span>
                  </button>
                  <button type="button" onClick={() => openNew(group === 'Ungrouped' ? '' : group)} className="btn-ghost min-h-[44px]">
                    <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add to group</span>
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <ul className="divide-y divide-white/5 border-t border-white/5">
                        <AnimatePresence initial={false}>
                          {items.map((p) => (
                            <motion.li
                              key={p.id}
                              layout
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 10 }}
                              className={`flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4 ${p.is_active ? '' : 'opacity-60'}`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium text-white">{p.name}</span>
                                  {p.is_popular && <span className="chip border-amber-400/30 bg-amber-400/10 text-amber-300"><Star className="h-3 w-3 fill-current" /> Popular</span>}
                                  {serviceName(p.service_id) && <span className="chip">{serviceName(p.service_id)}</span>}
                                </div>
                                <p className="mt-0.5 truncate text-xs text-white/50">
                                  {[p.delivery_time, p.revisions && (/^\d+$/.test(String(p.revisions).trim()) ? `${p.revisions} revision${Number(p.revisions) === 1 ? "" : "s"}` : String(p.revisions)), p.features?.length && `${p.features.length} features`].filter(Boolean).join(' · ') || p.description}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                                <InlinePrice pkg={p} onSave={(price) => quickUpdate(p, { price }, 'Price updated')} />
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => quickUpdate(p, { is_popular: !p.is_popular })}
                                    className={`btn-ghost h-11 w-11 justify-center p-0 ${p.is_popular ? 'text-amber-300' : 'text-white/40'}`}
                                    aria-label={p.is_popular ? 'Unmark popular' : 'Mark popular'}
                                    title="Popular"
                                  >
                                    <Star className={`h-4 w-4 ${p.is_popular ? 'fill-current' : ''}`} />
                                  </button>
                                  <Toggle checked={!!p.is_active} onChange={(v) => quickUpdate(p, { is_active: v }, v ? 'Package enabled' : 'Package hidden')} />
                                  <button type="button" onClick={() => openEdit(p)} className="btn-ghost h-11 w-11 justify-center p-0" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></button>
                                  <button type="button" onClick={() => setToDelete(p)} className="btn-ghost h-11 w-11 justify-center p-0 text-red-400" aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                                </div>
                              </div>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            )
          })}
        </motion.div>
      )}

      <Modal
        open={!!editing}
        onClose={close}
        title={editing === 'new' ? 'Add package' : 'Edit package'}
        size="lg"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary min-h-[44px]" onClick={close} disabled={saving}>Cancel</button>
            <button type="submit" form="pricing-form" className="btn-primary min-h-[44px]" disabled={saving}>
              {saving ? 'Saving...' : editing === 'new' ? 'Create package' : 'Save changes'}
            </button>
          </div>
        }
      >
        <form id="pricing-form" onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Input label="Group" value={form.group_name} onChange={set('group_name')} list="pricing-groups" placeholder="Select or type a new group" hint="e.g. YouTube Editing, Reels" />
              <datalist id="pricing-groups">
                {groupNames.map((g) => <option key={g} value={g} />)}
              </datalist>
            </div>
            <Select
              label="Linked service"
              value={form.service_id === null ? '' : String(form.service_id)}
              onChange={set('service_id')}
              options={[{ value: '', label: 'None' }, ...services.map((s) => ({ value: String(s.id), label: s.title }))]}
            />
          </div>
          <Input label="Package name *" value={form.name} onChange={set('name')} error={errors.name} placeholder="e.g. Standard" />
          <Textarea label="Description" value={form.description} onChange={set('description')} rows={2} />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="Price *" type="number" min="0" step="0.01" inputMode="decimal" value={form.price} onChange={set('price')} error={errors.price} />
            <Input label="Discount %" type="number" min="0" max="100" step="1" inputMode="numeric" value={form.discount_percent} onChange={set('discount_percent')} error={errors.discount_percent} />
            <Input label="Currency" value={form.currency} onChange={set('currency')} maxLength={3} />
          </div>
          <motion.div layout className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="text-sm text-white/60">Final price on website</span>
            <span className="flex items-baseline gap-2">
              {Number(form.discount_percent) > 0 && form.price !== '' && <s className="text-sm text-white/40">{formatPrice(form.price, form.currency || 'INR')}</s>}
              <motion.span key={fp} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="font-display text-xl font-semibold text-gradient">
                {form.is_starting_price && <span className="mr-1 text-xs text-white/50">from</span>}
                {formatPrice(fp, (form.currency || 'INR').toUpperCase())}
              </motion.span>
            </span>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Delivery time" value={form.delivery_time} onChange={set('delivery_time')} placeholder="3 days" />
            <Input label="Revisions" value={form.revisions} onChange={set('revisions')} placeholder="e.g. 2 or Unlimited" />
          </div>
          <ListEditor label="Features" value={form.features} onChange={(v) => setForm((f) => ({ ...f, features: v }))} placeholder="e.g. Up to 10 min video" addLabel="Add feature" />
          <Textarea label="Custom pricing note" value={form.note} onChange={set('note')} rows={2} hint="Optional — e.g. 'Final price depends on footage length'" />

          <div className="grid gap-3 sm:grid-cols-2">
            <Toggle checked={!!form.is_starting_price} onChange={(v) => setForm((f) => ({ ...f, is_starting_price: v }))} label="Starting price" description='Show as "from ..."' />
            <Toggle checked={!!form.is_popular} onChange={(v) => setForm((f) => ({ ...f, is_popular: v }))} label="Most popular" description="Highlight this package" />
            <Toggle checked={!!form.is_active} onChange={(v) => setForm((f) => ({ ...f, is_active: v }))} label="Active" description="Visible on the website" />
            <Input label="Sort order" type="number" value={form.sort_order} onChange={set('sort_order')} />
          </div>
        </form>
      </Modal>

      <Modal
        open={currencyOpen}
        onClose={() => !curSaving && setCurrencyOpen(false)}
        title="Change currency"
        size="md"
        footer={
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary min-h-[44px]" onClick={() => setCurrencyOpen(false)} disabled={curSaving}>Cancel</button>
            <button type="submit" form="currency-form" className="btn-primary min-h-[44px]" disabled={curSaving}>{curSaving ? 'Updating...' : 'Update currency'}</button>
          </div>
        }
      >
        <form id="currency-form" onSubmit={saveCurrency} className="space-y-4">
          <p className="text-sm text-white/60">Updates the currency for all packages, services and website settings. Amounts are not converted.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Currency code"
              value={cur.currency}
              maxLength={3}
              onChange={(e) => {
                const c = e.target.value.toUpperCase()
                setCur({ currency: c, currency_symbol: c.length === 3 ? currencySymbol(c).trim() : cur.currency_symbol })
              }}
              placeholder="INR"
            />
            <Input label="Symbol" value={cur.currency_symbol} onChange={(e) => setCur((s) => ({ ...s, currency_symbol: e.target.value }))} placeholder="₹" />
          </div>
          <div className="flex flex-wrap gap-2">
            {['INR', 'USD', 'EUR', 'GBP', 'AED', 'AUD'].map((c) => (
              <button key={c} type="button" onClick={() => setCur({ currency: c, currency_symbol: currencySymbol(c).trim() })} className={`chip min-h-[44px] px-4 ${cur.currency === c ? 'border-brand-500 bg-brand-500/20 text-white' : ''}`}>
                {currencySymbol(c).trim()} {c}
              </button>
            ))}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => !deleting && setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete package?"
        message={`"${toDelete?.name}" will be removed from the website.`}
        confirmText="Delete"
      />
    </div>
  )
}

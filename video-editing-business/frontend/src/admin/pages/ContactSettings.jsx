import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Save, RotateCcw, Loader2, Plus, Trash2, ChevronUp, ChevronDown, ExternalLink, MessageCircle, Phone, Link2 } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import { whatsappLink } from '../../services/format'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import EmptyState from '../components/EmptyState'
import { Input, Textarea, Select, Toggle } from '../components/FormField'

const KEYS = ['whatsapp_number', 'whatsapp_message', 'phone', 'email', 'address', 'working_hours', 'contact_heading', 'contact_subtitle']
const PLATFORMS = ['instagram', 'youtube', 'facebook', 'twitter', 'linkedin', 'whatsapp', 'website', 'other']
const PLATFORM_OPTIONS = PLATFORMS.map((p) => ({ value: p, label: p === 'twitter' ? 'Twitter / X' : p[0].toUpperCase() + p.slice(1) }))

const isValidUrl = (u) => {
  try {
    const x = new URL(u)
    return x.protocol === 'http:' || x.protocol === 'https:'
  } catch {
    return false
  }
}
const isEmail = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

const pick = (s = {}) => Object.fromEntries(KEYS.map((k) => [k, s[k] ?? '']))
const normLinks = (arr) => (Array.isArray(arr) ? arr : [])
  .slice()
  .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  .map((l, i) => ({ _k: `${l.id ?? 'n'}-${i}-${Math.random().toString(36).slice(2, 7)}`, platform: l.platform || 'other', label: l.label || '', url: l.url || '', is_active: l.is_active !== false }))
const strip = (links) => links.map(({ _k, ...rest }) => rest)

export default function ContactSettings() {
  const [orig, setOrig] = useState(null)
  const [form, setForm] = useState(null)
  const [origLinks, setOrigLinks] = useState([])
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [linkErrors, setLinkErrors] = useState({})

  useEffect(() => {
    let alive = true
    Promise.all([adminApi.getSettings(), adminApi.getSocialLinks()])
      .then(([s, l]) => {
        if (!alive) return
        const f = pick(s)
        const nl = normLinks(Array.isArray(l) ? l : l?.items)
        setOrig(f); setForm(f); setOrigLinks(nl); setLinks(nl)
      })
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [])

  const changedKeys = useMemo(() => (form && orig ? KEYS.filter((k) => form[k] !== orig[k]) : []), [form, orig])
  const linksDirty = useMemo(() => JSON.stringify(strip(links)) !== JSON.stringify(strip(origLinks)), [links, origLinks])
  const dirty = changedKeys.length > 0 || linksDirty

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const updateLink = (i, patch) => {
    setLinks((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
    if (patch.url !== undefined) setLinkErrors((er) => ({ ...er, [links[i]._k]: undefined }))
  }
  const moveLink = (i, d) => setLinks((ls) => {
    const j = i + d
    if (j < 0 || j >= ls.length) return ls
    const n = [...ls]
    ;[n[i], n[j]] = [n[j], n[i]]
    return n
  })

  const waDigits = (form?.whatsapp_number || '').replace(/\D/g, '')
  const waPreview = form ? whatsappLink(form.whatsapp_number, form.whatsapp_message) : null

  const save = async () => {
    if (form.whatsapp_number && (waDigits.length < 8 || waDigits.length > 15)) return toast.error('WhatsApp number should be 8–15 digits including country code')
    if (!isEmail(form.email.trim())) return toast.error('Please enter a valid email address')
    const errs = {}
    links.forEach((l) => { if (!isValidUrl(l.url.trim())) errs[l._k] = 'Enter a full URL starting with https://' })
    setLinkErrors(errs)
    if (Object.keys(errs).length) return toast.error('Some social links have invalid URLs')

    setSaving(true)
    try {
      if (changedKeys.length) {
        const partial = {}
        changedKeys.forEach((k) => { partial[k] = k === 'whatsapp_number' ? waDigits : form[k].trim() })
        const s = await adminApi.updateSettings(partial)
        const f = pick(s)
        setOrig(f); setForm(f)
      }
      if (linksDirty) {
        const payload = links.map((l, i) => ({ platform: l.platform, label: l.label.trim(), url: l.url.trim(), is_active: l.is_active, sort_order: i }))
        const res = await adminApi.saveSocialLinks(payload)
        const nl = normLinks(Array.isArray(res) ? res : payload)
        setOrigLinks(nl); setLinks(nl)
      }
      toast.success('Saved — changes are live on the website')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const reset = () => { setForm(orig); setLinks(origLinks); setLinkErrors({}) }
  const iconBtn = 'inline-flex items-center justify-center h-11 w-11 rounded-xl border border-white/10 bg-white/5 text-white/70 hover:text-white hover:bg-white/10 transition disabled:opacity-30 disabled:pointer-events-none'

  return (
    <div className="pb-28">
      <PageHeader title="Contact & Social" subtitle="How customers reach you, and where they can follow you" />

      {loading || !form ? (
        <div className="space-y-6">
          {[0, 1].map((i) => (
            <div key={i} className="glass rounded-2xl p-6 space-y-4 animate-pulse">
              <div className="h-5 w-40 bg-white/10 rounded" />
              <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((j) => <div key={j} className="h-11 bg-white/5 rounded-xl" />)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <Card title={<span className="inline-flex items-center gap-2"><MessageCircle className="h-4 w-4 text-emerald-400" />WhatsApp</span>}>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Input
                    label="WhatsApp number"
                    inputMode="numeric"
                    value={form.whatsapp_number}
                    onChange={set('whatsapp_number')}
                    placeholder="919876543210"
                    hint="Digits with country code, no + or spaces — e.g. 919876543210"
                  />
                  {waPreview && (
                    <a href={waPreview} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm text-emerald-300 hover:text-emerald-200 break-all">
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" /> wa.me/{waDigits} — test link
                    </a>
                  )}
                </div>
                <Textarea label="Prefilled message" rows={3} value={form.whatsapp_message} onChange={set('whatsapp_message')} placeholder="Hi SU.FRAMES! I'd like to get a video edited." />
              </div>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card title={<span className="inline-flex items-center gap-2"><Phone className="h-4 w-4 text-brand-400" />Contact details</span>}>
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" />
                <Input label="Email" type="email" value={form.email} onChange={set('email')} placeholder="hello@suframes.com" error={!isEmail(form.email.trim()) ? 'Invalid email' : undefined} />
                <Textarea label="Address" rows={2} value={form.address} onChange={set('address')} />
                <Input label="Working hours" value={form.working_hours} onChange={set('working_hours')} placeholder="Mon–Sat, 10am – 8pm IST" />
                <Input label="Contact section heading" value={form.contact_heading} onChange={set('contact_heading')} />
                <Input label="Contact section subtitle" value={form.contact_subtitle} onChange={set('contact_subtitle')} />
              </div>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card
              title={<span className="inline-flex items-center gap-2"><Link2 className="h-4 w-4 text-brand-400" />Social links</span>}
              actions={
                <button type="button" className="btn-secondary !px-4" onClick={() => setLinks((ls) => [...ls, { _k: `new-${Date.now()}`, platform: 'instagram', label: '', url: '', is_active: true }])}>
                  <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Add link</span>
                </button>
              }
            >
              {links.length === 0 ? (
                <EmptyState icon={Link2} title="No social links yet" message="Add your Instagram, YouTube and other profiles." />
              ) : (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {links.map((l, i) => (
                      <motion.div
                        key={l._k}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        className={`rounded-2xl border p-4 transition ${l.is_active ? 'border-white/10 bg-ink-900/60' : 'border-white/5 bg-ink-900/30 opacity-70'}`}
                      >
                        <div className="grid gap-3 md:grid-cols-[160px_1fr_2fr]">
                          <Select label="Platform" value={l.platform} onChange={(e) => updateLink(i, { platform: e.target.value })} options={PLATFORM_OPTIONS} />
                          <Input label="Label" value={l.label} onChange={(e) => updateLink(i, { label: e.target.value })} placeholder="@suframes" />
                          <Input label="URL" type="url" inputMode="url" value={l.url} onChange={(e) => updateLink(i, { url: e.target.value })} placeholder="https://instagram.com/suframes" error={linkErrors[l._k]} />
                        </div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <Toggle checked={l.is_active} onChange={(v) => updateLink(i, { is_active: v })} label="Visible on website" />
                          <div className="flex gap-2">
                            <button type="button" aria-label="Move up" className={iconBtn} disabled={i === 0} onClick={() => moveLink(i, -1)}><ChevronUp className="h-4 w-4" /></button>
                            <button type="button" aria-label="Move down" className={iconBtn} disabled={i === links.length - 1} onClick={() => moveLink(i, 1)}><ChevronDown className="h-4 w-4" /></button>
                            <button type="button" aria-label="Remove link" className={`${iconBtn} hover:!text-red-400`} onClick={() => setLinks((ls) => ls.filter((_, x) => x !== i))}><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </Card>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {dirty && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="fixed bottom-0 inset-x-0 z-40 p-3 sm:p-4 pointer-events-none"
          >
            <div className="pointer-events-auto mx-auto max-w-3xl glass-strong rounded-2xl shadow-2xl px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <p className="flex-1 text-sm text-white/80">
                <span className="inline-block h-2 w-2 rounded-full bg-amber-400 mr-2 animate-pulse" />
                You have unsaved changes
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={reset} disabled={saving} className="btn-ghost flex-1 sm:flex-none min-h-[44px]"><RotateCcw className="h-4 w-4" /> Discard</button>
                <button type="button" onClick={save} disabled={saving} className="btn-primary flex-1 sm:flex-none">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {saving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

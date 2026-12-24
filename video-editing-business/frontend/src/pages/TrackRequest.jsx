import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Search, Mail, Hash, Inbox, PhoneCall, FileText, Scissors, CheckCircle2, XCircle, Pencil, X, Save,
  Calendar, Clock, Link2, Download, ArrowLeft, Film, AlertCircle, RefreshCw, Wallet,
} from 'lucide-react'
import { trackApi } from '../services/publicApi'
import { getErrorMessage } from '../services/api'
import { formatDate, formatPrice, statusLabel, whatsappLink } from '../services/format'
import { useSite } from '../context/SiteContext'
import Spinner from '../components/ui/Spinner'
import useReducedEffects from '../hooks/useReducedEffects'

const STORE_KEY = 'vea_track'
const STEPS = [
  { key: 'new', label: 'Received', icon: Inbox, desc: 'We have your request' },
  { key: 'contacted', label: 'Contacted', icon: PhoneCall, desc: 'We reached out to you' },
  { key: 'quotation_sent', label: 'Quotation Sent', icon: FileText, desc: 'Quote shared with you' },
  { key: 'in_progress', label: 'In Progress', icon: Scissors, desc: 'Editing underway' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, desc: 'Your video is ready' },
]
const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+/i
const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {} } catch { return {} }
}

function friendly(err) {
  const s = err?.response?.status
  if (s === 404) return 'No request found for that code and email. Please double-check and try again.'
  if (s === 429) return 'Too many attempts. Please wait a minute and try again.'
  if (s === 409) return 'This request can no longer be edited.'
  return getErrorMessage(err)
}

function Timeline({ status, reduced }) {
  const cancelled = status === 'cancelled'
  const idx = Math.max(0, STEPS.findIndex((s) => s.key === status))
  const pct = cancelled ? 0 : (idx / (STEPS.length - 1)) * 100
  return (
    <div>
      {cancelled && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <div><div className="font-semibold">Request cancelled</div><div className="text-sm text-red-300/80">This request was cancelled. Contact us if you'd like to reopen it.</div></div>
        </div>
      )}
      {/* Vertical on mobile, horizontal on md+ */}
      <ol className={`relative grid gap-6 md:grid-cols-5 md:gap-2 ${cancelled ? 'opacity-50 grayscale' : ''}`} aria-label="Request progress">
        {/* track lines */}
        <div aria-hidden="true" className="absolute left-[21px] top-2 bottom-2 w-0.5 bg-white/10 md:left-[10%] md:right-[10%] md:top-[21px] md:bottom-auto md:h-0.5 md:w-auto" />
        <motion.div
          aria-hidden="true"
          className="absolute left-[21px] top-2 w-0.5 bg-gradient-to-b from-brand-500 to-accent-400 md:hidden"
          initial={{ height: 0 }}
          animate={{ height: `calc(${pct}% - ${pct ? 8 : 0}px)` }}
          transition={{ duration: reduced ? 0 : 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
        <div aria-hidden="true" className="absolute left-[10%] right-[10%] top-[21px] hidden h-0.5 md:block">
          <motion.div
            className="h-full bg-gradient-to-r from-brand-500 to-accent-400 shadow-[0_0_12px_rgba(212,165,60,0.8)]"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: reduced ? 0 : 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          />
        </div>
        {STEPS.map((s, i) => {
          const done = !cancelled && i < idx
          const current = !cancelled && i === idx
          const Icon = s.icon
          return (
            <motion.li
              key={s.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduced ? 0 : 0.15 + i * 0.12 }}
              className="relative flex items-center gap-4 md:flex-col md:text-center md:gap-3"
              aria-current={current ? 'step' : undefined}
            >
              <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center">
                {current && !reduced && (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-brand-500/50"
                    animate={{ scale: [1, 1.7], opacity: [0.6, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                  />
                )}
                <span className={`relative grid h-11 w-11 place-items-center rounded-full border transition ${
                  done || current ? 'border-transparent bg-brand-gradient text-ink-950 shadow-glow' : 'border-white/15 bg-ink-800 text-white/40'
                }`}>
                  {done ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : <Icon className="h-5 w-5" aria-hidden="true" />}
                </span>
              </span>
              <span>
                <span className={`block font-semibold ${current ? 'text-white' : done ? 'text-white/85' : 'text-white/45'}`}>{s.label}</span>
                <span className="block text-sm text-white/45">{current ? 'Current stage' : s.desc}</span>
              </span>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}

function Info({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-white/[0.03] border border-white/5 p-4">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden="true" />
      <div className="min-w-0">
        <div className="text-xs uppercase tracking-wider text-white/45">{label}</div>
        <div className="mt-1 break-words [overflow-wrap:anywhere] text-white/90">{children}</div>
      </div>
    </div>
  )
}

function EditForm({ data, email, onDone, onCancel }) {
  const [f, setF] = useState({
    requirements: data.requirements || '',
    reference_url: data.reference_url || '',
    expected_delivery: data.expected_delivery ? String(data.expected_delivery).slice(0, 10) : '',
    video_duration: data.video_duration || '',
    budget: data.budget != null ? String(Number(data.budget)) : '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => { setF((p) => ({ ...p, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: undefined })) }

  const submit = async (e) => {
    e.preventDefault()
    const er = {}
    if (f.requirements.trim().length < 10) er.requirements = 'Please describe your requirements (at least 10 characters).'
    if (f.reference_url.trim() && !URL_RE.test(f.reference_url.trim())) er.reference_url = 'Enter a valid URL starting with http:// or https://'
    const budget = f.budget.replace(/[,\s]/g, '')
    if (budget && (!/^\d+(\.\d{1,2})?$/.test(budget) || Number(budget) > 10000000)) er.budget = 'Enter an amount in numbers, e.g. 1500.'
    setErrors(er)
    if (Object.keys(er).length) return
    setSaving(true)
    try {
      const body = {
        tracking_code: data.tracking_code,
        email,
        requirements: f.requirements.trim(),
        reference_url: f.reference_url.trim(),
        video_duration: f.video_duration.trim(),
        budget: budget || null,
      }
      if (f.expected_delivery) body.expected_delivery = f.expected_delivery
      const res = await trackApi.update(body)
      toast.success('Request updated')
      onDone(res)
    } catch (err) {
      toast.error(friendly(err))
    } finally {
      setSaving(false)
    }
  }

  const ec = (k) => `input ${errors[k] ? '!border-red-500/70' : ''}`
  return (
    <motion.form
      onSubmit={submit}
      noValidate
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
    >
      <div className="mt-5 space-y-4 rounded-2xl border border-brand-500/25 bg-brand-500/5 p-4 sm:p-5">
        <div>
          <label htmlFor="e-req" className="label">Requirements</label>
          <textarea id="e-req" rows={5} maxLength={5000} className={`${ec('requirements')} resize-y`} value={f.requirements} onChange={set('requirements')} aria-invalid={!!errors.requirements} />
          {errors.requirements && <p className="mt-1.5 text-sm text-red-400" role="alert">{errors.requirements}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="e-dur" className="label">Video duration</label>
            <input id="e-dur" className="input" maxLength={100} value={f.video_duration} onChange={set('video_duration')} placeholder="e.g. 60 seconds" />
          </div>
          <div>
            <label htmlFor="e-del" className="label">Expected delivery</label>
            <input id="e-del" type="date" min={todayStr()} className="input [color-scheme:dark]" value={f.expected_delivery} onChange={set('expected_delivery')} />
          </div>
        </div>
        <div>
          <label htmlFor="e-budget" className="label">Your budget <span className="font-normal text-white/40">(optional)</span></label>
          <input
            id="e-budget" type="text" inputMode="decimal" maxLength={12} className={ec('budget')}
            value={f.budget}
            onChange={(e) => { const v = e.target.value.replace(/[^\d.,]/g, ''); setF((p) => ({ ...p, budget: v })); setErrors((er) => ({ ...er, budget: undefined })) }}
            placeholder="Amount you would like to pay, e.g. 1500" aria-invalid={!!errors.budget}
          />
          {errors.budget && <p className="mt-1.5 text-sm text-red-400" role="alert">{errors.budget}</p>}
        </div>
        <div>
          <label htmlFor="e-ref" className="label">Reference video URL</label>
          <input id="e-ref" type="url" inputMode="url" className={ec('reference_url')} value={f.reference_url} onChange={set('reference_url')} placeholder="https://..." aria-invalid={!!errors.reference_url} />
          {errors.reference_url && <p className="mt-1.5 text-sm text-red-400" role="alert">{errors.reference_url}</p>}
        </div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="btn-secondary"><X className="h-4 w-4" aria-hidden="true" /> Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Spinner size={18} /> : <Save className="h-4 w-4" aria-hidden="true" />} Save changes
          </button>
        </div>
      </div>
    </motion.form>
  )
}

function Result({ data, email, onUpdated, onRefresh, refreshing, onBack, reduced }) {
  const { settings } = useSite()
  const [editing, setEditing] = useState(false)
  const order = data.order
  const wa = whatsappLink(settings.whatsapp_number, `Hi, I'm checking on my request ${data.tracking_code}`)
  const cur = order?.currency || settings.currency || 'INR'

  return (
    <motion.div
      key="result"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ type: 'spring', stiffness: 180, damping: 22 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="btn-ghost min-h-[44px]"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Track another</button>
        <button type="button" onClick={onRefresh} disabled={refreshing} className="btn-ghost min-h-[44px]">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" /> Refresh
        </button>
      </div>

      <div className="glass rounded-3xl p-5 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-xs uppercase tracking-widest text-white/45">Request</div>
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-gradient break-all">{data.tracking_code}</div>
            <div className="mt-1 text-white/60">Hi {data.name || 'there'} — here's where things stand.</div>
          </div>
          <span className={`chip self-start py-1.5 text-sm ${data.status === 'cancelled' ? 'border-red-500/40 bg-red-500/10 text-red-300' : data.status === 'completed' ? 'border-green-500/40 bg-green-500/10 text-green-300' : 'border-brand-500/40 bg-brand-500/10 text-brand-300'}`}>
            {statusLabel(data.status)}
          </span>
        </div>
        <div className="mt-8"><Timeline status={data.status} reduced={reduced} /></div>
      </div>

      {order && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.3 }} className="relative overflow-hidden glass rounded-3xl p-5 sm:p-8">
          <div aria-hidden="true" className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-accent-500/15 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2"><Film className="h-6 w-6 text-brand-400" aria-hidden="true" /> Your order</h2>
              <span className="chip py-1.5 text-sm border-accent-500/40 bg-accent-500/10 text-accent-300">{statusLabel(order.status)}</span>
            </div>
            <div className="mt-5 grid gap-3 grid-cols-2 lg:grid-cols-4">
              {[
                ['Deadline', formatDate(order.deadline)],
                ['Total amount', order.agreed_amount != null ? formatPrice(order.agreed_amount, cur) : '—'],
                ['Advance paid', order.advance_paid != null ? formatPrice(order.advance_paid, cur) : '—'],
                ['Remaining', order.remaining_amount != null ? formatPrice(order.remaining_amount, cur) : '—'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white/[0.03] border border-white/5 p-4">
                  <div className="text-xs uppercase tracking-wider text-white/45">{k}</div>
                  <div className="mt-1 text-lg font-semibold break-words">{v}</div>
                </div>
              ))}
            </div>
            {order.delivery_link && (
              <motion.a
                href={order.delivery_link}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={reduced ? undefined : { scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn-primary mt-6 w-full sm:w-auto py-4 text-base"
              >
                <Download className="h-5 w-5" aria-hidden="true" /> Download / View Final Video
              </motion.a>
            )}
          </div>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduced ? 0 : 0.4 }} className="glass rounded-3xl p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl sm:text-2xl font-bold">Request details</h2>
          {data.can_edit && !editing && (
            <button type="button" onClick={() => setEditing(true)} className="btn-secondary"><Pencil className="h-4 w-4" aria-hidden="true" /> Edit request</button>
          )}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Info icon={Film} label="Service">{data.service_name || '—'}</Info>
          <Info icon={Clock} label="Video duration">{data.video_duration || '—'}</Info>
          <Info icon={Calendar} label="Expected delivery">{formatDate(data.expected_delivery)}</Info>
          <Info icon={Wallet} label="Your budget">{data.budget != null ? formatPrice(data.budget, settings.currency || 'INR') : 'Not given'}</Info>
          <Info icon={Calendar} label="Submitted">{formatDate(data.created_at)}</Info>
          <div className="sm:col-span-2">
            <Info icon={FileText} label="Requirements"><span className="whitespace-pre-line">{data.requirements || '—'}</span></Info>
          </div>
          {data.reference_url && (
            <div className="sm:col-span-2">
              <Info icon={Link2} label="Reference video">
                <a href={data.reference_url} target="_blank" rel="noopener noreferrer" className="text-brand-300 underline-offset-4 hover:underline break-all">{data.reference_url}</a>
              </Info>
            </div>
          )}
        </div>
        <AnimatePresence>
          {editing && (
            <EditForm
              data={data}
              email={email}
              onCancel={() => setEditing(false)}
              onDone={(res) => { setEditing(false); onUpdated(res) }}
            />
          )}
        </AnimatePresence>
        {!data.can_edit && data.status !== 'cancelled' && (
          <p className="mt-4 flex items-start gap-2 text-sm text-white/45"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> Your request is already being processed. To make changes, please contact us directly.</p>
        )}
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-4 min-h-[44px] text-green-300">Questions? Message us on WhatsApp</a>
        )}
      </motion.div>
    </motion.div>
  )
}

export default function TrackRequest() {
  const [params] = useSearchParams()
  const reduced = useReducedEffects()
  const stored = readStore()
  const urlCode = params.get('code') || ''
  const [code, setCode] = useState(urlCode || stored.code || '')
  const [email, setEmail] = useState(stored.email || '')
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [activeEmail, setActiveEmail] = useState('')

  useEffect(() => { if (urlCode) setCode(urlCode) }, [urlCode])

  const lookup = async (c, em, isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true)
    setError('')
    try {
      const res = await trackApi.find(c, em)
      setData(res)
      setActiveEmail(em)
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ code: c, email: em })) } catch { /* ignore */ }
    } catch (err) {
      const msg = friendly(err)
      if (isRefresh) toast.error(msg)
      else setError(msg)
    } finally {
      isRefresh ? setRefreshing(false) : setLoading(false)
    }
  }

  const onSubmit = (e) => {
    e.preventDefault()
    const c = code.trim().toUpperCase()
    const em = email.trim()
    if (!c) return setError('Please enter your tracking code.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setError('Please enter the email you used when submitting.')
    setCode(c)
    lookup(c, em)
  }

  return (
    <div className="relative overflow-hidden">
      <Helmet><title>Track Your Request | SU.FRAMES</title></Helmet>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-60" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-10 h-[400px] w-[min(95vw,800px)] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]" />
      <div className="container-x relative pt-28 sm:pt-32 pb-20 md:pb-28">
        <div className="mx-auto max-w-4xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
            <span className="chip mb-4 border-brand-500/30 bg-brand-500/10 text-brand-300 uppercase tracking-widest">Request tracking</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">Track your <span className="text-gradient">editing request</span></h1>
            <p className="mt-4 text-white/60 text-base sm:text-lg max-w-xl mx-auto">Enter the tracking code you received and your email to see live progress, order details and your final video.</p>
          </motion.div>

          <AnimatePresence mode="wait">
            {data ? (
              <Result
                key="r"
                data={data}
                email={activeEmail}
                reduced={reduced}
                refreshing={refreshing}
                onRefresh={() => lookup(data.tracking_code, activeEmail, true)}
                onUpdated={(res) => (res && res.tracking_code ? setData(res) : lookup(data.tracking_code, activeEmail, true))}
                onBack={() => setData(null)}
              />
            ) : (
              <motion.form
                key="f"
                onSubmit={onSubmit}
                noValidate
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
                className="relative mx-auto max-w-xl rounded-3xl glass p-5 sm:p-8 shadow-glow"
                aria-label="Track request form"
              >
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-brand-400 to-transparent" />
                <div className="space-y-5">
                  <div>
                    <label htmlFor="t-code" className="label">Tracking code</label>
                    <div className="relative">
                      <Hash className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" aria-hidden="true" />
                      <input id="t-code" className="input pl-11 font-mono uppercase tracking-wider" value={code} onChange={(e) => setCode(e.target.value)} placeholder="SUF-XXXXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="t-email" className="label">Email address</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" aria-hidden="true" />
                      <input id="t-email" type="email" inputMode="email" autoComplete="email" className="input pl-11" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                    </div>
                  </div>
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto', x: reduced ? 0 : [0, -6, 6, -3, 3, 0] }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {error}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <button type="submit" disabled={loading} className="btn-primary w-full py-4 text-base">
                    {loading ? <><Spinner size={18} /> Looking up...</> : <><Search className="h-5 w-5" aria-hidden="true" /> Track request</>}
                  </button>
                  <p className="text-center text-sm text-white/45">
                    Don't have a code? <Link to="/#contact" className="text-brand-300 hover:underline underline-offset-4">Submit a new request</Link>
                  </p>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

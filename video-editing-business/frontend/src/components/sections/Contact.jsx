import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Mail, Phone, MessageCircle, MapPin, Clock, Send, UploadCloud, X, FileText, Copy, Check, Search, Package, ArrowRight,
} from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import SectionHeading from '../ui/SectionHeading'
import Reveal, { staggerContainer, staggerItem } from '../ui/Reveal'
import Spinner from '../ui/Spinner'
import publicApi from '../../services/publicApi'
import { getErrorMessage } from '../../services/api'
import { formatPrice, whatsappLink } from '../../services/format'
import useReducedEffects from '../../hooks/useReducedEffects'

const MAX_FILES = 3
const MAX_SIZE = 4 * 1024 * 1024
const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp', 'pdf', 'txt', 'doc', 'docx']
const ACCEPT = '.jpg,.jpeg,.png,.webp,.pdf,.txt,.doc,.docx'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const WA_RE = /^[0-9+\-\s]{7,20}$/
const URL_RE = /^https?:\/\/[^\s]+\.[^\s]+/i

const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const EMPTY = { name: '', email: '', whatsapp: '', service_id: '', video_duration: '', requirements: '', reference_url: '', expected_delivery: '', budget: '', website: '' }

function validate(f) {
  const e = {}
  const name = f.name.trim()
  if (name.length < 2 || name.length > 120) e.name = 'Please enter your name (2–120 characters).'
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Please enter a valid email address.'
  if (!WA_RE.test(f.whatsapp.trim())) e.whatsapp = 'Enter a valid WhatsApp number (7–20 digits, + - and spaces allowed).'
  if (f.requirements.trim().length < 10) e.requirements = 'Please describe your requirements (at least 10 characters).'
  if (f.reference_url.trim() && !URL_RE.test(f.reference_url.trim())) e.reference_url = 'Please enter a valid URL starting with http:// or https://'
  if (f.expected_delivery && f.expected_delivery < todayStr()) e.expected_delivery = 'Delivery date cannot be in the past.'
  const budget = String(f.budget || '').replace(/[,\s]/g, '')
  if (budget && (!/^\d+(\.\d{1,2})?$/.test(budget) || Number(budget) > 10000000)) e.budget = 'Enter an amount in numbers, e.g. 1500.'
  return e
}

const fmtSize = (b) => (b < 1024 * 1024 ? `${Math.round(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`)

function Field({ id, label, error, required, children }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label} {required && <span className="text-brand-400" aria-hidden="true">*</span>}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            id={`${id}-error`}
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-1.5 text-sm text-red-400"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

function SuccessPanel({ code, email, settings, onReset }) {
  const reduced = useReducedEffects()
  const [copied, setCopied] = useState(false)
  const wa = whatsappLink(settings.whatsapp_number, `Hi, I just submitted request ${code}`)
  const particles = useMemo(
    () => Array.from({ length: 18 }, (_, i) => ({
      angle: (i / 18) * Math.PI * 2,
      dist: 70 + Math.random() * 60,
      color: ['#e4bf5f', '#f0d68a', '#f0abfc', '#ffffff'][i % 4],
      size: 4 + Math.random() * 5,
    })),
    [],
  )
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = code; document.body.appendChild(ta); ta.select()
      try { document.execCommand('copy') } catch { /* ignore */ }
      ta.remove()
    }
    setCopied(true)
    toast.success('Tracking code copied')
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="flex flex-col items-center text-center py-6 sm:py-10"
      role="status"
      aria-live="polite"
    >
      <div className="relative h-24 w-24">
        {!reduced && particles.map((p, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 rounded-full"
            style={{ width: p.size, height: p.size, background: p.color, marginLeft: -p.size / 2, marginTop: -p.size / 2 }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
            animate={{ x: Math.cos(p.angle) * p.dist, y: Math.sin(p.angle) * p.dist, opacity: 0, scale: 1 }}
            transition={{ duration: 1.1, delay: 0.35, ease: 'easeOut' }}
          />
        ))}
        <svg viewBox="0 0 96 96" className="h-24 w-24" aria-hidden="true">
          <defs>
            <linearGradient id="okgrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d4a53c" /><stop offset="100%" stopColor="#b8862a" />
            </linearGradient>
          </defs>
          <motion.circle
            cx="48" cy="48" r="42" fill="none" stroke="url(#okgrad)" strokeWidth="5" strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }}
          />
          <motion.path
            d="M30 49 L43 62 L67 36" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.5, ease: 'easeOut' }}
          />
        </svg>
      </div>
      <h3 className="mt-6 text-2xl sm:text-3xl font-bold">Request received!</h3>
      <p className="mt-2 max-w-md text-white/60">Thanks! We'll get back to you shortly. Save your tracking code to check progress anytime.</p>

      <div className="mt-6 w-full max-w-sm rounded-2xl border border-brand-500/30 bg-brand-500/10 p-4">
        <div className="text-xs uppercase tracking-widest text-white/50">Tracking code</div>
        <div className="mt-2 flex items-center justify-center gap-3">
          <span className="font-mono text-2xl sm:text-3xl font-bold tracking-wider text-gradient break-all">{code}</span>
          <button type="button" onClick={copy} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl glass hover:bg-white/10 transition" aria-label="Copy tracking code">
            {copied ? <Check className="h-5 w-5 text-green-400" /> : <Copy className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div className="mt-4 flex w-full max-w-sm items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left text-sm text-white/70">
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" aria-hidden="true" />
        <p className="min-w-0 [overflow-wrap:anywhere]">
          We've emailed a confirmation{email ? <> to <span className="font-semibold text-white">{email}</span></> : null}.
          {' '}Not in your inbox? Please check your <span className="font-semibold text-white">Spam</span> or <span className="font-semibold text-white">Promotions</span> folder and mark it as <span className="font-semibold text-white">"Not spam"</span>.
        </p>
      </div>

      <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link to={`/track?code=${encodeURIComponent(code)}`} className="btn-primary">
          <Search className="h-5 w-5" aria-hidden="true" /> Track your request
        </Link>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-secondary">
            <MessageCircle className="h-5 w-5 text-green-400" aria-hidden="true" /> Message on WhatsApp
          </a>
        )}
      </div>
      <button type="button" onClick={onReset} className="btn-ghost mt-4 min-h-[44px]">Submit another request</button>
    </motion.div>
  )
}

export default function Contact() {
  const { settings, services, pricing } = useSite()
  const [params] = useSearchParams()
  const reduced = useReducedEffects()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [files, setFiles] = useState([])
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [code, setCode] = useState(null)
  const [sentEmail, setSentEmail] = useState('')
  const fileInput = useRef(null)
  const formTop = useRef(null)

  const heading = settings.section_headings?.contact || {}
  const pkgId = params.get('package')
  const selectedPkg = useMemo(() => (pkgId ? (pricing || []).find((p) => String(p.id) === String(pkgId)) : null), [pkgId, pricing])
  const [pkgDismissed, setPkgDismissed] = useState(false)
  const activePkg = pkgDismissed ? null : selectedPkg

  useEffect(() => {
    const sid = params.get('service') || (selectedPkg?.service_id ? String(selectedPkg.service_id) : '')
    if (sid && (services || []).some((s) => String(s.id) === String(sid))) {
      setForm((f) => ({ ...f, service_id: String(sid) }))
    }
    setPkgDismissed(false)
  }, [params, services, selectedPkg])

  const set = (k) => (e) => {
    const v = e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const addFiles = (list) => {
    const incoming = Array.from(list || [])
    const next = [...files]
    for (const f of incoming) {
      const ext = (f.name.split('.').pop() || '').toLowerCase()
      if (!ALLOWED_EXT.includes(ext)) { toast.error(`${f.name}: unsupported file type`); continue }
      if (f.size > MAX_SIZE) { toast.error(`${f.name}: larger than 4 MB`); continue }
      if (next.length >= MAX_FILES) { toast.error(`Maximum ${MAX_FILES} files`); break }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue
      next.push(f)
    }
    setFiles(next)
    if (fileInput.current) fileInput.current.value = ''
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    const errs = validate(form)
    setErrors(errs)
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0]
      document.getElementById(`c-${first}`)?.focus()
      return
    }
    const service = (services || []).find((s) => String(s.id) === String(form.service_id))
    let serviceName = service?.title || ''
    if (activePkg) serviceName = serviceName ? `${serviceName} — Package: ${activePkg.name}` : `Package: ${activePkg.name}`

    const fd = new FormData()
    fd.append('name', form.name.trim())
    fd.append('email', form.email.trim())
    fd.append('whatsapp', form.whatsapp.trim())
    if (service) fd.append('service_id', String(service.id))
    if (serviceName) fd.append('service_name', serviceName.slice(0, 200))
    if (form.video_duration.trim()) fd.append('video_duration', form.video_duration.trim())
    fd.append('requirements', form.requirements.trim())
    if (form.reference_url.trim()) fd.append('reference_url', form.reference_url.trim())
    if (form.expected_delivery) fd.append('expected_delivery', form.expected_delivery)
    const budget = String(form.budget || '').replace(/[,\s]/g, '')
    if (budget) fd.append('budget', budget)
    fd.append('website', form.website)
    files.forEach((f) => fd.append('files', f))

    setLoading(true)
    setProgress(0)
    try {
      const res = await publicApi.submitEnquiry(fd, (ev) => {
        if (ev.total) setProgress(Math.round((ev.loaded / ev.total) * 100))
      })
      setSentEmail(form.email.trim())
      setCode(res?.tracking_code || '')
      toast.success(res?.message || 'Request submitted!')
      setForm(EMPTY)
      setFiles([])
      formTop.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const wa = whatsappLink(settings.whatsapp_number, settings.whatsapp_message || 'Hi! I would like to discuss a video editing project.')
  const cards = [
    settings.email && { icon: Mail, label: 'Email', value: settings.email, href: `mailto:${settings.email}` },
    settings.phone && { icon: Phone, label: 'Phone', value: settings.phone, href: `tel:${String(settings.phone).replace(/[^\d+]/g, '')}` },
    wa && { icon: MessageCircle, label: 'WhatsApp', value: settings.whatsapp_number ? `+${String(settings.whatsapp_number).replace(/\D/g, '')}` : 'Chat now', href: wa, external: true },
    settings.address && { icon: MapPin, label: 'Address', value: settings.address },
    settings.working_hours && { icon: Clock, label: 'Working hours', value: settings.working_hours },
  ].filter(Boolean)

  const err = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `c-${k}-error` } : {})
  const inputCls = (k) => `input ${errors[k] ? '!border-red-500/70 focus:!ring-red-500/30' : ''}`

  return (
    <section id="contact" className="relative section-y overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-brand-600/15 blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-accent-500/10 blur-[120px]" />
      <div className="container-x relative">
        <SectionHeading
          eyebrow="Contact"
          title={settings.contact_heading || heading.title || "Let's create something amazing"}
          subtitle={settings.contact_subtitle || heading.subtitle || 'Tell us about your project and get a free quote within hours.'}
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-5 lg:gap-10">
          {/* Left: contact info */}
          <div className="min-w-0 lg:col-span-2 space-y-4">
            <motion.div
              variants={staggerContainer(0.08)}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1"
            >
              {cards.map(({ icon: Icon, label, value, href, external }) => {
                const inner = (
                  <>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-gradient shadow-glow transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-5 w-5 text-white" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs uppercase tracking-wider text-white/45">{label}</span>
                      <span className="block break-words [overflow-wrap:anywhere] text-white/90 font-medium">{value}</span>
                    </span>
                  </>
                )
                const cls = 'group flex items-center gap-4 rounded-2xl glass p-4 min-h-[72px] transition hover:border-brand-500/40 hover:bg-white/[0.06]'
                return (
                  <motion.div key={label} variants={staggerItem} className="min-w-0">
                    {href ? (
                      <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inner}</a>
                    ) : (
                      <div className={cls}>{inner}</div>
                    )}
                  </motion.div>
                )
              })}
            </motion.div>
            {wa && (
              <Reveal delay={0.1}>
                <motion.a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={reduced ? undefined : { scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 min-h-[56px] text-lg font-semibold text-white shadow-[0_0_40px_-10px_rgba(34,197,94,0.7)]"
                >
                  {!reduced && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                      animate={{ x: ['-150%', '350%'] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1 }}
                    />
                  )}
                  <MessageCircle className="h-6 w-6" aria-hidden="true" /> Chat on WhatsApp
                </motion.a>
              </Reveal>
            )}
            <Reveal delay={0.15}>
              <Link to="/track" className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/15 p-4 min-h-[56px] text-white/70 hover:text-white hover:border-brand-500/40 transition">
                <span className="flex items-center gap-3"><Search className="h-5 w-5 text-brand-400" aria-hidden="true" /> Already submitted? Track your request</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>

          {/* Right: form */}
          <Reveal direction="right" className="min-w-0 lg:col-span-3">
            <div ref={formTop} className="relative scroll-mt-24 rounded-3xl glass p-5 sm:p-8">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-brand-400 to-transparent" />
              <AnimatePresence mode="wait">
                {code ? (
                  <SuccessPanel key="ok" code={code} email={sentEmail} settings={settings} onReset={() => setCode(null)} />
                ) : (
                  <motion.form
                    key="form"
                    onSubmit={onSubmit}
                    noValidate
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-5"
                    aria-label="Project enquiry form"
                  >
                    {/* honeypot */}
                    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
                      <label htmlFor="c-website">Website</label>
                      <input id="c-website" type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} />
                    </div>

                    {activePkg && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="chip border-brand-500/40 bg-brand-500/15 text-white py-1.5 text-sm">
                          <Package className="h-4 w-4" aria-hidden="true" /> Selected package: <strong className="font-semibold">{activePkg.name}</strong>
                          <button type="button" onClick={() => setPkgDismissed(true)} className="-mr-1 ml-1 grid h-7 w-7 place-items-center rounded-full hover:bg-white/10" aria-label="Remove selected package">
                            <X className="h-4 w-4" />
                          </button>
                        </span>
                      </div>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field id="c-name" label="Full name" required error={errors.name}>
                        <input id="c-name" name="name" className={inputCls('name')} value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} placeholder="Your name" {...err('name')} />
                      </Field>
                      <Field id="c-email" label="Email" required error={errors.email}>
                        <input id="c-email" name="email" type="email" inputMode="email" className={inputCls('email')} value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" {...err('email')} />
                      </Field>
                      <Field id="c-whatsapp" label="WhatsApp number" required error={errors.whatsapp}>
                        <input id="c-whatsapp" name="whatsapp" type="tel" inputMode="tel" className={inputCls('whatsapp')} value={form.whatsapp} onChange={set('whatsapp')} autoComplete="tel" maxLength={20} placeholder="+91 98765 43210" {...err('whatsapp')} />
                      </Field>
                      <Field id="c-service_id" label="Service">
                        <select id="c-service_id" name="service_id" className="input appearance-none bg-[length:16px] bg-no-repeat bg-[right_1rem_center] pr-10" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23ffffff80' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} value={form.service_id} onChange={set('service_id')}>
                          <option value="">Select a service</option>
                          {(services || []).map((s) => <option key={s.id} value={String(s.id)}>{s.title}</option>)}
                        </select>
                      </Field>
                      <Field id="c-video_duration" label="Video duration">
                        <input id="c-video_duration" name="video_duration" className="input" value={form.video_duration} onChange={set('video_duration')} maxLength={100} placeholder="e.g. 10 min raw → 60s reel" />
                      </Field>
                      <Field id="c-expected_delivery" label="Expected delivery" error={errors.expected_delivery}>
                        <input id="c-expected_delivery" name="expected_delivery" type="date" min={todayStr()} className={`${inputCls('expected_delivery')} [color-scheme:dark]`} value={form.expected_delivery} onChange={set('expected_delivery')} {...err('expected_delivery')} />
                      </Field>
                    </div>

                    <Field id="c-budget" label={<>Your budget <span className="font-normal text-white/40">(optional)</span></>} error={errors.budget}>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50" aria-hidden="true">{settings.currency_symbol || '₹'}</span>
                        <input
                          id="c-budget" name="budget" type="text" inputMode="decimal" autoComplete="off" maxLength={12}
                          className={`${inputCls('budget')} pl-9`}
                          value={form.budget}
                          onChange={(e) => { const v = e.target.value.replace(/[^\d.,]/g, ''); setForm((f) => ({ ...f, budget: v })); if (errors.budget) setErrors((x) => ({ ...x, budget: undefined })) }}
                          placeholder={activePkg ? 'Enter the amount you would like to pay' : 'e.g. 1500'}
                          aria-describedby="c-budget-hint"
                          {...err('budget')}
                        />
                      </div>
                      <p id="c-budget-hint" className="mt-1.5 text-xs text-white/45">
                        {activePkg
                          ? <>Package price is <span className="text-white/70">{formatPrice(activePkg.final_price ?? activePkg.price, activePkg.currency || settings.currency || 'INR')}</span>. Not comfortable with it? Tell us what you would like to pay and we will try to work with it.</>
                          : 'Not sure about our prices? Tell us what you would like to pay and we will try to work with it.'}
                      </p>
                    </Field>

                    <Field id="c-requirements" label="Project requirements" required error={errors.requirements}>
                      <textarea
                        id="c-requirements" name="requirements" rows={5} maxLength={5000}
                        className={`${inputCls('requirements')} resize-y min-h-[120px]`}
                        value={form.requirements} onChange={set('requirements')}
                        placeholder={activePkg ? `Selected package: ${activePkg.name}. Tell us about your footage, style, music, captions...` : 'Tell us about your footage, style, music, captions, platform...'}
                        {...err('requirements')}
                      />
                    </Field>

                    <Field id="c-reference_url" label="Reference video URL" error={errors.reference_url}>
                      <input id="c-reference_url" name="reference_url" type="url" inputMode="url" className={inputCls('reference_url')} value={form.reference_url} onChange={set('reference_url')} placeholder="https://youtube.com/..." {...err('reference_url')} />
                    </Field>

                    <div>
                      <span className="label" id="c-files-label">Reference files <span className="text-white/40 font-normal">(optional, up to 3 × 4 MB)</span></span>
                      <div
                        role="button"
                        tabIndex={0}
                        aria-labelledby="c-files-label"
                        aria-describedby="c-files-hint"
                        onClick={() => fileInput.current?.click()}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.current?.click() } }}
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
                        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 min-h-[120px] text-center transition ${dragOver ? 'border-brand-400 bg-brand-500/10' : 'border-white/15 hover:border-brand-500/50 hover:bg-white/[0.03]'}`}
                      >
                        <motion.span animate={dragOver && !reduced ? { y: -4, scale: 1.1 } : { y: 0, scale: 1 }}>
                          <UploadCloud className="h-8 w-8 text-brand-400" aria-hidden="true" />
                        </motion.span>
                        <span className="text-white/80"><span className="text-brand-300 font-medium">Click to upload</span> or drag & drop</span>
                        <span id="c-files-hint" className="text-xs text-white/40">JPG, PNG, WEBP, PDF, TXT, DOC, DOCX</span>
                      </div>
                      <input ref={fileInput} type="file" multiple accept={ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => addFiles(e.target.files)} />
                      <AnimatePresence initial={false}>
                        {files.map((f, i) => (
                          <motion.div
                            key={`${f.name}-${f.size}`}
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                              <FileText className="h-5 w-5 shrink-0 text-brand-300" aria-hidden="true" />
                              <span className="min-w-0 flex-1 truncate text-sm text-white/80">{f.name}</span>
                              <span className="shrink-0 text-xs text-white/40">{fmtSize(f.size)}</span>
                              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg hover:bg-white/10" aria-label={`Remove ${f.name}`}>
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>

                    <div className="pt-1">
                      <button type="submit" disabled={loading} className="btn-primary relative w-full overflow-hidden py-4 text-base">
                        {loading && files.length > 0 && (
                          <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-white/15 transition-[width] duration-200" style={{ width: `${progress}%` }} />
                        )}
                        <span className="relative flex items-center gap-2">
                          {loading ? (
                            <><Spinner size={18} /> {files.length > 0 && progress < 100 ? `Uploading ${progress}%` : 'Sending...'}</>
                          ) : (
                            <><Send className="h-5 w-5" aria-hidden="true" /> Send request</>
                          )}
                        </span>
                      </button>
                      <p className="mt-3 text-center text-xs text-white/40">No account needed. You'll get a tracking code to follow your request.</p>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

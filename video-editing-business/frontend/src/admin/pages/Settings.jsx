import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Save, RotateCcw, Loader2, Image as ImageIcon, Video, Globe, Search, Coins, FileText, Building2 } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import MediaUpload from '../components/MediaUpload'
import { Input, Textarea, Select, Label } from '../components/FormField'

const KEYS = [
  'business_name', 'tagline', 'logo_url', 'favicon_url', 'hero_background_url', 'seo_title', 'seo_description',
  'og_image_url', 'currency', 'currency_symbol', 'pricing_note', 'privacy_policy', 'terms_conditions',
]

const CURRENCIES = [
  { value: 'INR', label: 'INR — Indian Rupee (₹)', symbol: '₹' },
  { value: 'USD', label: 'USD — US Dollar ($)', symbol: '$' },
  { value: 'EUR', label: 'EUR — Euro (€)', symbol: '€' },
  { value: 'GBP', label: 'GBP — British Pound (£)', symbol: '£' },
  { value: 'AED', label: 'AED — UAE Dirham', symbol: 'AED ' },
  { value: '__custom', label: 'Custom…', symbol: '' },
]

const isVideoUrl = (url = '') => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) || /\/video\/upload\//.test(url)

function pickForm(s = {}) {
  const f = {}
  KEYS.forEach((k) => { f[k] = s[k] ?? '' })
  if (!f.currency) f.currency = 'INR'
  if (!f.currency_symbol) f.currency_symbol = '₹'
  return f
}

function Counter({ value = '', max }) {
  const n = value.length
  return (
    <span className={`text-xs tabular-nums ${n > max ? 'text-amber-400' : 'text-white/40'}`}>
      {n}/{max}
    </span>
  )
}

function Skeleton() {
  return (
    <div className="space-y-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass rounded-2xl p-6 space-y-4 animate-pulse">
          <div className="h-5 w-40 bg-white/10 rounded" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-11 bg-white/5 rounded-xl" />
            <div className="h-11 bg-white/5 rounded-xl" />
          </div>
          <div className="h-24 bg-white/5 rounded-xl" />
        </div>
      ))}
    </div>
  )
}

export default function Settings() {
  const [original, setOriginal] = useState(null)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [heroKind, setHeroKind] = useState('image')
  const [customCurrency, setCustomCurrency] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const s = await adminApi.getSettings()
      const f = pickForm(s)
      setOriginal(f)
      setForm(f)
      setHeroKind(isVideoUrl(f.hero_background_url) ? 'video' : 'image')
      setCustomCurrency(!CURRENCIES.some((c) => c.value === f.currency && c.value !== '__custom'))
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const changed = useMemo(() => {
    if (!form || !original) return []
    return KEYS.filter((k) => form[k] !== original[k])
  }, [form, original])
  const dirty = changed.length > 0

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const setMedia = (k) => (r) => setForm((f) => ({ ...f, [k]: r?.url || '' }))

  const onCurrencySelect = (e) => {
    const v = e.target.value
    if (v === '__custom') {
      setCustomCurrency(true)
      return
    }
    setCustomCurrency(false)
    const c = CURRENCIES.find((x) => x.value === v)
    setForm((f) => ({ ...f, currency: v, currency_symbol: c?.symbol ?? f.currency_symbol }))
  }

  const save = async () => {
    if (!dirty) return
    if (!form.business_name.trim()) return toast.error('Business name is required')
    const cur = form.currency.trim().toUpperCase()
    if (!/^[A-Z]{3}$/.test(cur)) return toast.error('Currency must be a 3-letter code, e.g. INR')
    setSaving(true)
    try {
      const currencyChanged = changed.includes('currency') || changed.includes('currency_symbol')
      const partial = {}
      changed.filter((k) => k !== 'currency' && k !== 'currency_symbol').forEach((k) => { partial[k] = form[k] })
      if (currencyChanged) await adminApi.pricing.setCurrency(cur, form.currency_symbol)
      let next = { ...form, currency: cur }
      if (Object.keys(partial).length) {
        const s = await adminApi.updateSettings(partial)
        next = { ...pickForm(s), currency: currencyChanged ? cur : s.currency || cur, currency_symbol: currencyChanged ? form.currency_symbol : s.currency_symbol || form.currency_symbol }
      }
      setOriginal(next)
      setForm(next)
      toast.success('Saved — changes are live on the website')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const fade = (i) => ({ initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.35 } })

  return (
    <div className="pb-28">
      <PageHeader title="Website Settings" subtitle="Branding, SEO, currency and legal pages" />
      {loading || !form ? (
        <Skeleton />
      ) : (
        <div className="space-y-6">
          <motion.div {...fade(0)}>
            <Card title={<span className="inline-flex items-center gap-2"><Building2 className="h-4 w-4 text-brand-400" />Branding</span>}>
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Business name" value={form.business_name} onChange={set('business_name')} required placeholder="SU.FRAMES" />
                <Input label="Tagline" value={form.tagline} onChange={set('tagline')} placeholder="Cinematic edits that convert" />
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <MediaUpload kind="image" label="Logo" folder="branding" aspect="square" value={form.logo_url} onChange={setMedia('logo_url')} hint="PNG/WebP with transparent background works best" />
                <MediaUpload kind="image" label="Favicon" folder="branding" aspect="square" value={form.favicon_url} onChange={setMedia('favicon_url')} hint="Square image, 64×64 or larger" />
              </div>
            </Card>
          </motion.div>

          <motion.div {...fade(1)}>
            <Card
              title={<span className="inline-flex items-center gap-2"><ImageIcon className="h-4 w-4 text-brand-400" />Hero background</span>}
              actions={
                <div className="inline-flex rounded-xl bg-ink-900/80 border border-white/10 p-1">
                  {[{ k: 'image', I: ImageIcon }, { k: 'video', I: Video }].map(({ k, I }) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setHeroKind(k)}
                      className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 min-h-[36px] text-sm capitalize transition ${heroKind === k ? 'text-white' : 'text-white/55 hover:text-white'}`}
                    >
                      {heroKind === k && <motion.span layoutId="heroKind" className="absolute inset-0 rounded-lg bg-brand-500/30 border border-brand-500/40" />}
                      <I className="relative h-4 w-4" />
                      <span className="relative">{k}</span>
                    </button>
                  ))}
                </div>
              }
            >
              <MediaUpload
                key={heroKind}
                kind={heroKind}
                folder="branding"
                aspect="video"
                value={form.hero_background_url && isVideoUrl(form.hero_background_url) === (heroKind === 'video') ? form.hero_background_url : ''}
                onChange={setMedia('hero_background_url')}
                hint={heroKind === 'video' ? 'Short, muted loop (MP4/WebM, under 15 MB recommended)' : 'Wide image, at least 1920×1080'}
              />
              {form.hero_background_url && isVideoUrl(form.hero_background_url) !== (heroKind === 'video') && (
                <p className="mt-2 text-xs text-white/50">A {heroKind === 'video' ? 'image' : 'video'} is currently set. Uploading here will replace it.</p>
              )}
            </Card>
          </motion.div>

          <motion.div {...fade(2)}>
            <Card title={<span className="inline-flex items-center gap-2"><Search className="h-4 w-4 text-brand-400" />SEO</span>}>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between"><Label>SEO title</Label><Counter value={form.seo_title} max={60} /></div>
                  <Input value={form.seo_title} onChange={set('seo_title')} placeholder="SU.FRAMES — Professional Video Editing" />
                </div>
                <div>
                  <div className="flex items-center justify-between"><Label>SEO description</Label><Counter value={form.seo_description} max={160} /></div>
                  <Textarea rows={3} value={form.seo_description} onChange={set('seo_description')} placeholder="Short description shown in search results" />
                </div>
                <div className="rounded-xl border border-white/10 bg-ink-900/60 p-4">
                  <p className="text-xs text-white/40 mb-1 inline-flex items-center gap-1"><Globe className="h-3 w-3" />Search preview</p>
                  <p className="text-[#8ab4f8] text-base truncate">{form.seo_title || form.business_name || 'Your site title'}</p>
                  <p className="text-sm text-white/60 line-clamp-2">{form.seo_description || 'Your description will appear here.'}</p>
                </div>
                <MediaUpload kind="image" label="Social share image (OG)" folder="branding" aspect="video" value={form.og_image_url} onChange={setMedia('og_image_url')} hint="1200×630 recommended" />
              </div>
            </Card>
          </motion.div>

          <motion.div {...fade(3)}>
            <Card title={<span className="inline-flex items-center gap-2"><Coins className="h-4 w-4 text-brand-400" />Currency & pricing</span>}>
              <div className="grid gap-4 md:grid-cols-3">
                <Select
                  label="Currency"
                  value={customCurrency ? '__custom' : form.currency}
                  onChange={onCurrencySelect}
                  options={CURRENCIES.map(({ value, label }) => ({ value, label }))}
                />
                <Input
                  label="Currency code"
                  value={form.currency}
                  maxLength={3}
                  disabled={!customCurrency}
                  onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
                  placeholder="INR"
                />
                <Input label="Symbol" value={form.currency_symbol} onChange={set('currency_symbol')} placeholder="₹" maxLength={6} />
              </div>
              {(changed.includes('currency') || changed.includes('currency_symbol')) && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-xs text-amber-300/90">
                  Saving will update the currency on all services and pricing packages.
                </motion.p>
              )}
              <div className="mt-4">
                <Textarea label="Pricing note" rows={2} value={form.pricing_note} onChange={set('pricing_note')} placeholder="Prices are starting rates. Final quote depends on footage length and complexity." />
              </div>
            </Card>
          </motion.div>

          <motion.div {...fade(4)}>
            <Card title={<span className="inline-flex items-center gap-2"><FileText className="h-4 w-4 text-brand-400" />Legal pages</span>}>
              <p className="text-xs text-white/50 mb-4">Plain text. Start a line with <code className="text-brand-300">## </code> to create a heading.</p>
              <div className="space-y-4">
                <Textarea label="Privacy policy" rows={12} value={form.privacy_policy} onChange={set('privacy_policy')} />
                <Textarea label="Terms & conditions" rows={12} value={form.terms_conditions} onChange={set('terms_conditions')} />
              </div>
            </Card>
          </motion.div>
        </div>
      )}

      <SaveBar show={dirty} saving={saving} count={changed.length} onSave={save} onReset={() => setForm(original)} />
    </div>
  )
}

function SaveBar({ show, saving, count, onSave, onReset }) {
  return (
    <AnimatePresence>
      {show && (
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
              {count} unsaved change{count === 1 ? '' : 's'}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={onReset} disabled={saving} className="btn-ghost flex-1 sm:flex-none min-h-[44px]">
                <RotateCcw className="h-4 w-4" /> Discard
              </button>
              <button type="button" onClick={onSave} disabled={saving} className="btn-primary flex-1 sm:flex-none">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

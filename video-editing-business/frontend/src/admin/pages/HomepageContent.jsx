import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Save, RotateCcw, Loader2, Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react'
import adminApi from '../../services/adminApi'
import { getErrorMessage } from '../../services/api'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import MediaUpload from '../components/MediaUpload'
import ListEditor from '../components/ListEditor'
import { Input, Textarea } from '../components/FormField'
import DynamicIcon from '../../components/ui/DynamicIcon'

const SECTIONS = ['services', 'portfolio', 'pricing', 'how_it_works', 'why_choose_us', 'testimonials', 'about', 'contact']
const SECTION_LABELS = {
  services: 'Services', portfolio: 'Portfolio', pricing: 'Pricing', how_it_works: 'How It Works',
  why_choose_us: 'Why Choose Us', testimonials: 'Testimonials', about: 'About', contact: 'Contact',
}
const ICONS = ['Award', 'Zap', 'Palette', 'RefreshCw', 'Headphones', 'Gem', 'Wand2', 'UploadCloud', 'MousePointerClick', 'Download', 'Film', 'Clapperboard', 'Sparkles', 'Heart', 'Star', 'Clock', 'Shield']

const STRING_KEYS = ['hero_badge', 'hero_heading', 'hero_subtitle', 'hero_primary_cta', 'hero_secondary_cta', 'about_heading', 'about_content', 'about_image_url', 'footer_description', 'footer_text']
const KEYS = [...STRING_KEYS, 'section_headings', 'how_it_works', 'why_choose_us', 'stats', 'about_points']

const TABS = [
  { id: 'hero', label: 'Hero' },
  { id: 'headings', label: 'Section Headings' },
  { id: 'how', label: 'How It Works' },
  { id: 'why', label: 'Why Choose Us' },
  { id: 'stats', label: 'Stats' },
  { id: 'about', label: 'About' },
  { id: 'footer', label: 'Footer' },
]

function normalize(s = {}) {
  const f = {}
  STRING_KEYS.forEach((k) => { f[k] = typeof s[k] === 'string' ? s[k] : '' })
  const sh = s.section_headings && typeof s.section_headings === 'object' ? s.section_headings : {}
  f.section_headings = {}
  SECTIONS.forEach((k) => { f.section_headings[k] = { title: sh[k]?.title || '', subtitle: sh[k]?.subtitle || '' } })
  const items = (arr) => (Array.isArray(arr) ? arr : []).map((i) => ({ title: i?.title || '', description: i?.description || '', icon: i?.icon || '' }))
  f.how_it_works = items(s.how_it_works)
  f.why_choose_us = items(s.why_choose_us)
  f.stats = (Array.isArray(s.stats) ? s.stats : []).map((i) => ({ label: i?.label || '', value: Number(i?.value) || 0, suffix: i?.suffix || '' }))
  f.about_points = Array.isArray(s.about_points) ? s.about_points.filter((x) => typeof x === 'string') : []
  return f
}

const move = (arr, i, d) => {
  const j = i + d
  if (j < 0 || j >= arr.length) return arr
  const next = [...arr]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

function RowControls({ index, length, onMove, onRemove }) {
  const btn = 'inline-flex items-center justify-center h-11 w-11 rounded-xl border border-white/10 bg-white/5 text-white/70 hover:text-white hover:bg-white/10 transition disabled:opacity-30 disabled:pointer-events-none'
  return (
    <div className="flex gap-2">
      <button type="button" aria-label="Move up" className={btn} disabled={index === 0} onClick={() => onMove(index, -1)}><ChevronUp className="h-4 w-4" /></button>
      <button type="button" aria-label="Move down" className={btn} disabled={index === length - 1} onClick={() => onMove(index, 1)}><ChevronDown className="h-4 w-4" /></button>
      <button type="button" aria-label="Remove" className={`${btn} hover:!text-red-400 hover:!border-red-500/40`} onClick={() => onRemove(index)}><Trash2 className="h-4 w-4" /></button>
    </div>
  )
}

/** Editor for [{title, description, icon}] arrays. */
function ItemsEditor({ value, onChange, addLabel = 'Add item' }) {
  const update = (i, patch) => onChange(value.map((it, idx) => (idx === i ? { ...it, ...patch } : it)))
  return (
    <div className="space-y-4">
      <AnimatePresence initial={false}>
        {value.map((item, i) => (
          <motion.div
            key={i}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            className="rounded-2xl border border-white/10 bg-ink-900/60 p-4"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="grid place-items-center h-11 w-11 shrink-0 rounded-xl bg-brand-500/15 border border-brand-500/30 text-brand-300">
                  <DynamicIcon name={item.icon} className="h-5 w-5" />
                </span>
                <span className="text-sm text-white/60 truncate">#{i + 1} {item.title}</span>
              </div>
              <RowControls index={i} length={value.length} onMove={(idx, d) => onChange(move(value, idx, d))} onRemove={(idx) => onChange(value.filter((_, x) => x !== idx))} />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Input label="Title" value={item.title} onChange={(e) => update(i, { title: e.target.value })} />
              <Input label="Icon (lucide name)" value={item.icon} onChange={(e) => update(i, { icon: e.target.value })} placeholder="Sparkles" hint="Any lucide.dev icon name" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {ICONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={`Use icon ${name}`}
                  onClick={() => update(i, { icon: name })}
                  className={`grid place-items-center h-10 w-10 rounded-lg border transition ${item.icon === name ? 'border-brand-500 bg-brand-500/20 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:text-white hover:border-white/25'}`}
                >
                  <DynamicIcon name={name} className="h-4 w-4" />
                </button>
              ))}
            </div>
            <div className="mt-4">
              <Textarea label="Description" rows={2} value={item.description} onChange={(e) => update(i, { description: e.target.value })} />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => onChange([...value, { title: '', description: '', icon: 'Sparkles' }])}>
        <Plus className="h-4 w-4" /> {addLabel}
      </button>
    </div>
  )
}

function StatsEditor({ value, onChange }) {
  const update = (i, patch) => onChange(value.map((it, idx) => (idx === i ? { ...it, ...patch } : it)))
  return (
    <div className="space-y-4">
      <AnimatePresence initial={false}>
        {value.map((s, i) => (
          <motion.div key={i} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl border border-white/10 bg-ink-900/60 p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="font-display text-2xl text-gradient tabular-nums">{Number(s.value || 0).toLocaleString()}{s.suffix}</span>
              <RowControls index={i} length={value.length} onMove={(idx, d) => onChange(move(value, idx, d))} onRemove={(idx) => onChange(value.filter((_, x) => x !== idx))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
              <Input label="Label" value={s.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Videos Edited" />
              <Input label="Value" type="number" inputMode="numeric" min="0" value={s.value} onChange={(e) => update(i, { value: e.target.value === '' ? 0 : Number(e.target.value) })} />
              <Input label="Suffix" value={s.suffix} onChange={(e) => update(i, { suffix: e.target.value })} placeholder="+" maxLength={6} />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => onChange([...value, { label: '', value: 0, suffix: '+' }])}>
        <Plus className="h-4 w-4" /> Add stat
      </button>
    </div>
  )
}

export default function HomepageContent() {
  const [original, setOriginal] = useState(null)
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState('hero')

  useEffect(() => {
    let alive = true
    adminApi.getSettings()
      .then((s) => { if (alive) { const f = normalize(s); setOriginal(f); setForm(f) } })
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [])

  const changed = useMemo(() => {
    if (!form || !original) return []
    return KEYS.filter((k) => JSON.stringify(form[k]) !== JSON.stringify(original[k]))
  }, [form, original])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))
  const setVal = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))
  const setHeading = (sec, field) => (e) => setForm((f) => ({
    ...f, section_headings: { ...f.section_headings, [sec]: { ...f.section_headings[sec], [field]: e.target.value } },
  }))

  const save = async () => {
    if (!changed.length) return
    setSaving(true)
    try {
      const partial = {}
      changed.forEach((k) => {
        let v = form[k]
        if (k === 'stats') v = v.map((s) => ({ ...s, value: Number(s.value) || 0 }))
        if (k === 'about_points') v = v.map((x) => x.trim()).filter(Boolean)
        partial[k] = v
      })
      const s = await adminApi.updateSettings(partial)
      const f = normalize(s)
      setOriginal(f)
      setForm(f)
      toast.success('Saved — changes are live on the website')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const tabDirty = (id) => {
    const map = {
      hero: ['hero_badge', 'hero_heading', 'hero_subtitle', 'hero_primary_cta', 'hero_secondary_cta'],
      headings: ['section_headings'], how: ['how_it_works'], why: ['why_choose_us'], stats: ['stats'],
      about: ['about_heading', 'about_content', 'about_image_url', 'about_points'], footer: ['footer_description', 'footer_text'],
    }
    return map[id].some((k) => changed.includes(k))
  }

  return (
    <div className="pb-28">
      <PageHeader title="Homepage Content" subtitle="Edit the text, sections and highlights on your homepage" />

      <div className="sticky top-0 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-ink-950/80 backdrop-blur-xl mb-6">
        <div className="flex gap-1 overflow-x-auto no-scrollbar rounded-2xl glass p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative shrink-0 rounded-xl px-4 min-h-[44px] text-sm font-medium transition ${tab === t.id ? 'text-white' : 'text-white/55 hover:text-white'}`}
            >
              {tab === t.id && <motion.span layoutId="homeTab" className="absolute inset-0 rounded-xl bg-brand-500/25 border border-brand-500/40" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative inline-flex items-center gap-1.5">
                {t.label}
                {form && tabDirty(t.id) && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
              </span>
            </button>
          ))}
        </div>
      </div>

      {loading || !form ? (
        <div className="glass rounded-2xl p-6 space-y-4 animate-pulse">
          <div className="h-5 w-40 bg-white/10 rounded" />
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-11 bg-white/5 rounded-xl" />)}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
            {tab === 'hero' && (
              <Card title="Hero section">
                <div className="space-y-4">
                  <Input label="Badge" value={form.hero_badge} onChange={set('hero_badge')} placeholder="Trusted by 200+ creators" />
                  <Textarea label="Heading" rows={2} value={form.hero_heading} onChange={set('hero_heading')} placeholder="Edits that make people stop scrolling" />
                  <Textarea label="Subtitle" rows={3} value={form.hero_subtitle} onChange={set('hero_subtitle')} />
                  <div className="grid gap-4 md:grid-cols-2">
                    <Input label="Primary button text" value={form.hero_primary_cta} onChange={set('hero_primary_cta')} placeholder="Get a Quote" />
                    <Input label="Secondary button text" value={form.hero_secondary_cta} onChange={set('hero_secondary_cta')} placeholder="View Portfolio" />
                  </div>
                </div>
              </Card>
            )}

            {tab === 'headings' && (
              <div className="grid gap-4 lg:grid-cols-2">
                {SECTIONS.map((sec, i) => (
                  <motion.div key={sec} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                    <Card title={SECTION_LABELS[sec]}>
                      <div className="space-y-3">
                        <Input label="Title" value={form.section_headings[sec].title} onChange={setHeading(sec, 'title')} />
                        <Textarea label="Subtitle" rows={2} value={form.section_headings[sec].subtitle} onChange={setHeading(sec, 'subtitle')} />
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}

            {tab === 'how' && (
              <Card title="How It Works steps">
                <ItemsEditor value={form.how_it_works} onChange={setVal('how_it_works')} addLabel="Add step" />
              </Card>
            )}

            {tab === 'why' && (
              <Card title="Why Choose Us reasons">
                <ItemsEditor value={form.why_choose_us} onChange={setVal('why_choose_us')} addLabel="Add reason" />
              </Card>
            )}

            {tab === 'stats' && (
              <Card title="Stats counters">
                <StatsEditor value={form.stats} onChange={setVal('stats')} />
              </Card>
            )}

            {tab === 'about' && (
              <Card title="About section">
                <div className="space-y-4">
                  <Input label="Heading" value={form.about_heading} onChange={set('about_heading')} />
                  <Textarea label="Content" rows={6} value={form.about_content} onChange={set('about_content')} />
                  <MediaUpload kind="image" label="About image" folder="branding" aspect="portrait" value={form.about_image_url} onChange={(r) => setForm((f) => ({ ...f, about_image_url: r?.url || '' }))} />
                  <ListEditor label="Highlight points" value={form.about_points} onChange={setVal('about_points')} placeholder="e.g. 5+ years of editing experience" addLabel="Add point" />
                </div>
              </Card>
            )}

            {tab === 'footer' && (
              <Card title="Footer">
                <div className="space-y-4">
                  <Textarea label="Footer description" rows={3} value={form.footer_description} onChange={set('footer_description')} />
                  <Input label="Copyright line" value={form.footer_text} onChange={set('footer_text')} placeholder="© 2026 SU.FRAMES. All rights reserved." />
                </div>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      <AnimatePresence>
        {changed.length > 0 && (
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
                {changed.length} section{changed.length === 1 ? '' : 's'} changed
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setForm(original)} disabled={saving} className="btn-ghost flex-1 sm:flex-none min-h-[44px]">
                  <RotateCcw className="h-4 w-4" /> Discard
                </button>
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

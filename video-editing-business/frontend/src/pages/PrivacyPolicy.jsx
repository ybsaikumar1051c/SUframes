import { Helmet } from 'react-helmet-async'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useSite } from '../context/SiteContext'

/** Parse plain text: "## " lines → h2, blank lines separate paragraphs. No HTML injection. */
function parse(text) {
  const blocks = []
  let para = []
  const flush = () => { if (para.length) { blocks.push({ type: 'p', text: para.join('\n') }); para = [] } }
  String(text || '').replace(/\r\n/g, '\n').split('\n').forEach((line) => {
    const t = line.trim()
    if (!t) return flush()
    if (/^#{1,3}\s+/.test(t)) { flush(); blocks.push({ type: 'h2', text: t.replace(/^#{1,3}\s+/, '') }); return }
    para.push(t)
  })
  flush()
  return blocks
}

export function LegalPage({ title, text, fallback, eyebrow = 'Legal' }) {
  const { settings } = useSite()
  const blocks = parse(text && String(text).trim() ? text : fallback)
  const name = settings.business_name || 'SU.FRAMES'
  return (
    <div className="relative overflow-hidden">
      <Helmet>
        <title>{`${title} | ${name}`}</title>
        <meta name="description" content={`${title} for ${name}.`} />
      </Helmet>
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[min(95vw,800px)] -translate-x-1/2 rounded-full bg-brand-600/15 blur-[120px]" />
      <div className="container-x relative pt-28 sm:pt-32 pb-20 md:pb-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mx-auto max-w-3xl">
          <Link to="/" className="btn-ghost -ml-4 mb-6"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home</Link>
          <span className="chip mb-4 border-brand-500/30 bg-brand-500/10 text-brand-300 uppercase tracking-widest">{eyebrow}</span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold">{title}</h1>
          <div className="mt-6 h-px bg-gradient-to-r from-brand-500/60 via-white/10 to-transparent" />
          <article className="mt-8 glass rounded-3xl p-5 sm:p-8 md:p-10">
            {blocks.map((b, i) =>
              b.type === 'h2' ? (
                <h2 key={i} className="mt-8 first:mt-0 mb-3 text-xl sm:text-2xl font-semibold text-white">{b.text}</h2>
              ) : (
                <p key={i} className="mb-4 whitespace-pre-line text-base leading-relaxed text-white/70 break-words">{b.text}</p>
              ),
            )}
          </article>
        </motion.div>
      </div>
    </div>
  )
}

const FALLBACK = `## Information we collect
When you submit an enquiry we collect your name, email, WhatsApp number, project details and any reference files you choose to share.

## How we use it
We use this information only to respond to your request, prepare quotations, deliver your project and provide support. We never sell your personal data.

## Files and media
Reference files and project media are stored securely with trusted cloud providers and are used solely for your project.

## Your rights
You can ask us to access, correct or delete your personal information at any time by contacting us.

## Contact
If you have any questions about this policy, please reach out using the contact details on our website.`

export default function PrivacyPolicy() {
  const { settings } = useSite()
  return <LegalPage title="Privacy Policy" text={settings.privacy_policy} fallback={FALLBACK} />
}

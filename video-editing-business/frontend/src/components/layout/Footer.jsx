import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Instagram, Youtube, Facebook, Twitter, Linkedin, MessageCircle, Globe, Mail, Phone, Play } from 'lucide-react'
import { useSite } from '../../context/SiteContext'
import { whatsappLink } from '../../services/format'

const ICONS = { instagram: Instagram, youtube: Youtube, facebook: Facebook, twitter: Twitter, linkedin: Linkedin, whatsapp: MessageCircle, website: Globe, other: Globe }

const QUICK = [
  { label: 'Home', to: '/#home' },
  { label: 'Services', to: '/#services' },
  { label: 'Portfolio', to: '/#portfolio' },
  { label: 'Pricing', to: '/#pricing' },
  { label: 'About', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
  { label: 'Track Request', to: '/track' },
]

const linkCls = 'inline-flex min-h-[40px] items-center text-white/60 hover:text-white transition-colors'

export default function Footer() {
  const { settings, services } = useSite()
  const name = settings.business_name || 'SU.FRAMES'
  const wa = whatsappLink(settings.whatsapp_number, settings.whatsapp_message)
  const socials = Array.isArray(settings.social_links) ? settings.social_links.filter((s) => s?.url) : []
  const year = new Date().getFullYear()

  return (
    <footer className="relative mt-10 border-t border-white/5 bg-ink-950" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-500 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-40 w-[min(90vw,700px)] -translate-x-1/2 bg-brand-600/10 blur-[100px]" />
      <div className="container-x relative py-14 md:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-4">
            <Link to="/" className="inline-flex items-center gap-3 min-h-[44px]" aria-label={`${name} home`}>
              {settings.logo_url ? (
                <img src={settings.logo_url} alt="" className="h-10 w-auto max-w-[140px] object-contain" />
              ) : (
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-gradient shadow-glow">
                  <Play className="ml-0.5 h-5 w-5 text-white" fill="currentColor" aria-hidden="true" />
                </span>
              )}
              <span className="font-display text-xl font-bold">{name}</span>
            </Link>
            <p className="mt-4 max-w-sm text-white/55 leading-relaxed">
              {settings.footer_description || 'Professional video editing for creators, brands and businesses. We turn raw footage into stories people remember.'}
            </p>
            {socials.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Social media">
                {socials.map((s, i) => {
                  const Icon = ICONS[s.platform] || Globe
                  const label = s.label || s.platform || 'Link'
                  return (
                    <li key={s.id || i}>
                      <motion.a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.92 }}
                        className="grid h-11 w-11 place-items-center rounded-xl glass text-white/70 hover:text-white hover:border-brand-500/50 hover:shadow-glow transition-colors"
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </motion.a>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <nav className="lg:col-span-2" aria-label="Quick links">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-white/90">Quick links</h3>
            <ul className="mt-4 space-y-1">
              {QUICK.map((l) => <li key={l.label}><Link to={l.to} className={linkCls}>{l.label}</Link></li>)}
            </ul>
          </nav>

          <nav className="lg:col-span-3" aria-label="Services">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-white/90">Services</h3>
            <ul className="mt-4 space-y-1">
              {(services || []).slice(0, 6).map((s) => (
                <li key={s.id}><Link to={`/services/${s.slug}`} className={linkCls}>{s.title}</Link></li>
              ))}
              {(!services || services.length === 0) && <li><Link to="/#services" className={linkCls}>All services</Link></li>}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-white/90">Get in touch</h3>
            <ul className="mt-4 space-y-1">
              {settings.email && (
                <li><a href={`mailto:${settings.email}`} className={`${linkCls} gap-2 break-all`}><Mail className="h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />{settings.email}</a></li>
              )}
              {settings.phone && (
                <li><a href={`tel:${String(settings.phone).replace(/[^\d+]/g, '')}`} className={`${linkCls} gap-2`}><Phone className="h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />{settings.phone}</a></li>
              )}
              {wa && (
                <li><a href={wa} target="_blank" rel="noopener noreferrer" className={`${linkCls} gap-2`}><MessageCircle className="h-4 w-4 shrink-0 text-green-400" aria-hidden="true" />WhatsApp us</a></li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col-reverse gap-4 border-t border-white/5 pt-6 text-sm text-white/45 md:flex-row md:items-center md:justify-between">
          <p>{settings.footer_text || `© ${year} ${name}. All rights reserved.`}</p>
          <div className="flex flex-wrap gap-x-6">
            <Link to="/privacy-policy" className={linkCls}>Privacy Policy</Link>
            <Link to="/terms" className={linkCls}>Terms &amp; Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

import Reveal from './Reveal'

export default function SectionHeading({ eyebrow, title, subtitle, align = 'center', className = '' }) {
  const alignCls = align === 'left' ? 'text-left items-start' : 'text-center items-center mx-auto'
  return (
    <div className={`flex flex-col max-w-3xl mb-12 md:mb-16 ${alignCls} ${className}`}>
      {eyebrow && (
        <Reveal direction="fade">
          <span className="chip mb-4 border-brand-500/30 bg-brand-500/10 text-brand-300 uppercase tracking-widest">{eyebrow}</span>
        </Reveal>
      )}
      <Reveal delay={0.05}>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">{title}</h2>
      </Reveal>
      {subtitle && (
        <Reveal delay={0.12}>
          <p className="mt-4 text-base sm:text-lg text-white/60 leading-relaxed">{subtitle}</p>
        </Reveal>
      )}
    </div>
  )
}

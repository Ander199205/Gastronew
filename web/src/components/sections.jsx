import { Link } from 'react-router-dom'
import { comingSoon, faq as faqItems, finalCta, modules, modulesIntro, pricing, site } from '../content/site.js'
import { Btn, Checks, eur0, Heading, Icon, Reveal, Section } from './ui.jsx'

// Rejilla bento: el primer bloque grande y azul, los demás de cristal con tamaños distintos
const SPAN = ['md:col-span-2 md:row-span-2', 'md:col-span-2', '', '', 'md:col-span-4']
export function ModuleGrid({ detailed }) {
  return (
    <Section id="module">
      <Heading {...modulesIntro} />
      <div className="grid auto-rows-fr gap-4 md:grid-cols-4">
        {modules.map((m, i) => {
          const big = i === 0
          return (
            <Reveal key={m.id} delay={0.05 * i} className={detailed ? 'md:col-span-2' : SPAN[i]}>
              <article id={'modul-' + m.id} className={(big ? 'tile-blue' : 'glass') + ' flex h-full flex-col gap-3 p-6 transition-transform duration-200 hover:-translate-y-1'}>
                <div className="flex items-center justify-between">
                  <span className={'grid h-12 w-12 place-items-center rounded-2xl ' + (big ? 'bg-white/20 text-white' : 'bg-blue/15 text-blue-2')}><Icon name={m.icon} /></span>
                  <span className={'rounded-full px-3 py-0.5 text-xs font-semibold ' + (big ? 'bg-white/20' : 'border border-line2 text-blue-2')}>{m.tag}</span>
                </div>
                <h3 className={(big && !detailed ? 'text-3xl md:text-4xl' : 'text-xl') + ' font-bold'}>{m.title}</h3>
                <p className={big ? 'text-[#dbe7ff]' : 'text-mut'}>{m.text}</p>
                {(detailed || big) && <Checks items={m.points} className={'mt-auto pt-2 text-[15px] ' + (big ? 'text-white' : 'text-silver')} />}
              </article>
            </Reveal>
          )
        })}
      </div>
    </Section>
  )
}

export function Pricing() {
  const d = pricing.firstYearDiscount
  return (
    <Section id="preise">
      <Heading eyebrow={pricing.eyebrow} title={pricing.title} highlight={pricing.highlight} lead={pricing.lead} />
      <div className="grid gap-4 lg:grid-cols-3">
        {pricing.plans.map((p, i) => (
          <Reveal key={p.id} delay={0.06 * i}>
            <article className={(p.recommended ? 'glass-hi' : 'glass') + ' flex h-full flex-col gap-2 p-7 pt-8'}>
              {p.recommended && <span className="absolute -top-3 left-6 rounded-full bg-blue px-3 py-1 text-xs font-semibold text-white">Empfohlen</span>}
              <h3 className="text-2xl font-bold">{p.name}</h3>
              <p className="text-[14.5px] text-mut md:min-h-[2.9em]">{p.for}</p>
              <div className="mt-2 flex items-baseline gap-2.5"><b className="font-head text-5xl font-extrabold tabular-nums tracking-tight">{eur0(p.price * (1 - d))}</b><s className="text-mut">{eur0(p.price)}</s></div>
              <p className="mb-3 text-sm font-medium text-silver">pro Monat im 1. Jahr, danach {eur0(p.price)}</p>
              <Checks items={p.features} className="mb-6 text-[15px]" />
              <Btn to={'/kontakt?paket=' + p.id} variant={p.recommended ? 'pri' : 'sec'} arrow className="mt-auto w-full">{p.cta}</Btn>
            </article>
          </Reveal>
        ))}
        <Reveal delay={0.12}>
          <article className="tile-blue flex h-full flex-col gap-2 p-7 pt-8">
            <span className="absolute -top-3 left-6 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1d4fc4]">Zum Testen</span>
            <h3 className="text-2xl font-bold">{pricing.pilot.title}</h3>
            <p className="text-[14.5px] text-[#dbe7ff] md:min-h-[2.9em]">Ein Monat mit allem aus Pro.</p>
            <div className="mt-2 flex items-baseline gap-2.5"><b className="font-head text-5xl font-extrabold tabular-nums">{eur0(pricing.pilot.price)}</b><span className="text-[#dbe7ff]">einmalig</span></div>
            <p className="mb-3 text-sm font-medium text-white">Geld zurück, wenn es dir nicht gefällt</p>
            <p className="mb-6 text-[15px] text-[#e6eeff]">{pricing.pilot.text}</p>
            <Btn to="/kontakt?paket=pilot" variant="white" arrow className="mt-auto w-full">{pricing.pilot.cta}</Btn>
          </article>
        </Reveal>
      </div>
      <p className="mt-4 text-sm text-mut">{pricing.note}</p>
    </Section>
  )
}

export function Faq({ items = faqItems, title = 'Häufige Fragen', id = 'fragen' }) {
  return (
    <Section id={id}>
      <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <Heading eyebrow="Fragen" title={title} />
        <div className="faq grid gap-3">
          {items.map((f) => (
            <details key={f.q} className="glass rounded-2xl">
              <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 font-semibold">{f.q}<span className="plus grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue/15 text-xl text-blue-2 transition-transform">+</span></summary>
              <p className="max-w-[70ch] px-5 pb-5 text-mut">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </Section>
  )
}

export function FinalCta() {
  return (
    <Section>
      <Reveal className="tile-blue grid justify-items-center gap-4 overflow-hidden px-6 py-14 text-center sm:py-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan/30 blur-3xl" aria-hidden="true" />
        <h2 className="relative text-[clamp(30px,4vw,48px)] font-extrabold">{finalCta.title}</h2>
        <p className="relative text-lg text-[#e6eeff]">{finalCta.text}</p>
        <Btn to={site.cta.to} variant="white" arrow className="relative">{site.cta.label}</Btn>
      </Reveal>
    </Section>
  )
}

// Demnächst: in Entwicklung, fuera de los planes y sin precio
export function ComingSoon() {
  return (
    <Section id="demnaechst">
      <Heading eyebrow={comingSoon.eyebrow} title={comingSoon.title} highlight={comingSoon.highlight} lead={comingSoon.lead} />
      <div className="grid gap-4 md:grid-cols-3">
        {comingSoon.items.map((c, i) => (
          <Reveal key={c.id} delay={0.05 * i}>
            <article id={'demnaechst-' + c.id} className="flex h-full flex-col gap-3 rounded-bento border border-dashed border-line2 p-6">
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/5 text-silver"><Icon name={c.icon} /></span>
                <span className="rounded-full border border-warn/60 px-3 py-0.5 text-xs font-semibold text-warn">{c.tag}</span>
              </div>
              <h3 className="text-xl font-bold">{c.title}</h3>
              <p className="text-mut">{c.text}</p>
              {c.link && <Link to={c.link.to} className="mt-auto text-[15px] font-semibold text-blue-2 underline">{c.link.label}</Link>}
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}

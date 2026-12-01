import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { company, contact, demo, form as formCfg, hero, modules, problems, reservation } from '../content/site.js'
import { Faq, FinalCta, ModuleGrid, Pricing, ReservationDemo } from '../components/sections.jsx'
import { Btn, Checks, Heading, Icon, Reveal, Section } from '../components/ui.jsx'

const img = (p) => import.meta.env.BASE_URL + p

function Hero() {
  const reduce = useReducedMotion()
  const fl = (i) => (reduce ? {} : { initial: { y: 14, opacity: 0.4 }, animate: { y: [0, -6, 0], opacity: 1 }, transition: { y: { duration: 5, repeat: Infinity, ease: 'easeInOut', delay: i }, opacity: { duration: 0.5 } } })
  return (
    <section className="container-x grid items-center gap-10 overflow-x-clip pb-8 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-14 lg:pb-12 lg:pt-20">
      <motion.div initial={reduce ? false : { y: 20, opacity: 0.5 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
        <span className="eyebrow">{hero.eyebrow}</span>
        <h1 className="mt-3 text-[clamp(40px,6.4vw,74px)] font-extrabold leading-[1.02]">{hero.title} <span className="hl">{hero.highlight}</span></h1>
        <p className="mt-5 max-w-[56ch] text-[clamp(17px,1.5vw,19.5px)] text-silver">{hero.lead}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Btn to={hero.primary.to} arrow className="flex-1 sm:flex-none">{hero.primary.label}</Btn>
          <Btn to={hero.secondary.to} variant="sec" className="flex-1 sm:flex-none">{hero.secondary.label}</Btn>
        </div>
        <Checks items={hero.trust} className="mt-7 grid-cols-1 gap-x-6 text-[15px] text-silver xs:grid-cols-2 sm:max-w-md" />
      </motion.div>
      <div className="relative">
        <div className="pointer-events-none absolute -inset-[8%] rounded-full bg-[radial-gradient(closest-side,#2f7bff55,transparent)]" aria-hidden="true" />
        <motion.img src={img(hero.image.src)} alt={hero.image.alt} width="1200" height="823" fetchpriority="high"
          className="relative aspect-[4/3] w-full rounded-[32px] border border-line2 object-cover shadow-lift"
          initial={reduce ? false : { rotate: 0, scale: 0.97 }} animate={{ rotate: 2, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
        {hero.cards.map((c, i) => (
          <motion.div key={c.title} {...fl(i)} aria-hidden="true"
            className={'absolute grid max-w-[230px] gap-0.5 rounded-2xl bg-white p-3.5 text-[13.5px] text-[#0b1a3d] shadow-[0_20px_50px_-20px_#000] ' + (i === 0 ? '-bottom-5 left-3 sm:-left-5' : '-top-5 right-3 sm:-right-4')}>
            <b className="text-sm">{c.title}</b><span className="text-[#4b5a75]">{c.text}</span><em className="not-italic font-semibold text-[#1d5fe0]">{c.value}</em>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

export function Home() {
  return (
    <>
      <Hero />
      <Section>
        <Heading eyebrow={problems.eyebrow} title={problems.title} highlight={problems.highlight} />
        <div className="grid gap-4 md:grid-cols-3">
          {problems.items.map((p, i) => (
            <Reveal key={p.title} delay={0.06 * i} className="glass flex flex-col gap-3 p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue/15 text-blue-2"><Icon name={p.icon} /></span>
              <h3 className="text-xl font-bold">{p.title}</h3><p className="text-mut">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </Section>
      <ModuleGrid />
      <Section>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div>
            <Heading eyebrow={reservation.eyebrow} title={reservation.title} highlight={reservation.highlight} lead={reservation.lead} />
            <Btn to="/reservierung" variant="sec" arrow>So funktioniert die Reservierung</Btn>
          </div>
          <Reveal><ReservationDemo note={reservation.demoNote} /></Reveal>
        </div>
      </Section>
      <Section>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <Reveal className="order-2 lg:order-1">
            <img src={img('img/risotto.webp')} alt="Risotto mit Pilzen auf einem Teller, Beispielgericht aus der Speisekarte" width="1200" height="801" loading="lazy" className="aspect-[3/2] w-full rounded-bento border border-line2 object-cover shadow-lift" />
          </Reveal>
          <div className="order-1 lg:order-2">
            <Heading eyebrow="Chef-Portal" title="Alles auf einem Bildschirm." highlight="Deine Kasse bleibt." lead="Tischplan live, Bestellungen, Reservierungen, Anrufe des Sprachassistenten, Umsatz und Team. Auf dem Computer, dem Tablet oder dem Handy. Die Rechnung jedes Tisches geht mit einem Klick an deine Kasse." />
            <div className="flex flex-wrap gap-3">
              <Btn to="/portal" arrow>Chef-Portal ausprobieren</Btn>
              <Btn to="/demo" variant="sec">Live-Demo: Gast, Kellnerin, Küche</Btn>
            </div>
          </div>
        </div>
      </Section>
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  )
}

export function Funktionen() {
  return (
    <>
      <section className="container-x pb-2 pt-12 sm:pt-20">
        <Heading as="h1" eyebrow="Funktionen" title="Alles, was dein Restaurant" highlight="digital braucht." lead="Sechs Bausteine in einem System. Jeder funktioniert allein, zusammen sparen sie dir die meiste Zeit." />
      </section>
      <ModuleGrid detailed />
      <FinalCta />
    </>
  )
}

export function Reservierung() {
  return (
    <>
      <section className="container-x grid items-center gap-8 pb-4 pt-12 sm:pt-20 lg:grid-cols-2 lg:gap-14">
        <Heading as="h1" eyebrow={reservation.eyebrow} title={reservation.title} highlight={reservation.highlight} lead={reservation.lead} />
        <ReservationDemo note={reservation.demoNote} />
      </section>
      <Section>
        <Heading eyebrow="So läuft es ab" title="Vom Anruf bis zum Tisch" highlight="in vier Schritten." />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {reservation.steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={0.06 * i} className={(i === 1 ? 'tile-blue' : 'glass') + ' flex flex-col gap-2 p-6'}>
              <i className={'mb-2 grid h-10 w-10 place-items-center rounded-full font-bold not-italic ' + (i === 1 ? 'bg-white text-blue-deep' : 'bg-blue text-white')}>{i + 1}</i>
              <b className="text-lg">{s.title}</b><span className={i === 1 ? 'text-[#dbe7ff]' : 'text-mut'}>{s.text}</span>
            </Reveal>
          ))}
        </ol>
      </Section>
      <Faq items={reservation.faq} title="Fragen zur Reservierung" id="fragen-reservierung" />
      <FinalCta />
    </>
  )
}

export function Preise() {
  return (
    <>
      <section className="container-x pb-2 pt-12 sm:pt-20">
        <Heading as="h1" eyebrow="Preise" title="Was abWeb Gastro" highlight="im Monat kostet." lead="Keine Einrichtungsgebühr, keine Provision auf Bestellungen. Im ersten Jahr 30 % günstiger." />
      </section>
      <Pricing />
      <Section>
        <Heading eyebrow="Bausteine" title="Was in welchem Paket steckt" />
        <div className="glass overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[460px] border-collapse text-[15px]">
            <thead><tr className="text-left text-xs uppercase tracking-[.06em] text-mut">{['Baustein', 'Basic', 'Pro'].map((h) => <th key={h} scope="col" className="border-b border-line px-5 py-3.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{modules.map((m) => {
              const inBasic = ['karte', 'bestellung', 'team'].includes(m.id)
              return <tr key={m.id} className="border-b border-line last:border-0"><td className="px-5 py-3.5 font-semibold">{m.title}</td><td className="px-5 py-3.5 text-silver">{inBasic ? 'Inklusive' : '—'}</td><td className="px-5 py-3.5 text-silver">Inklusive</td></tr>
            })}</tbody>
          </table>
        </div>
      </Section>
      <Faq />
    </>
  )
}

function F({ id, label, err, children }) {
  return <div className="grid min-w-0 gap-1.5"><label htmlFor={id} className="text-sm font-semibold">{label}</label>{children}{err && <small id={'e-' + id} className="text-[13.5px] text-bad">{err}</small>}</div>
}

export function Kontakt() {
  const [params] = useSearchParams()
  const [state, setState] = useState({ status: 'idle', name: '' })
  const [errors, setErrors] = useState({})

  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget).entries())
    if (data.website) return // Spam-Falle
    const err = {}
    if (!data.name?.trim()) err.name = 'Bitte gib deinen Namen an.'
    if (!data.restaurant?.trim()) err.restaurant = 'Bitte gib den Namen deines Restaurants an.'
    if (!/^\S+@\S+\.\S+$/.test(data.email || '')) err.email = 'Bitte gib eine gültige E-Mail-Adresse an.'
    if (!data.consent) err.consent = 'Bitte stimme der Datenschutzerklärung zu.'
    setErrors(err)
    if (Object.keys(err).length) return
    if (!formCfg.endpoint) { setState({ status: 'noendpoint', name: data.name }); return }
    setState({ status: 'sending', name: data.name })
    try {
      const res = await fetch(formCfg.endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, quelle: 'gastro.abwebsolutions.cloud', zeit: new Date().toISOString() }),
      })
      if (!res.ok) throw new Error(res.status)
      setState({ status: 'ok', name: data.name })
    } catch {
      setState({ status: 'error', name: data.name })
    }
  }

  const alt = <p className="mt-1.5">Telefon: <a className="text-blue-2" href={'tel:' + company.phoneHref}>{company.phone}</a> · E-Mail: <a className="text-blue-2" href={'mailto:' + company.email}>{company.email}</a> · <a className="text-blue-2" href={company.whatsapp} rel="noopener">WhatsApp</a></p>
  const inv = (k) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? 'e-' + k : undefined, className: 'field-in ' + (errors[k] ? 'border-bad' : '') })

  return (
    <section className="container-x grid items-start gap-8 pb-6 pt-12 sm:pt-20 lg:grid-cols-2 lg:gap-14">
      <div>
        <Heading as="h1" eyebrow={contact.eyebrow} title={contact.title} highlight={contact.highlight} lead={contact.lead} />
        <div className="grid gap-3">
          <a href={'tel:' + company.phoneHref} className="glass flex min-w-0 items-center gap-4 rounded-2xl p-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue/15 text-blue-2"><Icon name="phone" /></span><span className="grid min-w-0"><b>{company.phone}</b><small className="text-mut">Anrufen oder WhatsApp</small></span></a>
          <a href={'mailto:' + company.email} className="glass flex min-w-0 items-center gap-4 rounded-2xl p-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue/15 text-blue-2"><Icon name="mail" /></span><span className="grid min-w-0 [overflow-wrap:anywhere]"><b>{company.email}</b><small className="text-mut">Antwort innerhalb von 24 Stunden</small></span></a>
        </div>
      </div>
      <div className="glass-hi p-5 sm:p-8">
        {state.status === 'ok' ? (
          <motion.div role="status" className="grid justify-items-start gap-3" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-good/15 text-good"><Icon name="check" /></span>
            <b className="text-lg">{contact.success.replace('{name}', state.name)}</b>
          </motion.div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4">
            <F id="name" label="Dein Name *" err={errors.name}><input id="name" name="name" autoComplete="name" {...inv('name')} /></F>
            <F id="restaurant" label="Restaurant *" err={errors.restaurant}><input id="restaurant" name="restaurant" autoComplete="organization" {...inv('restaurant')} /></F>
            <div className="grid gap-4 sm:grid-cols-2">
              <F id="email" label="E-Mail *" err={errors.email}><input id="email" name="email" type="email" autoComplete="email" {...inv('email')} /></F>
              <F id="phone" label="Telefon"><input id="phone" name="phone" type="tel" autoComplete="tel" className="field-in" /></F>
            </div>
            <F id="paket" label="Interesse an">
              <select id="paket" name="paket" defaultValue={params.get('paket') || 'pilot'} className="field-in">
                <option value="pilot">Pilotmonat (150 €)</option><option value="basic">Basic</option><option value="pro">Pro</option><option value="reservierung">Nur Reservierung 24/7</option>
              </select>
            </F>
            <F id="message" label="Nachricht"><textarea id="message" name="message" rows="4" className="field-in" placeholder="Zum Beispiel: 60 Plätze, wir haben eine Kasse von …" /></F>
            <input className="hp absolute -left-[9999px] h-px w-px opacity-0" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" />
            <label className="flex items-start gap-3 text-sm text-silver">
              <input type="checkbox" name="consent" aria-invalid={!!errors.consent} className="mt-0.5 h-5 w-5 shrink-0 accent-blue" />
              <span>Ich stimme zu, dass meine Angaben zur Bearbeitung der Anfrage gespeichert werden. Mehr in der <a className="text-blue-2 underline" href={company.datenschutz}>Datenschutzerklärung</a>. *</span>
            </label>
            {errors.consent && <small className="text-[13.5px] text-bad">{errors.consent}</small>}
            <button className="btn-pri w-full" type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Wird gesendet …' : 'Anfrage senden'}</button>
            {state.status === 'error' && <div role="alert" className="rounded-xl border border-bad bg-bad/10 p-3.5 text-[14.5px]">{contact.error}{alt}</div>}
            {state.status === 'noendpoint' && <div role="alert" className="rounded-xl border border-bad bg-bad/10 p-3.5 text-[14.5px]">{contact.noEndpoint}{alt}</div>}
            <p className="text-[13.5px] text-mut">* Pflichtfelder</p>
          </form>
        )}
      </div>
    </section>
  )
}

export function Demo() {
  const src = img(demo.src)
  return (
    <>
      <section className="container-x pb-2 pt-12 sm:pt-20">
        <Heading as="h1" eyebrow={demo.eyebrow} title={demo.title} highlight={demo.highlight} lead={demo.lead} />
        <div className="flex flex-wrap items-center gap-3">
          <Btn href={src} target="_blank" rel="noopener" variant="sec" arrow>{demo.full}</Btn>
          <span className="text-sm text-mut">{demo.note}</span>
        </div>
      </section>
      <Section>
        <div className="glass-hi overflow-hidden p-1.5 sm:p-2">
          <iframe src={src} title="Interaktive Demo von abWeb Gastro mit Gast, Kellnerin und Küche" loading="lazy"
            className="block h-[min(860px,calc(100svh-96px))] min-h-[620px] w-full rounded-[20px] border-0 bg-white" />
        </div>
      </Section>
      <Section>
        <div className="grid gap-4 md:grid-cols-3">
          {demo.roles.map((r, i) => (
            <Reveal key={r.title} delay={0.06 * i} className={(i === 0 ? 'tile-blue' : 'glass') + ' flex flex-col gap-3 p-6'}>
              <span className={'grid h-12 w-12 place-items-center rounded-2xl ' + (i === 0 ? 'bg-white/20 text-white' : 'bg-blue/15 text-blue-2')}><Icon name={r.icon} /></span>
              <h2 className="text-xl font-bold">{r.title}</h2><p className={i === 0 ? 'text-[#dbe7ff]' : 'text-mut'}>{r.text}</p>
            </Reveal>
          ))}
        </div>
      </Section>
      <FinalCta />
    </>
  )
}

export function NotFound() {
  return (
    <section className="container-x pb-6 pt-16 sm:pt-24">
      <Heading as="h1" title="Diese Seite gibt es nicht." lead="Vielleicht findest du hier, was du suchst." />
      <div className="flex flex-wrap gap-3"><Btn to="/">Zur Startseite</Btn><Link className="btn-sec" to="/kontakt">Kontakt</Link></div>
    </section>
  )
}

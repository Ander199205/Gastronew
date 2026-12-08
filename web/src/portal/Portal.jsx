import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { CalendarDays, ChefHat, LayoutGrid, Mic, MoreHorizontal, Receipt, ShoppingBag, Table2, UtensilsCrossed, Users, X } from 'lucide-react'
import * as D from '../content/portal-demo.js'
import { comingSoon, modules } from '../content/site.js'
import { Aurora, CountUp, eur, Icon, Logo, useSeo } from '../components/ui.jsx'

// Bausteine von heute und von „Demnächst“ (die Vorschau zeigt beide)
const MOD = [...modules, ...comingSoon.items]
const ICON = { uebersicht: LayoutGrid, tische: Table2, bestellungen: ShoppingBag, reservierungen: CalendarDays, anrufe: Mic, kasse: Receipt, speisekarte: UtensilsCrossed, personal: Users, module: ChefHat }
const STATE_PILL = { neu: 'p-warn', kocht: 'p-blue', fertig: 'p-good', ruf: 'p-bad' }
const STATE_TXT = { neu: 'Neu', kocht: 'Kocht', fertig: 'Fertig', ruf: 'Ruf' }
const NEXT = { neu: 'kocht', kocht: 'fertig' }
const TAB_MAIN = ['uebersicht', 'tische', 'bestellungen', 'reservierungen']
const total = (t) => (t.items || []).reduce((a, [, q, p]) => a + q * p, 0)
const img = (p) => import.meta.env.BASE_URL + p

function Card({ title, aside, children, className = '' }) {
  return (
    <section className={'glass min-w-0 p-4 sm:p-5 ' + className}>
      {title && <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-head text-base font-bold">{title}</h3>{aside && <span className="text-xs text-mut">{aside}</span>}</div>}
      {children}
    </section>
  )
}
const Row = ({ children }) => <div className="flex min-w-0 items-center justify-between gap-3 border-t border-line py-2.5 first:border-0">{children}</div>

export default function Portal() {
  useSeo()
  const [view, setView] = useState('uebersicht')
  const [active, setActive] = useState(D.activeModules)
  const [tables] = useState(D.tables)
  const [orders, setOrders] = useState(D.orders)
  const [menu, setMenu] = useState(D.menu)
  const [sel, setSel] = useState(3)
  const [sent, setSent] = useState({})
  const [toast, setToast] = useState('')
  const [sheet, setSheet] = useState(false)

  const say = (m) => { setToast(m); clearTimeout(say.t); say.t = setTimeout(() => setToast(''), 3800) }
  const go = (v) => { setView(v); setSheet(false); window.scrollTo({ top: 0 }) }
  const isOn = (id) => { const m = D.portalModules.find((x) => x.id === id)?.module; return !m || active[m] }

  const kpi = useMemo(() => ({
    umsatz: D.revenueByHour.reduce((a, [, v]) => a + v, 0),
    belegt: tables.filter((t) => t.state === 'besetzt' || t.state === 'zahlt').length,
    zahlen: tables.filter((t) => t.state === 'zahlt').length,
  }), [tables])
  const table = tables.find((t) => t.n === sel)

  function sendToKasse(t) { setSent({ ...sent, [t.n]: true }); say(`Rechnung Tisch ${t.n} (${eur(total(t))}) an ${D.kasse.name} gesendet. Bezahlung und Beleg laufen dort.`) }
  function advance(o) {
    if (o.state === 'ruf' || o.state === 'fertig') { setOrders(orders.filter((x) => x.id !== o.id)); say(`Tisch ${o.table}: ${o.state === 'ruf' ? 'Ruf erledigt' : 'serviert'}.`); return }
    setOrders(orders.map((x) => (x.id === o.id ? { ...x, state: NEXT[o.state] } : x)))
  }

  // ---------- bloques ----------
  const tablePlan = (big) => (
    <div className={'grid gap-2 ' + (big ? 'grid-cols-3 sm:grid-cols-4 xl:grid-cols-6' : 'grid-cols-3 sm:grid-cols-4')}>
      {tables.map((t) => {
        const c = t.state === 'besetzt' ? 'border-warn/50 bg-warn/10' : t.state === 'zahlt' ? 'border-blue bg-blue/15 shadow-glow' : t.state === 'reserviert' ? 'border-dashed border-line2 bg-card2/60' : 'border-line2 bg-card2/60'
        return (
          <m.button whileTap={{ scale: 0.96 }} type="button" key={t.n} onClick={() => setSel(t.n)} aria-pressed={sel === t.n}
            className={'grid min-h-[68px] content-start gap-0.5 rounded-2xl border p-2.5 text-left text-xs transition-colors ' + c + (sel === t.n ? ' ring-2 ring-white/80' : '') + (big ? ' sm:min-h-[92px]' : '')}>
            <b className="font-head text-base font-extrabold">T{t.n}</b>
            <span className={t.state === 'besetzt' ? 'text-silver' : 'text-mut'}>{t.state === 'frei' ? `frei · ${t.seats} Pl.` : t.state === 'reserviert' ? t.res : `${t.guests} Pers. · ${t.minutes} min`}</span>
            {t.state === 'zahlt' && <em className="not-italic text-[11px] font-bold text-blue-2">will zahlen</em>}
          </m.button>
        )
      })}
    </div>
  )

  const bill = () => (
    <Card title={`Rechnung · Tisch ${table.n}`} aside={active.kasse ? 'an deine Kasse' : 'zum Ausdrucken'}>
      {table.items?.length ? (
        <>
          <div className="tabular-nums">
            {table.items.map(([n, q, p]) => <Row key={n}><span className="min-w-0 truncate">{q}× {n}</span><span>{eur(q * p)}</span></Row>)}
            <Row><span className="font-bold">Summe inkl. MwSt.</span><span className="font-head text-2xl font-extrabold">{eur(total(table))}</span></Row>
          </div>
          <div className="mt-3 grid grid-cols-[2fr_1fr] gap-2">
            {active.kasse
              ? <button type="button" className="btn-pri" disabled={sent[table.n]} onClick={() => sendToKasse(table)}>{sent[table.n] ? 'Gesendet' : 'An Kasse senden'}</button>
              : <button type="button" className="btn-pri" onClick={() => say('Im echten Portal öffnet sich hier der Druck.')}>Rechnung drucken</button>}
            <button type="button" className="btn-sec" onClick={() => say('Teilen: Gäste zahlen getrennt in deiner Kasse.')}>Teilen</button>
          </div>
          <p className="mt-2.5 flex items-baseline gap-2 text-xs text-mut"><i className={'h-2 w-2 shrink-0 rounded-full ' + (active.kasse && D.kasse.connected ? 'bg-good' : 'bg-mut')} />{active.kasse ? 'Verbunden mit deiner Kasse · Bezahlung und Beleg laufen dort' : 'Ohne Kassen-Anbindung: Rechnung drucken und in deine Kasse übernehmen'}</p>
        </>
      ) : <p className="text-mut">Tisch {table.n} hat keine offenen Bestellungen.</p>}
    </Card>
  )

  const ordersList = (full) => (
    <Card title="Bestellungen" aside="Küche">
      {orders.length === 0 && <p className="text-mut">Keine offenen Bestellungen.</p>}
      <AnimatePresence initial={false}>
        {orders.map((o) => (
          <m.div key={o.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30, height: 0 }}>
            <Row>
              <span className="min-w-0 truncate"><b>T{o.table}</b> {o.text}{full && <small className="text-mut"> · vor {o.min} min</small>}</span>
              <span className="flex shrink-0 items-center gap-2"><span className={'pill ' + STATE_PILL[o.state]}>{STATE_TXT[o.state]}</span>
                <button type="button" className="min-h-[36px] rounded-xl border border-line2 bg-white/5 px-3 text-xs font-semibold hover:border-blue-2" onClick={() => advance(o)}>{o.state === 'ruf' ? 'Erledigt' : o.state === 'fertig' ? 'Serviert' : 'Weiter'}</button></span>
            </Row>
          </m.div>
        ))}
      </AnimatePresence>
    </Card>
  )

  const resList = () => (
    <Card title="Reservierungen heute" aside={String(D.reservations.length)}>
      {D.reservations.map((r) => (
        <Row key={r.time + r.name}><span className="min-w-0 truncate"><b className="tabular-nums">{r.time}</b> {r.name} · {r.pax} Pers.{r.table ? ` · T${r.table}` : ''}</span>
          <span className={'pill ' + (r.via === 'Sprachassistent' ? 'p-blue' : r.via === 'Telefon' ? 'p-neutral' : 'p-good')}>{r.via === 'Sprachassistent' ? 'KI' : r.via}</span></Row>
      ))}
    </Card>
  )

  const calls = () => (
    <Card title="Anrufe Sprachassistent" aside="letzte 24 h">
      {D.calls.map((c) => <Row key={c.time}><span className="min-w-0"><b className="tabular-nums">{c.time}</b> {c.text}</span><span className={'pill ' + (c.result === 'Rückruf nötig' ? 'p-warn' : 'p-good')}>{c.result}</span></Row>)}
    </Card>
  )

  const revenue = () => {
    const max = Math.max(...D.revenueByHour.map(([, v]) => v))
    return (
      <Card title="Umsatz nach Stunde" aside="heute">
        <div className="flex h-32 items-end gap-1.5" role="img" aria-label={'Umsatz nach Stunde, höchster Wert ' + eur(max) + ' um 19 Uhr'}>
          {D.revenueByHour.map(([h, v], i) => (
            <div key={h} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <m.span className={'w-full rounded-lg ' + (v === max ? 'bg-white' : 'bg-gradient-to-b from-blue-2 to-blue')} style={{ minHeight: 2 }}
                initial={{ height: 0 }} animate={{ height: (v / max) * 100 + '%' }} transition={{ delay: 0.04 * i, duration: 0.6, ease: 'easeOut' }} title={`${h} Uhr: ${eur(v)}`} />
              <small className="text-[10.5px] text-mut">{h}</small>
            </div>
          ))}
        </div>
      </Card>
    )
  }

  const bestseller = () => (
    <section className="glass relative min-h-[200px] overflow-hidden p-0">
      <img src={img('img/paella.webp')} alt="Paella mit Meeresfrüchten, Bestseller des Tages" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      <div className="absolute inset-x-3 bottom-3 grid gap-0.5 rounded-2xl bg-bg/75 p-3 backdrop-blur-md">
        <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-blue-2">Bestseller heute</span><b className="font-head text-2xl font-extrabold">Paella · 18×</b>
      </div>
    </section>
  )

  const locked = (id) => {
    const pm = D.portalModules.find((x) => x.id === id)
    const m = MOD.find((x) => x.id === pm.module)
    return (
      <section className="glass-hi flex flex-wrap items-center gap-4 p-5">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-blue/15 text-blue-2"><Icon name={m.icon} /></span>
        <div className="min-w-[200px] flex-1"><h3 className="mb-1 text-lg font-bold">{m.title} ist nicht in deinem Paket</h3><p className="text-mut">{m.text}</p></div>
        <button type="button" className="btn-pri" onClick={() => { setActive({ ...active, [m.id]: true }); say(`${m.title} aktiviert (Vorschau mit Beispieldaten).`) }}>Aktivieren</button>
      </section>
    )
  }

  const kpiTile = (label, value, sub, extra = '') => (
    <div className={'glass grid min-w-[62%] snap-start gap-0.5 p-4 xs:min-w-[46%] sm:min-w-0 sm:p-5 ' + extra}><span className="text-[13px] text-mut">{label}</span><b className="font-head text-[34px] font-extrabold tabular-nums leading-tight tracking-tight">{value}</b><small className="text-xs text-mut">{sub}</small></div>
  )

  // ---------- vistas ----------
  const views = {
    uebersicht: () => (
      <>
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 xl:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="tile-blue relative grid min-w-[78%] snap-start gap-0.5 overflow-hidden p-5 xs:min-w-[60%] sm:col-span-3 sm:min-w-0 xl:col-span-1">
            <span className="text-[13px] text-[#dbe7ff]">Umsatz heute</span>
            <b className="font-head text-[44px] font-extrabold leading-tight tracking-tight sm:text-5xl"><CountUp value={kpi.umsatz} format={(n) => Math.round(n).toLocaleString('de-DE') + ' €'} /></b>
            <small className="text-xs font-semibold text-white">+12 % zur Vorwoche</small>
            <svg className="absolute bottom-3 right-3 h-9 w-24 opacity-60 sm:h-14 sm:w-36 sm:opacity-90" viewBox="0 0 90 34" aria-hidden="true"><path d="M0 28 L12 24 L24 26 L36 18 L48 20 L60 12 L72 14 L90 4 L90 34 L0 34Z" fill="rgba(255,255,255,.18)" /><path d="M0 28 L12 24 L24 26 L36 18 L48 20 L60 12 L72 14 L90 4" fill="none" stroke="#fff" strokeWidth="2" /></svg>
          </div>
          {kpiTile('Tische belegt', `${kpi.belegt}/${tables.length}`, `${kpi.zahlen} wollen zahlen`)}
          {kpiTile('Reservierungen', D.reservations.length, '1 per Sprachassistent')}
          {kpiTile('Offene Bestellungen', orders.length, `${orders.filter((o) => o.state === 'ruf').length} Kellner-Ruf`)}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.35fr_1fr_1fr]">
          <Card title="Tischplan" aside={D.restaurant.staffOnDuty.join(' · ') + ' im Dienst'} className="md:col-span-2 xl:col-span-1">{tablePlan(false)}</Card>
          {active.bestellung ? ordersList(false) : locked('bestellungen')}
          {active.reservierung ? resList() : locked('reservierungen')}
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.1fr_1fr_.9fr]">{bill()}{revenue()}<div className="md:col-span-2 xl:col-span-1">{bestseller()}</div></div>
      </>
    ),
    tische: () => <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]"><Card title="Tischplan" aside="Tisch antippen">{tablePlan(true)}</Card>{bill()}</div>,
    bestellungen: () => ordersList(true),
    reservierungen: () => <div className="grid gap-3 lg:grid-cols-2">{resList()}{active.reservierung && calls()}</div>,
    anrufe: () => calls(),
    kasse: () => (
      <Card title="Kassen-Anbindung">
        <p className="mb-3 text-mut">Du behältst deine Kasse mit TSE. Das Portal schickt nur die Rechnung jedes Tisches dorthin. Bezahlung und Beleg laufen in deiner Kasse.</p>
        <Row><b>{D.kasse.name}</b><span className="pill p-good">Verbunden (Beispiel)</span></Row>
        <fieldset className="my-4 grid gap-2"><legend className="lbl mb-2">Wie ist deine Kasse verbunden?</legend>
          {D.kasse.options.map((o, i) => <label key={o} className="flex min-h-[44px] items-center gap-3 rounded-xl border border-line2 bg-card2/60 px-3"><input type="radio" name="kasse" defaultChecked={i === 0} className="h-4 w-4 accent-blue" /> {o}</label>)}
        </fieldset>
        <p className="text-sm text-mut">Welche Kasse du hast, klären wir beim Einrichten. Hat sie keine Schnittstelle, druckt das Portal die Rechnung aus.</p>
      </Card>
    ),
    speisekarte: () => (
      <Card title="Speisekarte" aside="Ausverkauft mit einem Klick">
        {menu.map((m, i) => (
          <Row key={m.name}>
            <span className="min-w-0"><b className="block truncate">{m.name}</b><small className="text-mut">{m.cat} · {eur(m.price)} · heute {m.sold}×</small></span>
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="peer sr-only" checked={m.available} onChange={() => setMenu(menu.map((x, j) => (j === i ? { ...x, available: !x.available } : x)))} />
              <span className="relative h-7 w-12 rounded-full bg-line2 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-blue peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-2" />
              <span className="w-20">{m.available ? 'Verfügbar' : 'Ausverkauft'}</span>
            </label>
          </Row>
        ))}
      </Card>
    ),
    personal: () => (
      <Card title="Personal heute">
        {D.staff.map((s) => <Row key={s.name}><span><b>{s.name}</b> · {s.role} · seit {s.since}</span><span className="text-sm text-mut">{s.tables.length ? 'Tische ' + s.tables.join(', ') : 'Küche'}</span></Row>)}
      </Card>
    ),
    module: () => (
      <Card title="Meine Bausteine">
        <p className="mb-3 text-mut">Jeder Baustein funktioniert allein. Schalte hier frei, was du brauchst (Vorschau).</p>
        {MOD.map((m) => (
          <Row key={m.id}>
            <span className="flex min-w-0 items-start gap-3"><span className="mt-0.5 text-blue-2"><Icon name={m.icon} size={20} /></span><span className="min-w-0"><b>{m.title}</b><small className="block text-mut">{m.text}</small></span></span>
            <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="peer sr-only" checked={!!active[m.id]} disabled={m.id === 'portal'} onChange={() => setActive({ ...active, [m.id]: !active[m.id] })} />
              <span className="relative h-7 w-12 rounded-full bg-line2 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-blue peer-checked:after:translate-x-5 peer-disabled:opacity-50 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-2" />
              <span className="sr-only">{m.title}</span><span className="hidden w-10 xs:inline">{active[m.id] ? 'Aktiv' : 'Aus'}</span>
            </label>
          </Row>
        ))}
      </Card>
    ),
  }

  const title = { uebersicht: `Guten Abend, ${D.restaurant.owner}`, module: 'Bausteine' }[view] || D.portalModules.find((x) => x.id === view)?.label
  const all = [...D.portalModules, { id: 'module', label: 'Bausteine' }]
  const badge = (id) => (id === 'bestellungen' && orders.length ? orders.length : id === 'anrufe' ? 1 : 0)

  const navBtn = (m) => {
    const I = ICON[m.id]
    const on = view === m.id
    const locked = !isOn(m.id)
    return (
      <button type="button" key={m.id} onClick={() => go(m.id)} aria-current={on ? 'page' : undefined} title={m.label}
        className={'relative flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3 text-[14.5px] font-medium transition-colors md:justify-center lg:justify-start ' + (on ? 'bg-white font-semibold text-[#0b1a3d]' : 'text-silver hover:bg-white/5')}>
        <I size={19} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
        <span className="md:sr-only lg:not-sr-only flex-1 text-left">{m.label}</span>
        {badge(m.id) > 0 && <em className={'rounded-full px-1.5 text-[11px] font-bold not-italic md:absolute md:right-1 md:top-1 lg:static ' + (on ? 'bg-blue text-white' : 'bg-blue text-white')}>{badge(m.id)}</em>}
        {locked && <span className="rounded-full border border-blue px-2 text-[11px] font-semibold text-blue-2 md:hidden lg:inline">Aktivieren</span>}
      </button>
    )
  }

  return (
    <div className="relative min-h-screen pb-24 md:pb-0">
      <Aurora />
      <div className="bg-warn/15 px-4 py-1.5 text-center text-[13px] font-semibold text-warn" style={{ paddingTop: 'calc(6px + env(safe-area-inset-top, 0px))' }}>
        Vorschau mit Beispieldaten: So soll das Chef-Portal aussehen. Es ist noch in Entwicklung und nicht in Basic oder Pro enthalten. Nichts wird gespeichert. <Link to="/" className="ml-1 underline">Zurück zur Website</Link>
      </div>
      <div className="md:grid md:grid-cols-[84px_minmax(0,1fr)] lg:grid-cols-[248px_minmax(0,1fr)]">
        {/* Menú lateral: completo en escritorio, solo iconos en tablet, oculto en móvil */}
        <aside className="sticky top-0 hidden h-screen flex-col gap-1 overflow-y-auto border-r border-line/60 bg-panel/50 px-3 py-5 backdrop-blur-xl md:flex">
          <div className="mb-4 px-1 lg:px-2"><span className="hidden lg:inline"><Logo tag="Portal" /></span><span className="lg:hidden"><Logo compact /></span></div>
          <div className="lbl mb-1 hidden px-3 lg:block">{D.restaurant.name}</div>
          {all.map(navBtn)}
        </aside>
        <main id="main" className="grid min-w-0 content-start gap-3 gutter py-4 sm:gap-4 md:px-6 md:py-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="md:hidden"><Logo compact /></span>
            <h1 className="mr-auto text-[26px] font-extrabold sm:text-4xl">{title}</h1>
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-good"><i className="live-dot" />Live · Fr 27.11. · 19:12</span>
          </div>
          {isOn(view) ? views[view]() : locked(view)}
        </main>
      </div>

      {/* Barra de pestañas en móvil */}
      <nav aria-label="Portal" className="fixed inset-x-3 z-30 grid grid-cols-5 gap-1 rounded-3xl border border-line2 bg-card/90 p-2 shadow-[0_12px_30px_-10px_#000] backdrop-blur-xl md:hidden" style={{ bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))' }}>
        {TAB_MAIN.map((id) => {
          const I = ICON[id]; const on = view === id
          const label = { uebersicht: 'Übersicht', tische: 'Tische', bestellungen: 'Bestell.', reservierungen: 'Reserv.' }[id]
          return (
            <button type="button" key={id} onClick={() => go(id)} aria-current={on ? 'page' : undefined} className={'relative grid min-h-[52px] justify-items-center gap-0.5 rounded-2xl pt-1.5 text-[10.5px] font-semibold ' + (on ? 'bg-white text-[#0b1a3d]' : 'text-mut')}>
              <I size={21} strokeWidth={1.8} aria-hidden="true" />{label}
              {badge(id) > 0 && <em className="absolute right-[18%] top-0.5 rounded-full bg-bad px-1.5 text-[10px] font-bold not-italic text-white">{badge(id)}</em>}
            </button>
          )
        })}
        <button type="button" onClick={() => setSheet(true)} aria-expanded={sheet} className={'grid min-h-[52px] justify-items-center gap-0.5 rounded-2xl pt-1.5 text-[10.5px] font-semibold ' + (!TAB_MAIN.includes(view) ? 'bg-white text-[#0b1a3d]' : 'text-mut')}>
          <MoreHorizontal size={21} aria-hidden="true" />Mehr
        </button>
      </nav>

      {/* Hoja con el resto de secciones (móvil) */}
      <AnimatePresence>
        {sheet && (
          <>
            <m.div key="bd" className="fixed inset-0 z-40 bg-black/60 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)} />
            <m.div key="sh" role="dialog" aria-modal="true" aria-label="Weitere Bereiche" className="fixed inset-x-0 bottom-0 z-50 grid gap-1 rounded-t-[28px] border-t border-line2 bg-panel p-4 md:hidden"
              style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
              <div className="mb-2 flex items-center justify-between"><b className="font-head text-lg">Weitere Bereiche</b><button type="button" className="grid h-11 w-11 place-items-center rounded-2xl bg-white/5" aria-label="Schließen" onClick={() => setSheet(false)}><X size={20} /></button></div>
              {all.filter((m) => !TAB_MAIN.includes(m.id)).map(navBtn)}
            </m.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <m.div key="toast" role="status" className="fixed inset-x-4 z-50 rounded-2xl border border-blue bg-panel p-4 shadow-glow md:left-auto md:right-6 md:max-w-sm"
            style={{ bottom: 'calc(96px + env(safe-area-inset-bottom, 0px))' }} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
            {toast}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

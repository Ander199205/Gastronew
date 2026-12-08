import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { guestUrl } from '../../lib/util';
import Manage from '../../staff/manage/Manage';
import { QrCodes } from '../../staff/views';
import { AccountBar, StaffGate, type StaffCtx } from '../../staff/shared/StaffGate';
import { ROLE } from '../../staff/shared/auth';
import { t } from '../../staff/i18n';
import Feedback, { isBad, loadFeedback } from './Feedback';
import '../../styles/chef.css';

/**
 * Chef-Portal (/chef): eigene Seite für Inhaber und Leitung.
 * Alles außer dem laufenden Service: Speisekarte, Design, Tische, QR-Codes, Team, Stammgäste, Umsatz, Bewertungen, Zugriff von abWeb.
 */
export default function ChefApp() {
  return <StaffGate area="chef">{(ctx) => <Chef ctx={ctx} />}</StaffGate>;
}

const B = '/chef';
const NAV: { group: string; items: [string, string][] }[] = [
  { group: '', items: [['uebersicht', 'Übersicht']] },
  { group: 'Speisekarte', items: [['karte', 'Gerichte & Preise'], ['design', 'Restaurant & Design'], ['tipps', 'Tipps in der Nähe']] },
  { group: 'Restaurant', items: [['tische', 'Tische'], ['qr', 'QR-Codes'], ['team', 'Team'], ['stammgaeste', 'Stammgäste']] },
  { group: 'Zahlen', items: [['umsatz', 'Umsatz'], ['bewertungen', 'Bewertungen']] },
  { group: 'abWeb', items: [['zugriff', 'Zugriff von abWeb']] },
];

function Chef({ ctx }: { ctx: StaffCtx }) {
  const { svc, me, rid } = ctx;
  const [navOpen, setNavOpen] = useState(false);
  const bad = useBadFeedback(rid);
  return (
    <div className="s-root c-root">
      <header className="s-top">
        <div className="s-brand"><span className="s-mark">ab</span>
          <div><b>{t('Chef-Portal')} · {svc.data.restaurant?.name || '…'}</b><small>{me.display_name} · {t(ROLE[me.role])}</small></div>
        </div>
        <div className="s-top-right">
          <button className="s-btn sm c-navbtn" onClick={() => setNavOpen((x) => !x)} aria-expanded={navOpen}>{t('Menü')}</button>
          <div className="c-account"><AccountBar ctx={ctx} /></div>
        </div>
      </header>
      <div className="c-layout">
        <nav className={`c-side ${navOpen ? 'open' : ''}`} onClick={() => setNavOpen(false)}>
          {NAV.map((g) => (
            <div key={g.group || 'start'}>
              {g.group && <p>{t(g.group)}</p>}
              {g.items.map(([k, label]) => <NavLink key={k} to={`${B}/${k}`}>{t(label)}{k === 'bewertungen' && bad > 0 && <span className="c-count" aria-label={t('{n} offen', { n: bad })}>{bad}</span>}</NavLink>)}
            </div>
          ))}
          <div className="c-areas">
            <p>{t('Service')}</p>
            {!ctx.basic && <Link to="/kellner">{t('Kellner-App')} ↗</Link>}
            {!ctx.basic && <Link to="/kueche">{t('Küche')} ↗</Link>}
            {svc.data.restaurant && <a href={guestUrl(`/r/${svc.data.restaurant.slug}`)} target="_blank" rel="noreferrer">{t('Speisekarte ansehen')} ↗</a>}
          </div>
          <div className="c-account-m"><AccountBar ctx={ctx} /></div>
        </nav>
        <main className="c-main">
          <Routes>
            <Route index element={<Navigate to="uebersicht" replace />} />
            <Route path="uebersicht" element={<Overview ctx={ctx} bad={bad} />} />
            <Route path="bewertungen" element={<Feedback key={rid} rid={rid} />} />
            <Route path="qr" element={<QrCodes svc={svc} />} />
            <Route path="*" element={<Manage hideNav base={B} rid={rid} role={me.role} onChanged={svc.reload} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

/** Schlechte Bewertungen (1–3 ★), die der Chef noch nicht erledigt hat. */
function useBadFeedback(rid: string) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => loadFeedback(rid, 30).then((l) => { if (live) setN(l.filter((f) => isBad(f) && f.status === 'neu').length); }).catch(() => {});
    load();
    const iv = window.setInterval(load, 60000);
    return () => { live = false; window.clearInterval(iv); };
  }, [rid]);
  return n;
}

function Overview({ ctx, bad }: { ctx: StaffCtx; bad: number }) {
  const { svc } = ctx;
  const d = svc.data;
  const guests = d.visits.reduce((a, v) => a + (v.guests || 0), 0);
  const openOrders = d.orders.filter((o) => o.status === 'new' || o.status === 'accepted' || o.status === 'ready').length;
  const bills = d.visits.filter((v) => v.status === 'bill_requested').length;
  const soldOut = d.menu.filter((i) => i.sold_out).length;
  const tiles: [string, string, string][] = [
    ['karte', 'Gerichte & Preise', 'Gerichte, Fotos, Allergene und Übersetzungen pflegen.'],
    ['design', 'Restaurant & Design', 'Farben, Schrift, Logo und Kartenstil der Gästekarte.'],
    ['tische', 'Tische', 'Tische anlegen und Plätze festlegen.'],
    ['qr', 'QR-Codes', 'Codes für jeden Tisch drucken.'],
    ['team', 'Team', 'Zugänge für Service und Küche anlegen.'],
    ['umsatz', 'Umsatz', 'Verkäufe pro Tag, Bestseller und CSV für den Steuerberater.'],
    ['bewertungen', 'Bewertungen', 'Sterne und Kommentare der Gäste, mit Begründung bei schlechten.'],
  ];
  return (
    <div className="c-over">
      <h1>{t('Guten Tag, {n}', { n: ctx.me.display_name })}</h1>
      <p className="s-hint">{t('Hier pflegen Sie alles rund um Ihr Restaurant. Der laufende Service läuft in der Kellner-App und in der Küche.')}</p>
      {bad > 0 && (
        <Link className="c-alert" to={`${B}/bewertungen`}>
          <b>⚠ {bad === 1 ? t('1 schlechte Bewertung wartet auf Sie') : t('{n} schlechte Bewertungen warten auf Sie', { n: bad })}</b>
          <span>{t('Die Begründung ist schon vorbereitet. Ansehen →')}</span>
        </Link>
      )}
      {!ctx.basic && (
        <div className="r-kpis">
          <div><b>{d.visits.length} / {d.tables.length}</b><span>{t('Tische besetzt')}</span></div>
          <div><b>{guests}</b><span>{t('Gäste gerade da')}</span></div>
          <div><b>{openOrders}</b><span>{t('Offene Bestellungen')}</span></div>
          <div><b>{bills}</b><span>{t('Wollen zahlen')}</span></div>
          <div><b>{soldOut}</b><span>{t('Ausverkauft heute')}</span></div>
        </div>
      )}
      <div className="p-tiles">
        {tiles.map(([k, title, text]) => <Link key={k} className="p-tile" to={`${B}/${k}`}><b>{t(title)}</b><span>{t(text)}</span></Link>)}
      </div>
    </div>
  );
}

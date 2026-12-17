import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { Order, OrderStatus, TableRow, Visit } from '../../lib/types';
import { eur, minutesSince, timeHM, tx } from '../../lib/util';
import { AccountBar, AreaLinks, BasicNote, StaffGate, type StaffCtx } from '../../staff/shared/StaffGate';
import { ROLE } from '../../staff/shared/auth';
import { ST, WAITER_QUICK, alertError, call, guestTranslation, lineName, msgText, orderTotal, phrase, type Svc } from '../../staff/views';
import { day, getStaffLang, langName, t } from '../../staff/i18n';
import { SoldOut } from '../../staff/shared/SoldOut';
import '../../styles/kellner.css';

/**
 * Kellner-App (/kellner): eigene Seite für den Service, am Handy zu bedienen.
 * Aufbau wie in der Demo: Tische · Bestellungen · Chat · Karte (ausverkauft).
 */
export default function KellnerApp() {
  return <StaffGate area="kellner">{(ctx) => <Kellner ctx={ctx} />}</StaffGate>;
}

const B = '/kellner';

function Kellner({ ctx }: { ctx: StaffCtx }) {
  const { svc, me } = ctx;
  const [menuOpen, setMenuOpen] = useState(false);
  const open = svc.data.orders.filter((o) => o.status === 'new' || o.status === 'ready').length;
  const unread = svc.data.messages.filter((m) => m.sender === 'guest' && !m.read_by_staff).length;
  const bills = svc.data.visits.filter((v) => v.status === 'bill_requested').length;

  return (
    <div className="w-root ab-light">
      <header className="w-head">
        <div className="w-top">
          <div className="w-brand"><span className="s-mark">ab</span>
            <div><b>{svc.data.restaurant?.name || '…'}</b><small>{t('Service')} · {me.display_name}{me.role !== 'waiter' ? ` (${t(ROLE[me.role])})` : ''}</small></div>
          </div>
          <div className="w-top-r">
            <span className={`w-live ${svc.live ? 'on' : ''}`} title={svc.live ? t('Live verbunden') : t('Verbinde…')}>{svc.live ? t('Live') : t('Offline')}</span>
            <button className="w-menu-btn" onClick={() => setMenuOpen((x) => !x)} aria-expanded={menuOpen} aria-label={t('Menü')}>☰</button>
          </div>
        </div>
        {menuOpen && <div className="w-drawer"><AccountBar ctx={ctx} /><AreaLinks ctx={ctx} current="kellner" /></div>}
        {!ctx.basic && (
          <nav className="w-tabs">
            <NavLink to={`${B}/tische`}>{t('Tische')}{bills > 0 && <i>{bills}</i>}</NavLink>
            <NavLink to={`${B}/bestellungen`}>{t('Bestellungen')}{open > 0 && <i>{open}</i>}</NavLink>
            <NavLink to={`${B}/chat`}>{t('Chat')}{unread > 0 && <i>{unread}</i>}</NavLink>
            <NavLink to={`${B}/karte`}>{t('Karte')}</NavLink>
          </nav>
        )}
      </header>
      <main className="w-main">
        {ctx.basic ? <><BasicNote /><SoldOut svc={svc} /></> : (
          <Routes>
            <Route index element={<Navigate to="tische" replace />} />
            <Route path="tische" element={<TableGrid svc={svc} />} />
            <Route path="tische/:tableId" element={<TableView svc={svc} />} />
            <Route path="tische/:tableId/bestellen" element={<TableView svc={svc} pad />} />
            <Route path="bestellungen" element={<OrderList svc={svc} />} />
            <Route path="chat" element={<ChatList svc={svc} />} />
            <Route path="chat/:tableId" element={<ChatView svc={svc} />} />
            <Route path="karte" element={<SoldOut svc={svc} />} />
            <Route path="*" element={<Navigate to={`${B}/tische`} replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}

type TState = 'free' | 'busy' | 'new' | 'ready' | 'bill';
function tableState(svc: Svc, tb: TableRow): { v?: Visit; state: TState } {
  const v = svc.data.visits.find((x) => x.table_id === tb.id);
  if (!v) return { state: 'free' };
  const os = svc.data.orders.filter((o) => o.visit_id === v.id);
  if (v.status === 'bill_requested') return { v, state: 'bill' };
  if (os.some((o) => o.status === 'new')) return { v, state: 'new' };
  if (os.some((o) => o.status === 'ready')) return { v, state: 'ready' };
  return { v, state: 'busy' };
}

// ================================================================ Tische
function TableGrid({ svc }: { svc: Svc }) {
  const nav = useNavigate();
  const label = (s: TState, v?: Visit) => s === 'bill' ? (v?.pay_at === 'counter' ? t('Kommt zur Kasse') : t('Rechnung!'))
    : s === 'new' ? t('Neue Bestellung') : s === 'ready' ? t('Abholbereit') : s === 'busy' ? `${t('{n} Pers.', { n: v?.guests })}${v?.guest_name ? ` · ${v.guest_name}` : ''}` : t('frei');
  return (
    <>
      <div className="w-legend">
        <span><i className="free" />{t('frei')}</span><span><i className="busy" />{t('besetzt')}</span>
        <span><i className="new" />{t('neue Bestellung')}</span><span><i className="ready" />{t('abholbereit')}</span><span><i className="bill" />{t('will zahlen')}</span>
      </div>
      <div className="w-grid">
        {svc.data.tables.map((tb) => {
          const { v, state } = tableState(svc, tb);
          const unread = v ? svc.data.messages.some((m) => m.visit_id === v.id && m.sender === 'guest' && !m.read_by_staff) : false;
          return (
            <button key={tb.id} className={`w-t ${state}`} onClick={() => nav(`${B}/tische/${tb.id}`)}>
              <b>{tb.number}</b>
              <span>{label(state, v)}</span>
              {v && <small>{t('seit {t}', { t: timeHM(v.created_at) })}{unread ? ' · 💬' : ''}</small>}
              {state !== 'free' && state !== 'busy' && <i className="pulse" />}
            </button>
          );
        })}
      </div>
      <p className="w-note">{t('Tippen Sie auf einen Tisch, um Bestellungen zu sehen, aufzunehmen oder zu kassieren.')}</p>
    </>
  );
}

interface Regular { id: string; name: string | null; visits: number; since: string; note: string | null; favorites: string[] }

function TableView({ svc, pad }: { svc: Svc; pad?: boolean }) {
  const { tableId } = useParams();
  const nav = useNavigate();
  const table = svc.data.tables.find((x) => x.id === tableId);
  const visit = table ? svc.data.visits.find((v) => v.table_id === table.id) : undefined;
  const [regular, setRegular] = useState<Regular | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  useEffect(() => {
    setRegular(null);
    if (!visit?.guest_profile_id) return;
    supabase.rpc('staff_regular', { p_visit: visit.id }).then(({ data }) => { setRegular(data as Regular | null); setNoteDraft((data as Regular | null)?.note || ''); });
  }, [visit?.id, visit?.guest_profile_id]);
  if (!svc.data.restaurant) return <p className="w-empty">{t('Lädt…')}</p>;
  if (!table) return <Navigate to={`${B}/tische`} replace />;
  if (pad) return <OrderPad svc={svc} table={table} visit={visit} onDone={() => nav(`${B}/tische/${table.id}`)} />;

  const orders = visit ? svc.data.orders.filter((o) => o.visit_id === visit.id) : [];
  const total = visit ? orderTotal(svc, visit.id) : 0;
  const tip = visit ? Math.round(total * visit.tip_percent / 100) : 0;
  const msgs = visit ? svc.data.messages.filter((m) => m.visit_id === visit.id) : [];
  const unread = msgs.filter((m) => m.sender === 'guest' && !m.read_by_staff).length;

  async function close() {
    if (!visit || !table) return;
    if (!window.confirm(t('Tisch {n} bezahlt und freigeben?', { n: table.number }))) return;
    if (await call('staff_close_visit', { p_visit: visit.id })) { svc.reload(); nav(`${B}/tische`); }
  }
  async function saveNote() {
    if (!regular) return;
    const { error } = await supabase.from('guest_profiles').update({ note: noteDraft.trim() || null }).eq('id', regular.id);
    if (error) alertError(error.message); else setRegular({ ...regular, note: noteDraft.trim() || null });
  }

  return (
    <div className="w-detail">
      <Link className="w-back" to={`${B}/tische`}>‹ {t('Alle Tische')}</Link>
      <h2 className="w-h">{t('Tisch {n}', { n: table.number })}</h2>
      <p className="w-sub">
        {visit ? <>
          {visit.guest_name || t('Gäste')} · {t('{n} Pers.', { n: visit.guests })} · {t('seit {t}', { t: timeHM(visit.created_at) })} · {visit.opened_by === 'guest' ? t('per QR') : t('vom Service')}
          {visit.language !== getStaffLang() && ` · ${t('spricht {l}', { l: langName(visit.language) })}`}
          {visit.status === 'bill_requested' && <b className="w-warn"> · {t('möchte zahlen')}</b>}
        </> : t('Frei · {n} Plätze', { n: table.seats })}
      </p>

      {regular && (
        <div className="w-regular">
          <b>{t('★ Stammgast: {n}', { n: regular.name || t('ohne Namen') })}</b>
          <small>{t('{n}. Besuch · Gast seit {d}', { n: regular.visits, d: day(regular.since) })}</small>
          {regular.favorites.length > 0 && <small>{t('Bestellt gern: {l}', { l: regular.favorites.join(', ') })}</small>}
          <div className="w-row"><input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} maxLength={300} placeholder={t('Notiz, z. B. Tisch am Fenster, keine Nüsse')} />
            <button className="wbtn sec sm" disabled={noteDraft === (regular.note || '')} onClick={saveNote}>{t('Speichern')}</button></div>
        </div>
      )}
      {visit?.status === 'bill_requested' && <div className="w-paybox">{visit.pay_at === 'counter' ? t('Gast kommt zum Bezahlen an die Kasse. Beleg aus der Kasse geben.') : t('Gast möchte am Tisch bezahlen. Beleg aus der Kasse mitbringen.')}</div>}

      {orders.length ? orders.map((o) => <OrderCard key={o.id} svc={svc} order={o} />) : <p className="w-empty">{t('Noch keine Bestellung an diesem Tisch.')}</p>}

      <div className="w-actions">
        {visit && orders.length > 0 && (
          <div className="w-bill">
            <div><span>{t('Summe')}</span><b>{eur(total)}</b></div>
            {tip > 0 && <div><span>{t('Trinkgeld ({p} %)', { p: visit.tip_percent })}</span><b>{eur(tip)}</b></div>}
          </div>
        )}
        <Link className="wbtn" to={`${B}/tische/${table.id}/bestellen`}>{t('＋ Bestellung aufnehmen')}</Link>
        {visit && <Link className="wbtn sec" to={`${B}/chat/${table.id}`}>{t('Chat mit dem Gast')}{unread > 0 && <i className="w-badge">{unread}</i>}</Link>}
        {visit && <button className={`wbtn ${visit.status === 'bill_requested' ? 'amber' : 'sec'}`} onClick={close}>{t('Bezahlt · Tisch freigeben')}</button>}
        {visit && <p className="w-note">{t('Abrechnung über Ihre Kasse. Diese App erstellt keine Belege.')}</p>}
      </div>
    </div>
  );
}

function OrderCard({ svc, order }: { svc: Svc; order: Order }) {
  const table = svc.data.tables.find((x) => x.id === order.table_id);
  const lines = svc.data.items.filter((i) => i.order_id === order.id);
  const hasKitchen = lines.some((i) => i.station === 'kitchen');
  const set = async (s: OrderStatus) => { if (await call('staff_set_order_status', { p_order: order.id, p_status: s })) svc.reload(); };
  const pill: Record<OrderStatus, string> = { new: 'neu', accepted: 'kueche', ready: 'fertig', served: 'serviert', cancelled: 'serviert' };
  return (
    <article className="w-card">
      <header><h4>{t('Tisch {n}', { n: table?.number })} · #{order.number}</h4><span className={`pill ${pill[order.status]}`}>{order.status === 'ready' ? t('Abholbereit') : t(ST[order.status])}</span></header>
      <ul>{lines.map((l) => <li key={l.id}><b>{l.qty}×</b><span>{lineName(svc, l)}{l.station === 'bar' && <em className="w-bar">Bar</em>}{l.note && <small>{l.note}</small>}</span></li>)}</ul>
      {order.note && <p className="w-meta strong">{t('Hinweis')}: {order.note}</p>}
      <p className="w-meta">{timeHM(order.created_at)} · {order.source === 'guest' ? t('vom Gast per QR') : t('vom Service aufgenommen')}{order.status === 'accepted' ? ` · ${minutesSince(order.accepted_at || order.created_at)} min` : ''}</p>
      <div className="w-btns">
        {order.status === 'new' && <button className="wbtn" onClick={() => set(hasKitchen ? 'accepted' : 'ready')}>{hasKitchen ? t('Annehmen · an Küche') : t('Bestätigen')}</button>}
        {order.status === 'ready' && <button className="wbtn green" onClick={() => set('served')}>{t('Serviert')}</button>}
        {order.status === 'accepted' && <button className="wbtn sec" onClick={() => set('served')}>{hasKitchen ? t('Direkt serviert') : t('Serviert')}</button>}
        {(order.status === 'new' || order.status === 'accepted') && <button className="wbtn ghost" onClick={() => window.confirm(t('Bestellung #{n} stornieren?', { n: order.number })) && set('cancelled')}>{t('Stornieren')}</button>}
      </div>
    </article>
  );
}

/** Der Kellner nimmt eine Bestellung auf (Gast mit Papierkarte). */
function OrderPad({ svc, table, visit, onDone }: { svc: Svc; table: TableRow; visit?: Visit; onDone: () => void }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [guests, setGuests] = useState(2);
  const [busy, setBusy] = useState(false);
  const items = svc.data.menu;
  const lines = Object.entries(cart).filter(([, q]) => q > 0);
  const count = lines.reduce((a, [, q]) => a + q, 0);
  const sum = lines.reduce((a, [id, q]) => a + (items.find((i) => i.id === id)?.price_cents || 0) * q, 0);

  async function submit() {
    setBusy(true);
    let vid = visit?.id;
    if (!vid) {
      const { data, error } = await supabase.rpc('staff_open_visit', { p_table: table.id, p_guests: guests });
      if (error) { setBusy(false); alertError(error.message); return; }
      vid = data as string;
    }
    const { error } = await supabase.rpc('staff_place_order', { p_visit: vid, p_items: lines.map(([item_id, qty]) => ({ item_id, qty })), p_note: note.trim() || null });
    setBusy(false);
    if (error) { alertError(error.message); return; }
    svc.reload(); onDone();
  }

  return (
    <div className="w-pad">
      <button className="w-back" onClick={onDone}>‹ {t('Tisch {n}', { n: table.number })}</button>
      <h2 className="w-h">{t('Bestellung aufnehmen')}</h2>
      <p className="w-sub">{t('Tisch {n} · geht direkt an die Küche', { n: table.number })}</p>
      {!visit && (
        <div className="w-people"><span>{t('Personen')}</span>
          <button onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label={t('Weniger')}>−</button><b>{guests}</b>
          <button onClick={() => setGuests((g) => Math.min(30, g + 1))} aria-label={t('Mehr')}>+</button>
        </div>
      )}
      {svc.data.cats.map((c) => {
        const list = items.filter((i) => i.category_id === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id}>
            <p className="w-cat">{tx(c.name, getStaffLang())}</p>
            {list.map((i) => {
              const q = cart[i.id] || 0;
              return (
                <div key={i.id} className={`w-pick ${i.sold_out ? 'out' : ''}`}>
                  <div><b>{tx(i.name, getStaffLang())}</b><span>{eur(i.price_cents)}{i.sold_out ? ` · ${t('Ausverkauft')}` : ''}</span></div>
                  <div className="ctl">
                    {q > 0 && <><button onClick={() => setCart((x) => ({ ...x, [i.id]: q - 1 }))} aria-label={t('Weniger')}>−</button><b>{q}</b></>}
                    <button className="p" disabled={i.sold_out} onClick={() => setCart((x) => ({ ...x, [i.id]: q + 1 }))} aria-label={t('Mehr')}>+</button>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
      <div className="w-sticky">
        <input className="w-input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t('Hinweis für die Küche (optional)')} />
        <button className="wbtn" disabled={busy || !count} onClick={submit}>
          {count ? t('An Küche senden · {n} · {s}', { n: count, s: eur(sum) }) : t('Gerichte wählen')}
        </button>
      </div>
    </div>
  );
}

// ================================================================ Bestellungen
function OrderList({ svc }: { svc: Svc }) {
  const rank: Record<OrderStatus, number> = { ready: 0, new: 1, accepted: 2, served: 3, cancelled: 4 };
  const list = svc.data.orders.filter((o) => o.status !== 'served' && o.status !== 'cancelled')
    .sort((a, b) => rank[a.status] - rank[b.status] || b.created_at.localeCompare(a.created_at));
  return list.length ? <>{list.map((o) => <OrderCard key={o.id} svc={svc} order={o} />)}</>
    : <p className="w-empty">{t('Keine offenen Bestellungen. Sobald ein Gast bestellt, erscheint sie hier.')}</p>;
}

// ================================================================ Chat
function ChatList({ svc }: { svc: Svc }) {
  const rows = svc.data.visits.map((v) => {
    const ms = svc.data.messages.filter((m) => m.visit_id === v.id);
    return { v, table: svc.data.tables.find((x) => x.id === v.table_id), last: ms[ms.length - 1], unread: ms.filter((m) => m.sender === 'guest' && !m.read_by_staff).length };
  }).filter((r) => r.last && r.table).sort((a, b) => (b.last!.created_at).localeCompare(a.last!.created_at));
  if (!rows.length) return <p className="w-empty">{t('Noch keine Nachrichten von Gästen.')}</p>;
  return (
    <div className="w-chatlist">
      {rows.map(({ v, table, last, unread }) => (
        <Link key={v.id} to={`${B}/chat/${table!.id}`}>
          <div><b>{t('Tisch {n}', { n: table!.number })}{v.guest_name ? ` · ${v.guest_name}` : ''}</b><span>{last!.sender === 'guest' && guestTranslation(last!) ? guestTranslation(last!) : msgText(last!)}</span></div>
          {unread > 0 && <i className="w-badge">{unread}</i>}
        </Link>
      ))}
    </div>
  );
}

function ChatView({ svc }: { svc: Svc }) {
  const { tableId } = useParams();
  const [text, setText] = useState('');
  const table = svc.data.tables.find((x) => x.id === tableId);
  const visit = table ? svc.data.visits.find((v) => v.table_id === table.id) : undefined;
  const msgs = visit ? svc.data.messages.filter((m) => m.visit_id === visit.id) : [];
  const unread = msgs.some((m) => m.sender === 'guest' && !m.read_by_staff);
  useEffect(() => { if (visit && unread) call('staff_mark_read', { p_visit: visit.id }).then(() => svc.reload()); }, [visit, unread, svc]);
  useEffect(() => { window.scrollTo(0, document.body.scrollHeight); }, [msgs.length]);
  if (!svc.data.restaurant) return <p className="w-empty">{t('Lädt…')}</p>;
  if (!table || !visit) return <Navigate to={`${B}/chat`} replace />;

  async function send(key?: string) {
    if (!visit || (!key && !text.trim())) return;
    if (await call('staff_send_message', { p_visit: visit.id, p_body: key ? null : text.trim(), p_phrase_key: key || null })) {
      if (!key) setText('');
      svc.reload();
    }
  }
  return (
    <div className="w-chatview">
      <Link className="w-back" to={`${B}/chat`}>‹ {t('Alle Chats')}</Link>
      <h2 className="w-h">{t('Tisch {n}', { n: table.number })}</h2>
      {visit.language !== getStaffLang() && <p className="w-sub">{t('(Gast liest auf {l}, Nachrichten werden übersetzt)', { l: langName(visit.language) })}</p>}
      <div className="w-chat">
        {msgs.map((m) => (
          <div key={m.id} className={`w-bub ${m.sender}`}>
            <p>{m.sender === 'guest' && guestTranslation(m) ? guestTranslation(m) : msgText(m)}</p>
            {m.sender === 'guest' && guestTranslation(m) && <small>Original: {m.body}</small>}
            {m.sender === 'staff' && m.translation && Object.entries(m.translation).map(([l, tr]) => <small key={l}>{l.toUpperCase()}: {tr}</small>)}
            <time>{timeHM(m.created_at)}</time>
          </div>
        ))}
      </div>
      <div className="w-compose">
        <div className="chips">{WAITER_QUICK.map((k) => <button key={k} onClick={() => send(k)}>{phrase(k)}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t('Antwort an Tisch {n}', { n: table.number })} aria-label={t('Antwort')} />
          <button disabled={!text.trim()}>{t('Senden')}</button>
        </form>
      </div>
    </div>
  );
}

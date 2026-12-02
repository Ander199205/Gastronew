import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase';
import { GUEST_I18N } from '../i18n/guest';
import type { Message, Order, OrderStatus, TableRow, Visit } from '../lib/types';
import { eur, fill, guestUrl, minutesSince, timeHM, tx } from '../lib/util';
import type { useService } from './useService';
import { day, getStaffLang, langName, t } from './i18n';

type Svc = ReturnType<typeof useService>;

const ST: Record<OrderStatus, string> = { new: 'Neu', accepted: 'In der Küche', ready: 'Fertig', served: 'Serviert', cancelled: 'Storniert' };
const WAITER_QUICK = ['w_coming', 'w_onway', 'w_bring', 'w_gf'];
const SYS: Record<string, string> = {
  sys_checkin: '{name} hat eingecheckt ({guests} Pers.)',
  sys_bill: 'Rechnung angefordert (Trinkgeld {tip} %){where}',
  sys_closed: 'Bezahlt, Tisch freigegeben',
};

/** Frase rápida del cliente o del camarero en el idioma del personal. */
const phrase = (k: string) => GUEST_I18N[getStaffLang()]?.[k] || GUEST_I18N.de[k] || k;

/** Texto de un mensaje en el idioma del personal (frases rápidas y de sistema por clave). */
function msgText(m: Message) {
  if (m.phrase_key) {
    const args = { ...(m.phrase_args || {}) } as Record<string, unknown>;
    if (m.phrase_key === 'sys_checkin' && !args.name) args.name = t('Gast');
    if (m.phrase_key === 'sys_checkin' && args.regular) args.name = t('{name} (Stammgast)', { name: args.name });
    if (m.phrase_key === 'sys_bill') args.where = ` · ${args.at === 'counter' ? t('zahlt an der Kasse') : t('zahlt am Tisch')}`;
    return SYS[m.phrase_key] ? t(SYS[m.phrase_key], args) : fill(phrase(m.phrase_key), args);
  }
  return m.body || '';
}
/** Traducción de un mensaje del cliente: la del idioma del personal o, si no hay, la del idioma del restaurante. */
const guestTranslation = (m: Message) => m.translation?.[getStaffLang()] || Object.values(m.translation || {})[0];

async function call(fn: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(fn, args);
  if (error) alertError(error.message);
  return !error;
}
function alertError(m: string) {
  const txt = m.startsWith('sold_out') ? t('Ein Gericht ist ausverkauft.') : m === 'forbidden' ? t('Keine Berechtigung.') : t('Fehler: {m}', { m });
  window.alert(txt);
}

/** Nombre del plato en el idioma del personal (si la carta lo tiene); si no, el guardado en el pedido. */
function lineName(svc: Svc, l: { item_id?: string | null; name: string }) {
  const it = l.item_id ? svc.data.menu.find((i) => i.id === l.item_id) : undefined;
  return it ? tx(it.name, getStaffLang()) || l.name : l.name;
}

function orderTotal(svc: Svc, visitId: string) {
  const oids = new Set(svc.data.orders.filter((o) => o.visit_id === visitId && o.status !== 'cancelled').map((o) => o.id));
  return svc.data.items.filter((i) => oids.has(i.order_id)).reduce((a, i) => a + i.qty * i.unit_price_cents, 0);
}

// ================================================================ Tische
export function Tables({ svc }: { svc: Svc }) {
  const { tableId } = useParams();
  const nav = useNavigate();
  const { tables, visits, orders, messages } = svc.data;
  const visitOf = (t: TableRow) => visits.find((v) => v.table_id === t.id);
  const selected = tables.find((t) => t.id === tableId);

  return (
    <div className={`s-split ${selected ? 'has-detail' : ''}`}>
      <section className="s-grid">
        {tables.map((tb) => {
          const v = visitOf(tb);
          const newO = v ? orders.filter((o) => o.visit_id === v.id && o.status === 'new').length : 0;
          const ready = v ? orders.filter((o) => o.visit_id === v.id && o.status === 'ready').length : 0;
          const unread = v ? messages.filter((m) => m.visit_id === v.id && m.sender === 'guest' && !m.read_by_staff).length : 0;
          const state = !v ? 'free' : v.status === 'bill_requested' ? 'bill' : newO ? 'new' : 'busy';
          return (
            <button key={tb.id} className={`s-table st-${state} ${tb.id === tableId ? 'sel' : ''}`} onClick={() => nav(`/app/tische/${tb.id}`)}>
              <span className="n">{tb.number}</span>
              <span className="l">
                {!v ? t('Frei · {n} Plätze', { n: tb.seats }) : v.status === 'bill_requested' ? (v.pay_at === 'counter' ? t('Kommt zur Kasse') : t('Rechnung!')) : `${v.guest_name || t('Gäste')} · ${t('{n} Pers.', { n: v.guests })}`}
              </span>
              {v && <span className="t">{t('seit {t}', { t: timeHM(v.created_at) })} · {eur(orderTotal(svc, v.id))}</span>}
              <span className="badges">
                {newO > 0 && <i className="b-new">{t('{n} neu', { n: newO })}</i>}
                {ready > 0 && <i className="b-ready">{t('{n} fertig', { n: ready })}</i>}
                {unread > 0 && <i className="b-msg">💬 {unread}</i>}
              </span>
            </button>
          );
        })}
      </section>
      {selected && <TableDetail key={selected.id} svc={svc} table={selected} visit={visitOf(selected)} onClose={() => nav('/app/tische')} />}
    </div>
  );
}

interface Regular { id: string; name: string | null; visits: number; since: string; note: string | null; favorites: string[] }

function TableDetail({ svc, table, visit, onClose }: { svc: Svc; table: TableRow; visit?: Visit; onClose: () => void }) {
  const [pad, setPad] = useState(false);
  const [text, setText] = useState('');
  const msgs = visit ? svc.data.messages.filter((m) => m.visit_id === visit.id) : [];
  const orders = visit ? svc.data.orders.filter((o) => o.visit_id === visit.id) : [];
  const unread = msgs.some((m) => m.sender === 'guest' && !m.read_by_staff);

  useEffect(() => { if (visit && unread) call('staff_mark_read', { p_visit: visit.id }); }, [visit, unread]);

  async function send(phrase?: string) {
    if (!visit) return;
    if (!phrase && !text.trim()) return;
    if (await call('staff_send_message', { p_visit: visit.id, p_body: phrase ? null : text.trim(), p_phrase_key: phrase || null })) {
      if (!phrase) setText('');
      svc.reload();
    }
  }
  async function close() {
    if (!visit) return;
    if (!window.confirm(t('Tisch {n} bezahlt und freigeben?', { n: table.number }))) return;
    if (await call('staff_close_visit', { p_visit: visit.id })) { svc.reload(); onClose(); }
  }
  const [regular, setRegular] = useState<Regular | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  useEffect(() => {
    setRegular(null);
    if (!visit?.guest_profile_id) return;
    supabase.rpc('staff_regular', { p_visit: visit.id }).then(({ data }) => { setRegular(data as Regular | null); setNoteDraft((data as Regular | null)?.note || ''); });
  }, [visit?.id, visit?.guest_profile_id]);
  async function saveNote() {
    if (!regular) return;
    const { error } = await supabase.from('guest_profiles').update({ note: noteDraft.trim() || null }).eq('id', regular.id);
    if (error) alertError(error.message); else setRegular({ ...regular, note: noteDraft.trim() || null });
  }
  const total = visit ? orderTotal(svc, visit.id) : 0;
  const tipCents = visit ? Math.round(total * visit.tip_percent / 100) : 0;

  return (
    <aside className="s-detail">
      <div className="s-detail-head">
        <button className="s-back" onClick={onClose} aria-label={t('Zurück')}>←</button>
        <div><h2>{t('Tisch {n}', { n: table.number })}</h2>
          {visit ? <small>{visit.guest_name || t('Gäste')} · {t('{n} Pers.', { n: visit.guests })} · {t('seit {t}', { t: timeHM(visit.created_at) })} · {visit.opened_by === 'guest' ? t('per QR') : t('vom Service')}{visit.language !== getStaffLang() ? ` · ${t('spricht {l}', { l: langName(visit.language) })}` : ''}</small> : <small>{t('Frei')}</small>}
        </div>
      </div>

      {regular && !pad && (
        <div className="s-regular">
          <b>{t('★ Stammgast: {n}', { n: regular.name || t('ohne Namen') })}</b>
          <small>{t('{n}. Besuch · Gast seit {d}', { n: regular.visits, d: day(regular.since) })}</small>
          {regular.favorites.length > 0 && <small>{t('Bestellt gern: {l}', { l: regular.favorites.join(', ') })}</small>}
          <div className="s-compose"><input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} maxLength={300} placeholder={t('Notiz, z. B. Tisch am Fenster, keine Nüsse')} />
            <button className="s-btn sm" disabled={noteDraft === (regular.note || '')} onClick={saveNote}>{t('Speichern')}</button></div>
        </div>
      )}
      {visit?.status === 'bill_requested' && !pad && <div className="s-paybox">{visit.pay_at === 'counter' ? t('Gast kommt zum Bezahlen an die Kasse. Beleg aus der Kasse geben.') : t('Gast möchte am Tisch bezahlen. Beleg aus der Kasse mitbringen.')}</div>}
      {pad ? <OrderPad svc={svc} table={table} visit={visit} onDone={() => setPad(false)} /> : <>
        <button className="s-btn primary wide" onClick={() => setPad(true)}>{t('＋ Bestellung aufnehmen')}</button>

        {orders.length > 0 && <h3>{t('Bestellungen')}</h3>}
        {orders.map((o) => <OrderCard key={o.id} svc={svc} order={o} compact />)}

        {visit && <>
          <h3>{t('Chat mit dem Gast')}{visit.language !== getStaffLang() && <small> {t('(Gast liest auf {l}, Nachrichten werden übersetzt)', { l: visit.language.toUpperCase() })}</small>}</h3>
          <div className="s-chat">
            {msgs.map((m) => (
              <div key={m.id} className={`s-bub ${m.sender}`}>
                <p>{m.sender === 'guest' && guestTranslation(m) ? guestTranslation(m) : msgText(m)}</p>
                {m.sender === 'guest' && guestTranslation(m) && <small className="s-orig">Original: {m.body}</small>}
                {m.sender === 'staff' && m.translation && Object.entries(m.translation).map(([l, tr]) => <small key={l} className="s-orig">{l.toUpperCase()}: {tr}</small>)}
                <time>{timeHM(m.created_at)}</time>
              </div>
            ))}
          </div>
          {(visit.opened_by === 'guest' || msgs.some((m) => m.sender === 'guest')) && <>
            <div className="s-chips">{WAITER_QUICK.map((k) => <button key={k} onClick={() => send(k)}>{phrase(k)}</button>)}</div>
            <form className="s-compose" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t('Nachricht an den Gast')} />
              <button className="s-btn primary" disabled={!text.trim()}>{t('Senden')}</button>
            </form>
          </>}

          <div className="s-bill">
            <div><span>{t('Summe')}</span><b>{eur(total)}</b></div>
            {tipCents > 0 && <div><span>{t('Trinkgeld ({p} %)', { p: visit.tip_percent })}</span><b>{eur(tipCents)}</b></div>}
            <p>{t('Abrechnung über Ihre Kasse. Diese App erstellt keine Belege.')}</p>
            <button className={`s-btn wide ${visit.status === 'bill_requested' ? 'primary' : ''}`} onClick={close}>{t('Bezahlt · Tisch freigeben')}</button>
          </div>
        </>}
      </>}
    </aside>
  );
}

function OrderCard({ svc, order, compact, kitchen }: { svc: Svc; order: Order; compact?: boolean; kitchen?: boolean }) {
  const table = svc.data.tables.find((t) => t.id === order.table_id);
  const lines = svc.data.items.filter((i) => i.order_id === order.id && (!kitchen || i.station === 'kitchen'));
  const hasKitchen = svc.data.items.some((i) => i.order_id === order.id && i.station === 'kitchen');
  const set = async (s: OrderStatus) => { if (await call('staff_set_order_status', { p_order: order.id, p_status: s })) svc.reload(); };
  const since = minutesSince(order.accepted_at || order.created_at);
  return (
    <article className={`s-order os-${order.status} ${kitchen && since >= 15 ? 'late' : ''}`}>
      <header>
        <b>#{order.number} · {t('Tisch {n}', { n: table?.number })}</b>
        <span>{order.source === 'guest' ? 'QR' : t('Service')} · {timeHM(order.created_at)}{kitchen ? ` · ${since} min` : ''}</span>
        {!kitchen && <em>{t(ST[order.status])}</em>}
      </header>
      <ul>
        {lines.map((l) => (
          <li key={l.id}><b>{l.qty}×</b> {lineName(svc, l)}{!kitchen && l.station === 'bar' && <span className="bar">Bar</span>}{l.note && <small>{l.note}</small>}</li>
        ))}
      </ul>
      {order.note && <p className="note">„{order.note}“</p>}
      <footer>
        {kitchen ? <button className="s-btn primary wide big" onClick={() => set('ready')}>{t('Fertig ✓')}</button> : <>
          {order.status === 'new' && <button className="s-btn primary" onClick={() => set(hasKitchen ? 'accepted' : 'ready')}>{hasKitchen ? t('Bestätigen → Küche') : t('Bestätigen')}</button>}
          {order.status === 'accepted' && !hasKitchen && <button className="s-btn primary" onClick={() => set('served')}>{t('Serviert')}</button>}
          {order.status === 'ready' && <button className="s-btn primary" onClick={() => set('served')}>{t('Serviert')}</button>}
          {!compact && order.status === 'accepted' && hasKitchen && <span className="wait">{t('Küche bereitet zu…')}</span>}
          {(order.status === 'new' || order.status === 'accepted') && <button className="s-btn ghost" onClick={() => window.confirm(t('Bestellung #{n} stornieren?', { n: order.number })) && set('cancelled')}>{t('Stornieren')}</button>}
        </>}
      </footer>
    </article>
  );
}

/** El camarero apunta un pedido (cliente con carta de papel). */
function OrderPad({ svc, table, visit, onDone }: { svc: Svc; table: TableRow; visit?: Visit; onDone: () => void }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');
  const [guests, setGuests] = useState(2);
  const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState<string>(svc.data.cats[0]?.id || '');
  const items = svc.data.menu;
  const lines = Object.entries(cart).filter(([, q]) => q > 0);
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
    <div className="s-pad">
      <div className="s-pad-head"><h3>{t('Bestellung für Tisch {n}', { n: table.number })}</h3><button className="s-btn ghost sm" onClick={onDone}>{t('Abbrechen')}</button></div>
      {!visit && <label className="s-inline">{t('Personen')} <input type="number" min={1} max={30} value={guests} onChange={(e) => setGuests(+e.target.value || 1)} /></label>}
      <div className="s-chips">{svc.data.cats.map((c) => <button key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>{tx(c.name, getStaffLang())}</button>)}</div>
      <div className="s-pad-list">
        {items.filter((i) => i.category_id === cat).map((i) => {
          const q = cart[i.id] || 0;
          return (
            <div key={i.id} className={`s-pad-item ${i.sold_out ? 'out' : ''}`}>
              <span>{tx(i.name, getStaffLang())}<small>{eur(i.price_cents)}{i.sold_out ? ` · ${t('aus')}` : ''}</small></span>
              <div className="s-step">
                {q > 0 && <><button onClick={() => setCart((c) => ({ ...c, [i.id]: q - 1 }))}>−</button><b>{q}</b></>}
                <button className="p" disabled={i.sold_out} onClick={() => setCart((c) => ({ ...c, [i.id]: q + 1 }))}>+</button>
              </div>
            </div>
          );
        })}
      </div>
      <input className="s-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t('Hinweis für die Küche (optional)')} />
      <button className="s-btn primary wide" disabled={busy || !lines.length} onClick={submit}>
        {lines.length ? t('{n} Positionen senden · {s}', { n: lines.reduce((a, [, q]) => a + q, 0), s: eur(sum) }) : t('Gerichte wählen')}
      </button>
    </div>
  );
}

// ================================================================ Bestellungen
export function Orders({ svc }: { svc: Svc }) {
  const o = svc.data.orders;
  const cols: [string, Order[]][] = [
    [t('Neu'), o.filter((x) => x.status === 'new')],
    [t('Fertig zum Servieren'), o.filter((x) => x.status === 'ready')],
    [t('In Arbeit'), o.filter((x) => x.status === 'accepted')],
  ];
  return (
    <div className="s-cols">
      {cols.map(([title, list]) => (
        <section key={title}>
          <h2>{title} <span>{list.length}</span></h2>
          {list.length ? list.map((x) => <OrderCard key={x.id} svc={svc} order={x} />) : <p className="s-empty">{t('Nichts offen.')}</p>}
        </section>
      ))}
    </div>
  );
}

// ================================================================ Küche
export function Kitchen({ svc }: { svc: Svc }) {
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((x) => x + 1), 30000); return () => window.clearInterval(id); }, []);
  const list = svc.data.orders
    .filter((o) => o.status === 'accepted' && svc.data.items.some((i) => i.order_id === o.id && i.station === 'kitchen'))
    .sort((a, b) => (a.accepted_at || a.created_at).localeCompare(b.accepted_at || b.created_at));
  return (
    <div className="s-kds">
      {list.length ? list.map((o) => <OrderCard key={o.id} svc={svc} order={o} kitchen />) : <p className="s-empty big">{t('Keine offenen Bestellungen. 👨‍🍳')}</p>}
    </div>
  );
}

// ================================================================ Karte (ausverkauft)
export function MenuToggles({ svc }: { svc: Svc }) {
  return (
    <div className="s-menu">
      <p className="s-hint">{t('Tippen Sie auf ein Gericht, um es für heute als ausverkauft zu markieren. Gäste sehen es sofort.')}</p>
      {svc.data.cats.map((c) => (
        <section key={c.id}>
          <h3>{tx(c.name, getStaffLang())}</h3>
          {svc.data.menu.filter((i) => i.category_id === c.id).map((i) => (
            <button key={i.id} className={`s-toggle ${i.sold_out ? 'off' : ''}`}
              onClick={async () => { if (await call('staff_set_sold_out', { p_item: i.id, p_sold_out: !i.sold_out })) svc.reload(); }}>
              <span>{tx(i.name, getStaffLang())}</span><em>{i.sold_out ? t('Ausverkauft') : t('Verfügbar')}</em>
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}

// ================================================================ QR-Codes
export function QrCodes({ svc }: { svc: Svc }) {
  const slug = svc.data.restaurant?.slug;
  const [imgs, setImgs] = useState<Record<string, string>>({});
  const links = useMemo(() => Object.fromEntries(svc.data.tables.map((t) => [t.id, guestUrl(`/r/${slug}/mesa/${t.number}?k=${t.qr_key}`)])), [svc.data.tables, slug]);
  useEffect(() => {
    if (!slug) return;
    Promise.all(Object.entries(links).map(async ([id, url]) => [id, await QRCode.toDataURL(url, { margin: 1, width: 360 })] as const))
      .then((r) => setImgs(Object.fromEntries(r)));
  }, [links, slug]);
  return (
    <div className="s-qr">
      <div className="s-qr-head no-print">
        <p className="s-hint">{t('Jeder Tisch hat einen eigenen Code mit geheimem Schlüssel. So kann niemand von außerhalb „an Tisch 7“ bestellen. Drucken, ausschneiden und auf die Tische stellen.')}</p>
        <button className="s-btn primary" onClick={() => window.print()}>{t('Drucken')}</button>
      </div>
      <div className="s-qr-grid">
        {svc.data.tables.map((tb) => (
          <figure key={tb.id} className="s-qr-card">
            <figcaption><b>{svc.data.restaurant?.name}</b><span>{t('Tisch {n}', { n: tb.number })}</span></figcaption>
            {imgs[tb.id] ? <img src={imgs[tb.id]} alt={`QR · ${t('Tisch {n}', { n: tb.number })}`} /> : <div className="ph" />}
            <small>{t('Scannen · Speisekarte · Bestellen')}</small>
            <a className="no-print" href={links[tb.id]} target="_blank" rel="noreferrer">{t('Link öffnen')}</a>
          </figure>
        ))}
      </div>
    </div>
  );
}

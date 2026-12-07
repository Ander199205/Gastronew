import { useEffect, useRef, useState } from 'react';
import type { Order, OrderStatus } from '../../lib/types';
import { beep, minutesSince, timeHM } from '../../lib/util';
import { AccountBar, AreaLinks, BasicNote, StaffGate, type StaffCtx } from '../../staff/shared/StaffGate';
import { SoldOut } from '../../staff/shared/SoldOut';
import { call, lineName, type Svc } from '../../staff/views';
import { t } from '../../staff/i18n';
import '../../styles/kueche.css';

/**
 * Küchen-Bildschirm (/kueche): eigene Seite für Tablet oder Bildschirm in der Küche.
 * Wie in der Demo: drei Spalten (Neu beim Kellner · In Arbeit · Abholbereit), große Bons, Ton bei neuem Bon.
 */
export default function KuecheApp() {
  return <StaffGate area="kueche">{(ctx) => <Kueche ctx={ctx} />}</StaffGate>;
}

const SOUND_KEY = 'abg:kueche-ton';

function Kueche({ ctx }: { ctx: StaffCtx }) {
  const { svc } = ctx;
  const [, tick] = useState(0);
  const [panel, setPanel] = useState<'none' | 'aus' | 'menu'>('none');
  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch { return true; } });
  useEffect(() => { const id = window.setInterval(() => tick((x) => x + 1), 30000); return () => window.clearInterval(id); }, []);

  // nur Bestellungen mit Speisen aus der Küche (Getränke macht die Bar)
  const food = (o: Order) => svc.data.items.some((i) => i.order_id === o.id && i.station === 'kitchen');
  const live = svc.data.orders.filter(food);
  const col = (s: OrderStatus) => live.filter((o) => o.status === s).sort((a, b) => (a.accepted_at || a.created_at).localeCompare(b.accepted_at || b.created_at));
  const cooking = col('accepted');

  // Ton, wenn ein neuer Bon in die Küche kommt
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(cooking.map((o) => o.id));
    if (seen.current && sound && cooking.some((o) => !seen.current!.has(o.id))) beep();
    seen.current = ids;
  }, [cooking, sound]);

  function toggleSound() {
    const next = !sound;
    setSound(next);
    try { localStorage.setItem(SOUND_KEY, next ? '1' : '0'); } catch { /* sin almacenamiento */ }
    if (next) beep();
  }

  return (
    <div className="kd-root">
      <header className="kd-head">
        <div className="kd-brand"><span className="s-mark">ab</span><h1>{t('Küche')}</h1>
          <span className="kd-rest">{svc.data.restaurant?.name || '…'} · {timeHM(new Date().toISOString())}</span>
        </div>
        <div className="kd-tools">
          <span className={`w-live ${svc.live ? 'on' : ''}`}>{svc.live ? t('Live') : t('Offline')}</span>
          <button className={`kd-btn ${sound ? 'on' : ''}`} onClick={toggleSound}>{sound ? t('Ton an') : t('Ton aus')}</button>
          <button className={`kd-btn ${panel === 'aus' ? 'on' : ''}`} onClick={() => setPanel(panel === 'aus' ? 'none' : 'aus')}>{t('Ausverkauft')}</button>
          <button className="kd-btn" onClick={() => setPanel(panel === 'menu' ? 'none' : 'menu')} aria-label={t('Menü')}>☰</button>
        </div>
      </header>
      {panel === 'menu' && <div className="kd-drawer"><AccountBar ctx={ctx} /><AreaLinks ctx={ctx} current="kueche" /></div>}
      {ctx.basic && <div className="kd-pad"><BasicNote /></div>}
      {panel === 'aus' ? (
        <div className="kd-pad kd-aus"><SoldOut svc={svc} dark /></div>
      ) : !ctx.basic && (
        <div className="kd-cols">
          <Column svc={svc} title={t('Neu beim Kellner')} list={col('new')} color="#e5484d" />
          <Column svc={svc} title={t('In Arbeit')} list={cooking} color="#c7791a" action />
          <Column svc={svc} title={t('Abholbereit')} list={col('ready')} color="#1f8a5b" />
        </div>
      )}
    </div>
  );
}

function Column({ svc, title, list, color, action }: { svc: Svc; title: string; list: Order[]; color: string; action?: boolean }) {
  return (
    <section className="kd-col">
      <h2>{title}<span>{list.length}</span></h2>
      {list.length ? list.map((o) => <Ticket key={o.id} svc={svc} order={o} color={color} action={action} />) : <p className="kd-empty">{t('Keine Bons.')}</p>}
    </section>
  );
}

function Ticket({ svc, order, color, action }: { svc: Svc; order: Order; color: string; action?: boolean }) {
  const table = svc.data.tables.find((x) => x.id === order.table_id);
  const lines = svc.data.items.filter((i) => i.order_id === order.id);
  const food = lines.filter((i) => i.station === 'kitchen');
  const drinks = lines.filter((i) => i.station === 'bar');
  const since = order.accepted_at || order.created_at;
  const age = minutesSince(since);
  const done = async () => { if (await call('staff_set_order_status', { p_order: order.id, p_status: 'ready' })) svc.reload(); };
  return (
    <article className="kd-tk" style={{ ['--c' as string]: color }}>
      <h3>{t('Tisch {n}', { n: table?.number })} · #{order.number}<span>{timeHM(since)}</span></h3>
      <ul>
        {food.map((l) => <li key={l.id}><b>{l.qty}×</b>{lineName(svc, l)}{l.note && <small>⚠ {l.note}</small>}</li>)}
        {drinks.length > 0 && <li className="kd-drinks">Bar: {drinks.map((l) => `${l.qty}× ${lineName(svc, l)}`).join(', ')}</li>}
      </ul>
      {order.note && <p className="kd-note">⚠ {order.note}</p>}
      <p className={`kd-age ${action && age >= 15 ? 'late' : ''}`}>{age < 1 ? t('gerade eben') : t('{n} Min.', { n: age })}</p>
      {action && <button className="kd-done" onClick={done}>{t('Fertig · abholen')}</button>}
    </article>
  );
}

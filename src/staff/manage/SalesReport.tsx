import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { eur } from '../../lib/util';
import { locale, t } from '../i18n';

type Range = 'today' | '7d' | '30d' | 'month' | 'lastMonth';
interface O { id: string; number: number; created_at: string; source: string }
interface L { order_id: string; menu_item_id: string | null; name: string; qty: number; unit_price_cents: number; vat_rate: number; station: string }

const RANGES: [Range, string][] = [['today', 'Heute'], ['7d', '7 Tage'], ['30d', '30 Tage'], ['month', 'Dieser Monat'], ['lastMonth', 'Letzter Monat']];

function bounds(r: Range): [Date, Date] {
  const now = new Date();
  const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  if (r === 'today') return [d0, plus(d0, 1)];
  if (r === '7d') return [plus(d0, -6), plus(d0, 1)];
  if (r === '30d') return [plus(d0, -29), plus(d0, 1)];
  if (r === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), plus(d0, 1)];
  return [new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 1)];
}
const dayKey = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vatOf = (gross: number, rate: number) => Math.round(gross * rate / (100 + rate));
const DMY: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
const num = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

/** Liest alle Zeilen seitenweise (Supabase liefert höchstens 1000 pro Abfrage). */
async function allPages<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    const rows = (data || []) as T[];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}

function download(name: string, rows: (string | number)[][]) {
  const csv = '﻿' + rows.map((r) => r.map((c) => { const s = String(c); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Umsatz: Bestellungen aus der App nach Tagen und Gerichten, mit CSV für die Steuerberatung. Kein Kassenbericht: maßgeblich bleibt die Kasse (TSE). */
export default function SalesReport({ rid }: { rid: string }) {
  const [range, setRange] = useState<Range>('7d');
  const [data, setData] = useState<{ orders: O[]; lines: L[] } | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let live = true;
    setData(null); setErr(false);
    const [from, to] = bounds(range);
    (async () => {
      const orders = await allPages<O>((a, b) => supabase.from('orders').select('id,number,created_at,source')
        .eq('restaurant_id', rid).neq('status', 'cancelled').gte('created_at', from.toISOString()).lt('created_at', to.toISOString())
        .order('created_at').range(a, b));
      const lines: L[] = [];
      for (let i = 0; i < orders.length; i += 150) {
        const ids = orders.slice(i, i + 150).map((o) => o.id);
        lines.push(...await allPages<L>((a, b) => supabase.from('order_items').select('order_id,menu_item_id,name,qty,unit_price_cents,vat_rate,station')
          .in('order_id', ids).range(a, b)));
      }
      if (live) setData({ orders, lines });
    })().catch(() => { if (live) setErr(true); });
    return () => { live = false; };
  }, [rid, range]);

  const rep = useMemo(() => {
    if (!data) return null;
    const orderById = Object.fromEntries(data.orders.map((o) => [o.id, o]));
    const lines = data.lines.filter((l) => orderById[l.order_id]);
    const gross = (l: L) => l.qty * l.unit_price_cents;
    const total = lines.reduce((a, l) => a + gross(l), 0);
    const byRate: Record<string, number> = {};
    for (const l of lines) byRate[Number(l.vat_rate)] = (byRate[Number(l.vat_rate)] || 0) + gross(l);
    const days: Record<string, { cents: number; orders: Set<string> }> = {};
    const [from, to] = bounds(range);
    for (let d = new Date(from); d < to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) days[dayKey(d.toISOString())] = { cents: 0, orders: new Set() };
    for (const l of lines) { const k = dayKey(orderById[l.order_id].created_at); (days[k] ||= { cents: 0, orders: new Set() }); days[k].cents += gross(l); days[k].orders.add(l.order_id); }
    const dishes: Record<string, { name: string; qty: number; cents: number }> = {};
    for (const l of lines) { const k = l.menu_item_id || l.name; (dishes[k] ||= { name: l.name, qty: 0, cents: 0 }); dishes[k].qty += l.qty; dishes[k].cents += gross(l); }
    const top = Object.values(dishes).sort((a, b) => b.qty - a.qty || b.cents - a.cents);
    const dayRows = Object.entries(days).sort(([a], [b]) => a.localeCompare(b));
    return { lines, orderById, total, byRate, dayRows, top, maxDay: Math.max(1, ...dayRows.map(([, d]) => d.cents)), count: data.orders.length };
  }, [data, range]);

  const [from, to] = bounds(range);
  const label = `${from.toLocaleDateString(locale())} – ${new Date(to.getTime() - 1).toLocaleDateString(locale())}`;
  const fileTag = `${dayKey(from.toISOString())}_${dayKey(new Date(to.getTime() - 1).toISOString())}`;
  const fmtDay = (k: string) => new Date(k + 'T12:00:00').toLocaleDateString(locale(), { weekday: 'short', day: '2-digit', month: '2-digit' });

  function csvLines() {
    if (!rep) return;
    const head = [t('Datum'), t('Uhrzeit'), t('Bestellung'), t('Gericht'), t('Menge'), t('Einzelpreis'), t('MwSt-Satz'), t('Brutto'), t('Netto'), t('MwSt')];
    const rows = rep.lines.slice().sort((a, b) => rep.orderById[a.order_id].created_at.localeCompare(rep.orderById[b.order_id].created_at)).map((l) => {
      const o = rep.orderById[l.order_id]; const d = new Date(o.created_at); const g = l.qty * l.unit_price_cents; const v = vatOf(g, Number(l.vat_rate));
      return [d.toLocaleDateString('de-DE', DMY), d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), o.number, l.name, l.qty, num(l.unit_price_cents), `${Number(l.vat_rate)} %`, num(g), num(g - v), num(v)];
    });
    download(`umsatz-positionen_${fileTag}.csv`, [head, ...rows]);
  }
  function csvDays() {
    if (!rep) return;
    const rates = Object.keys(rep.byRate).map(Number).sort((a, b) => a - b);
    const head = [t('Datum'), t('Bestellungen'), t('Brutto'), ...rates.flatMap((r) => [`${t('Brutto')} ${r} %`, `${t('MwSt')} ${r} %`]), t('Netto')];
    const rows = rep.dayRows.map(([k, d]) => {
      const ls = rep.lines.filter((l) => dayKey(rep.orderById[l.order_id].created_at) === k);
      const per = rates.map((r) => ls.filter((l) => Number(l.vat_rate) === r).reduce((a, l) => a + l.qty * l.unit_price_cents, 0));
      const vat = per.reduce((a, g, i) => a + vatOf(g, rates[i]), 0);
      return [new Date(k + 'T12:00:00').toLocaleDateString('de-DE', DMY), d.orders.size, num(d.cents), ...per.flatMap((g, i) => [num(g), num(vatOf(g, rates[i]))]), num(d.cents - vat)];
    });
    download(`umsatz-tage_${fileTag}.csv`, [head, ...rows]);
  }

  const vatTotal = rep ? Object.entries(rep.byRate).reduce((a, [r, g]) => a + vatOf(g, Number(r)), 0) : 0;
  return (
    <div className="m-wrap">
      <div className="m-bar">
        <div><h2 style={{ margin: 0 }}>{t('Umsatz')}</h2></div>
        <div className="m-seg">
          {RANGES.map(([k, l]) => <button key={k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>{t(l)}</button>)}
        </div>
      </div>
      <p className="m-hint">{t('Bestellungen aus der App ({d}), ohne stornierte. Das ist kein Kassenbericht: maßgeblich für das Finanzamt bleibt Ihre Kasse (TSE).', { d: label })}</p>
      {err && <p className="m-hint">{t('Konnte nicht geladen werden. Bitte später noch einmal versuchen.')}</p>}
      {!rep && !err && <p className="m-hint">{t('Lädt…')}</p>}
      {rep && (
        <>
          <div className="r-kpis">
            <div><b>{eur(rep.total)}</b><span>{t('Umsatz brutto')}</span></div>
            <div><b>{rep.count}</b><span>{t('Bestellungen')}</span></div>
            <div><b>{eur(rep.count ? Math.round(rep.total / rep.count) : 0)}</b><span>{t('Ø pro Bestellung')}</span></div>
            <div><b>{eur(rep.total - vatTotal)}</b><span>{t('netto, MwSt {v}', { v: eur(vatTotal) })}</span></div>
          </div>
          <div className="r-grid">
            <section className="m-cat r-card">
              <h3>{t('Pro Tag')}</h3>
              {rep.dayRows.map(([k, d]) => (
                <div key={k} className="r-day">
                  <span>{fmtDay(k)}</span>
                  <i style={{ width: `${(d.cents / rep.maxDay) * 100}%` }} />
                  <b>{eur(d.cents)}</b>
                </div>
              ))}
            </section>
            <section className="m-cat r-card">
              <h3>{t('Meistverkauft')}</h3>
              {rep.top.length ? (
                <ol className="r-top">
                  {rep.top.slice(0, 10).map((x) => <li key={x.name}><span>{x.name}</span><em>{t('{n}×', { n: x.qty })}</em><b>{eur(x.cents)}</b></li>)}
                </ol>
              ) : <p className="m-hint">{t('In diesem Zeitraum gab es noch keine Bestellungen.')}</p>}
            </section>
          </div>
          <section className="m-cat r-card">
            <h3>{t('Für die Steuerberatung')}</h3>
            <p className="m-hint">{t('CSV-Dateien zum Öffnen in Excel oder DATEV-Import: Tagessummen mit MwSt-Sätzen und alle Positionen einzeln.')}</p>
            <div className="r-actions">
              <button className="s-btn primary" disabled={!rep.lines.length} onClick={csvDays}>{t('Tagesübersicht (CSV)')}</button>
              <button className="s-btn" disabled={!rep.lines.length} onClick={csvLines}>{t('Alle Positionen (CSV)')}</button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

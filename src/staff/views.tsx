import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { supabase } from '../lib/supabase';
import { GUEST_I18N } from '../i18n/guest';
import type { Message, OrderStatus } from '../lib/types';
import { fill, guestUrl, tx } from '../lib/util';
import type { useService } from './useService';
import { getStaffLang, t } from './i18n';

export type Svc = ReturnType<typeof useService>;

export const ST: Record<OrderStatus, string> = { new: 'Neu', accepted: 'In der Küche', ready: 'Fertig', served: 'Serviert', cancelled: 'Storniert' };
export const WAITER_QUICK = ['w_coming', 'w_onway', 'w_bring', 'w_gf'];
const SYS: Record<string, string> = {
  sys_checkin: '{name} hat eingecheckt ({guests} Pers.)',
  sys_bill: 'Rechnung angefordert (Trinkgeld {tip} %){where}',
  sys_closed: 'Bezahlt, Tisch freigegeben',
};

/** Frase rápida del cliente o del camarero en el idioma del personal. */
export const phrase = (k: string) => GUEST_I18N[getStaffLang()]?.[k] || GUEST_I18N.de[k] || k;

/** Texto de un mensaje en el idioma del personal (frases rápidas y de sistema por clave). */
export function msgText(m: Message) {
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
export const guestTranslation = (m: Message) => m.translation?.[getStaffLang()] || Object.values(m.translation || {})[0];

export async function call(fn: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(fn, args);
  if (error) alertError(error.message);
  return !error;
}
export function alertError(m: string) {
  const txt = m.startsWith('sold_out') ? t('Ein Gericht ist ausverkauft.') : m === 'forbidden' ? t('Keine Berechtigung.') : t('Fehler: {m}', { m });
  window.alert(txt);
}

/** Nombre del plato en el idioma del personal (si la carta lo tiene); si no, el guardado en el pedido. */
export function lineName(svc: Svc, l: { item_id?: string | null; name: string }) {
  const it = l.item_id ? svc.data.menu.find((i) => i.id === l.item_id) : undefined;
  return it ? tx(it.name, getStaffLang()) || l.name : l.name;
}

export function orderTotal(svc: Svc, visitId: string) {
  const oids = new Set(svc.data.orders.filter((o) => o.visit_id === visitId && o.status !== 'cancelled').map((o) => o.id));
  return svc.data.items.filter((i) => oids.has(i.order_id)).reduce((a, i) => a + i.qty * i.unit_price_cents, 0);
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

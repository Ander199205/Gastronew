import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useSaver } from './common';
import { locale, t } from '../i18n';

interface Access { handed_over_at: string | null; support_until: string | null }
interface Log { id: number; at: string; action: 'handed_over' | 'support_granted' | 'support_revoked' | 'support_change'; detail: string | null }

const when = (s: string) => new Date(s).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' });
const AREA: Record<string, string> = {
  restaurants: 'Restaurant & Design', menu_categories: 'Speisekarte', menu_items: 'Speisekarte',
  tables: 'Tische', nearby_places: 'Tipps in der Nähe',
};

/**
 * Zugriff von abWeb: nach der Übergabe hat abWeb keinen Zugriff mehr.
 * Inhaber oder Leitung können abWeb für Support zeitweise freischalten (Speisekarte, Design, Tische, Tipps;
 * nie Bestellungen, Chat, Team oder Gäste). Alles steht im Protokoll.
 */
export default function SupportAccess({ rid }: { rid: string }) {
  const [acc, setAcc] = useState<Access | null>(null);
  const [log, setLog] = useState<Log[]>([]);
  const [v, setV] = useState(0);
  const { run, badge, saving } = useSaver();

  useEffect(() => {
    supabase.from('restaurant_access').select('handed_over_at,support_until').eq('restaurant_id', rid).maybeSingle()
      .then(({ data }) => setAcc((data as Access) || { handed_over_at: null, support_until: null }));
    supabase.from('access_log').select('id,at,action,detail').eq('restaurant_id', rid).order('at', { ascending: false }).limit(30)
      .then(({ data }) => setLog((data || []) as Log[]));
  }, [rid, v]);
  const reload = () => setV((x) => x + 1);

  if (!acc) return <p className="m-hint">{t('Lädt…')}</p>;
  const open = !!acc.support_until && new Date(acc.support_until) > new Date();

  async function grant() {
    if (await run(async () => supabase.rpc('owner_grant_support', { p_restaurant: rid, p_hours: 24 }))) reload();
  }
  async function revoke() {
    if (await run(async () => supabase.rpc('owner_revoke_support', { p_restaurant: rid }))) reload();
  }
  const line = (l: Log) => {
    if (l.action === 'handed_over') return t('Restaurant von abWeb übergeben. abWeb hat seitdem keinen Zugriff mehr.');
    if (l.action === 'support_granted') return t('Support-Zugriff für abWeb freigegeben (bis {d}).', { d: l.detail || '' });
    if (l.action === 'support_revoked') return t('Support-Zugriff beendet.');
    return t('abWeb hat etwas geändert: {a}', { a: t(AREA[l.detail || ''] || l.detail || '') });
  };

  return (
    <div className="m-wrap">
      <div className="m-bar"><div><h2 style={{ margin: 0 }}>{t('Zugriff von abWeb')}</h2>{badge}</div></div>
      {!acc.handed_over_at ? (
        <div className="m-cat"><p style={{ margin: 4 }}>{t('abWeb richtet Ihr Restaurant gerade ein und hat bis zur Übergabe Zugriff. Danach hat abWeb keinen Zugriff mehr auf Ihre Speisekarte und Ihre Daten.')}</p></div>
      ) : (
        <div className="m-cat">
          <p style={{ margin: 4 }}>
            {open ? <b>{t('abWeb hat Support-Zugriff bis {d}.', { d: when(acc.support_until!) })}</b>
              : <b>{t('abWeb hat keinen Zugriff auf Ihr Restaurant.')}</b>}
          </p>
          <p className="m-hint" style={{ margin: 4 }}>
            {t('Brauchen Sie Hilfe? Geben Sie abWeb für 24 Stunden Zugriff. abWeb sieht dann nur Speisekarte, Design, Tische und Tipps. Bestellungen, Chat, Team und Gäste bleiben gesperrt.')}
          </p>
          <div className="a-ctl" style={{ marginTop: 10 }}>
            {open ? <button className="s-btn danger" disabled={saving} onClick={revoke}>{t('Zugriff jetzt beenden')}</button>
              : <button className="s-btn primary" disabled={saving} onClick={grant}>{t('abWeb 24 Stunden Zugriff geben')}</button>}
          </div>
        </div>
      )}
      <h3 style={{ margin: '18px 4px 8px' }}>{t('Protokoll')}</h3>
      {!log.length && <p className="m-hint">{t('Noch keine Einträge.')}</p>}
      {log.map((l) => (
        <div key={l.id} className="m-row" style={{ padding: '8px 4px' }}>
          <div className="m-row-main"><b>{line(l)}</b><small className="m-hint" style={{ display: 'block', margin: 0 }}>{when(l.at)}</small></div>
        </div>
      ))}
    </div>
  );
}

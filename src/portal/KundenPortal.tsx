import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { t } from '../staff/i18n';
import { PACKAGES, useModules, type Client } from './Kunden';

/** abWeb Portal · lo que ve un cliente de abWeb: su paquete y sus módulos. Textos con «du». */
export default function KundenPortal({ clientId }: { clientId: string }) {
  const [c, setC] = useState<Client | null | undefined>(undefined);
  const [active, setActive] = useState<string[]>([]);
  const mods = useModules();
  useEffect(() => {
    supabase.from('clients').select('*').eq('id', clientId).maybeSingle().then(({ data }) => setC((data as Client) || null));
    supabase.from('client_modules').select('*').eq('client_id', clientId).then(({ data }) => setActive(((data || []) as { module: string; active: boolean }[]).filter((x) => x.active).map((x) => x.module)));
  }, [clientId]);

  if (c === undefined) return <p className="m-hint">{t('Lädt…')}</p>;
  if (!c) return <p className="m-hint">{t('Kein Zugang gefunden. Schreib uns kurz, dann schalten wir dich frei.')}</p>;
  const mine = mods.filter((m) => active.includes(m.key));
  const link = (k: string) => (k === 'gastro' && c.restaurant_id ? '/chef' : k === 'web' ? __DOMAINS__.agentur : null);
  return (
    <div className="p-home">
      <h1>{t('Hallo, {n}!', { n: c.contact_name || c.name })}</h1>
      <p className="m-hint">{c.name} · {PACKAGES[c.package] || c.package}</p>
      <div className="p-tiles">
        {mine.map((m) => {
          const to = m.state === 'live' ? link(m.key) : null;
          const body = <><b>{m.name}{m.state === 'demnaechst' && <em className="k-soon">{t('Demnächst')}</em>}</b><span>{m.description}</span></>;
          if (!to) return <div key={m.key} className="p-tile k-mod">{body}</div>;
          return to.startsWith('/')
            ? <Link key={m.key} className="p-tile" to={to}>{body}</Link>
            : <a key={m.key} className="p-tile" href={to} target="_blank" rel="noreferrer">{body}</a>;
        })}
        {!mine.length && <p className="m-hint">{t('Noch keine Module aktiv.')}</p>}
      </div>
      <p className="m-hint" style={{ marginTop: 18 }}>{t('Fragen? Schreib uns an info@abwebsolutions.cloud.')}</p>
    </div>
  );
}

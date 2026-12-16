import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { t } from '../staff/i18n';

/**
 * abWeb Portal · Kunden (solo abWeb): los clientes de la agencia y sus módulos.
 * Antes vivían en una hoja de cálculo; ahora en Supabase (migración 10: clients, client_modules).
 */
export interface Client { id: string; name: string; contact_name: string | null; contact_email: string | null; package: string; status: string; restaurant_id: string | null; notes: string | null; created_at: string }
export interface PortalModule { key: string; name: string; description: string; state: 'live' | 'demnaechst'; sort: number }
interface ClientModule { client_id: string; module: string; active: boolean }

export const PACKAGES: Record<string, string> = { start: 'Start · 49 €', service: 'Service · 119 €', komplett: 'Komplett · 199 €', pilot: 'Pilot · 149 €', individuell: 'Individuell' };
export const STATUS: Record<string, string> = { angebot: 'Angebot', aktiv: 'Aktiv', pausiert: 'Pausiert', beendet: 'Beendet' };

export function useModules() {
  const [mods, setMods] = useState<PortalModule[]>([]);
  useEffect(() => { supabase.from('portal_modules').select('*').order('sort').then(({ data }) => setMods((data || []) as PortalModule[])); }, []);
  return mods;
}

export function KundenList() {
  const nav = useNavigate();
  const [rows, setRows] = useState<Client[] | null>(null);
  const [cm, setCm] = useState<ClientModule[]>([]);
  const [form, setForm] = useState({ name: '', contact_name: '', contact_email: '', package: 'start' });
  const [err, setErr] = useState('');
  const mods = useModules();

  function load() {
    supabase.from('clients').select('*').order('name').then(({ data }) => setRows((data || []) as Client[]));
    supabase.from('client_modules').select('*').then(({ data }) => setCm((data || []) as ClientModule[]));
  }
  useEffect(load, []);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (!form.name.trim()) return;
    const { data, error } = await supabase.from('clients').insert({ ...form, name: form.name.trim(), contact_email: form.contact_email.trim() || null, contact_name: form.contact_name.trim() || null }).select().single();
    if (error) { setErr(error.message); return; }
    await supabase.from('client_modules').insert({ client_id: (data as Client).id, module: 'web', active: true });
    setForm({ name: '', contact_name: '', contact_email: '', package: 'start' });
    nav(`/portal/kunden/${(data as Client).id}`);
  }

  const name = (k: string) => mods.find((m) => m.key === k)?.name || k;
  return (
    <div>
      <div className="p-crumb"><Link to="/portal">abWeb Portal</Link><span>›</span><span>{t('Kunden')}</span></div>
      <h1 style={{ margin: '6px 0 4px' }}>{t('Kunden')}</h1>
      <p className="m-hint">{t('Alle Kunden von abWeb mit Paket, Status und Modulen. Ein Restaurant ist ein Kunde mit dem Modul abWeb Gastro.')}</p>
      {rows === null ? <p className="m-hint">{t('Lädt…')}</p> : (
        <div className="k-list">
          {rows.map((c) => (
            <Link key={c.id} to={`/portal/kunden/${c.id}`} className="k-row">
              <b>{c.name}</b>
              <span className={`k-badge s-${c.status}`}>{t(STATUS[c.status] || c.status)}</span>
              <small>{PACKAGES[c.package] || c.package}{c.contact_email ? ` · ${c.contact_email}` : ''}</small>
              <span className="k-mods">{cm.filter((x) => x.client_id === c.id && x.active).map((x) => <i key={x.module}>{name(x.module)}</i>)}</span>
            </Link>
          ))}
          {!rows.length && <p className="m-hint">{t('Noch keine Kunden.')}</p>}
        </div>
      )}
      <form className="m-cat" onSubmit={create} style={{ marginTop: 18 }}>
        <h3>{t('Neuer Kunde')}</h3>
        <div className="k-form">
          <label className="m-field">{t('Firma')}<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="m-field">{t('Ansprechperson')}<input value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} /></label>
          <label className="m-field">{t('E-Mail')}<input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} /></label>
          <label className="m-field">{t('Paket')}<select value={form.package} onChange={(e) => setForm({ ...form, package: e.target.value })}>{Object.entries(PACKAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        </div>
        {err && <p className="s-err">{err}</p>}
        <button className="s-btn primary">{t('Kunde anlegen')}</button>
      </form>
    </div>
  );
}

export function KundeDetail() {
  const { cid = '' } = useParams();
  const [c, setC] = useState<Client | null | undefined>(undefined);
  const [cm, setCm] = useState<ClientModule[]>([]);
  const [restaurants, setRestaurants] = useState<{ id: string; name: string }[]>([]);
  const mods = useModules();

  function load() {
    supabase.from('clients').select('*').eq('id', cid).maybeSingle().then(({ data }) => setC((data as Client) || null));
    supabase.from('client_modules').select('*').eq('client_id', cid).then(({ data }) => setCm((data || []) as ClientModule[]));
  }
  useEffect(load, [cid]);
  useEffect(() => { supabase.rpc('admin_overview').then(({ data }) => setRestaurants(((data || []) as { id: string; name: string }[]).map((r) => ({ id: r.id, name: r.name })))); }, []);

  async function save(p: Partial<Client>) {
    await supabase.from('clients').update(p).eq('id', cid);
    load();
  }
  async function toggle(key: string) {
    const row = cm.find((x) => x.module === key);
    if (row) await supabase.from('client_modules').update({ active: !row.active }).eq('client_id', cid).eq('module', key);
    else await supabase.from('client_modules').insert({ client_id: cid, module: key, active: true });
    load();
  }

  if (c === undefined) return <p className="m-hint">{t('Lädt…')}</p>;
  if (!c) return <p className="m-hint">{t('Kunde nicht gefunden.')}</p>;
  const on = (k: string) => !!cm.find((x) => x.module === k && x.active);
  return (
    <div>
      <div className="p-crumb"><Link to="/portal">abWeb Portal</Link><span>›</span><Link to="/portal/kunden">{t('Kunden')}</Link><span>›</span><span>{c.name}</span></div>
      <h1 style={{ margin: '6px 0 12px' }}>{c.name}</h1>
      <div className="m-cat">
        <div className="k-form">
          <label className="m-field">{t('Paket')}<select value={c.package} onChange={(e) => save({ package: e.target.value })}>{Object.entries(PACKAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="m-field">{t('Status')}<select value={c.status} onChange={(e) => save({ status: e.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></label>
          <label className="m-field">{t('Ansprechperson')}<input defaultValue={c.contact_name || ''} onBlur={(e) => save({ contact_name: e.target.value || null })} /></label>
          <label className="m-field">{t('E-Mail')}<input type="email" defaultValue={c.contact_email || ''} onBlur={(e) => save({ contact_email: e.target.value || null })} /></label>
        </div>
      </div>
      <h3 style={{ margin: '18px 4px 8px' }}>{t('Module')}</h3>
      <div className="p-tiles">
        {mods.map((m) => (
          <div key={m.key} className={`p-tile k-mod ${on(m.key) ? 'on' : ''}`}>
            <b>{m.name}{m.state === 'demnaechst' && <em className="k-soon">{t('Demnächst')}</em>}</b>
            <span>{m.description}</span>
            <button className={`s-btn sm ${on(m.key) ? 'primary' : ''}`} onClick={() => toggle(m.key)}>{on(m.key) ? t('Aktiv') : t('Aktivieren')}</button>
          </div>
        ))}
      </div>
      {on('gastro') && (
        <div className="m-cat" style={{ marginTop: 14 }}>
          <h3>abWeb Gastro</h3>
          <label className="m-field">{t('Restaurant')}
            <select value={c.restaurant_id || ''} onChange={(e) => save({ restaurant_id: e.target.value || null })}>
              <option value="">–</option>
              {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </label>
          {c.restaurant_id && <Link className="s-btn sm" to={`/portal/gastro/${c.restaurant_id}`}>{t('Restaurant öffnen')}</Link>}
        </div>
      )}
    </div>
  );
}

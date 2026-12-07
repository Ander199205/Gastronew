import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { staffAdmin } from '../../lib/staffAdmin';
import type { Staff } from '../../lib/types';
import { useSaver } from './common';
import { t } from '../i18n';

type Row = Staff & { email: string | null; active: boolean; user_id: string | null };
export const ROLE_DE: Record<Staff['role'], string> = { owner: 'Inhaber', manager: 'Leitung', waiter: 'Service', kitchen: 'Küche' };

/** Zugangsdaten anzeigen: einmalig, zum Weitergeben an die Person. */
export function Credentials({ email, password, onClose, title = t('Zugang erstellt') }: { email: string; password: string | null; onClose: () => void; title?: string }) {
  const url = `${window.location.origin}/app`;
  const text = password
    ? `${t('abWeb Gastro Service-App')}\n${url}\n${t('E-Mail')}: ${email}\n${t('Passwort')}: ${password}\n${t('(Beim ersten Anmelden ein eigenes Passwort wählen.)')}`
    : `${t('abWeb Gastro Service-App')}\n${url}\n${t('E-Mail')}: ${email}\n${t('(Bestehendes Passwort verwenden.)')}`;
  const [copied, setCopied] = useState(false);
  return (
    <div className="m-modal-bg" onClick={onClose}>
      <div className="m-modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {password
          ? <p className="m-hint">{t('Geben Sie diese Daten an die Person weiter. Das Passwort wird nur jetzt angezeigt. Beim ersten Anmelden wählt sie ein eigenes.')}</p>
          : <p className="m-hint">{t('Diese E-Mail hat schon einen Zugang. Die Person meldet sich mit ihrem bisherigen Passwort an und sieht nun auch dieses Restaurant.')}</p>}
        <pre className="m-cred">{text}</pre>
        <div className="m-foot">
          <button className="s-btn" onClick={() => { navigator.clipboard?.writeText(text).then(() => setCopied(true)).catch(() => {}); }}>{copied ? t('Kopiert ✓') : t('Kopieren')}</button>
          <span />
          <button className="s-btn primary" onClick={onClose}>OK</button>
        </div>
      </div>
    </div>
  );
}

export default function TeamEditor({ rid, myRole, onSaved }: { rid: string; myRole: Staff['role']; onSaved: () => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [v, setV] = useState(0);
  const [form, setForm] = useState({ display_name: '', email: '', role: 'waiter' as Staff['role'] });
  const [cred, setCred] = useState<{ email: string; password: string | null; title?: string } | null>(null);
  const { run, badge, saving } = useSaver();
  const canOwner = myRole === 'owner';
  const [me, setMe] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? null)); }, []);

  useEffect(() => {
    supabase.from('staff').select('id,restaurant_id,display_name,role,email,active,user_id').eq('restaurant_id', rid).order('display_name')
      .then(({ data }) => setRows((data || []) as Row[]));
  }, [rid, v]);
  const reload = () => { setV((x) => x + 1); onSaved(); };

  async function add(e: React.FormEvent) {
    e.preventDefault();
    let res: { email?: string; password?: string | null } = {};
    const okk = await run(async () => { res = await staffAdmin('create_staff', { restaurant_id: rid, ...form }); });
    if (okk) {
      setCred({ email: res.email || form.email, password: res.password ?? null });
      setForm({ display_name: '', email: '', role: 'waiter' });
      reload();
    }
  }
  async function update(r: Row, patch: Partial<Row>) {
    if (await run(async () => supabase.from('staff').update(patch).eq('id', r.id))) reload();
  }
  async function reset(r: Row) {
    if (!window.confirm(t('Neues Passwort für {n} erstellen? Das alte gilt dann nicht mehr.', { n: r.display_name }))) return;
    let res: { email?: string; password?: string | null } = {};
    if (await run(async () => { res = await staffAdmin('reset_password', { staff_id: r.id }); })) {
      setCred({ email: res.email || r.email || '', password: res.password ?? null, title: t('Neues Passwort') });
    }
  }
  const roles = (canOwner ? ['owner', 'manager', 'waiter', 'kitchen'] : ['manager', 'waiter', 'kitchen']) as Staff['role'][];

  return (
    <div className="m-wrap">
      <div className="m-bar"><div><h2 style={{ margin: 0 }}>{t('Team')}</h2>{badge}</div></div>
      <p className="m-hint">{t('Jede Person bekommt einen eigenen Zugang. Service sieht Tische und Bestellungen, Küche nur die Küche, Leitung und Inhaber auch das Chef-Portal.')}</p>

      <form className="m-cat m-addstaff" onSubmit={add}>
        <label className="m-field">{t('Name')}<input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} maxLength={40} required placeholder={t('z. B. Carmen')} /></label>
        <label className="m-field">{t('E-Mail')}<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="name@beispiel.de" /></label>
        <label className="m-field">{t('Rolle')}
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Staff['role'] })}>
            {roles.map((r) => <option key={r} value={r}>{t(ROLE_DE[r])}</option>)}
          </select>
        </label>
        <button className="s-btn primary" disabled={saving}>{t('Zugang anlegen')}</button>
      </form>

      <div className="m-cat">
        {rows.map((r) => {
          const self = !!me && r.user_id === me;
          const locked = (r.role === 'owner' && !canOwner) || self;
          return (
            <div key={r.id} className={`m-row ${r.active ? '' : 'hidden'}`}>
              <span className="m-av">{r.display_name[0]?.toUpperCase()}</span>
              <div className="m-row-main"><b>{r.display_name}</b><small>{r.email || t('ohne E-Mail')}{self ? ` · ${t('Sie')}` : ''}{r.active ? '' : ` · ${t('deaktiviert')}`}</small></div>
              <select className="s-select" value={r.role} disabled={locked} onChange={(e) => update(r, { role: e.target.value as Staff['role'] })} aria-label={t('Rolle')}>
                {(locked ? [r.role] : roles).map((x) => <option key={x} value={x}>{t(ROLE_DE[x as Staff['role']])}</option>)}
              </select>
              {!locked && r.user_id && <button className="s-btn sm" onClick={() => reset(r)}>{t('Passwort')}</button>}
              {!locked && <button className={`s-btn sm ${r.active ? 'danger' : ''}`} onClick={() => update(r, { active: !r.active })}>{r.active ? t('Sperren') : t('Aktivieren')}</button>}
            </div>
          );
        })}
        {!rows.length && <p className="m-hint">{t('Noch niemand im Team.')}</p>}
      </div>
      {cred && <Credentials {...cred} onClose={() => setCred(null)} />}
    </div>
  );
}

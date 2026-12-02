import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { DEMO, supabase } from '../lib/supabase';
import type { Staff } from '../lib/types';
import { useService } from './useService';
import { Kitchen, MenuToggles, Orders, QrCodes, Tables } from './views';
import Manage from './manage/Manage';
import AdminPanel from './admin/AdminPanel';
import { STAFF_LANGS, STAFF_LANG_LABEL, setStaffLang, t, applyRestaurantLang, useStaffLang, type StaffLang } from './i18n';
import '../styles/staff.css';

export default function StaffApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  const lang = useStaffLang();
  useEffect(() => { document.title = 'abWeb Gastro · Service'; document.documentElement.lang = lang; }, [lang]);

  if (session === undefined) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!session) return <Login />;
  if (session.user.user_metadata?.must_change_password) return <ChangePassword first />;
  return <Signed userId={session.user.id} email={session.user.email || ''} />;
}

function Login() {
  const [sp] = useSearchParams();
  useEffect(() => {
    const as = sp.get('as');
    if (DEMO && as) supabase.auth.signInWithPassword({ email: `${as}@casalucia.demo`, password: 'demo' });
  }, [sp]);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (error) setErr(t('E-Mail oder Passwort stimmt nicht.'));
  }
  return (
    <div className="s-root s-center">
      <form className="s-login" onSubmit={submit}>
        <div className="ab-logo"><span>ab</span></div>
        <LangSwitch />
        <h1>{t('Service-App')}</h1>
        <p>{t('Für Service und Küche. Melden Sie sich mit Ihrem Zugang an.')}</p>
        <label>{t('E-Mail')}<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>{t('Passwort')}<input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
        {err && <p className="s-err">{err}</p>}
        <button className="s-btn primary" disabled={busy}>{busy ? t('Anmelden…') : t('Anmelden')}</button>
        {DEMO && (
          <div className="s-demo-login">
            <span>{t('Demo-Zugänge')}</span>
            {[['Carmen (Service)', 'carmen'], ['Küche', 'kueche'], ['Lucía (Inhaberin)', 'lucia']].map(([l, u]) => (
              <button type="button" key={u} className="s-btn" onClick={() => supabase.auth.signInWithPassword({ email: `${u}@casalucia.demo`, password: 'demo' })}>{t(l)}</button>
            ))}
          </div>
        )}
        <small>{t('abWeb Gastro · eine Plattform von abWeb solutions')}</small>
      </form>
    </div>
  );
}

/** Eigenes Passwort wählen (Pflicht nach dem ersten Anmelden mit dem vorläufigen Passwort). */
function ChangePassword({ first, onDone }: { first?: boolean; onDone?: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setErr(t('Mindestens 8 Zeichen.'));
    if (pw !== pw2) return setErr(t('Die Passwörter stimmen nicht überein.'));
    setBusy(true); setErr('');
    const { error } = await supabase.auth.updateUser({ password: pw, data: { must_change_password: false } });
    setBusy(false);
    if (error) return setErr(error.message.includes('different') ? t('Bitte ein neues Passwort wählen.') : t('Das hat nicht geklappt. Bitte erneut versuchen.'));
    onDone?.();
  }
  const form = (
    <form className="s-login s-pw" onSubmit={submit}>
      <h1>{first ? t('Willkommen!') : t('Passwort ändern')}</h1>
      {first && <p>{t('Bitte wählen Sie jetzt Ihr eigenes Passwort. Das vorläufige gilt danach nicht mehr.')}</p>}
      <label>{t('Neues Passwort')}<input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} /></label>
      <label>{t('Wiederholen')}<input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></label>
      {err && <p className="s-err">{err}</p>}
      <button className="s-btn primary" disabled={busy}>{busy ? t('Speichert…') : t('Speichern')}</button>
      {first ? <button type="button" className="s-btn" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
        : <button type="button" className="s-btn" onClick={onDone}>{t('Abbrechen')}</button>}
    </form>
  );
  return first ? <div className="s-root s-center">{form}</div> : <div className="m-modal-bg" onClick={onDone}><div onClick={(e) => e.stopPropagation()}>{form}</div></div>;
}

function Signed({ userId, email }: { userId: string; email: string }) {
  const [me, setMe] = useState<Staff[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [rid, setRid] = useState<string | null>(() => localStorage.getItem('abg:rid'));
  const [names, setNames] = useState<Record<string, string>>({});
  const [langs, setLangs] = useState<Record<string, string>>({});
  const [pwOpen, setPwOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const nav = useNavigate();

  useEffect(() => {
    (async () => {
      const [s, a] = await Promise.all([
        supabase.from('staff').select('id,restaurant_id,display_name,role').eq('user_id', userId).eq('active', true),
        supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
      ]);
      let rows = (s.data || []) as Staff[];
      setAdmin(!!a.data);
      const rs = await supabase.from('restaurants').select('id,name,default_language').order('name');
      const map = Object.fromEntries((rs.data || []).map((r) => [r.id, r.name]));
      setNames(map);
      setLangs(Object.fromEntries((rs.data || []).map((r) => [r.id, r.default_language])));
      // un admin de abWeb puede entrar a cualquier restaurante como "owner"
      if (a.data) {
        const extra = (rs.data || []).filter((r) => !rows.some((x) => x.restaurant_id === r.id))
          .map((r) => ({ id: '', restaurant_id: r.id, display_name: 'abWeb Admin', role: 'owner' as const }));
        rows = [...rows, ...extra];
      }
      setMe(rows);
      setRid((cur) => (cur && rows.some((x) => x.restaurant_id === cur) ? cur : rows[0]?.restaurant_id || null));
    })();
  }, [userId, reloadKey]);

  useEffect(() => { if (rid) localStorage.setItem('abg:rid', rid); }, [rid]);
  const svc = useService(rid);
  useEffect(() => { if (rid) applyRestaurantLang(langs[rid]); }, [rid, langs]);

  if (!me) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!me.length) {
    return (
      <div className="s-root s-center"><div className="s-login">
        <h1>{t('Kein Restaurant')}</h1><p>{t('{email} ist noch keinem Restaurant zugeordnet. Bitte wenden Sie sich an abWeb solutions.', { email })}</p>
        <button className="s-btn" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
      </div></div>
    );
  }
  const mine = me.find((x) => x.restaurant_id === rid) || me[0];
  const role = mine.role;
  const isManager = role === 'owner' || role === 'manager';
  const kitchenOnly = role === 'kitchen';
  const newCount = svc.data.orders.filter((o) => o.status === 'new').length;
  const unread = svc.data.messages.filter((m) => m.sender === 'guest' && !m.read_by_staff).length;
  const bills = svc.data.visits.filter((v) => v.status === 'bill_requested').length;
  const kitchenCount = svc.data.orders.filter((o) => o.status === 'accepted' && svc.data.items.some((i) => i.order_id === o.id && i.station === 'kitchen')).length;

  return (
    <div className="s-root">
      <header className="s-top">
        <div className="s-brand"><span className="s-mark">ab</span>
          <div><b>{svc.data.restaurant?.name || names[mine.restaurant_id] || '…'}</b><small>{mine.display_name} · {t(ROLE[role])}</small></div>
        </div>
        <div className="s-top-right">
          <span className={`s-live ${svc.live ? 'on' : ''}`} title={svc.live ? t('Live verbunden') : t('Verbinde…')}>{svc.live ? t('Live') : t('Offline')}</span>
          {(me.length > 1 || admin) && (
            <select className="s-select" value={rid || ''} onChange={(e) => setRid(e.target.value)} aria-label="Restaurant">
              {me.map((x) => <option key={x.restaurant_id} value={x.restaurant_id}>{names[x.restaurant_id] || x.restaurant_id}</option>)}
            </select>
          )}
          <LangSwitch compact />
          {!DEMO && <button className="s-btn sm" onClick={() => setPwOpen(true)}>{t('Passwort')}</button>}
          <button className="s-btn sm" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
        </div>
      </header>
      <nav className="s-tabs">
        {!kitchenOnly && <NavLink to="/app/tische">{t('Tische')}{(unread + bills) > 0 && <i>{unread + bills}</i>}</NavLink>}
        {!kitchenOnly && <NavLink to="/app/bestellungen">{t('Bestellungen')}{newCount > 0 && <i>{newCount}</i>}</NavLink>}
        <NavLink to="/app/kueche">{t('Küche')}{kitchenCount > 0 && <i>{kitchenCount}</i>}</NavLink>
        <NavLink to="/app/karte">{t('Karte')}</NavLink>
        {isManager && <NavLink to="/app/qr">{t('QR-Codes')}</NavLink>}
        {isManager && <NavLink to="/app/verwaltung">{t('Verwaltung')}</NavLink>}
        {admin && <NavLink to="/app/admin">abWeb Admin</NavLink>}
      </nav>
      <main className="s-main">
        <Routes>
          <Route index element={<Navigate to={kitchenOnly ? '/app/kueche' : '/app/tische'} replace />} />
          <Route path="tische" element={<Tables svc={svc} />} />
          <Route path="tische/:tableId" element={<Tables svc={svc} />} />
          <Route path="bestellungen" element={<Orders svc={svc} />} />
          <Route path="kueche" element={<Kitchen svc={svc} />} />
          <Route path="karte" element={<MenuToggles svc={svc} />} />
          <Route path="qr" element={isManager ? <QrCodes svc={svc} /> : <Navigate to="/app" replace />} />
          <Route path="verwaltung/*" element={isManager && rid ? <Manage rid={rid} role={role} onChanged={svc.reload} /> : <Navigate to="/app" replace />} />
          <Route path="admin" element={admin ? <AdminPanel onOpen={(id) => { setReloadKey((k) => k + 1); setRid(id); nav('/app/verwaltung'); }} /> : <Navigate to="/app" replace />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </main>
      {pwOpen && <ChangePassword onDone={() => setPwOpen(false)} />}
    </div>
  );
}

const ROLE: Record<Staff['role'], string> = { owner: 'Inhaber', manager: 'Leitung', waiter: 'Service', kitchen: 'Küche' };

/** Selector de idioma de la app del personal (DE, EN, ES); se guarda en este dispositivo. */
function LangSwitch({ compact }: { compact?: boolean }) {
  const lang = useStaffLang();
  if (compact) {
    return (
      <select className="s-select s-lang" value={lang} onChange={(e) => setStaffLang(e.target.value as StaffLang)} aria-label={t('Sprache')}>
        {STAFF_LANGS.map((l) => <option key={l} value={l}>{l.toUpperCase()}</option>)}
      </select>
    );
  }
  return (
    <div className="s-langs" role="group" aria-label={t('Sprache')}>
      {STAFF_LANGS.map((l) => (
        <button type="button" key={l} className={l === lang ? 'on' : ''} onClick={() => setStaffLang(l)} title={STAFF_LANG_LABEL[l]}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

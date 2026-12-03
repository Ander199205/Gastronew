import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { DEMO, supabase } from '../lib/supabase';
import type { Staff } from '../lib/types';
import { useService } from './useService';
import { Kitchen, MenuToggles, Orders, QrCodes, Tables } from './views';
import Manage from './manage/Manage';
import { STAFF_LANGS, STAFF_LANG_LABEL, setStaffLang, t, applyRestaurantLang, useStaffLang, type StaffLang } from './i18n';
import '../styles/staff.css';

export default function StaffApp() {
  const { session, recovery, setRecovery } = useAuth();
  const lang = useStaffLang();
  useEffect(() => { document.title = 'abWeb Gastro · Service'; document.documentElement.lang = lang; }, [lang]);

  if (session === undefined) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!session) return <Login />;
  if (recovery || session.user.user_metadata?.must_change_password) return <ChangePassword first onDone={() => setRecovery(false)} />;
  return <Signed userId={session.user.id} email={session.user.email || ''} />;
}

/** Sitzung und "Passwort vergessen"-Link (nach dem Klick auf den Link aus der E-Mail muss ein neues Passwort gewählt werden). */
export function useAuth() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return { session, recovery, setRecovery };
}

export function Login({ title = 'Service-App', intro = 'Für Service und Küche. Melden Sie sich mit Ihrem Zugang an.', foot = 'abWeb Gastro · eine Plattform von abWeb solutions' }: {
  title?: string; intro?: string; foot?: string;
}) {
  const [sp] = useSearchParams();
  useEffect(() => {
    const as = sp.get('as');
    if (DEMO && as) supabase.auth.signInWithPassword({ email: `${as}@casalucia.demo`, password: 'demo' });
  }, [sp]);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (error) setErr(t('E-Mail oder Passwort stimmt nicht.'));
  }
  // Passwort vergessen: Supabase schickt einen Link an die eigene E-Mail. Niemand sonst (auch nicht abWeb) sieht das neue Passwort.
  async function forgot() {
    if (!email.trim()) return setErr(t('Bitte zuerst Ihre E-Mail eingeben.'));
    setBusy(true); setErr('');
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + window.location.pathname });
    setBusy(false); setSent(true);
  }
  return (
    <div className="s-root s-center">
      <form className="s-login" onSubmit={submit}>
        <div className="ab-logo"><span>ab</span></div>
        <LangSwitch />
        <h1>{t(title)}</h1>
        <p>{t(intro)}</p>
        <label>{t('E-Mail')}<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>{t('Passwort')}<input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
        {err && <p className="s-err">{err}</p>}
        {sent && <p className="s-ok">{t('Wenn es ein Konto mit dieser E-Mail gibt, kommt gleich ein Link zum Zurücksetzen.')}</p>}
        <button className="s-btn primary" disabled={busy}>{busy ? t('Anmelden…') : t('Anmelden')}</button>
        {!DEMO && <button type="button" className="s-link" onClick={forgot} disabled={busy}>{t('Passwort vergessen?')}</button>}
        {DEMO && (
          <div className="s-demo-login">
            <span>{t('Demo-Zugänge')}</span>
            {[['Carmen (Service)', 'carmen'], ['Küche', 'kueche'], ['Lucía (Inhaberin)', 'lucia']].map(([l, u]) => (
              <button type="button" key={u} className="s-btn" onClick={() => supabase.auth.signInWithPassword({ email: `${u}@casalucia.demo`, password: 'demo' })}>{t(l)}</button>
            ))}
          </div>
        )}
        <small>{t(foot)}</small>
      </form>
    </div>
  );
}

/** Eigenes Passwort wählen (Pflicht nach dem ersten Anmelden mit dem vorläufigen Passwort). */
export function ChangePassword({ first, onDone }: { first?: boolean; onDone?: () => void }) {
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

  useEffect(() => {
    (async () => {
      const [s, a] = await Promise.all([
        supabase.from('staff').select('id,restaurant_id,display_name,role').eq('user_id', userId).eq('active', true),
        supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
      ]);
      const rows = (s.data || []) as Staff[];
      setAdmin(!!a.data);
      const rs = await supabase.from('restaurants').select('id,name,default_language').order('name');
      const map = Object.fromEntries((rs.data || []).map((r) => [r.id, r.name]));
      setNames(map);
      setLangs(Object.fromEntries((rs.data || []).map((r) => [r.id, r.default_language])));
      // abWeb ya no entra aquí como dueño: su sitio es el abWeb Portal (/portal)
      setMe(rows);
      setRid((cur) => (cur && rows.some((x) => x.restaurant_id === cur) ? cur : rows[0]?.restaurant_id || null));
    })();
  }, [userId]);

  useEffect(() => { if (rid) localStorage.setItem('abg:rid', rid); }, [rid]);
  const svc = useService(rid);
  useEffect(() => { if (rid) applyRestaurantLang(langs[rid]); }, [rid, langs]);

  if (!me) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!me.length && admin) {
    return (
      <div className="s-root s-center"><div className="s-login">
        <div className="ab-logo"><span>ab</span></div>
        <h1>abWeb Portal</h1><p>{t('Diese App ist für das Team der Restaurants. Für abWeb geht es im abWeb Portal weiter.')}</p>
        <Link className="s-btn primary" to="/portal">{t('Zum abWeb Portal')}</Link>
        <button className="s-btn" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
      </div></div>
    );
  }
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
  // Paket Basic ('carta'): nur Speisekarte. Tische, Bestellungen und Küche gehören zu Pro (die Datenbank blockt Bestellungen auch).
  const basic = svc.data.restaurant?.plan === 'carta';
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
          {admin && <Link className="s-btn sm" to="/portal">abWeb Portal</Link>}
          {me.length > 1 && (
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
        {!basic && !kitchenOnly && <NavLink to="/app/tische">{t('Tische')}{(unread + bills) > 0 && <i>{unread + bills}</i>}</NavLink>}
        {!basic && !kitchenOnly && <NavLink to="/app/bestellungen">{t('Bestellungen')}{newCount > 0 && <i>{newCount}</i>}</NavLink>}
        {!basic && <NavLink to="/app/kueche">{t('Küche')}{kitchenCount > 0 && <i>{kitchenCount}</i>}</NavLink>}
        <NavLink to="/app/karte">{t('Karte')}</NavLink>
        {isManager && <NavLink to="/app/qr">{t('QR-Codes')}</NavLink>}
        {isManager && <NavLink to="/app/verwaltung">{t('Verwaltung')}</NavLink>}
      </nav>
      <main className="s-main">
        {basic && <div className="s-basic-note" role="note">{t('Paket Basic: Gäste sehen die Speisekarte, bestellen aber noch beim Personal. Bestellen vom Tisch, Chat, Rechnung anfordern sowie Kellner- und Küchen-App gibt es im Paket Pro.')}</div>}
        <Routes>
          <Route index element={<Navigate to={basic ? '/app/karte' : kitchenOnly ? '/app/kueche' : '/app/tische'} replace />} />
          <Route path="tische" element={basic ? <Navigate to="/app/karte" replace /> : <Tables svc={svc} />} />
          <Route path="tische/:tableId" element={basic ? <Navigate to="/app/karte" replace /> : <Tables svc={svc} />} />
          <Route path="bestellungen" element={basic ? <Navigate to="/app/karte" replace /> : <Orders svc={svc} />} />
          <Route path="kueche" element={basic ? <Navigate to="/app/karte" replace /> : <Kitchen svc={svc} />} />
          <Route path="karte" element={<MenuToggles svc={svc} />} />
          <Route path="qr" element={isManager ? <QrCodes svc={svc} /> : <Navigate to="/app" replace />} />
          <Route path="verwaltung/*" element={isManager && rid ? <Manage rid={rid} role={role} onChanged={svc.reload} /> : <Navigate to="/app" replace />} />
          <Route path="admin" element={<Navigate to="/portal/gastro" replace />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </main>
      {pwOpen && <ChangePassword onDone={() => setPwOpen(false)} />}
    </div>
  );
}

const ROLE: Record<Staff['role'], string> = { owner: 'Inhaber', manager: 'Leitung', waiter: 'Service', kitchen: 'Küche' };

/** Selector de idioma de la app del personal (DE, EN, ES); se guarda en este dispositivo. */
export function LangSwitch({ compact }: { compact?: boolean }) {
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

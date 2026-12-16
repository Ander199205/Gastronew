import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { DEMO, supabase } from '../../lib/supabase';
import type { Staff } from '../../lib/types';
import { STAFF_LANGS, STAFF_LANG_LABEL, setStaffLang, t, useStaffLang, type StaffLang } from '../i18n';
import '../../styles/staff.css';

/* Anmeldung, Passwort und Sprachwahl: gemeinsam für Kellner-App, Küche, Chef-Portal und abWeb Portal. */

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
    if (DEMO && as) supabase.auth.signInWithPassword({ email: as === 'kunde' ? 'kunde@bekeen.demo' : `${as}@casalucia.demo`, password: 'demo' });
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


export const ROLE: Record<Staff['role'], string> = { owner: 'Inhaber', manager: 'Leitung', waiter: 'Service', kitchen: 'Küche' };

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

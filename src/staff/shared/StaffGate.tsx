import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DEMO, supabase } from '../../lib/supabase';
import type { Staff } from '../../lib/types';
import { useService } from '../useService';
import { applyRestaurantLang, t, useStaffLang } from '../i18n';
import { ChangePassword, LangSwitch, Login, ROLE, useAuth } from './auth';

/** Die vier Bereiche des Restaurants. Jeder hat eine eigene Adresse und kann allein geöffnet werden. */
export type Area = 'kellner' | 'kueche' | 'chef' | 'start';

export const AREAS: Record<Exclude<Area, 'start'>, { path: string; title: string; intro: string; roles: Staff['role'][] }> = {
  kellner: { path: '/kellner', title: 'Kellner-App', intro: 'Tische, Bestellungen und Chat mit den Gästen.', roles: ['waiter', 'owner', 'manager'] },
  kueche: { path: '/kueche', title: 'Küche', intro: 'Bons der Küche: annehmen, zubereiten, fertig melden.', roles: ['kitchen', 'waiter', 'owner', 'manager'] },
  chef: { path: '/chef', title: 'Chef-Portal', intro: 'Speisekarte, Team, Tische, Design und Umsatz.', roles: ['owner', 'manager'] },
};

/** Startbereich je nach Rolle. */
export const homeOf = (role: Staff['role']) => (role === 'kitchen' ? '/kueche' : role === 'waiter' ? '/kellner' : '/chef');

export interface StaffCtx {
  me: Staff;
  all: Staff[];
  rid: string;
  setRid: (id: string) => void;
  names: Record<string, string>;
  admin: boolean;
  svc: ReturnType<typeof useService>;
  /** Paket Basic: nur Speisekarte, keine Bestellungen. */
  basic: boolean;
  openPassword: () => void;
}

/**
 * Anmeldung, Restaurant und Rechte für einen Bereich. Danach bekommt der Bereich alles, was er braucht (ctx).
 * Wer den Bereich nicht nutzen darf, wird zu seinem eigenen geschickt.
 */
export function StaffGate({ area, children }: { area: Area; children: (ctx: StaffCtx) => ReactNode }) {
  const { session, recovery, setRecovery } = useAuth();
  const lang = useStaffLang();
  const info = area === 'start' ? { title: 'Service-App', intro: 'Für Service und Küche. Melden Sie sich mit Ihrem Zugang an.' } : AREAS[area];
  useEffect(() => { document.title = `abWeb Gastro · ${t(info.title)}`; document.documentElement.lang = lang; }, [lang, info.title]);

  if (session === undefined) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!session) return <Login title={info.title} intro={info.intro} />;
  if (recovery || session.user.user_metadata?.must_change_password) return <ChangePassword first onDone={() => setRecovery(false)} />;
  return <Signed area={area} userId={session.user.id} email={session.user.email || ''}>{children}</Signed>;
}

function Signed({ area, userId, email, children }: { area: Area; userId: string; email: string; children: (ctx: StaffCtx) => ReactNode }) {
  const [me, setMe] = useState<Staff[] | null>(null);
  const [admin, setAdmin] = useState(false);
  const [rid, setRid] = useState<string | null>(() => { try { return localStorage.getItem('abg:rid'); } catch { return null; } });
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
      setNames(Object.fromEntries((rs.data || []).map((r) => [r.id, r.name])));
      setLangs(Object.fromEntries((rs.data || []).map((r) => [r.id, r.default_language])));
      // abWeb entra aquí solo si es parte del equipo; su sitio es el abWeb Portal (/portal)
      setMe(rows);
      setRid((cur) => (cur && rows.some((x) => x.restaurant_id === cur) ? cur : rows[0]?.restaurant_id || null));
    })();
  }, [userId]);

  useEffect(() => { if (rid) { try { localStorage.setItem('abg:rid', rid); } catch { /* sin almacenamiento */ } } }, [rid]);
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
  if (!me.length || !rid) {
    return (
      <div className="s-root s-center"><div className="s-login">
        <h1>{t('Kein Restaurant')}</h1><p>{t('{email} ist noch keinem Restaurant zugeordnet. Bitte wenden Sie sich an abWeb solutions.', { email })}</p>
        <button className="s-btn" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
      </div></div>
    );
  }
  const mine = me.find((x) => x.restaurant_id === rid) || me[0];
  if (area !== 'start' && !AREAS[area].roles.includes(mine.role)) {
    const own = homeOf(mine.role);
    return (
      <div className="s-root s-center"><div className="s-login">
        <div className="ab-logo"><span>ab</span></div>
        <h1>{t('Kein Zugriff')}</h1>
        <p>{t('Als {r} nutzen Sie einen anderen Bereich.', { r: t(ROLE[mine.role]) })}</p>
        <Link className="s-btn primary" to={own}>{t('Zu meinem Bereich')}</Link>
        <button className="s-btn" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
      </div></div>
    );
  }
  const ctx: StaffCtx = {
    me: mine, all: me, rid, setRid, names, admin, svc,
    basic: svc.data.restaurant?.plan === 'carta',
    openPassword: () => setPwOpen(true),
  };
  return <>{children(ctx)}{pwOpen && <ChangePassword onDone={() => setPwOpen(false)} />}</>;
}

/** Restaurant, Sprache, Passwort und Abmelden: in jedem Bereich gleich. */
export function AccountBar({ ctx, light }: { ctx: StaffCtx; light?: boolean }) {
  const { all, rid, setRid, names } = ctx;
  return (
    <div className={`s-account ${light ? 'light' : ''}`}>
      {all.length > 1 && (
        <select className="s-select" value={rid} onChange={(e) => setRid(e.target.value)} aria-label="Restaurant">
          {all.map((x) => <option key={x.restaurant_id} value={x.restaurant_id}>{names[x.restaurant_id] || x.restaurant_id}</option>)}
        </select>
      )}
      <LangSwitch compact />
      {!DEMO && <button className="s-btn sm" onClick={ctx.openPassword}>{t('Passwort')}</button>}
      <button className="s-btn sm" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
    </div>
  );
}

/** Links zu den anderen Bereichen (nur die, die man nutzen darf). */
export function AreaLinks({ ctx, current }: { ctx: StaffCtx; current: Area }) {
  const list = (Object.keys(AREAS) as (keyof typeof AREAS)[]).filter((k) => k !== current && AREAS[k].roles.includes(ctx.me.role));
  if (!list.length) return null;
  return <>{list.map((k) => <Link key={k} className="s-btn sm" to={AREAS[k].path}>{t(AREAS[k].title)}</Link>)}</>;
}

/** Hinweis im Paket Basic, wenn ein Bereich Bestellungen braucht. */
export function BasicNote() {
  return <div className="s-basic-note" role="note">{t('Paket Basic: Gäste sehen die Speisekarte, bestellen aber noch beim Personal. Bestellen vom Tisch, Chat, Rechnung anfordern sowie Kellner- und Küchen-App gibt es im Paket Pro.')}</div>;
}

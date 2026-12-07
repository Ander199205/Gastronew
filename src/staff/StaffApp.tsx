import { Link, Navigate, useLocation } from 'react-router-dom';
import { AREAS, AccountBar, StaffGate, homeOf, type StaffCtx } from './shared/StaffGate';
import { ROLE } from './shared/auth';
import { t } from './i18n';

/**
 * /app: Eingang für das Team. Nach dem Anmelden geht es in den eigenen Bereich:
 * Service → /kellner, Küche → /kueche, Inhaber und Leitung wählen (Kellner-App, Küche oder Chef-Portal).
 * Alte Adressen (/app/tische, /app/verwaltung/…) leiten auf die neuen weiter.
 */
export default function StaffApp() {
  const { pathname, search } = useLocation();
  const old = legacy(pathname);
  if (old) return <Navigate to={old + search} replace />;
  return <StaffGate area="start">{(ctx) => <Start ctx={ctx} />}</StaffGate>;
}

function legacy(p: string): string | null {
  const rest = p.replace(/^\/app\/?/, '');
  if (!rest) return null;
  if (rest.startsWith('verwaltung')) return '/chef' + rest.slice('verwaltung'.length);
  if (rest.startsWith('qr')) return '/chef/qr';
  if (rest.startsWith('kueche')) return '/kueche';
  if (rest.startsWith('admin')) return '/portal/gastro';
  if (/^(tische|bestellungen|karte)/.test(rest)) return '/kellner/' + rest;
  return '/app';
}

function Start({ ctx }: { ctx: StaffCtx }) {
  const { me } = ctx;
  if (me.role === 'waiter' || me.role === 'kitchen') return <Navigate to={homeOf(me.role)} replace />;
  if (!ctx.svc.data.restaurant) return <div className="s-root s-center">{t('Lädt…')}</div>;
  const list = (Object.keys(AREAS) as (keyof typeof AREAS)[]).filter((k) => AREAS[k].roles.includes(me.role) && !(ctx.basic && k !== 'chef'));
  return (
    <div className="s-root s-center">
      <div className="s-login s-start">
        <div className="ab-logo"><span>ab</span></div>
        <h1>{ctx.svc.data.restaurant?.name || '…'}</h1>
        <p>{me.display_name} · {t(ROLE[me.role])}</p>
        <div className="s-start-list">
          {list.map((k) => <Link key={k} className="s-start-tile" to={AREAS[k].path}><b>{t(AREAS[k].title)}</b><span>{t(AREAS[k].intro)}</span></Link>)}
        </div>
        <AccountBar ctx={ctx} />
      </div>
    </div>
  );
}

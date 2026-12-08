import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import AdminPanel from '../staff/admin/AdminPanel';
import Manage, { type ManageTab } from '../staff/manage/Manage';
import { ChangePassword, LangSwitch, Login, useAuth } from '../staff/shared/auth';
import { t, useStaffLang } from '../staff/i18n';
import '../styles/staff.css';
import '../styles/manage.css';

/**
 * abWeb Portal (dominio «app» de dominios.json): el único sitio desde el que abWeb entra a sus productos.
 * Hoy: abWeb Gastro (restaurantes, altas, montaje y traspaso). Para añadir otro producto, una entrada en PRODUCTS.
 */
const PRODUCTS: { key: string; name: string; text: string; to?: string; href?: string }[] = [
  { key: 'gastro', name: 'abWeb Gastro', text: 'Restaurants anlegen, Speisekarte einrichten, übergeben. Plan und Status.', to: '/portal/gastro' },
  { key: 'web', name: new URL(__DOMAINS__.agentur).host, text: 'Die Website der Agentur.', href: __DOMAINS__.agentur },
];

export default function PortalApp() {
  const { session, recovery, setRecovery } = useAuth();
  const lang = useStaffLang();
  useEffect(() => { document.title = 'abWeb Portal'; document.documentElement.lang = lang; }, [lang]);

  if (session === undefined) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!session) return <Login title="abWeb Portal" intro="Der Zugang für abWeb solutions." foot="abWeb Portal · abWeb solutions" />;
  if (recovery || session.user.user_metadata?.must_change_password) return <ChangePassword first onDone={() => setRecovery(false)} />;
  return <Signed userId={session.user.id} email={session.user.email || ''} />;
}

function Signed({ userId, email }: { userId: string; email: string }) {
  const [admin, setAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle().then(({ data }) => setAdmin(!!data));
  }, [userId]);

  if (admin === null) return <div className="s-root s-center">{t('Lädt…')}</div>;
  if (!admin) {
    return (
      <div className="s-root s-center"><div className="s-login">
        <div className="ab-logo"><span>ab</span></div>
        <h1>abWeb Portal</h1>
        <p>{t('{email} hat keinen Zugang zum abWeb Portal. Restaurants nutzen die Service-App.', { email })}</p>
        <Link className="s-btn primary" to="/app">{t('Zur Service-App')}</Link>
        <button className="s-btn" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
      </div></div>
    );
  }
  return (
    <div className="s-root">
      <header className="s-top">
        <Link to="/portal" className="s-brand" style={{ color: 'inherit', textDecoration: 'none' }}>
          <span className="s-mark">ab</span><div><b>abWeb Portal</b><small>{email}</small></div>
        </Link>
        <div className="s-top-right">
          <LangSwitch compact />
          <button className="s-btn sm" onClick={() => supabase.auth.signOut()}>{t('Abmelden')}</button>
        </div>
      </header>
      <main className="s-main">
        <Routes>
          <Route index element={<Home />} />
          <Route path="gastro" element={<GastroList />} />
          <Route path="gastro/:rid/*" element={<GastroRestaurant />} />
          <Route path="*" element={<Navigate to="/portal" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function Home() {
  return (
    <div className="p-home">
      <h1>{t('Willkommen!')}</h1>
      <p className="m-hint">{t('Alle Produkte von abWeb solutions an einem Ort.')}</p>
      <div className="p-tiles">
        {PRODUCTS.map((p) => p.to
          ? <Link key={p.key} className="p-tile" to={p.to}><b>{p.name}</b><span>{t(p.text)}</span></Link>
          : <a key={p.key} className="p-tile" href={p.href} target="_blank" rel="noreferrer"><b>{p.name}</b><span>{t(p.text)}</span></a>)}
      </div>
    </div>
  );
}

function GastroList() {
  const nav = useNavigate();
  return (
    <div>
      <div className="p-crumb"><Link to="/portal">abWeb Portal</Link><span>›</span><span>abWeb Gastro</span></div>
      <AdminPanel onOpen={(id) => nav(`/portal/gastro/${id}`)} />
    </div>
  );
}

// Lo que abWeb puede ver de un restaurante: todo mientras está en montaje; con soporte, solo carta, diseño, mesas y tipps.
const SETUP_TABS: ManageTab[] = ['karte', 'design', 'tische', 'tipps', 'team'];
const SUPPORT_TABS: ManageTab[] = ['karte', 'design', 'tische', 'tipps'];

function GastroRestaurant() {
  const { rid = '' } = useParams();
  const [st, setSt] = useState<{ name: string; handed_over_at: string | null; support_until: string | null } | null | undefined>(undefined);
  useEffect(() => {
    supabase.rpc('admin_overview').then(({ data }) => {
      const r = ((data || []) as { id: string; name: string; handed_over_at: string | null; support_until: string | null }[]).find((x) => x.id === rid);
      setSt(r || null);
    });
  }, [rid]);

  if (st === undefined) return <p className="m-hint">{t('Lädt…')}</p>;
  const crumb = (
    <div className="p-crumb"><Link to="/portal">abWeb Portal</Link><span>›</span><Link to="/portal/gastro">abWeb Gastro</Link><span>›</span><span>{st?.name || '–'}</span></div>
  );
  const support = !!st?.support_until && new Date(st.support_until) > new Date();
  if (!st || (st.handed_over_at && !support)) {
    return (
      <div>{crumb}
        <div className="m-cat"><p style={{ margin: 4 }}>{t('Dieses Restaurant wurde übergeben. abWeb hat keinen Zugriff mehr. Für Support muss der Inhaber den Zugriff in seiner Verwaltung freigeben.')}</p></div>
      </div>
    );
  }
  return (
    <div>{crumb}
      {support && <p className="m-hint">{t('Support-Zugriff bis {d}. Alles, was Sie ändern, sieht der Inhaber im Protokoll.', { d: new Date(st.support_until!).toLocaleString() })}</p>}
      <Manage rid={rid} role="owner" onChanged={() => {}} base={`/portal/gastro/${rid}`} tabs={support ? SUPPORT_TABS : SETUP_TABS} />
    </div>
  );
}

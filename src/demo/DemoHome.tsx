import { lazy, Suspense, useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { exponerQr, nombreDemo, personaDemo, resetDemo } from './fakeSupabase';
import './demo.css';

const GuestApp = lazy(() => import('../sections/speisekarte/GuestApp'));
const StaffApp = lazy(() => import('../staff/StaffApp'));
const KellnerApp = lazy(() => import('../sections/kellner/KellnerApp'));
const KuecheApp = lazy(() => import('../sections/kueche/KuecheApp'));
const ChefApp = lazy(() => import('../sections/chef/ChefApp'));
const PortalApp = lazy(() => import('../portal/PortalApp'));

const ROLES = [
  { k: 'carmen', label: '2 · Camarera (Carmen)', path: '/kellner/tische' },
  { k: 'kueche', label: '3 · Cocina', path: '/kueche' },
  { k: 'lucia', label: '4 · Chef-Portal (Lucía)', path: '/chef' },
  { k: 'admin', label: '5 · abWeb Portal (tú)', path: '/portal' },
  { k: 'kunde', label: 'Portal de un cliente (Be-keen)', path: '/portal' },
];

const VISTAS: Record<string, string> = {
  gast: '/r/casalucia/mesa/7?k=key7',
  kellner: '/kellner/tische?as=carmen',
  kueche: '/kueche?as=kueche',
  chef: '/chef?as=lucia',
};

/** Una sola parte a pantalla completa, para meterla dentro del abWeb Portal: ?vista=chef|kellner|kueche|gast */
function Vista({ v }: { v: string }) {
  return (
    <div className="d-vista">
      <MemoryRouter initialEntries={[VISTAS[v]]}>
        <Suspense fallback={null}><Routes>
          <Route path="/r/:slug/mesa/:table" element={<GuestApp />} />
          <Route path="/kellner/*" element={<KellnerApp />} />
          <Route path="/kueche/*" element={<KuecheApp />} />
          <Route path="/chef/*" element={<ChefApp />} />
        </Routes></Suspense>
      </MemoryRouter>
    </div>
  );
}

/** Demo: el móvil del cliente y la app del personal, lado a lado y conectados (mismo Supabase simulado). */
export default function DemoHome() {
  const vista = new URLSearchParams(window.location.search).get('vista');
  // ?vista=init: no pinta nada; solo prepara los datos compartidos para las páginas de Gastro del abWeb Portal.
  if (vista === 'init') { nombreDemo(new URLSearchParams(window.location.search).get('nombre') || ''); exponerQr(); return null; }
  if (vista && VISTAS[vista]) {
    const q = new URLSearchParams(window.location.search);
    nombreDemo(q.get('nombre') || '');
    if (q.get('persona') && (vista === 'kellner' || vista === 'kueche')) personaDemo(vista === 'kellner' ? 'waiter' : 'kitchen', q.get('persona')!);
    return <Vista v={vista} />;
  }
  return <DemoFull />;
}

function DemoFull() {
  const [role, setRole] = useState(ROLES[0]);
  const [v, setV] = useState(0);
  const [tab, setTab] = useState<'guest' | 'staff'>('guest');
  function reset() {
    resetDemo();
    try { Object.keys(localStorage).filter((k) => k.startsWith('abg:')).forEach((k) => localStorage.removeItem(k)); } catch { /* sin almacenamiento */ }
    setV((x) => x + 1);
  }
  return (
    <div className="d-root">
      <header className="d-head">
        <div className="d-brand"><span className="ab">ab</span><div><b>abWeb Gastro</b><small>Prueba de las 5 secciones · Casa Lucía, mesa 7</small></div></div>
        <button className="d-reset" onClick={reset}>Reiniciar demo</button>
      </header>
      <p className="d-intro">
        Es la app real, ya separada en secciones, con datos de prueba que solo viven en esta página. A la izquierda, <b>1 · Speisekarte</b>: pide desde el móvil del cliente. A la derecha elige quién eres: la <b>camarera</b> recibe el pedido y el chat, la <b>cocina</b> lo marca como listo, en el <b>Chef-Portal</b> cambias carta, estilo de carta, equipo y Umsatz, y en el <b>abWeb Portal</b> ves todos los restaurantes. El personal puede cambiar entre los 6 idiomas (menú ☰).
      </p>
      <div className="d-tabs" role="tablist">
        <button className={tab === 'guest' ? 'on' : ''} onClick={() => setTab('guest')}>Cliente</button>
        <button className={tab === 'staff' ? 'on' : ''} onClick={() => setTab('staff')}>Personal</button>
      </div>
      <main className="d-stage">
        <section className={`d-col phone ${tab === 'guest' ? 'show' : ''}`}>
          <h2>1 · Speisekarte <small>el cliente ha escaneado el QR de la mesa 7</small></h2>
          <div className="d-frame phone"><div className="d-screen">
            <MemoryRouter key={`g${v}`} initialEntries={['/r/casalucia/mesa/7?k=key7']}>
              <Suspense fallback={null}><Routes><Route path="/r/:slug/mesa/:table" element={<GuestApp />} /></Routes></Suspense>
            </MemoryRouter>
          </div></div>
        </section>
        <section className={`d-col ${tab === 'staff' ? 'show' : ''}`}>
          <h2>Personal <small>
            {ROLES.map((r) => <button key={r.k} className={r.k === role.k ? 'on' : ''} onClick={() => { supabase.auth.signInWithPassword({ email: r.k === 'kunde' ? 'kunde@bekeen.demo' : `${r.k}@casalucia.demo`, password: 'demo' }); setRole(r); }}>{r.label}</button>)}
          </small></h2>
          <div className="d-frame tablet"><div className="d-screen">
            <MemoryRouter key={`s${v}${role.k}`} initialEntries={[`${role.path}?as=${role.k}`]}>
              <Suspense fallback={null}><Routes><Route path="/app/*" element={<StaffApp />} /><Route path="/kellner/*" element={<KellnerApp />} /><Route path="/kueche/*" element={<KuecheApp />} /><Route path="/chef/*" element={<ChefApp />} /><Route path="/portal/*" element={<PortalApp />} /></Routes></Suspense>
            </MemoryRouter>
          </div></div>
        </section>
      </main>
    </div>
  );
}

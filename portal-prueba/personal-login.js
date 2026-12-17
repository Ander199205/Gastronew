/* Rangos paso 4: cada camarero y cocinero entra con su propio usuario y contraseña y ve SOLO su app.
   Restaurante de ejemplo «Trattoria Da Marco»: Luca (Service) y Paolo (Küche). El dueño los ve en Team & Rechte con su rol;
   si les cambia el rol o los quita, pierden el acceso. Nunca ven Umsatz, huéspedes, ajustes ni a otros empleados.
   Prueba: el login es el mismo de siempre (cualquier contraseña y el código 123456); en real lo comprueba el servidor. */
(function () {
  'use strict';
  if (typeof trGet !== 'function' || typeof api !== 'function' || typeof demoPerfil !== 'function' || typeof DEMO_MODO === 'undefined' || DEMO_MODO === 'admin') return;
  const CID = 'trattoria';
  const L3 = (de, es, en) => (typeof lang !== 'undefined' && lang === 'es' ? es : typeof lang !== 'undefined' && lang === 'en' ? en : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const APPS = { kellner: { de: 'Service', es: 'Sala', en: 'Floor' }, kueche: { de: 'Küche', es: 'Cocina', en: 'Kitchen' } };

  // Roles y personas de ejemplo (una sola vez; el dueño puede cambiarlos después)
  function asegurar() {
    let d; try { d = trGet(CID); } catch (_) { return null; }
    if (!d || !d.rollen) return null; let cambio = false;
    [['kellner', { de: 'Service (Kellner/in)', es: 'Sala (camarero/a)', en: 'Floor (waiter)' }], ['kueche', { de: 'Küche (Koch/Köchin)', es: 'Cocina (cocinero/a)', en: 'Kitchen (cook)' }]].forEach(([id, n]) => {
      if (!d.rollen.some(r => r.id === id)) { const p = {}; Object.keys(d.rollen[0].p || {}).forEach(k => { p[k] = 0; }); p.dienstplan = 1; d.rollen.push({ id, n, p, app: id }); cambio = true; }
    });
    [['pl1', 'Luca', 'luca@trattoria-beispiel.de', 'kellner'], ['pl2', 'Paolo', 'paolo@trattoria-beispiel.de', 'kueche']].forEach(([id, name, email, rolle]) => {
      if (!d.leute.some(x => x.email === email)) { d.leute.push({ id, name, email, rolle, st: 'aktiv', p: {} }); cambio = true; }
    });
    if (cambio && typeof trPut === 'function') trPut(CID, d);
    return d;
  }
  const buscar = em => { const d = asegurar(); if (!d || !em) return null; const p = d.leute.find(x => String(x.email).toLowerCase() === em && x.rolle !== 'inhaber'); return p ? { p, r: d.rollen.find(r => r.id === p.rolle) || {} } : null; };
  asegurar();

  // Login: mismo formulario; el correo decide quién entra
  const prevApi = api;
  api = async function (path, body) {
    if (typeof CFG !== 'undefined' && path === CFG.acceso && body && body.accion === 'login') {
      const em = String(body.email || '').trim().toLowerCase(), f = buscar(em);
      if (f) { if (!body.clave) return { ok: false, codigo: 'credenciales' }; store.set('prueba-personal', em); return { ok: true, codigo: 'codigo', reto: 'r', destino: em.replace(/^(.).*@/, '$1•••@') }; }
      store.set('prueba-personal', null);
    }
    return prevApi.apply(this, arguments);
  };
  const prevPerfil = demoPerfil;
  demoPerfil = function () {
    const f = buscar(store.get('prueba-personal')); if (!f) return prevPerfil.apply(this, arguments);
    const c = (typeof DB !== 'undefined' && DB.clientes || []).find(x => x.cliente_id === CID) || { nombre: 'Trattoria' };
    return { usuario: { nombre: f.p.name, email: f.p.email, rol: 'cliente', cliente_id: CID, idioma: 'de', pid: f.p.id, app: f.r.app || null }, cliente: { id: CID, nombre: c.nombre, servicios: f.r.app ? [] : String(c.servicios || '').split(',').filter(Boolean), web_url: '', idioma: 'de', pausados: [], productos: [] }, viendo_como: false };
  };
  if (typeof salir === 'function') { const prevSalir = salir; salir = function () { store.set('prueba-personal', null); return prevSalir.apply(this, arguments); }; }

  // Lo que ve: solo su app (y su cuenta)
  const miApp = () => { const u = S.perfil && S.perfil.usuario; if (!u || !u.pid) return null; const f = buscar(String(u.email).toLowerCase()); return f && f.r.app ? f : null; };
  function pagina(f) {
    const a = f.r.app, nombre = ((S.perfil.cliente || {}).nombre || '');
    const src = 'gastro-app/index.html?vista=' + a + '&nombre=' + encodeURIComponent(nombre) + '&persona=' + encodeURIComponent(f.p.name);
    return `<div class="head"><div><h1>${L3('Deine App', 'Tu app', 'Your app')}: ${E(APPS[a][typeof lang !== 'undefined' && APPS[a][lang] ? lang : 'de'])}</h1><p class="sub">${L3('Hallo ' + f.p.name + '! Hier arbeitest du. Umsätze, Gäste und Einstellungen sieht nur dein Chef.', '¡Hola ' + f.p.name + '! Aquí trabajas. Las ventas, los clientes y los ajustes solo los ve tu jefe.', 'Hi ' + f.p.name + '! This is where you work. Sales, guests and settings are only seen by your boss.')}</p></div></div>
      <section class="panel"><div class="gaframe${a === 'kellner' ? ' phone' : ''} pl-frame"><iframe src="${E(src)}" title="${E(L3('Deine App', 'Tu app', 'Your app'))}"></iframe></div></section>`;
  }
  const RAIL = () => `<aside class="rail pl-rail" aria-label="${E(L3('Menü', 'Menú', 'Menu'))}"><nav><div class="mgin"><a href="#/meineapp"${S.view === 'meineapp' ? ' aria-current="page"' : ''}><span class="mt"><b>${L3('Meine App', 'Mi app', 'My app')}</b></span></a><a href="#/account"${S.view === 'account' ? ' aria-current="page"' : ''}><span class="mt"><b>${L3('Mein Konto', 'Mi cuenta', 'My account')}</b></span></a><a href="#" data-act="logout"><span class="mt"><b>${L3('Abmelden', 'Salir', 'Log out')}</b></span></a></div></nav></aside>`;
  const prevVP = viewPortal;
  viewPortal = function () {
    const f = miApp(); if (!f) return prevVP.apply(this, arguments);
    if (S.view === 'account') { const h = prevVP.apply(this, arguments); return h.replace(/<aside class="rail"[\s\S]*?<\/aside>/, RAIL()); }
    return `<div class="shell">${RAIL()}<main class="main"><div class="wrap">${pagina(f)}</div></main></div>`;
  };
  const prevR = render;
  render = function () { const f = miApp(); if (f && S.view !== 'account') { S.view = 'meineapp'; if (location.hash !== '#/meineapp') try { history.replaceState(null, '', '#/meineapp'); } catch (_) {} } return prevR.apply(this, arguments); };
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('aside.rail [data-act="logout"]'); if (a && miApp()) { e.preventDefault(); if (typeof salir === 'function') salir(); } });
  const st = document.createElement('style');
  st.textContent = '.pl-rail .mgin{display:flex;flex-direction:column;gap:4px;padding:12px}.pl-rail .mgin a{padding:10px 12px;border-radius:10px;text-decoration:none}@media(max-width:900px){.pl-rail{display:none!important}}.pl-frame{padding:12px}.pl-frame iframe{display:block;width:100%;height:min(820px,calc(100vh - 200px));min-height:560px;border:1px solid var(--line);border-radius:14px;background:#fff}.pl-frame.phone iframe{max-width:420px;margin:0 auto}';
  document.head.appendChild(st);
})();

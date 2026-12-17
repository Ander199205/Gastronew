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

  // Lo que ven: formato fijo del empleado en mt.js (Mein Tag, Meine Arbeit con su app, Datei, Chef, Anträge)
})();

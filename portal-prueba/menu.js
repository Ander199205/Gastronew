/* Menú nuevo del abWeb Portal (paso 2 del prompt «menús claros y alta de clientes»).
   Reordena el menú lateral en grupos con una sola función cada uno. No quita ningún enlace:
   lo que no está en la lista va al último grupo. Solo cambia el orden y los títulos de grupo. */
(function () {
  'use strict';
  if (typeof rail !== 'function') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : es);

  // [clave, título DE, ES, EN, enlaces]
  const ADMIN = () => [
    ['hoy', T('Heute', 'Hoy', 'Today'), ['inicio', 'aufgaben', 'ops']],
    ['ventas', T('Vertrieb', 'Ventas', 'Sales'), ['ventas', 'checks', 'einrichtung']],
    ['comercial', T('Vertrieb & Rechnungen', 'Comercial y facturación', 'Sales & billing'), ['cm-panel', 'cm-bandeja', 'cm-catalogo', 'cm-facturas', 'cm-contratos', 'cm-auto', 'cm-costes', 'cm-empresa']],
    ['clientes', T('Kunden', 'Clientes', 'Clients'), ['clientes', 'restaurantes', 'verwaltung', 'wuensche-admin', 'arec']],
    ['servicios', T('Leistungen für Kunden', 'Servicios para clientes', 'Client services'), ['cc', 'anrufe', 'seo', 'webs']],
    ['dinero', T('Geld', 'Dinero', 'Money'), ['finanzen', 'misbelege']],
    ['sistema', T('System & Konto', 'Sistema y cuenta', 'System & account'), ['plazas', 'bicho', 'ablauf', 'account']],
  ];
  const CLIENTE = () => [
    ['hoy', T('Heute', 'Hoy', 'Today'), ['home', 'miprodukt', 'panel']],
    ['gastro', T('Restaurant', 'Restaurante', 'Restaurant'), ['gastro']],
    ['ventas', T('Kunden & Anfragen', 'Clientes y consultas', 'Clients & enquiries'), ['kunden', 'anfragen', 'angebote', 'anrufe', 'cc']],
    ['comercial', T('Vertrieb & Rechnungen', 'Comercial y facturación', 'Sales & billing'), ['cm-panel', 'cm-bandeja', 'cm-catalogo', 'cm-facturas', 'cm-contratos', 'cm-auto', 'cm-costes', 'cm-empresa']],
    ['visib', T('Sichtbarkeit', 'Visibilidad', 'Visibility'), ['bewertungen', 'seo', 'web']],
    ['trabajo', T('Arbeit & Planung', 'Trabajo y agenda', 'Work & planning'), ['kalender', 'termine', 'projekte', 'erinnerungen', 'dienstplan']],
    ['dinero', T('Geld & Einkauf', 'Dinero y compras', 'Money & purchasing'), ['finanzen', 'belege', 'lieferanten']],
    ['equipo', T('Team', 'Equipo', 'Team'), ['mitarbeiter', 'teambox', 'team', 'links', 'personal', 'vertraege']],
    ['cuenta', T('Konto & abWeb', 'Cuenta y abWeb', 'Account & abWeb'), ['cm-mis', 'docs', 'leistungen', 'wuensche', 'adresse', 'verbindungen', 'sicherheit', 'account', 'kontakt']],
  ];
  const resto = () => T('Mehr', 'Más', 'More');
  const CHEV = '<svg class="chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  S.navOp = S.navOp || {};

  const clave = a => (a.getAttribute('href') || '').replace(/^#\/?/, '').split(/[/?]/)[0];
  const numero = a => { const e = a.querySelector('.wpbd'); return e ? parseInt(e.textContent, 10) || 0 : 0; };

  function reordenar(h) {
    const t = document.createElement('template'); t.innerHTML = h;
    const nav = t.content.querySelector('nav.nav'); if (!nav) return h;
    const grupos = [...nav.querySelectorAll(':scope > details.mgrp')]; if (!grupos.length) return h;
    const links = [...nav.querySelectorAll(':scope > details.mgrp a[href^="#/"], :scope > a[href^="#/"]')];
    const porClave = new Map(); links.forEach(a => { const k = clave(a); if (!porClave.has(k)) porClave.set(k, a); });
    const esAdmin = porClave.has('ventas') && porClave.has('restaurantes');
    const plan = (esAdmin ? ADMIN() : CLIENTE()).map(([k, tit, ks]) => [k, tit, ks.map(x => porClave.get(x)).filter(Boolean)]);
    const usados = new Set(plan.flatMap(g => g[2]));
    const sobran = links.filter(a => !usados.has(a) && porClave.get(clave(a)) === a);
    if (sobran.length) plan.push(['mas', resto(), sobran]);
    const html = plan.filter(g => g[2].length).map(([k, tit, as]) => {
      const act = as.some(a => a.getAttribute('aria-current') === 'page');
      const n = as.reduce((s, a) => s + numero(a), 0);
      const abierto = act || S.navOp[k] === true || (S.navOp[k] == null && (k === 'hoy' || k === 'ventas'));
      let inner = as.map(a => a.outerHTML).join('');
      if (k === 'gastro') inner = gastroSub(as[0]);
      return `<details class="mgrp nav-g" data-mg="nv-${k}" data-navg="${k}"${abierto ? ' open' : ''}><summary class="mmh">${tit}${n ? `<em class="wpb wpbs">${n}</em>` : ''}${CHEV}</summary><div class="mgin">${inner}</div></details>`;
    }).join('');
    grupos.forEach((g, i) => { if (i) g.remove(); });
    const tmp = document.createElement('template'); tmp.innerHTML = html;
    grupos[0].replaceWith(tmp.content);
    nav.querySelectorAll(':scope > a[href^="#/"]').forEach(a => a.remove());
    const aside = t.content.firstElementChild; return aside ? aside.outerHTML : h;
  }

  // Restaurante: las partes de Gastro como menús propios (cada uno abre su pestaña).
  const GA = () => [['hoy', T('Heute', 'Hoy', 'Today')], ['karte', T('Speisekarte', 'Carta', 'Menu')], ['tische', T('Tische & QR', 'Mesas y QR', 'Tables & QR')], ['res', T('Reservierungen', 'Reservas', 'Bookings')], ['app', T('Service & Küche', 'Sala y cocina', 'Service & kitchen')], ['umsatz', T('Umsatz', 'Ventas', 'Sales')], ['bew', T('Bewertungen', 'Valoraciones', 'Reviews')], ['design', T('Design der Karte', 'Diseño de la carta', 'Menu design')]];
  function gastroSub(a) {
    const enG = S.view === 'gastro', tab = S.gaTab || 'hoy';
    a.removeAttribute('aria-current'); if (enG && !GA().some(([t]) => t === tab)) a.setAttribute('aria-current', 'page');
    return a.outerHTML + GA().map(([t, l]) => `<a href="#/gastro" class="nav-sub" data-gat="${t}"${enG && tab === t ? ' aria-current="page"' : ''}><span class="mt"><b>${l}</b></span></a>`).join('');
  }
  const prev = rail;
  rail = function () {
    const h = prev.apply(this, arguments);
    try { return reordenar(h); } catch (e) { console.warn('menu', e); return h; }
  };
  // Los avisos rojos de algunos enlaces se ponen después de pintar: sumar por grupo al final.
  function contar() {
    document.querySelectorAll('aside.rail details.nav-g').forEach(d => {
      const n = [...d.querySelectorAll('.mgin a')].reduce((s, a) => s + numero(a), 0);
      const sm = d.querySelector('summary'); let em = sm.querySelector('em.wpbs');
      if (!n) { if (em) em.remove(); return; }
      if (!em) { em = document.createElement('em'); em.className = 'wpb wpbs'; sm.insertBefore(em, sm.querySelector('svg.chev')); }
      em.textContent = n;
    });
  }
  if (typeof render === 'function') { const pr = render; render = function () { const r = pr.apply(this, arguments); try { setTimeout(contar, 0); } catch (_) {} return r; }; }
  // Al abrir una parte de Gastro desde el menú, bajar hasta sus pestañas.
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a.nav-sub[data-gat], .ent-l a[data-gat]'); if (!a) return;
    const t = a.dataset.gat; setTimeout(() => { const b = document.querySelector('main [data-gat="' + t + '"]'); const z = b && (b.closest('nav, [role="tablist"], .seg') || b); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 400);
  });
  // Recordar qué grupos abre o cierra ander (el resto de módulos repinta el menú a menudo).
  document.addEventListener('click', e => {
    const s = e.target.closest && e.target.closest('details.nav-g > summary'); if (!s) return;
    const d = s.parentElement; setTimeout(() => { S.navOp[d.dataset.navg] = d.open; }, 0);
  }, true);

  const st = document.createElement('style');
  st.textContent = 'aside.rail details.nav-g>summary{letter-spacing:.06em}aside.rail details.nav-g+details.nav-g{margin-top:4px}aside.rail a.nav-sub{padding-left:46px!important;min-height:34px;font-size:14px}aside.rail a.nav-sub .mt b{font-weight:500}';
  document.head.appendChild(st);
})();

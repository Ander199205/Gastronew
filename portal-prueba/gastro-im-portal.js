/* abWeb Gastro dentro del abWeb Portal.
   Las pantallas del Chef-Portal (carta, diseño, mesas y QR, equipo, habituales, Umsatz, valoraciones, acceso de abWeb)
   son páginas propias del portal, con sus componentes y su estilo. Usan los mismos datos que la sala, la cocina y la carta
   del cliente: en esta prueba, los datos de ejemplo compartidos (window.__abgDemo); en la versión real, Supabase. */
(function () {
  'use strict';
  const TX = {
    de: {
      t_hoy: 'Heute', t_karte: 'Speisekarte', t_design: 'Design der Karte', t_tische: 'Tische & QR', t_team: 'Team', t_gaeste: 'Stammgäste',
      t_umsatz: 'Umsatz', t_bew: 'Bewertungen', t_res: 'Reservierungen', t_setup: 'Einrichtung', t_zugriff: 'Zugriff von abWeb', t_app: 'Service & Küche',
      prev: 'Vorschau mit Beispieldaten', loading: 'Gastro-Daten werden geladen …',
      live: 'Jetzt im Restaurant', occ: 'Tische besetzt', guests: 'Gäste gerade da', open: 'Offene Bestellungen', bill: 'Wollen zahlen', sold: 'Ausverkauft',
      badAlert: '{n} schlechte Bewertung(en) warten auf dich', badGo: 'Ansehen →',
      kS: 'Gerichte, Preise, Allergene und was gerade ausverkauft ist. Änderungen sehen deine Gäste und dein Team sofort.',
      name: 'Name', desc: 'Beschreibung', price: 'Preis (€)', vat: 'MwSt.', allerg: 'Allergene (Buchstaben, z. B. A, G)', veg: 'Vegetarisch', vegan: 'Vegan',
      station: 'Geht an', kitchen: 'Küche', bar: 'Bar', soldout: 'Ausverkauft', visible: 'Auf der Karte', hidden: 'Versteckt', save: 'Speichern', del: 'Löschen',
      addItem: '+ Gericht', addCat: '+ Kategorie', newItem: 'Neues Gericht', newCat: 'Neue Kategorie', catName: 'Name der Kategorie', saved: 'Gespeichert.',
      transl: 'Übersetzungen in 5 Sprachen: automatisch, Demnächst', tipps: 'Tipps in der Nähe', tippsS: 'Bars, Kinos oder Märkte, die deine Gäste nach dem Essen sehen.',
      dist: 'Entfernung (m)', offer: 'Angebot für deine Gäste', addTipp: '+ Tipp', newTipp: 'Neuer Tipp',
      dS: 'So sieht die Karte für deine Gäste aus. Das Portal selbst bleibt immer im abWeb-Stil.', presets: 'Vorlagen', colors: 'Farben', cMain: 'Hauptfarbe', cAcc: 'Akzent', cBg: 'Hintergrund', cText: 'Text',
      fHead: 'Schrift Titel', fBody: 'Schrift Text', layout: 'Kartenstil', lFotos: 'Kleine Fotos', lGross: 'Große Fotos', lKompakt: 'Kompakte Liste ohne Fotos',
      rName: 'Name des Restaurants', rTag: 'Untertitel', guestView: 'Vorschau der Gästekarte',
      tS: 'Jeder Tisch hat seinen eigenen QR-Code. Gäste scannen ihn und bestellen direkt.', table: 'Tisch', seats: 'Plätze', addTable: '+ Tisch', print: 'QR-Codes drucken', link: 'Link',
      teamS: 'Zugänge für Service und Küche. Sie sehen nur ihre eigene App, nicht das Portal.', role: 'Rolle', r_owner: 'Inhaber', r_manager: 'Leitung', r_waiter: 'Service', r_kitchen: 'Küche',
      email: 'E-Mail', addPerson: '+ Person', active: 'Aktiv', inactive: 'Gesperrt', block: 'Sperren', unblock: 'Freigeben', invite: 'Einladung per E-Mail: Demnächst',
      gS: 'Gäste, die sich freiwillig als Stammgast eingetragen haben (mit Bestätigung per E-Mail).', visits: 'Besuche', last: 'Zuletzt', note: 'Notiz', none: 'Noch nichts da.',
      uS: 'Verkäufe aus der App. Den Beleg macht weiter deine Kasse.', today: 'Heute', d14: 'Letzte 14 Tage', orders: 'Bestellungen', top: 'Bestseller', day: 'Tag', sum: 'Umsatz', csv: 'CSV für den Steuerberater',
      bS: 'Sterne und Kommentare deiner Gäste. Bei 1–3 Sternen bekommst du einen Hinweis.', reply: 'Deine Notiz / Begründung', done: 'Erledigt', reopen: 'Wieder öffnen',
      zS: 'abWeb sieht die Daten deines Restaurants nur, wenn du es erlaubst. Jeder Zugriff wird protokolliert.', handed: 'Übergeben am', notHanded: 'Noch in Einrichtung bei abWeb',
      supportOn: 'abWeb hat Zugriff bis {d}', supportOff: 'abWeb hat keinen Zugriff', grant: 'Zugriff für {h} h erlauben', revoke: 'Zugriff beenden', log: 'Protokoll',
      aS: 'Die Bildschirme für dein Team. Jeder Bereich hat seinen eigenen Link, den du weitergeben kannst.', only: 'Nur diesen Bereich öffnen', v_kellner: 'Service-App', v_kueche: 'Küche', v_gast: 'Gästekarte',
      vd_kellner: 'Für dein Team am Handy: Tische, Bestellungen, Rechnung.', vd_kueche: 'Bildschirm für die Küche: neue Bestellungen in Echtzeit.', vd_gast: 'So sehen deine Gäste die Karte nach dem QR-Scan.'
    },
    en: {
      t_hoy: 'Today', t_karte: 'Menu', t_design: 'Menu design', t_tische: 'Tables & QR', t_team: 'Team', t_gaeste: 'Regulars', t_umsatz: 'Sales', t_bew: 'Reviews',
      t_res: 'Reservations', t_setup: 'Setup', t_zugriff: 'abWeb access', t_app: 'Service & kitchen', prev: 'Preview with sample data', loading: 'Loading Gastro data …',
      live: 'Right now', occ: 'Tables taken', guests: 'Guests here', open: 'Open orders', bill: 'Want to pay', sold: 'Sold out', badAlert: '{n} bad review(s) waiting for you', badGo: 'View →',
      kS: 'Dishes, prices, allergens and what is sold out. Guests and team see changes at once.', name: 'Name', desc: 'Description', price: 'Price (€)', vat: 'VAT',
      allerg: 'Allergens (letters, e.g. A, G)', veg: 'Vegetarian', vegan: 'Vegan', station: 'Goes to', kitchen: 'Kitchen', bar: 'Bar', soldout: 'Sold out', visible: 'On the menu', hidden: 'Hidden',
      save: 'Save', del: 'Delete', addItem: '+ Dish', addCat: '+ Category', newItem: 'New dish', newCat: 'New category', catName: 'Category name', saved: 'Saved.',
      transl: 'Translations into 5 languages: automatic, coming soon', tipps: 'Tips nearby', tippsS: 'Bars, cinemas or markets your guests see after the meal.', dist: 'Distance (m)',
      offer: 'Offer for your guests', addTipp: '+ Tip', newTipp: 'New tip', dS: 'How the menu looks to your guests. The portal itself always keeps the abWeb style.', presets: 'Templates',
      colors: 'Colours', cMain: 'Main colour', cAcc: 'Accent', cBg: 'Background', cText: 'Text', fHead: 'Heading font', fBody: 'Body font', layout: 'Menu style', lFotos: 'Small photos',
      lGross: 'Large photos', lKompakt: 'Compact list, no photos', rName: 'Restaurant name', rTag: 'Subtitle', guestView: 'Guest menu preview',
      tS: 'Each table has its own QR code. Guests scan it and order straight away.', table: 'Table', seats: 'Seats', addTable: '+ Table', print: 'Print QR codes', link: 'Link',
      teamS: 'Logins for service and kitchen. They only see their own app, not the portal.', role: 'Role', r_owner: 'Owner', r_manager: 'Manager', r_waiter: 'Service', r_kitchen: 'Kitchen',
      email: 'Email', addPerson: '+ Person', active: 'Active', inactive: 'Blocked', block: 'Block', unblock: 'Unblock', invite: 'Invite by email: coming soon',
      gS: 'Guests who signed up as regulars themselves (confirmed by email).', visits: 'Visits', last: 'Last', note: 'Note', none: 'Nothing here yet.',
      uS: 'Sales from the app. Your till still prints the receipt.', today: 'Today', d14: 'Last 14 days', orders: 'Orders', top: 'Best sellers', day: 'Day', sum: 'Sales', csv: 'CSV for your accountant',
      bS: 'Stars and comments from your guests. 1–3 stars trigger a notice.', reply: 'Your note / reason', done: 'Done', reopen: 'Reopen',
      zS: 'abWeb only sees your restaurant data when you allow it. Every access is logged.', handed: 'Handed over on', notHanded: 'Still being set up by abWeb',
      supportOn: 'abWeb has access until {d}', supportOff: 'abWeb has no access', grant: 'Allow access for {h} h', revoke: 'End access', log: 'Log',
      aS: 'Screens for your team. Each part has its own link you can pass on.', only: 'Open only this section', v_kellner: 'Service app', v_kueche: 'Kitchen', v_gast: 'Guest menu',
      vd_kellner: 'For your team on the phone: tables, orders, bill.', vd_kueche: 'Screen for the kitchen: new orders in real time.', vd_gast: 'What your guests see after scanning the QR code.'
    },
    es: {
      t_hoy: 'Hoy', t_karte: 'Carta', t_design: 'Diseño de la carta', t_tische: 'Mesas y QR', t_team: 'Equipo', t_gaeste: 'Habituales', t_umsatz: 'Ventas', t_bew: 'Valoraciones',
      t_res: 'Reservas', t_setup: 'Puesta en marcha', t_zugriff: 'Acceso de abWeb', t_app: 'Sala y cocina', prev: 'Vista previa con datos de ejemplo', loading: 'Cargando datos de Gastro …',
      live: 'Ahora en el restaurante', occ: 'Mesas ocupadas', guests: 'Clientes ahora', open: 'Pedidos abiertos', bill: 'Quieren pagar', sold: 'Agotado',
      badAlert: '{n} valoración(es) mala(s) esperando', badGo: 'Ver →',
      kS: 'Platos, precios, alérgenos y lo que está agotado. Clientes y equipo lo ven al momento.', name: 'Nombre', desc: 'Descripción', price: 'Precio (€)', vat: 'IVA',
      allerg: 'Alérgenos (letras, p. ej. A, G)', veg: 'Vegetariano', vegan: 'Vegano', station: 'Va a', kitchen: 'Cocina', bar: 'Barra', soldout: 'Agotado', visible: 'En la carta', hidden: 'Oculto',
      save: 'Guardar', del: 'Borrar', addItem: '+ Plato', addCat: '+ Categoría', newItem: 'Plato nuevo', newCat: 'Categoría nueva', catName: 'Nombre de la categoría', saved: 'Guardado.',
      transl: 'Traducción a 5 idiomas: automática, próximamente', tipps: 'Planes cerca', tippsS: 'Bares, cines o mercados que ven tus clientes después de comer.', dist: 'Distancia (m)',
      offer: 'Oferta para tus clientes', addTipp: '+ Plan', newTipp: 'Plan nuevo', dS: 'Así ven la carta tus clientes. El portal siempre mantiene el estilo abWeb.', presets: 'Plantillas',
      colors: 'Colores', cMain: 'Color principal', cAcc: 'Acento', cBg: 'Fondo', cText: 'Texto', fHead: 'Letra de títulos', fBody: 'Letra del texto', layout: 'Estilo de carta',
      lFotos: 'Fotos pequeñas', lGross: 'Fotos grandes', lKompakt: 'Lista compacta sin fotos', rName: 'Nombre del restaurante', rTag: 'Subtítulo', guestView: 'Vista de la carta del cliente',
      tS: 'Cada mesa tiene su QR. El cliente lo escanea y pide directamente.', table: 'Mesa', seats: 'Plazas', addTable: '+ Mesa', print: 'Imprimir códigos QR', link: 'Enlace',
      teamS: 'Accesos para sala y cocina. Solo ven su app, no el portal.', role: 'Rol', r_owner: 'Dueño', r_manager: 'Encargado', r_waiter: 'Sala', r_kitchen: 'Cocina',
      email: 'Correo', addPerson: '+ Persona', active: 'Activo', inactive: 'Bloqueado', block: 'Bloquear', unblock: 'Desbloquear', invite: 'Invitación por correo: próximamente',
      gS: 'Clientes que se apuntaron como habituales (confirmado por correo).', visits: 'Visitas', last: 'Última', note: 'Nota', none: 'Todavía no hay nada.',
      uS: 'Ventas desde la app. El ticket lo sigue haciendo tu caja.', today: 'Hoy', d14: 'Últimos 14 días', orders: 'Pedidos', top: 'Lo más vendido', day: 'Día', sum: 'Ventas', csv: 'CSV para el asesor',
      bS: 'Estrellas y comentarios de tus clientes. Con 1–3 estrellas te llega un aviso.', reply: 'Tu nota / justificación', done: 'Hecho', reopen: 'Reabrir',
      zS: 'abWeb solo ve los datos de tu restaurante si tú lo permites. Cada acceso queda registrado.', handed: 'Entregado el', notHanded: 'abWeb lo está montando',
      supportOn: 'abWeb tiene acceso hasta {d}', supportOff: 'abWeb no tiene acceso', grant: 'Permitir acceso {h} h', revoke: 'Quitar acceso', log: 'Registro',
      aS: 'Las pantallas de tu equipo. Cada parte tiene su enlace para pasarlo.', only: 'Abrir solo esta sección', v_kellner: 'App de sala', v_kueche: 'Cocina', v_gast: 'Carta del cliente',
      vd_kellner: 'Para tu equipo en el móvil: mesas, pedidos y cuenta.', vd_kueche: 'Pantalla para la cocina: pedidos nuevos al momento.', vd_gast: 'Lo que ven tus clientes al escanear el QR.'
    }
  };
  const L3 = (de, en, es) => (lang === 'en' ? en : lang === 'es' ? es : de);
  // Logo: se lee en el navegador y se guarda con «Speichern» (en la versión real, en Supabase Storage).
  document.addEventListener('change', e => { const f = e.target; if (!f || !f.matches || !f.matches('[data-gxlogo]') || !f.files || !f.files[0]) return; const file = f.files[0];
    if (file.size > 300 * 1024) { if (typeof toast === 'function') toast(L3('Logo zu groß (max. 300 KB).', 'Logo too big (max 300 KB).', 'Logo demasiado grande (máx. 300 KB).')); f.value = ''; return; }
    const rd = new FileReader(); rd.onload = () => { S.gxLogo = String(rd.result); render(); }; rd.readAsDataURL(file); });
  const g = (k, p) => { let s = (TX[lang] || TX.de)[k] ?? TX.de[k] ?? k; if (p) for (const [a, b] of Object.entries(p)) s = s.split('{' + a + '}').join(b); return s; };
  const E = x => sv2Esc(x);
  const TABS = ['hoy', 'karte', 'design', 'tische', 'team', 'gaeste', 'umsatz', 'bew', 'res', 'setup', 'zugriff', 'app'];
  const MINE = ['karte', 'design', 'tische', 'team', 'gaeste', 'umsatz', 'bew', 'zugriff', 'app'];
  const LIVE = ['hoy', 'umsatz', 'bew', 'gaeste'];
  const FONTS = ['Fraunces', 'Playfair Display', 'Lora', 'Cormorant Garamond', 'Instrument Sans', 'Bricolage Grotesque', 'Montserrat', 'Nunito', 'Josefin Sans', 'Oswald', 'Caveat', 'Serif', 'System'];
  const PRESETS = [
    ['Mediterran', { primary: '#B4532A', accent: '#2F6B4F', bg: '#FBF6EF', surface: '#FFFFFF', text: '#2A211B', muted: '#7A6A5D', font_heading: 'Fraunces', font_body: 'Instrument Sans', radius: '16px', mode: 'light' }],
    ['Klassisch', { primary: '#7A1F2B', accent: '#B08D57', bg: '#F7F3EC', surface: '#FFFFFF', text: '#1E1B18', muted: '#6E645A', font_heading: 'Serif', font_body: 'Instrument Sans', radius: '6px', mode: 'light' }],
    ['Modern dunkel', { primary: '#F5C518', accent: '#6C7BFF', bg: '#111216', surface: '#1B1D24', text: '#F3F4F6', muted: '#A1A5B0', font_heading: 'Bricolage Grotesque', font_body: 'Instrument Sans', radius: '20px', mode: 'dark' }],
    ['Frisch', { primary: '#0E9F6E', accent: '#F97316', bg: '#F4FBF7', surface: '#FFFFFF', text: '#0F2A1E', muted: '#5B7569', font_heading: 'Bricolage Grotesque', font_body: 'Instrument Sans', radius: '14px', mode: 'light' }]
  ];
  S.gxO = S.gxO || {};

  // ---- datos compartidos con sala, cocina y carta
  const SH = () => window.__abgDemo;
  const DB = () => SH() && SH().db;
  const nombre = () => String((S.perfil && S.perfil.cliente && S.perfil.cliente.nombre) || '').replace(/^EJEMPLO\s+/i, '');
  const PERS = { kellner: 'Luca', kueche: 'Paolo' }; // equipo de ejemplo de la prueba
  const app = v => 'gastro-app/index.html?vista=' + v + '&nombre=' + encodeURIComponent(nombre()) + (PERS[v] ? '&persona=' + PERS[v] : '');
  let hooked = false;
  function boot() {
    if (DB()) { hook(); return; }
    if (document.getElementById('ga-boot')) return;
    const f = document.createElement('iframe'); f.id = 'ga-boot'; f.hidden = true; f.title = 'Gastro'; f.src = app('init');
    f.onload = () => { let n = 0; const tm = setInterval(() => { if (DB() || ++n > 40) { clearInterval(tm); hook(); render(); } }, 150); };
    document.body.appendChild(f);
  }
  function hook() {
    if (hooked || !SH()) return; hooked = true;
    SH().db.staff.forEach(x => { if (x.role === 'waiter' && x.display_name === 'Carmen') x.display_name = PERS.kellner; if (x.role === 'kitchen' && x.display_name === 'Küche') x.display_name = PERS.kueche; });
    SH().listeners.add(() => { if (S.view === 'gastro' && LIVE.includes(S.gaTab) && !(document.activeElement && document.activeElement.matches('input,textarea,select'))) render(); });
  }
  function changed(msg) { const s = SH(); if (s) s.listeners.forEach(l => { try { l(); } catch (e) { /* vista cerrada */ } }); if (msg) toast(msg); render(); }
  const rid = () => (DB().restaurants[0] || {}).id;
  const nid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const de = o => (o && (o[lang] || o.de)) || '';
  const cents = v => Math.round(parseFloat(String(v).replace(',', '.')) * 100) || 0;
  const eu = c => svEur((c || 0) / 100);
  const val = id => { const el = document.getElementById(id); return el ? (el.type === 'checkbox' ? el.checked : el.value) : null; };
  const dt = s => s ? new Date(s).toLocaleString({ de: 'de-DE', en: 'en-GB', es: 'es-ES' }[lang] || 'de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '–';
  const fld = (id, label, v, type = 'text', extra = '') => `<div class="field"><label for="${id}">${E(label)}</label><input id="${id}" type="${type}" value="${E(v)}" ${extra}></div>`;
  const sel = (id, label, v, opts) => `<div class="field"><label for="${id}">${E(label)}</label><select id="${id}">${opts.map(([k, l]) => `<option value="${E(k)}" ${String(k) === String(v) ? 'selected' : ''}>${E(l)}</option>`).join('')}</select></div>`;
  const chk = (id, label, on) => `<label class="gx-chk"><input id="${id}" type="checkbox" ${on ? 'checked' : ''}> ${E(label)}</label>`;
  const sec = (title, sub, body, btn = '') => `<div class="panel-h" style="border-top:1px solid var(--line)"><div><h2>${E(title)}</h2>${sub ? `<p class="mut small">${E(sub)}</p>` : ''}</div>${btn}</div>${body}`;
  const empty = () => `<p class="mut panel-b">${g('none')}</p>`;
  const prevChip = () => `<span class="chip">${g('prev')}</span>`;

  // ---- páginas
  function pLive() {
    const D = DB(); const vis = D.visits.filter(v => v.status !== 'closed'); const open = D.orders.filter(o => ['new', 'accepted', 'ready'].includes(o.status)).length;
    const bad = (D.visit_feedback || []).filter(f => f.rating <= 3 && f.status !== 'erledigt').length;
    return (bad ? `<div class="panel-b" style="padding-bottom:0"><button type="button" class="gawarn gx-alert" data-gat="bew"><b>⚠ ${g('badAlert', { n: bad })}</b> ${g('badGo')}</button></div>` : '') +
      `<div class="panel-h"><div><h2>${g('live')}</h2></div>${prevChip()}</div><div class="svk"><div><b>${vis.length} / ${D.tables.filter(t => t.active !== false).length}</b><span>${g('occ')}</span></div><div><b>${vis.reduce((a, v) => a + (v.guests || 0), 0)}</b><span>${g('guests')}</span></div><div><b>${open}</b><span>${g('open')}</span></div><div><b>${vis.filter(v => v.status === 'bill_requested').length}</b><span>${g('bill')}</span></div><div><b>${D.menu_items.filter(i => i.sold_out).length}</b><span>${g('sold')}</span></div></div>`;
  }
  function pKarte() {
    const D = DB(); const cats = D.menu_categories.slice().sort((a, b) => a.position - b.position);
    const item = i => { const o = S.gxO['i' + i.id]; const p = 'gxi-' + i.id;
      return `<details class="xrow" data-gxo="i${E(i.id)}" ${o ? 'open' : ''}><summary><span class="who"><b>${E(de(i.name))}</b><span class="mut small">${E((i.allergens || []).join(', '))}${i.vegan ? ' · vegan' : i.vegetarian ? ' · veg.' : ''}</span></span><span class="mut small xlast">${eu(i.price_cents)}</span>${i.sold_out ? `<span class="pill p-warn">${g('soldout')}</span>` : i.active === false ? `<span class="pill p-warn">${g('hidden')}</span>` : `<span class="pill p-good">${g('visible')}</span>`}<span class="chev" aria-hidden="true">▾</span></summary>
        <div class="panel-b gx-form">${fld(p + '-n', g('name'), de(i.name))}${fld(p + '-p', g('price'), (i.price_cents / 100).toFixed(2).replace('.', ','), 'text', 'inputmode="decimal"')}
        <div class="field gx-wide"><label for="${p}-d">${g('desc')}</label><textarea id="${p}-d" rows="2">${E(de(i.description))}</textarea></div>
        ${fld(p + '-a', g('allerg'), (i.allergens || []).join(', '))}${sel(p + '-v', g('vat'), i.vat_rate, [[7, '7 %'], [19, '19 %']])}${sel(p + '-s', g('station'), i.station, [['kitchen', g('kitchen')], ['bar', g('bar')]])}
        <div class="gx-wide gx-row">${chk(p + '-veg', g('veg'), i.vegetarian)}${chk(p + '-vegan', g('vegan'), i.vegan)}${chk(p + '-so', g('soldout'), i.sold_out)}${chk(p + '-act', g('visible'), i.active !== false)}</div>
        <div class="gx-wide vw-acts"><button type="button" class="btn small primary" data-gx="item-save" data-id="${E(i.id)}">${g('save')}</button><button type="button" class="btn small" data-gx="item-del" data-id="${E(i.id)}">${g('del')}</button></div></div></details>`; };
    const nb = (D.nearby_places || []).slice().sort((a, b) => a.position - b.position);
    return `<p class="mut panel-b" style="padding-bottom:0">${g('kS')} <span class="chip">${g('transl')}</span></p>` +
      cats.map(c => sec(de(c.name), '', `<div class="xlist">${D.menu_items.filter(i => i.category_id === c.id).sort((a, b) => a.position - b.position).map(item).join('') || empty()}</div>`, `<button type="button" class="btn small" data-gx="item-add" data-id="${E(c.id)}">${g('addItem')}</button>`)).join('') +
      `<div class="panel-b gx-row" style="border-top:1px solid var(--line)"><input id="gx-newcat" placeholder="${E(g('catName'))}" class="gx-in"><button type="button" class="btn small" data-gx="cat-add">${g('addCat')}</button></div>` +
      sec(g('tipps'), g('tippsS'), `<div class="xlist">${nb.map(n => { const p = 'gxn-' + n.id; return `<details class="xrow" data-gxo="n${E(n.id)}" ${S.gxO['n' + n.id] ? 'open' : ''}><summary><span class="who"><b>${E(n.name)}</b><span class="mut small">${E(de(n.description))}</span></span><span class="mut small xlast">${n.distance_m || 0} m</span><span></span><span class="chev" aria-hidden="true">▾</span></summary><div class="panel-b gx-form">${fld(p + '-n', g('name'), n.name)}${fld(p + '-m', g('dist'), n.distance_m || 0, 'number', 'min="0"')}${fld(p + '-d', g('desc'), de(n.description))}${fld(p + '-o', g('offer'), de(n.offer))}<div class="gx-wide vw-acts"><button type="button" class="btn small primary" data-gx="tip-save" data-id="${E(n.id)}">${g('save')}</button><button type="button" class="btn small" data-gx="tip-del" data-id="${E(n.id)}">${g('del')}</button></div></div></details>`; }).join('') || empty()}</div>`, `<button type="button" class="btn small" data-gx="tip-add">${g('addTipp')}</button>`);
  }
  function pDesign() {
    const r = DB().restaurants[0]; const th = r.theme || {};
    const col = (k, l) => `<div class="field"><label for="gxd-${k}">${E(l)}</label><input id="gxd-${k}" type="color" value="${E(th[k] || '#000000')}" class="gx-color"></div>`;
    return `<p class="mut panel-b" style="padding-bottom:0">${g('dS')}</p><div class="gx-split"><div>
      <div class="panel-b"><p class="small"><b>${g('presets')}</b></p><div class="gx-row">${PRESETS.map(([n, t], i) => `<button type="button" class="btn small gx-preset" data-gx="preset" data-id="${i}"><i style="background:${t.primary}"></i><i style="background:${t.accent}"></i><i style="background:${t.bg}"></i>${E(n)}</button>`).join('')}</div></div>
      <div class="panel-b gx-form" style="padding-top:0">${fld('gxd-name', g('rName'), r.name)}${fld('gxd-tag', g('rTag'), de(r.tagline))}${col('primary', g('cMain'))}${col('accent', g('cAcc'))}${col('bg', g('cBg'))}${col('text', g('cText'))}
      ${sel('gxd-fh', g('fHead'), th.font_heading || 'Fraunces', FONTS.map(f => [f, f]))}${sel('gxd-fb', g('fBody'), th.font_body || 'Instrument Sans', FONTS.map(f => [f, f]))}
      <div class="field gx-wide gx-logo"><label>${L3('Logo (PNG, SVG, JPG, WebP · max. 300 KB)', 'Logo (PNG, SVG, JPG, WebP · max. 300 KB)', 'Logo (PNG, SVG, JPG, WebP · máx. 300 KB)')}</label><div class="gx-row">${S.gxLogo !== undefined ? (S.gxLogo ? `<img src="${E(S.gxLogo)}" alt="" class="gx-logo-pv">` : '') : (th.logo_url ? `<img src="${E(th.logo_url)}" alt="" class="gx-logo-pv">` : '')}<input data-gxlogo aria-label="Logo" type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" class="gx-in">${(S.gxLogo !== undefined ? S.gxLogo : th.logo_url) ? `<button type="button" class="btn small" data-gx="logo-del">${L3('Logo entfernen', 'Remove logo', 'Quitar logo')}</button>` : ''}</div></div>
      ${fld('gxd-letter', L3('Ohne Logo: Buchstabe', 'No logo: letter', 'Sin logo: letra'), th.logo_letter || (r.name || '').replace(/^EJEMPLO\s+/i, '').trim().charAt(0).toUpperCase())}
      ${sel('gxd-layout', g('layout'), th.layout || 'fotos', [['fotos', g('lFotos')], ['gross', g('lGross')], ['kompakt', g('lKompakt')], ['grid', L3('Raster mit 2 Spalten', 'Grid, 2 columns', 'Cuadrícula de 2 columnas')], ['text', L3('Nur Text, elegant', 'Text only, elegant', 'Solo texto, elegante')]])}
      <div class="gx-wide vw-acts"><button type="button" class="btn small primary" data-gx="design-save">${g('save')}</button></div></div></div>
      <div class="panel-b"><p class="small"><b>${g('guestView')}</b> ${prevChip()}</p><div class="gaframe phone" style="padding:8px 0 0"><iframe src="${app('gast')}" title="${E(g('guestView'))}"></iframe></div></div></div>`;
  }
  function guestUrl(t) { const r = DB().restaurants[0]; return 'https://portal.abwebsolutions.cloud/r/' + r.slug + '/mesa/' + t.number + '?k=' + t.qr_key; }
  function pTische() {
    const D = DB(); const T = D.tables.slice().sort((a, b) => a.number - b.number);
    return `<p class="mut panel-b" style="padding-bottom:0">${g('tS')}</p><div class="panel-b gx-row"><button type="button" class="btn small" data-gx="table-add">${g('addTable')}</button><button type="button" class="btn small primary" data-gx="qr-print">${g('print')}</button></div>
      <div class="gx-tables">${T.map(t => `<div class="gx-table"><img data-gaqr="${E(guestUrl(t))}" alt="QR ${g('table')} ${t.number}" width="120" height="120"><div class="gx-form" style="padding:0"><b>${g('table')} ${t.number}</b>${fld('gxt-' + t.id, g('seats'), t.seats || 4, 'number', 'min="1" max="30"')}<div class="vw-acts"><button type="button" class="btn small primary" data-gx="table-save" data-id="${E(t.id)}">${g('save')}</button><button type="button" class="btn small" data-gx="table-del" data-id="${E(t.id)}">${g('del')}</button></div><a class="mut small gx-url" href="${E(guestUrl(t))}" target="_blank" rel="noopener">${g('link')} ↗</a></div></div>`).join('')}</div>`;
  }
  function pTeam() {
    const D = DB(); const roles = [['owner', g('r_owner')], ['manager', g('r_manager')], ['waiter', g('r_waiter')], ['kitchen', g('r_kitchen')]];
    return `<p class="mut panel-b" style="padding-bottom:0">${g('teamS')}</p><div class="xlist">${D.staff.map(s => `<div class="xrow gx-person"><span class="who"><b>${E(s.display_name)}</b><span class="mut small">${E(s.email || '')}</span></span><span class="pill p-blue">${E((roles.find(r => r[0] === s.role) || [, s.role])[1])}</span><span class="pill ${s.active === false ? 'p-warn' : 'p-good'}">${s.active === false ? g('inactive') : g('active')}</span>${s.role === 'owner' ? '<span></span>' : `<button type="button" class="btn small" data-gx="staff-toggle" data-id="${E(s.id)}">${s.active === false ? g('unblock') : g('block')}</button>`}</div>`).join('')}</div>
      ${sec(g('addPerson'), g('invite'), `<div class="panel-b gx-form">${fld('gxp-n', g('name'), '')}${fld('gxp-e', g('email'), '', 'email')}${sel('gxp-r', g('role'), 'waiter', roles.slice(1))}<div class="gx-wide vw-acts"><button type="button" class="btn small primary" data-gx="staff-add">${g('addPerson')}</button></div></div>`)}`;
  }
  function pGaeste() {
    const P = DB().guest_profiles || [];
    return `<p class="mut panel-b" style="padding-bottom:0">${g('gS')}</p>` + (!P.length ? empty() : `<div class="xlist">${P.map(p => `<details class="xrow" data-gxo="g${E(p.id)}" ${S.gxO['g' + p.id] ? 'open' : ''}><summary><span class="who"><b>${E(p.name || p.email)}</b><span class="mut small">${E(p.email || '')}</span></span><span class="mut small xlast">${g('visits')}: ${p.visits || 1} · ${g('last')}: ${dt(p.last_visit_at)}</span><span></span><span class="chev" aria-hidden="true">▾</span></summary><div class="panel-b gx-form"><div class="field gx-wide"><label for="gxg-${E(p.id)}">${g('note')}</label><textarea id="gxg-${E(p.id)}" rows="2">${E(p.note || '')}</textarea></div><div class="gx-wide vw-acts"><button type="button" class="btn small primary" data-gx="guest-save" data-id="${E(p.id)}">${g('save')}</button><button type="button" class="btn small" data-gx="guest-del" data-id="${E(p.id)}">${g('del')}</button></div></div></details>`).join('')}</div>`);
  }
  function ventas() {
    const D = DB(); const ok = D.orders.filter(o => o.status !== 'cancelled'); const ids = new Set(ok.map(o => o.id)); const its = D.order_items.filter(i => ids.has(i.order_id));
    const byDay = {}; const top = {};
    its.forEach(i => { const o = ok.find(x => x.id === i.order_id); const d = String(o.created_at).slice(0, 10); byDay[d] = (byDay[d] || 0) + i.unit_price_cents * i.qty; top[i.name] = (top[i.name] || 0) + i.qty; });
    return { ok, byDay, top };
  }
  function pUmsatz() {
    const { ok, byDay, top } = ventas(); const hoy = new Date().toISOString().slice(0, 10);
    const days = Array.from({ length: 14 }, (_, k) => { const d = new Date(Date.now() - k * 864e5).toISOString().slice(0, 10); return [d, byDay[d] || 0]; });
    const max = Math.max(1, ...days.map(d => d[1]));
    return `<p class="mut panel-b" style="padding-bottom:0">${g('uS')}</p><div class="svk"><div><b>${eu(byDay[hoy])}</b><span>${g('today')}</span></div><div><b>${eu(days.reduce((a, d) => a + d[1], 0))}</b><span>${g('d14')}</span></div><div><b>${ok.length}</b><span>${g('orders')}</span></div></div>
      ${sec(g('d14'), '', `<div class="panel-b gx-bars">${days.map(([d, v]) => `<div><span class="mut small">${d.slice(8, 10)}.${d.slice(5, 7)}.</span><i style="width:${Math.round(v / max * 100)}%"></i><b class="small">${eu(v)}</b></div>`).join('')}</div>`, `<button type="button" class="btn small" data-gx="csv">${g('csv')}</button>`)}
      ${sec(g('top'), '', Object.keys(top).length ? `<div class="gatop" style="padding-top:12px">${Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n, c]) => `<span class="chip">${E(n)} × ${c}</span>`).join('')}</div>` : empty())}`;
  }
  function pBew() {
    const F = (DB().visit_feedback || []).slice().reverse();
    return `<p class="mut panel-b" style="padding-bottom:0">${g('bS')}</p>` + (!F.length ? empty() : `<div class="xlist">${F.map(f => `<details class="xrow" data-gxo="f${E(f.id)}" ${S.gxO['f' + f.id] || (f.rating <= 3 && f.status !== 'erledigt') ? 'open' : ''}><summary><span class="who"><b>${'★'.repeat(f.rating || 0)}${'☆'.repeat(5 - (f.rating || 0))}</b><span class="mut small">${E(f.comment || '–')}</span></span><span class="mut small xlast">${dt(f.created_at)}</span><span class="pill ${f.status === 'erledigt' ? 'p-good' : f.rating <= 3 ? 'p-warn' : 'p-blue'}">${f.status === 'erledigt' ? g('done') : f.rating <= 3 ? '!' : 'ok'}</span><span class="chev" aria-hidden="true">▾</span></summary><div class="panel-b gx-form"><div class="field gx-wide"><label for="gxf-${E(f.id)}">${g('reply')}</label><textarea id="gxf-${E(f.id)}" rows="3">${E(f.note || '')}</textarea></div><div class="gx-wide vw-acts"><button type="button" class="btn small primary" data-gx="fb-save" data-id="${E(f.id)}">${g('save')}</button><button type="button" class="btn small" data-gx="fb-done" data-id="${E(f.id)}">${f.status === 'erledigt' ? g('reopen') : g('done')}</button></div></div></details>`).join('')}</div>`);
  }
  function pZugriff() {
    const D = DB(); const a = D.restaurant_access.find(x => x.restaurant_id === rid()) || {}; const on = a.support_until && a.support_until > new Date().toISOString();
    const L = (D.access_log || []).filter(x => x.restaurant_id === rid()).slice().reverse();
    return `<p class="mut panel-b" style="padding-bottom:0">${g('zS')}</p><div class="panel-b"><p>${a.handed_over_at ? `${g('handed')} <b>${dt(a.handed_over_at)}</b>` : g('notHanded')}</p>
      <p style="margin-top:8px"><span class="pill ${on ? 'p-warn' : 'p-good'}">${on ? g('supportOn', { d: dt(a.support_until) }) : g('supportOff')}</span></p>
      <div class="gx-row" style="margin-top:12px">${[1, 24, 72].map(h => `<button type="button" class="btn small" data-gx="grant" data-id="${h}">${g('grant', { h })}</button>`).join('')}${on ? `<button type="button" class="btn small primary" data-gx="revoke">${g('revoke')}</button>` : ''}</div></div>
      ${sec(g('log'), '', L.length ? `<div class="xlist">${L.map(x => `<div class="xrow gx-person"><span class="who"><b>${E(x.action)}</b><span class="mut small">${E(x.detail || '')}</span></span><span class="mut small">${dt(x.at)}</span></div>`).join('')}</div>` : empty())}`;
  }
  function pApp() {
    const V = ['kellner', 'kueche', 'gast'], v = V.includes(S.gaV) ? S.gaV : 'kellner';
    return `<p class="mut panel-b" style="padding-bottom:0">${g('aS')}</p><div class="tb gav">${svSeg(v, 'data-gav', V.map(k => [k, g('v_' + k)]))}</div>
      <p class="mut small gavd">${g('vd_' + v)} ${prevChip()}<a class="btn small primary gavlink" href="${app(v)}" target="_blank" rel="noopener">${g('only')} ↗</a></p><div class="gaframe${v !== 'kueche' ? ' phone' : ''}"><iframe src="${app(v)}" title="${E(g('v_' + v))}"></iframe></div>`;
  }
  const PAGES = { karte: pKarte, design: pDesign, tische: pTische, team: pTeam, gaeste: pGaeste, umsatz: pUmsatz, bew: pBew, zugriff: pZugriff, app: pApp };

  // ---- la vista abWeb Gastro del portal, con todas las pestañas
  const prevV = vGastro;
  vGastro = function () {
    if (!TABS.includes(S.gaTab)) S.gaTab = 'hoy';
    const seg = `<div class="tb gx-tabs">${svSeg(S.gaTab, 'data-gat', TABS.map(k => [k, g('t_' + k)]))}</div>`;
    boot(); setTimeout(fillQr, 0);
    if (!MINE.includes(S.gaTab)) {
      let h = prevV().replace(/<div class="tb">\s*<div class="seg" role="group">[\s\S]*?<\/div><\/div>/, seg);
      if (S.gaTab === 'hoy' && DB()) h = h.replace(seg, seg + pLive());
      return h;
    }
    const X = S.ga, w = svWait(X);
    const plan = X && !X.err ? `<div class="gaplan"><span class="mut">${t('gaPlan')}</span><b>${sv2Esc(gaPlanN(X.plan))} · ${svEur(X.precio)} ${t('gaPerM')}</b><span class="pill ${X.estado === 'aktiv' ? 'p-good' : X.estado === 'test' ? 'p-blue' : 'p-warn'}">${t('gaSt_' + X.estado)}</span></div>` : '';
    const body = w || (!DB() ? `<p class="mut panel-b">${g('loading')}</p>` : PAGES[S.gaTab]());
    return head(t('sv_gastro'), t('gaS')) + `<section class="panel">${seg}${plan}${body}</section>`;
  };

  async function fillQr() {
    const imgs = document.querySelectorAll('img[data-gaqr]:not([src])'); if (!imgs.length) return;
    const s = SH(); if (!s || !s.qr) { setTimeout(fillQr, 300); return; }
    for (const im of imgs) im.src = await s.qr(im.dataset.gaqr);
  }
  function csv() {
    const D = DB(); const rows = [['Datum', 'Bestellung', 'Tisch', 'Gericht', 'Menge', 'Einzelpreis', 'MwSt', 'Summe']];
    D.orders.filter(o => o.status !== 'cancelled').forEach(o => D.order_items.filter(i => i.order_id === o.id).forEach(i => rows.push([o.created_at.slice(0, 16).replace('T', ' '), o.number, (D.tables.find(t => t.id === o.table_id) || {}).number || '', i.name, i.qty, (i.unit_price_cents / 100).toFixed(2).replace('.', ','), i.vat_rate + ' %', (i.unit_price_cents * i.qty / 100).toFixed(2).replace('.', ',')])));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')], { type: 'text/csv' })); a.download = 'umsatz.csv'; a.click();
  }
  async function printQr() {
    const s = SH(); if (!s || !s.qr) return; const D = DB(); const r = D.restaurants[0];
    const cards = await Promise.all(D.tables.filter(t => t.active !== false).sort((a, b) => a.number - b.number).map(async t => `<div class="q"><img src="${await s.qr(guestUrl(t))}" alt=""><b>${E(r.name)}</b><span>${g('table')} ${t.number}</span></div>`));
    const w = window.open('', '_blank'); if (!w) return;
    w.document.write(`<!doctype html><meta charset="utf-8"><title>QR · ${E(r.name)}</title><style>body{font:14px system-ui,sans-serif;margin:16px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.q{border:1px dashed #999;border-radius:12px;padding:12px;text-align:center;display:grid;gap:4px;break-inside:avoid}.q img{width:100%;max-width:200px;margin:auto}</style><div class="g">${cards.join('')}</div><script>setTimeout(()=>print(),300)<\/script>`); w.document.close();
  }

  // ---- acciones
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.gxo) S.gxO[d.dataset.gxo] = d.open; }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-gx]'); if (!b || !DB()) return; const D = DB(), id = b.dataset.id, a = b.dataset.gx;
    if (a === 'item-save') { const i = D.menu_items.find(x => x.id === id), p = 'gxi-' + id; const n = val(p + '-n').trim(); if (!n) return;
      if (n !== de(i.name)) i.name = { de: n }; const d = val(p + '-d').trim(); if (d !== de(i.description)) i.description = d ? { de: d } : null;
      Object.assign(i, { price_cents: cents(val(p + '-p')), vat_rate: +val(p + '-v'), station: val(p + '-s'), allergens: val(p + '-a').toUpperCase().split(/[^A-N]+/).filter(Boolean), vegetarian: val(p + '-veg') || val(p + '-vegan'), vegan: val(p + '-vegan'), sold_out: val(p + '-so'), active: val(p + '-act') });
      return changed(g('saved')); }
    if (a === 'item-del') { D.menu_items = D.menu_items.filter(x => x.id !== id); return changed(); }
    if (a === 'item-add') { const nid2 = nid('i_'); D.menu_items.push({ id: nid2, restaurant_id: rid(), category_id: id, name: { de: g('newItem') }, description: null, price_cents: 0, vat_rate: 7, allergens: [], vegetarian: false, vegan: false, station: 'kitchen', photo_url: null, sold_out: false, active: false, position: D.menu_items.length, created_at: new Date().toISOString() }); S.gxO['i' + nid2] = true; return changed(); }
    if (a === 'cat-add') { const n = (val('gx-newcat') || '').trim() || g('newCat'); D.menu_categories.push({ id: nid('c_'), restaurant_id: rid(), name: { de: n }, position: D.menu_categories.length, active: true }); return changed(g('saved')); }
    if (a === 'tip-save') { const n = D.nearby_places.find(x => x.id === id), p = 'gxn-' + id; Object.assign(n, { name: val(p + '-n'), distance_m: +val(p + '-m') || 0 }); const d = val(p + '-d').trim(), o = val(p + '-o').trim(); if (d !== de(n.description)) n.description = { de: d }; if (o !== de(n.offer)) n.offer = o ? { de: o } : null; return changed(g('saved')); }
    if (a === 'tip-del') { D.nearby_places = D.nearby_places.filter(x => x.id !== id); return changed(); }
    if (a === 'tip-add') { const n2 = nid('n'); D.nearby_places.push({ id: n2, restaurant_id: rid(), kind: 'bar', name: g('newTipp'), description: null, distance_m: 0, offer: null, url: null, active: true, position: D.nearby_places.length }); S.gxO['n' + n2] = true; return changed(); }
    if (a === 'preset') { const r = D.restaurants[0]; r.theme = { ...r.theme, ...PRESETS[+id][1] }; return changed(g('saved')); }
    if (a === 'design-save') { const r = D.restaurants[0]; r.name = val('gxd-name').trim() || r.name; const tg = val('gxd-tag').trim(); if (tg !== de(r.tagline)) r.tagline = { de: tg };
      if (S.gxLogo !== undefined) { r.theme = { ...r.theme, logo_url: S.gxLogo || undefined }; S.gxLogo = undefined; } r.theme = { ...r.theme, logo_letter: (val('gxd-letter') || '').trim().slice(0, 2) || undefined, primary: val('gxd-primary'), accent: val('gxd-accent'), bg: val('gxd-bg'), text: val('gxd-text'), font_heading: val('gxd-fh'), font_body: val('gxd-fb'), layout: val('gxd-layout') }; return changed(g('saved')); }
    if (a === 'logo-del') { S.gxLogo = ''; render(); return; }
    if (a === 'table-save') { const t2 = D.tables.find(x => x.id === id); t2.seats = Math.max(1, +val('gxt-' + id) || 1); return changed(g('saved')); }
    if (a === 'table-del') { if (D.visits.some(v => v.table_id === id && v.status !== 'closed')) return toast('⚠'); D.tables = D.tables.filter(x => x.id !== id); return changed(); }
    if (a === 'table-add') { const n = Math.max(0, ...D.tables.map(x => x.number)) + 1; D.tables.push({ id: nid('t'), restaurant_id: rid(), number: n, seats: 4, qr_key: Math.random().toString(36).slice(2, 10), waiter_id: null, label: null, active: true }); return changed(g('saved')); }
    if (a === 'qr-print') return printQr();
    if (a === 'staff-toggle') { const s = D.staff.find(x => x.id === id); s.active = s.active === false; return changed(g('saved')); }
    if (a === 'staff-add') { const n = val('gxp-n').trim(), em = val('gxp-e').trim(); if (!n || !/.+@.+\..+/.test(em)) return toast('⚠ ' + g('name') + ' / ' + g('email')); D.staff.push({ id: nid('s'), restaurant_id: rid(), display_name: n, email: em, role: val('gxp-r'), user_id: nid('u'), active: true }); return changed(g('saved')); }
    if (a === 'guest-save') { D.guest_profiles.find(x => x.id === id).note = val('gxg-' + id) || null; return changed(g('saved')); }
    if (a === 'guest-del') { D.guest_profiles = D.guest_profiles.filter(x => x.id !== id); D.guest_profile_keys = (D.guest_profile_keys || []).filter(x => x.profile_id !== id); return changed(); }
    if (a === 'csv') return csv();
    if (a === 'fb-save' || a === 'fb-done') { const f = D.visit_feedback.find(x => x.id === id); f.note = val('gxf-' + id) || null; f.note_at = new Date().toISOString(); if (a === 'fb-done') f.status = f.status === 'erledigt' ? 'neu' : 'erledigt'; return changed(g('saved')); }
    if (a === 'grant' || a === 'revoke') { let x = D.restaurant_access.find(y => y.restaurant_id === rid()); if (!x) { x = { id: rid(), restaurant_id: rid(), handed_over_at: null, support_until: null }; D.restaurant_access.push(x); }
      x.support_until = a === 'grant' ? new Date(Date.now() + (+id) * 3600e3).toISOString() : null;
      (D.access_log = D.access_log || []).push({ id: nid('al'), restaurant_id: rid(), at: new Date().toISOString(), action: a === 'grant' ? 'support_granted' : 'support_revoked', detail: a === 'grant' ? dt(x.support_until) : null }); return changed(g('saved')); }
  });

  // ---- estilo (con las variables del portal)
  const st = document.createElement('style');
  st.textContent = '.gx-tabs{padding:12px 16px 0}.gx-tabs .seg{display:flex;flex-wrap:wrap;gap:2px}.gx-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.gx-wide{grid-column:1/-1}' +
    '.gx-row{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}.gx-chk{display:inline-flex;gap:6px;align-items:center;font-size:.9rem}.gx-in{flex:1 1 200px;min-width:0;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 12px;color:var(--ink)}' +
    '.gx-color{height:42px;padding:4px!important}.gx-preset{display:inline-flex;gap:4px;align-items:center}.gx-preset i{width:12px;height:12px;border-radius:50%;border:1px solid var(--line)}' +
    '.gx-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px);gap:0}@media(max-width:980px){.gx-split{grid-template-columns:1fr}}' +
    '.gx-tables{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;padding:0 16px 16px}.gx-table{display:grid;grid-template-columns:120px minmax(0,1fr);gap:12px;border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--card)}.gx-table img{width:120px;height:120px;border-radius:8px;background:#fff}.gx-url{overflow-wrap:anywhere}.gx-table .gx-form{grid-template-columns:minmax(0,1fr)}@media(max-width:560px){.gx-table{grid-template-columns:90px minmax(0,1fr)}.gx-table img{width:90px;height:90px}}' +
    '.gx-person .who{display:grid;gap:2px;min-width:0}.gx-person .who span{overflow-wrap:anywhere}.gx-person{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:10px;align-items:center;padding:12px 18px}@media(max-width:560px){.gx-person{grid-template-columns:1fr auto}}' +
    '.gx-bars{display:grid;gap:6px}.gx-bars div{display:grid;grid-template-columns:56px minmax(0,1fr) 90px;gap:10px;align-items:center}.gx-bars i{display:block;height:10px;border-radius:6px;background:var(--blue);min-width:2px}.gx-bars b{text-align:right}' +
    '.gx-alert{width:100%;text-align:left;cursor:pointer;font:inherit}.gav{padding:12px 16px 0}.gavd{padding:8px 16px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.gavlink{margin-left:auto}' +
    '.gx-logo-pv{width:48px;height:48px;object-fit:contain;border-radius:10px;background:#fff;padding:4px}.gaframe{padding:12px 16px 16px}.gaframe iframe{display:block;width:100%;height:min(820px,calc(100vh - 180px));min-height:560px;border:1px solid var(--line);border-radius:14px;background:#fff}.gaframe.phone iframe{max-width:420px;margin:0 auto}';
  document.head.appendChild(st);
  if (S.view === 'gastro') render();
})();

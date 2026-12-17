/* Alta de clientes nuevos (paso 3 del prompt «menús claros y alta de clientes»).
   En «Clientes nuevos», un cliente aceptado (fase 4) o en puesta en marcha (fase 5) tiene:
   - «Ver qué se va a crear»: la lista exacta antes de crear nada, con un enlace propio (#/ventas?alta=ID).
   - El brief del proyecto para Claude, listo para copiar en un proyecto nuevo.
   - «Crear ahora» (solo con el anticipo cobrado): crea carpeta, brief y, si es restaurante, su parte de Gastro,
     y deja los enlaces en la ficha. En la prueba todo es de ejemplo: no se crea nada en Drive, n8n ni Supabase. */
(function () {
  'use strict';
  if (typeof o10Card !== 'function' || typeof o10DB !== 'function') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : es);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const limpio = s => String(s || '').replace(/^EJEMPLO\s+/i, '');
  const eur = n => (typeof o10Eur === 'function' ? o10Eur(n) : n + ' €');
  const PN = id => (typeof o10PN === 'function' ? o10PN(id) : id);

  // Qué hay que montar por cada servicio
  const TAREAS = {
    web: () => T('Website prüfen und Anfrageformular verbinden', 'Revisar la web y conectar el formulario de consultas', 'Check the website and connect the enquiry form'),
    anfragen: () => T('Anfrage-Autopilot einrichten (Antworten auf Deutsch, «du»)', 'Montar el autopiloto de consultas (respuestas en alemán, con «du»)', 'Set up the enquiry autopilot (German replies, «du»)'),
    telefon: () => T('KI-Telefonassistent: Begrüßung, Öffnungszeiten, Weiterleitung', 'Asistente telefónico IA: saludo, horario y desvío', 'AI phone assistant: greeting, hours, forwarding'),
    gastro: () => T('abWeb Gastro: Speisekarte in 6 Sprachen, Allergene, Fotos, Tische & QR, Zugänge Service/Küche', 'abWeb Gastro: carta en 6 idiomas, alérgenos, fotos, mesas y QR, accesos de sala y cocina', 'abWeb Gastro: menu in 6 languages, allergens, photos, tables & QR, service/kitchen logins'),
    dienstplan: () => T('Dienstplan: Team und Schichten anlegen', 'Turnos: dar de alta al equipo y los turnos', 'Rota: add the team and shifts'),
    cc: () => T('WhatsApp mit KI verbinden', 'Conectar WhatsApp con la IA', 'Connect WhatsApp with the AI'),
    finanz: () => T('Finanzen: Konten und Belege-Versand einrichten', 'Finanzas: preparar cuentas y envío de justificantes', 'Finances: set up accounts and receipts'),
  };

  function datos(x) {
    const ids = ((x.pres && x.pres.pos) || []).map(p => p.id).filter(Boolean);
    const prods = ids.length ? ids : (x.prods || []);
    const svc = [...new Set(prods.flatMap(id => (typeof O10_SVC === 'object' && O10_SVC[id]) || [id]))];
    const Tt = typeof o10Tot === 'function' ? o10Tot(x) : { u: 0, m: 0, ant: 0 };
    const nombre = limpio(x.firma) || 'Cliente';
    return { prods, svc, Tt, nombre, gastro: svc.includes('gastro'), carpeta: 'abWeb / Clientes / ' + nombre };
  }

  function brief(x) {
    const d = datos(x);
    return [
      `Proyecto: ${d.nombre} (cliente de abWeb solutions)`,
      `Contacto: ${[x.nombre, x.email, x.tel].filter(Boolean).join(' · ') || '—'}`,
      `Viene de: ${x.src || '—'}${x.nota ? ' · Nota: ' + x.nota : ''}`,
      `Presupuesto: ${(x.pres && x.pres.nr) || '—'} · pago único ${eur(d.Tt.u)}${d.Tt.m ? ' · ' + eur(d.Tt.m) + '/mes' : ''} · anticipo ${eur((x.ant && x.ant.importe) || d.Tt.ant || 0)}`,
      `Productos: ${d.prods.map(PN).join(', ') || '—'}`,
      ``,
      `Qué hay que montar:`,
      ...d.svc.map((s, i) => `${i + 1}. ${(TAREAS[s] || (() => s))()}`),
      ``,
      `Carpeta del cliente: ${d.carpeta} (Contrato, Material, Entregas)`,
      d.gastro ? `Restaurante: alta en abWeb Gastro en modo prueba; Supabase se activa al salir al mercado.` : null,
      ``,
      `Reglas: textos para el cliente en alemán y con «du». Nada en vivo (n8n, hoja de cálculo, Drive, Supabase, Hostinger) sin el OK de ander. DSGVO: sin recursos externos sin consentimiento. Trabajar con pocos tokens.`,
      `Primer paso: revisa esta lista con ander y empieza por el producto principal.`,
    ].filter(l => l !== null).join('\n');
  }

  function lista(x) {
    const d = datos(x), hecho = x.alta || {}, ok = b => b ? '<i class="alta-ok">✓</i>' : '<i class="alta-no">○</i>';
    const items = [
      [!!x.cid, T('Kundenakte im Portal', 'Ficha del cliente en el portal', 'Client record in the portal'), x.cid ? T('Angelegt: ', 'Creada: ', 'Created: ') + E(x.cid) : T('Wird beim Markieren der Anzahlung angelegt', 'Se crea al marcar el anticipo cobrado', 'Created when you mark the deposit paid')],
      [!!x.cid, T('Portal-Zugang', 'Acceso al portal', 'Portal login'), E(x.email || T('E-Mail fehlt', 'Falta el email', 'Email missing')) + ' · ' + T('Zugangs-E-Mail (im Test wird nichts gesendet)', 'email de acceso (en la prueba no sale nada)', 'access email (nothing is sent in the test)')],
      [!!x.cid, T('Module, die angehen', 'Módulos que se activan', 'Modules switched on'), E(d.prods.map(PN).join(', ') || '—') + (d.Tt.m ? ' · ' + eur(d.Tt.m) + T('/Monat', '/mes', '/month') : '')],
      [!!hecho.drive, T('Google-Drive-Ordner', 'Carpeta de Google Drive', 'Google Drive folder'), E(d.carpeta) + ' · ' + T('Vertrag, Material, Lieferungen', 'Contrato, Material, Entregas', 'Contract, Material, Deliveries')],
      [!!hecho.brief, T('Projekt-Brief für Claude', 'Brief del proyecto para Claude', 'Project brief for Claude'), T('Zum Kopieren in ein neues Claude-Projekt', 'Para pegar en un proyecto nuevo de Claude', 'To paste into a new Claude project')],
    ];
    if (d.gastro) items.push([!!hecho.gastro, T('Restaurant in abWeb Gastro', 'Restaurante en abWeb Gastro', 'Restaurant in abWeb Gastro'), T('Testmodus: Karte, Tische & QR, Service und Küche', 'Modo prueba: carta, mesas y QR, sala y cocina', 'Test mode: menu, tables & QR, service and kitchen')]);
    items.push([false, 'Supabase', T('Vorbereitet · wird beim Marktstart aktiviert', 'Preparado · se activa al salir al mercado', 'Prepared · switched on at market launch')]);
    return items.map(([b, t, s]) => `<li>${ok(b)}<div><b>${t}</b><small>${s}</small></div></li>`).join('');
  }

  function panel(x) {
    const listo = x.f === 5, creado = !!(x.alta && x.alta.hecho);
    const link = location.origin + location.pathname + '#/ventas?alta=' + encodeURIComponent(x.id);
    return `<section class="alta" id="alta-${E(x.id)}" aria-label="${T('Was angelegt wird', 'Qué se va a crear', 'What will be created')}">
<header><h4>${creado ? T('Angelegt', 'Creado', 'Created') : T('Das wird angelegt', 'Esto es lo que se va a crear', 'This is what will be created')}</h4>
<button type="button" class="btn sm" data-alta-copy="link" data-id="${E(x.id)}">${T('Link kopieren', 'Copiar enlace', 'Copy link')}</button></header>
<p class="mut small">${creado ? T('Link zu dieser Liste:', 'Enlace a esta lista:', 'Link to this list:') : T('Nichts wird angelegt, bevor du auf «Jetzt anlegen» drückst.', 'No se crea nada hasta que pulses «Crear ahora».', 'Nothing is created until you press “Create now”.')} <span class="alta-url">${E(link)}</span></p>
<ul class="alta-l">${lista(x)}</ul>
<details class="alta-b"${S.altaBrief === x.id ? ' open' : ''}><summary>${T('Projekt-Brief für Claude ansehen', 'Ver el brief del proyecto para Claude', 'See the project brief for Claude')}</summary>
<textarea readonly rows="12" id="alta-brief-${E(x.id)}">${E(brief(x))}</textarea>
<p><button type="button" class="btn sm" data-alta-copy="brief" data-id="${E(x.id)}">${T('Brief kopieren', 'Copiar brief', 'Copy brief')}</button> <a class="btn sm" href="https://claude.ai/projects" target="_blank" rel="noopener">${T('Neues Claude-Projekt öffnen', 'Abrir un proyecto nuevo en Claude', 'Open a new Claude project')}</a></p>
<p class="mut small">${T('Claude kann Projekte nicht selbst anlegen: neues Projekt öffnen und den Brief einfügen.', 'Claude no puede crear proyectos solo: abre uno nuevo y pega el brief.', 'Claude cannot create projects by itself: open a new one and paste the brief.')}</p></details>
<footer>${creado ? `<span class="alta-hecho">✓ ${T('Angelegt am', 'Creado el', 'Created on')} ${E(new Date(x.alta.hecho).toLocaleDateString())}</span>${x.cid ? ` <button type="button" class="btn sm" data-o10a="ficha" data-id="${E(x.id)}">${T('Akte öffnen', 'Abrir su ficha', 'Open record')}</button>` : ''}`
      : listo ? `<button type="button" class="btn primary" data-alta-crear="${E(x.id)}">${T('Jetzt anlegen', 'Crear ahora', 'Create now')}</button><span class="mut small">${T('Test: Ordner, Brief und Gastro sind Beispiele.', 'Prueba: carpeta, brief y Gastro son de ejemplo.', 'Test: folder, brief and Gastro are examples.')}</span>`
      : `<span class="mut small">${T('«Jetzt anlegen» geht, sobald die Anzahlung da ist.', '«Crear ahora» se activa cuando cobres el anticipo.', '“Create now” unlocks once the deposit is paid.')}</span>`}</footer></section>`;
  }

  // Tarjeta: botón «Ver qué se va a crear» y el panel
  const prevCard = o10Card;
  o10Card = function (x) {
    let h = prevCard.apply(this, arguments);
    if (!(x.f === 4 || x.f === 5)) return h;
    const abierto = S.altaVer === x.id;
    const btn = `<button type="button" class="btn sm alta-ver" data-alta-ver="${E(x.id)}" aria-expanded="${abierto}">${abierto ? T('Liste schließen', 'Cerrar la lista', 'Close list') : T('Was wird angelegt?', 'Ver qué se va a crear', 'See what will be created')}</button>`;
    h = h.replace('<div class="o10more">', (abierto ? panel(x) : '') + '<div class="o10more">' + btn);
    return h;
  };

  // Acciones
  document.addEventListener('click', e => {
    const q = s => e.target.closest && e.target.closest(s); let b;
    if ((b = q('[data-alta-ver]'))) { S.altaVer = S.altaVer === b.dataset.altaVer ? null : b.dataset.altaVer; render(); return; }
    if ((b = q('[data-alta-copy]'))) {
      const D = o10DB(), x = D.L.find(y => y.id === b.dataset.id); if (!x) return;
      const txt = b.dataset.altaCopy === 'brief' ? brief(x) : location.origin + location.pathname + '#/ventas?alta=' + encodeURIComponent(x.id);
      const ok = () => { if (typeof toast === 'function') toast(T('Kopiert.', 'Copiado.', 'Copied.')); };
      try { navigator.clipboard.writeText(txt).then(ok, () => { const t = document.getElementById('alta-brief-' + x.id); if (t) { t.select(); document.execCommand('copy'); ok(); } }); } catch (_) {}
      return;
    }
    if ((b = q('[data-alta-crear]'))) {
      const D = o10DB(), x = D.L.find(y => y.id === b.dataset.altaCrear); if (!x || x.f !== 5) return;
      const d = datos(x), ahora = new Date().toISOString();
      x.alta = { hecho: ahora, drive: d.carpeta, brief: brief(x), gastro: d.gastro || undefined };
      (x.log = x.log || []).push({ t: ahora, txt: T('Angelegt: Drive-Ordner, Projekt-Brief', 'Creado: carpeta de Drive, brief del proyecto', 'Created: Drive folder, project brief') + (d.gastro ? T(', Restaurant (Test)', ', restaurante (prueba)', ', restaurant (test)') : '') + T(' · Beispiel', ' · de ejemplo', ' · example') });
      try { if (x.cid && typeof DB === 'object') { (DB.historial = DB.historial || []).unshift({ id: 'H-' + Date.now().toString(36), fecha: ahora, cliente_id: x.cid, lead_id: x.id, tipo: 'nota', texto: T('Kunde angelegt · Ordner: ', 'Alta creada · carpeta: ', 'Client set up · folder: ') + d.carpeta + T(' · Brief für Claude bereit', ' · brief para Claude listo', ' · Claude brief ready') }); if (typeof ecDBSave === 'function') ecDBSave(); } } catch (_) {}
      o10Put(D); S.altaVer = x.id; S.altaBrief = x.id; render();
      if (typeof toast === 'function') toast(T('Angelegt (Test, mit Beispieldaten).', 'Creado (prueba, con datos de ejemplo).', 'Created (test, with example data).'));
      return;
    }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.alta-b')) { const id = (d.closest('.alta') || {}).id; if (id) S.altaBrief = d.open ? id.slice(5) : null; } }, true);

  // Enlace directo: #/ventas?alta=ID abre la tarjeta en su fase con la lista abierta
  function desdeEnlace() {
    const m = location.hash.match(/[?&]alta=([^&]+)/); if (!m) return;
    const id = decodeURIComponent(m[1]), x = o10DB().L.find(y => y.id === id); if (!x) return;
    S.altaVer = id; S.o10Fil = x.f;
    history.replaceState(null, '', '#/ventas');
    if (S.view === 'ventas') render();
    setTimeout(() => { const c = document.getElementById('alta-' + id); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  }
  addEventListener('hashchange', desdeEnlace);
  setTimeout(desdeEnlace, 300);

  const st = document.createElement('style');
  st.textContent = `.alta{margin:12px 0;padding:16px;border:1px solid rgba(199,243,107,.45);border-radius:14px;background:rgba(199,243,107,.06)}
.alta header{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.alta h4{margin:0;color:#C7F36B}
.alta-url{display:block;margin-top:4px;opacity:.7;overflow-wrap:anywhere;font-size:12px}
.alta-l{list-style:none;margin:12px 0;padding:0;display:grid;gap:8px}.alta-l li{display:flex;gap:10px;align-items:flex-start}
.alta-l b{display:block}.alta-l small{display:block;opacity:.75}.alta-l i{font-style:normal;flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:13px}
.alta-ok{background:#C7F36B;color:#0b1020}.alta-no{border:1px solid rgba(255,255,255,.35)}
.alta-b textarea{width:100%;margin-top:8px;font:13px/1.45 ui-monospace,monospace;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:10px}
.alta footer{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}.alta-hecho{color:#C7F36B;font-weight:700}
.alta-ver[aria-expanded="true"]{background:#C7F36B!important;color:#0b1020!important}`;
  document.head.appendChild(st);
})();

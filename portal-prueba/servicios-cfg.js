/* «Configurar servicios» del Super Admin (#/svc-cfg).
   Una sola página por cliente para lo que abWeb le presta: asistentes de IA, Büro-Autopilot y SEO/GEO.
   Cada paso tiene un modo sencillo: Automático · Con mi OK · Lo hago yo · Apagado.
   No duplica: el asistente de WhatsApp lee y escribe en los mismos datos que Comunicación › Ajustes (ccDB).
   Lo demás se guarda en localStorage 'abweb-prueba-svc-v1' (en real: hoja/Supabase, y n8n lo lee).
   GEO no tiene API: la comprobación es manual (abre la pregunta en la IA y marcas si sale la empresa). */
(function () {
  'use strict';
  if (typeof viewPortal !== 'function' || typeof rail !== 'function') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : es);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const adm = () => typeof xEsAdminPanel === 'function' && xEsAdminPanel();
  const toastM = m => (typeof toast === 'function' ? toast(m) : console.log(m));
  const K = 'abweb-prueba-svc-v1';
  const hoy = () => new Date().toISOString().slice(0, 10);

  // ------------------------------------------------------------ datos
  const MODOS = () => [['auto', T('Automatisch', 'Automático', 'Automatic'), T('Läuft allein', 'Va solo', 'Runs on its own')],
    ['ok', T('Mit meinem OK', 'Con mi OK', 'With my OK'), T('Entwurf, du gibst frei', 'Borrador, tú apruebas', 'Draft, you approve')],
    ['yo', T('Mache ich selbst', 'Lo hago yo', 'I do it'), T('Du bekommst eine Aufgabe', 'Te llega una tarea', 'You get a task')],
    ['off', T('Aus', 'Apagado', 'Off'), '']];
  const PASOS = () => [
    ['anfragen', T('Anfragen von der Website beantworten', 'Responder consultas de la web', 'Answer website enquiries'), ['horas', T('Antwort innerhalb (Std.)', 'Responder en (horas)', 'Reply within (h)'), 2]],
    ['angebot', T('Angebot aus der Anfrage', 'Presupuesto a partir de la consulta', 'Quote from the enquiry'), ['dias', T('Gültig (Tage)', 'Válido (días)', 'Valid (days)'), 30]],
    ['termin', T('Termine bestätigen und erinnern', 'Confirmar y recordar citas', 'Confirm and remind appointments'), ['horas', T('Erinnerung vorher (Std.)', 'Recordatorio antes (horas)', 'Reminder before (h)'), 24]],
    ['rechnung', T('Rechnung nach dem Auftrag', 'Factura al terminar el trabajo', 'Invoice after the job'), ['dias', T('Zahlungsziel (Tage)', 'Plazo de pago (días)', 'Payment term (days)'), 14]],
    ['mahnung', T('Zahlungserinnerung', 'Recordatorio de pago', 'Payment reminder'), ['dias', T('Tage nach Fälligkeit', 'Días tras vencer', 'Days after due'), 7]],
    ['bewertung', T('Um Google-Bewertung bitten', 'Pedir reseña en Google', 'Ask for a Google review'), ['dias', T('Tage nach dem Auftrag', 'Días tras el trabajo', 'Days after the job'), 2]],
    ['belege', T('Belege an Steuerberater', 'Justificantes al asesor fiscal', 'Receipts to tax advisor'), ['dia', T('Am Tag des Monats', 'El día del mes', 'On day of month'), 5]],
    ['bericht', T('Monatsbericht an den Kunden', 'Informe mensual al cliente', 'Monthly report to the client'), ['dia', T('Am Tag des Monats', 'El día del mes', 'On day of month'), 3]]];
  const CANALES = () => [['whatsapp', 'WhatsApp'], ['telefon', T('Telefon', 'Teléfono', 'Phone')], ['web', T('Chat auf der Website', 'Chat de la web', 'Website chat')], ['mail', 'E-Mail']];
  const DERIV = () => [['persona', T('Kunde will einen Menschen', 'el cliente pide una persona', 'client asks for a person')], ['queja', T('klingt nach Beschwerde', 'parece una queja', 'sounds like a complaint')],
    ['nosabe', T('Antwort nicht im Wissen', 'la respuesta no está en el conocimiento', 'answer not in knowledge')], ['precio', T('Preisfrage / Rabatt', 'pregunta de precio o descuento', 'price / discount question')]];
  const IAS = [['chatgpt', 'ChatGPT', q => 'https://chatgpt.com/?q=' + encodeURIComponent(q)], ['perplexity', 'Perplexity', q => 'https://www.perplexity.ai/search?q=' + encodeURIComponent(q)],
    ['gemini', 'Gemini', () => 'https://gemini.google.com/app'], ['google', T('Google KI-Übersicht', 'Google (resumen IA)', 'Google AI overview'), q => 'https://www.google.com/search?q=' + encodeURIComponent(q)]];
  const SEO_RUT = () => [['perfil', T('Google-Profil: 1 Beitrag pro Woche', 'Perfil de Google: 1 publicación por semana', 'Google profile: 1 post a week')], ['fotos', T('Neue Fotos hochladen', 'Subir fotos nuevas', 'Upload new photos')],
    ['resenas', T('Auf Bewertungen antworten', 'Responder a las reseñas', 'Reply to reviews')], ['contenido', T('1 Seite oder Artikel pro Monat', '1 página o artículo al mes', '1 page or article a month')],
    ['nap', T('Name, Adresse, Telefon überall gleich', 'Nombre, dirección y teléfono iguales en todas partes', 'Same name, address, phone everywhere')], ['informe', T('Monatsbrief an den Kunden', 'Carta del mes al cliente', 'Monthly letter to client')]];
  const GEO_RUT = () => [['faq', T('FAQ-Seite mit echten Kundenfragen', 'Página de preguntas frecuentes con preguntas reales', 'FAQ page with real questions')], ['schema', T('Strukturierte Daten (LocalBusiness) auf der Website', 'Datos estructurados (LocalBusiness) en la web', 'Structured data on the website')],
    ['menciones', T('Erwähnungen in Verzeichnissen und lokalen Medien', 'Menciones en directorios y medios locales', 'Mentions in directories and local media')], ['datos', T('Klare Fakten: Preise, Gebiet, Öffnungszeiten', 'Datos claros: precios, zona, horario', 'Clear facts: prices, area, hours')]];
  const QUIEN = () => [['ander', 'Ander'], ['ki', T('Assistent', 'Asistente', 'Assistant')], ['cliente', T('Kunde', 'Cliente', 'Client')]];

  const st = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (_) { return {}; } };
  const save = x => { try { localStorage.setItem(K, JSON.stringify(x)); } catch (_) {} };
  function base(c) {
    const s = st()[c.id] || {};
    const pasos = {}; PASOS().forEach(([k, , [, , v]]) => { pasos[k] = Object.assign({ modo: 'ok', valor: v }, (s.pasos || {})[k] || {}); });
    const ki = {}; CANALES().forEach(([k]) => { ki[k] = Object.assign({ activo: false, modo: 'ok', nombre: '', tono: '', horario: '', tope: '', deriv: ['persona', 'queja', 'nosabe'] }, (s.ki || {})[k] || {}); });
    const seo = Object.assign({ paket: 'start', zona: '', servicios: '', perfil: '', web: '', competencia: '', kw: [], rut: {} }, s.seo || {});
    SEO_RUT().forEach(([k]) => { seo.rut[k] = Object.assign({ on: true, quien: k === 'fotos' ? 'cliente' : k === 'contenido' ? 'ki' : 'ander' }, seo.rut[k] || {}); });
    const geo = Object.assign({ preguntas: [], res: {}, rut: {} }, s.geo || {});
    GEO_RUT().forEach(([k]) => { geo.rut[k] = !!geo.rut[k]; });
    return { pasos, ki, seo, geo, log: s.log || [] };
  }
  function guardar(cid, fn, msg) {
    const all = st(), c = cli(cid); if (!c) return; const d = base(c); fn(d);
    d.log = [{ f: new Date().toISOString(), t: msg || '' }].concat(d.log).slice(0, 30); all[cid] = d; save(all);
    if (msg) toastM(msg);
  }

  // Clientes: los de «Planes y cobros» si están cargados, si no los del perfil de prueba.
  function clientes() {
    let L = (S.vw && S.vw.clientes) || [];
    if (!L.length && typeof DB !== 'undefined' && DB.clientes) L = DB.clientes.map(c => ({ id: c.cliente_id, nombre: c.nombre, servicios: c.servicios }));
    return L.filter(c => c && c.id && c.id !== 'abweb').map(c => ({ id: c.id, nombre: c.nombre || c.id, servicios: Array.isArray(c.servicios) ? c.servicios : String(c.servicios || '').split(',').map(x => x.trim()).filter(Boolean) }));
  }
  const cli = id => clientes().find(c => c.id === id);
  const tiene = (c, mods) => mods.some(m => c.servicios.includes(m));

  // WhatsApp = mismos datos que Comunicación (no se duplica).
  const CCMODO = { auto: 'AI_ACTIVE', ok: 'AI_SUPERVISED', yo: 'WAITING_FOR_HUMAN' };
  const ccEmp = c => { try { const db = ccDB(); if (db.emp[c.id]) return [c.id, db.emp[c.id]]; const n = String(c.nombre).toLowerCase().replace(/[^a-z]/g, ''); const k = Object.keys(db.emp).find(x => String(db.emp[x].nombre).toLowerCase().replace(/[^a-z]/g, '') === n || n.includes(x)); return k ? [k, db.emp[k]] : [null, null]; } catch (_) { return [null, null]; } };
  function kiCanal(c, d, k) {
    if (k !== 'whatsapp') return d.ki[k];
    const [, e] = ccEmp(c); if (!e) return d.ki[k];
    const m = Object.keys(CCMODO).find(x => CCMODO[x] === e.modo) || 'ok';
    return Object.assign({}, d.ki[k], { activo: true, modo: m, nombre: (e.asistente || {}).nombre || '', tono: (e.asistente || {}).tono || '', horario: e.horario || '', tope: e.tope || '', cc: true });
  }

  // ------------------------------------------------------------ vista
  const seg = (attr, val, cur) => MODOS().map(([k, l]) => `<button type="button" ${attr}="${val}" data-sv-m="${k}" aria-pressed="${cur === k}" class="sv-m sv-m-${k}">${l}</button>`).join('');
  const pill = (txt, cls) => `<span class="pill ${cls || ''}">${txt}</span>`;

  function vista() {
    const L = clientes();
    if (!L.length) return head(T('Leistungen einrichten', 'Configurar servicios', 'Set up services'), T('Lade Kunden…', 'Cargando clientes…', 'Loading clients…'));
    if (!S.svCli || !cli(S.svCli)) S.svCli = L[0].id;
    const c = cli(S.svCli), d = base(c);
    S.svTab = S.svTab || 'ki';
    const tabs = [['ki', T('KI-Assistenten', 'Asistentes IA', 'AI assistants')], ['buero', 'Büro-Autopilot'], ['seo', 'SEO'], ['geo', 'GEO']];
    const top = head(T('Leistungen einrichten', 'Configurar servicios', 'Set up services'), T('Pro Kunde an einem Ort: was automatisch läuft, was du freigibst und was du selbst machst.', 'Por cliente y en un solo sitio: qué va solo, qué apruebas tú y qué haces tú a mano.', 'Per client, in one place: what runs alone, what you approve, what you do yourself.'))
      + `<div class="sv-cli" role="group" aria-label="${T('Kunde', 'Cliente', 'Client')}">${L.map(x => `<button type="button" data-sv-cli="${E(x.id)}" aria-pressed="${x.id === c.id}">${E(x.nombre)}</button>`).join('')}</div>`
      + `<section class="panel sv-pre"><div class="panel-b"><p><b>${T('Schnell einstellen', 'Ajuste rápido', 'Quick setup')}</b> <span class="mut small">${T('Setzt alle Schritte von ', 'Pone todos los pasos de ', 'Sets every step of ')}${E(c.nombre)}${T(' auf einmal. Danach kannst du jeden einzeln ändern.', ' de una vez. Luego puedes cambiar cada uno.', ' at once.')}</span></p>
        <div class="sv-row"><button type="button" class="btn" data-sv-pre="yo">✋ ${T('Alles mache ich selbst', 'Todo lo hago yo', 'I do everything')}</button><button type="button" class="btn primary" data-sv-pre="ok">👀 ${T('Alles mit meinem OK (empfohlen zum Start)', 'Todo con mi OK (recomendado al empezar)', 'Everything with my OK (recommended)')}</button><button type="button" class="btn" data-sv-pre="auto">⚡ ${T('Alles automatisch', 'Todo automático', 'Everything automatic')}</button></div></div></section>`
      + `<div class="seg cctabs ectabs" role="group">${tabs.map(([k, l]) => `<button type="button" data-sv-tab="${k}" aria-pressed="${S.svTab === k}">${l}</button>`).join('')}</div>`;
    const body = S.svTab === 'buero' ? vBuero(c, d) : S.svTab === 'seo' ? vSeo(c, d) : S.svTab === 'geo' ? vGeo(c, d) : vKi(c, d);
    const json = { cliente: c.id, pasos: d.pasos, ki: Object.fromEntries(CANALES().map(([k]) => [k, kiCanal(c, d, k)])), seo: d.seo, geo: { preguntas: d.geo.preguntas } };
    const pie = `<details class="panel sv-json"><summary>${T('Was n8n später liest', 'Lo que leerá n8n', 'What n8n will read')}</summary><div class="panel-b"><p class="mut small">${T('Im Test wird nichts gesendet. Im echten Portal liest jeder Ablauf diese Einstellungen, bevor er etwas tut.', 'En la prueba no se envía nada. En el portal real cada flujo lee estos ajustes antes de hacer algo.', 'Nothing is sent in the test.')}</p><pre>${E(JSON.stringify(json, null, 2))}</pre><button type="button" class="btn small" data-sv="copiar">${T('Kopieren', 'Copiar', 'Copy')}</button></div></details>`
      + (d.log.length ? `<details class="panel sv-json"><summary>${T('Änderungen', 'Cambios', 'Changes')} (${d.log.length})</summary><div class="panel-b"><ul class="sv-log">${d.log.map(x => `<li><span class="mut small">${E(new Date(x.f).toLocaleString('de-DE'))}</span> ${E(x.t)}</li>`).join('')}</ul></div></details>` : '');
    return top + `<div class="sv">${body}</div>` + pie;
  }

  function aviso(c, mods, nombre) {
    return tiene(c, mods) ? '' : `<p class="sv-nc">${pill(T('nicht gebucht', 'no contratado', 'not booked'), 'p-warn')} ${E(c.nombre)} ${T('hat ' + nombre + ' noch nicht. Du kannst es trotzdem vorbereiten.', 'aún no tiene ' + nombre + '. Puedes dejarlo preparado.', 'does not have ' + nombre + ' yet.')}</p>`;
  }

  function vKi(c, d) {
    return aviso(c, ['cc', 'telefon', 'anfragen'], T('KI-Assistenten', 'asistentes de IA', 'AI assistants')) + CANALES().map(([k, l]) => {
      const x = kiCanal(c, d, k), id = 'sv-' + k;
      return `<section class="panel sv-card ${x.activo ? '' : 'sv-off'}"><div class="panel-h"><div><h2>${l}</h2>${x.cc ? `<p class="mut small">${T('Gleiche Daten wie Kommunikation › Einstellungen', 'Mismos datos que Comunicación › Ajustes', 'Same data as Communication › Settings')} · <a href="#/cc">${T('Wissen und Vorlagen', 'Conocimiento y plantillas', 'Knowledge and templates')} →</a></p>` : ''}</div>
        <label class="sv-sw"><input type="checkbox" data-sv-ki-on="${k}" ${x.activo ? 'checked' : ''} ${x.cc ? 'disabled' : ''}> ${T('Aktiv', 'Activo', 'On')}</label></div>
        <div class="panel-b">${x.activo ? `<div class="sv-row" role="group">${seg('data-sv-ki', k, x.modo).replace(/<button[^>]*data-sv-m="off"[^>]*>[^<]*<\/button>/, '')}</div>
        <form class="form-grid" data-sv-kiform="${k}">
          <div class="field"><label for="${id}-n">${T('Name des Assistenten', 'Nombre del asistente', 'Assistant name')}</label><input id="${id}-n" value="${E(x.nombre)}" maxlength="40"></div>
          <div class="field"><label for="${id}-h">${T('Erreichbar', 'Horario', 'Hours')}</label><input id="${id}-h" value="${E(x.horario)}" maxlength="80" placeholder="Mo–Fr 8–18 Uhr"></div>
          <div class="field full"><label for="${id}-t">${T('Ton', 'Tono', 'Tone')}</label><input id="${id}-t" value="${E(x.tono)}" maxlength="120" placeholder="${T('Freundlich, per du, kurze Sätze', 'Amable, de tú, frases cortas', 'Friendly, short sentences')}"></div>
          <div class="field"><label for="${id}-c">${T('Höchstens KI-Antworten pro Monat', 'Máximo de respuestas IA al mes', 'Max AI replies a month')}</label><input id="${id}-c" inputmode="numeric" value="${E(x.tope)}"></div>
          <fieldset class="field full sv-fs"><legend>${T('An einen Menschen geben, wenn…', 'Pasa a una persona cuando…', 'Hand over to a person when…')}</legend>${DERIV().map(([dk, dl]) => `<label><input type="checkbox" name="deriv" value="${dk}" ${(x.deriv || []).includes(dk) ? 'checked' : ''}> ${dl}</label>`).join('')}</fieldset>
          <div class="vw-acts full"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form>` : `<p class="mut">${T('Aus. Schalte es ein, um es einzurichten.', 'Apagado. Actívalo para configurarlo.', 'Off. Turn it on to set it up.')}</p>`}</div></section>`;
    }).join('');
  }

  function vBuero(c, d) {
    return aviso(c, ['anfragen', 'angebote', 'belege', 'bewertungen'], 'Büro-Autopilot') + `<section class="panel"><div class="panel-b sv-pasos">${PASOS().map(([k, l, [u, ul]]) => {
      const p = d.pasos[k];
      return `<div class="sv-paso sv-p-${p.modo}"><div class="sv-pt"><b>${l}</b><span class="mut small">${(MODOS().find(m => m[0] === p.modo) || [])[2] || T('Wird nicht gemacht', 'No se hace', 'Not done')}</span></div>
        <div class="sv-row" role="group">${seg('data-sv-paso', k, p.modo)}</div>
        ${p.modo === 'off' ? '' : `<label class="sv-val">${ul} <input type="number" min="0" max="${u === 'dia' ? 28 : 200}" value="${E(p.valor)}" data-sv-val="${k}"></label>`}</div>`;
    }).join('')}</div></section>`;
  }

  function vSeo(c, d) {
    const s = d.seo;
    return aviso(c, ['seo'], 'SEO') + `<section class="panel"><div class="panel-h"><div><h2>${T('Grundlagen', 'Lo básico', 'Basics')}</h2></div></div><div class="panel-b"><form class="form-grid" data-sv-seo>
      <div class="field"><label for="sv-s-p">${T('Paket', 'Paquete', 'Package')}</label><select id="sv-s-p">${[['start', 'Start'], ['plus', 'Plus'], ['pro', 'Pro']].map(([k, l]) => `<option value="${k}" ${s.paket === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="sv-s-z">${T('Gebiet', 'Zona', 'Area')}</label><input id="sv-s-z" value="${E(s.zona)}" placeholder="Heilbronn + 20 km"></div>
      <div class="field full"><label for="sv-s-s">${T('Wichtigste Leistungen', 'Servicios principales', 'Main services')}</label><input id="sv-s-s" value="${E(s.servicios)}" placeholder="${T('durch Komma getrennt', 'separados por comas', 'comma separated')}"></div>
      <div class="field"><label for="sv-s-g">${T('Google-Profil (Link)', 'Perfil de Google (enlace)', 'Google profile (link)')}</label><input id="sv-s-g" type="url" value="${E(s.perfil)}"></div>
      <div class="field"><label for="sv-s-w">Website</label><input id="sv-s-w" type="url" value="${E(s.web)}"></div>
      <div class="field full"><label for="sv-s-c">${T('Mitbewerber', 'Competencia', 'Competitors')}</label><input id="sv-s-c" value="${E(s.competencia)}"></div>
      <div class="vw-acts full"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form></div></section>
      <section class="panel"><div class="panel-h"><div><h2>${T('Suchbegriffe', 'Palabras clave', 'Keywords')}</h2><p class="mut small">${T('Position trägst du selbst ein, z. B. aus der Google Search Console.', 'La posición la apuntas tú, por ejemplo desde Google Search Console.', 'You enter the position yourself.')}</p></div></div><div class="panel-b">
      ${s.kw.length ? `<table class="sv-tab"><thead><tr><th>${T('Begriff', 'Palabra', 'Term')}</th><th>${T('Position', 'Posición', 'Position')}</th><th>${T('Stand', 'Fecha', 'Date')}</th><th></th></tr></thead><tbody>${s.kw.map((w, i) => `<tr><td>${E(w.t)}</td><td><input type="number" min="1" max="100" value="${E(w.pos || '')}" data-sv-kwpos="${i}" aria-label="${T('Position', 'Posición', 'Position')}"></td><td class="mut small">${E(w.f || '')}</td><td><button type="button" class="btn small" data-sv-kwdel="${i}" aria-label="${T('Löschen', 'Borrar', 'Delete')}">✕</button></td></tr>`).join('')}</tbody></table>` : `<p class="mut">${T('Noch keine Suchbegriffe.', 'Aún no hay palabras clave.', 'No keywords yet.')}</p>`}
      <form class="sv-row" data-sv-kwadd><input id="sv-kw" placeholder="${T('z. B. DJ Heilbronn', 'p. ej. DJ Heilbronn', 'e.g. DJ Heilbronn')}" maxlength="80" aria-label="${T('Neuer Suchbegriff', 'Palabra nueva', 'New keyword')}"><button class="btn">${T('Hinzufügen', 'Añadir', 'Add')}</button></form></div></section>
      <section class="panel"><div class="panel-h"><div><h2>${T('Jeden Monat', 'Cada mes', 'Every month')}</h2><p class="mut small">${T('Was gemacht wird und wer es macht.', 'Qué se hace y quién lo hace.', 'What gets done and by whom.')}</p></div></div><div class="panel-b sv-pasos">${SEO_RUT().map(([k, l]) => { const r = s.rut[k];
        return `<div class="sv-paso ${r.on ? '' : 'sv-p-off'}"><label class="sv-pt"><span><input type="checkbox" data-sv-rut="${k}" ${r.on ? 'checked' : ''}> <b>${l}</b></span></label><div class="sv-row" role="group">${QUIEN().map(([q, ql]) => `<button type="button" data-sv-quien="${k}" data-q="${q}" aria-pressed="${r.quien === q}">${ql}</button>`).join('')}</div></div>`; }).join('')}</div></section>
      <p class="mut small">${T('Was der Kunde sieht: ', 'Lo que ve el cliente: ', 'What the client sees: ')}<a href="#/seo">${T('Sichtbarkeit', 'Visibilidad', 'Visibility')} →</a></p>`;
  }

  function vGeo(c, d) {
    const g = d.geo, nombre = c.nombre;
    const fila = (q, i) => `<tr><td><b>${E(q)}</b></td>${IAS.map(([k, l, url]) => { const r = ((g.res[i] || {})[k]) || {};
      return `<td><div class="sv-geo"><a class="btn small" href="${E(url(q))}" target="_blank" rel="noopener">${T('Fragen', 'Preguntar', 'Ask')} ↗</a>
        <select data-sv-geo="${i}" data-ia="${k}" aria-label="${l}"><option value="">${T('nicht geprüft', 'sin comprobar', 'not checked')}</option><option value="si" ${r.v === 'si' ? 'selected' : ''}>✓ ${T('erwähnt', 'sale', 'mentioned')}</option><option value="no" ${r.v === 'no' ? 'selected' : ''}>✕ ${T('nicht erwähnt', 'no sale', 'not mentioned')}</option></select>
        ${r.f ? `<span class="mut small">${E(r.f)}</span>` : ''}</div></td>`; }).join('')}<td><button type="button" class="btn small" data-sv-geodel="${i}" aria-label="${T('Löschen', 'Borrar', 'Delete')}">✕</button></td></tr>`;
    const tot = g.preguntas.length * IAS.length, si = Object.values(g.res).reduce((a, r) => a + Object.values(r || {}).filter(x => x.v === 'si').length, 0);
    return aviso(c, ['seo'], 'GEO') + `<section class="panel"><div class="panel-h"><div><h2>${T('Taucht ', '¿Sale ', 'Does ')}${E(nombre)}${T(' in KI-Antworten auf?', ' en las respuestas de las IA?', ' appear in AI answers?')}</h2>
      <p class="mut small">${T('GEO = Sichtbarkeit in ChatGPT, Perplexity, Gemini und der Google KI-Übersicht. Es gibt dafür keine offene Schnittstelle: Du öffnest die Frage, schaust nach und trägst es ein. Einmal im Monat reicht.', 'GEO = salir en ChatGPT, Perplexity, Gemini y el resumen IA de Google. No hay una conexión abierta para esto: abres la pregunta, miras y lo apuntas. Una vez al mes basta.', 'GEO = visibility in AI answers. No open API: you check by hand.')}</p></div>${tot ? `<b class="sv-geo-n">${si}/${tot}</b>` : ''}</div><div class="panel-b">
      ${g.preguntas.length ? `<div class="sv-scroll"><table class="sv-tab"><thead><tr><th>${T('Frage', 'Pregunta', 'Question')}</th>${IAS.map(([, l]) => `<th>${l}</th>`).join('')}<th></th></tr></thead><tbody>${g.preguntas.map(fila).join('')}</tbody></table></div>` : `<p class="mut">${T('Schreib die Fragen, die echte Kunden einer KI stellen würden.', 'Escribe las preguntas que un cliente real le haría a una IA.', 'Write the questions a real client would ask an AI.')}</p>`}
      <form class="sv-row" data-sv-geoadd><input id="sv-geo-q" maxlength="140" placeholder="${T('z. B. Wer macht gute Alltagsbegleitung in Heilbronn?', 'p. ej. ¿Quién hace buen acompañamiento de mayores en Heilbronn?', 'e.g. Who offers good home care in Heilbronn?')}" aria-label="${T('Neue Frage', 'Pregunta nueva', 'New question')}"><button class="btn">${T('Hinzufügen', 'Añadir', 'Add')}</button></form></div></section>
      <section class="panel"><div class="panel-h"><div><h2>${T('Damit KIs die Firma nennen', 'Para que las IA nombren a la empresa', 'So AIs name the company')}</h2></div></div><div class="panel-b sv-pasos">${GEO_RUT().map(([k, l]) => `<label class="sv-paso ${g.rut[k] ? '' : 'sv-p-off'}"><span><input type="checkbox" data-sv-georut="${k}" ${g.rut[k] ? 'checked' : ''}> ${l}</span>${g.rut[k] ? pill('✓ ' + T('erledigt', 'hecho', 'done'), 'p-good') : ''}</label>`).join('')}</div></section>`;
  }

  // ------------------------------------------------------------ enganches
  const prevVP = viewPortal;
  viewPortal = function () {
    if (S.view === 'svc-cfg' && adm() && typeof ecSh === 'function') {
      try { if (!S.vw && typeof cargarVerwaltung === 'function' && !S.svCarga) { S.svCarga = true; Promise.resolve(cargarVerwaltung()).then(() => render()).catch(() => {}); } return ecSh(vista()); }
      catch (e) { console.warn('svc-cfg', e); }
    }
    return prevVP.apply(this, arguments);
  };
  const prevRail = rail;
  rail = function () {
    let h = prevRail.apply(this, arguments);
    try {
      if (!adm() || h.includes('href="#/svc-cfg"')) return h;
      const a = `<a href="#/svc-cfg" ${S.view === 'svc-cfg' ? 'aria-current="page"' : ''}><span class="mt"><b>${T('Leistungen einrichten', 'Configurar servicios', 'Set up services')}</b><small>${T('KI, Büro-Autopilot, SEO/GEO', 'IA, Büro-Autopilot, SEO/GEO', 'AI, office autopilot, SEO/GEO')}</small></span></a>`;
      const i = h.indexOf('<a href="#/cc"');
      h = i >= 0 ? h.slice(0, i) + a + h.slice(i) : h.replace('</nav>', a + '</nav>');
    } catch (_) {}
    return h;
  };

  const re = () => setTimeout(() => render(), 0);
  const cur = () => S.svCli;
  document.addEventListener('click', e => {
    if (S.view !== 'svc-cfg') return;
    const q = s => e.target.closest(s); let b;
    if ((b = q('[data-sv-cli]'))) { S.svCli = b.dataset.svCli; re(); return; }
    if ((b = q('[data-sv-tab]'))) { S.svTab = b.dataset.svTab; re(); return; }
    if ((b = q('[data-sv-pre]'))) { const m = b.dataset.svPre, c = cli(cur());
      guardar(cur(), d => { Object.values(d.pasos).forEach(p => { if (p.modo !== 'off') p.modo = m; }); Object.entries(d.ki).forEach(([k, x]) => { if (x.activo) x.modo = m; }); },
        T('Alle Schritte: ', 'Todos los pasos: ', 'All steps: ') + (MODOS().find(x => x[0] === m) || [])[1]);
      const [k, emp] = c ? ccEmp(c) : []; if (emp && CCMODO[m]) { emp.modo = CCMODO[m]; ccSave(); } re(); return; }
    if ((b = q('[data-sv-paso][data-sv-m]'))) { const k = b.dataset.svPaso, m = b.dataset.svM; guardar(cur(), d => { d.pasos[k].modo = m; }, ((PASOS().find(x => x[0] === k) || [])[1]) + ' → ' + (MODOS().find(x => x[0] === m) || [])[1]); re(); return; }
    if ((b = q('[data-sv-ki][data-sv-m]'))) { const k = b.dataset.svKi, m = b.dataset.svM, c = cli(cur());
      if (k === 'whatsapp') { const [, emp] = ccEmp(c); if (emp) { emp.modo = CCMODO[m]; ccSave(); } }
      guardar(cur(), d => { d.ki[k].modo = m; }, 'KI ' + k + ' → ' + (MODOS().find(x => x[0] === m) || [])[1]); re(); return; }
    if ((b = q('[data-sv-quien]'))) { const k = b.dataset.svQuien; guardar(cur(), d => { d.seo.rut[k].quien = b.dataset.q; }); re(); return; }
    if ((b = q('[data-sv-kwdel]'))) { const i = +b.dataset.svKwdel; guardar(cur(), d => { d.seo.kw.splice(i, 1); }, T('Suchbegriff gelöscht.', 'Palabra borrada.', 'Keyword removed.')); re(); return; }
    if ((b = q('[data-sv-geodel]'))) { const i = +b.dataset.svGeodel; guardar(cur(), d => { d.geo.preguntas.splice(i, 1); const r = {}; Object.keys(d.geo.res).forEach(x => { const n = +x; if (n < i) r[n] = d.geo.res[x]; else if (n > i) r[n - 1] = d.geo.res[x]; }); d.geo.res = r; }, T('Frage gelöscht.', 'Pregunta borrada.', 'Question removed.')); re(); return; }
    if ((b = q('[data-sv=copiar]'))) { const t = (document.querySelector('.sv-json pre') || {}).textContent || ''; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toastM(T('Kopiert.', 'Copiado.', 'Copied.')), () => toastM(T('Bitte markieren und kopieren.', 'Selecciona y copia.', 'Select and copy.'))); return; }
  });
  document.addEventListener('change', e => {
    if (S.view !== 'svc-cfg') return; const x = e.target;
    if (x.dataset.svKiOn) { const k = x.dataset.svKiOn; guardar(cur(), d => { d.ki[k].activo = x.checked; }, 'KI ' + k + ': ' + (x.checked ? T('an', 'activado', 'on') : T('aus', 'apagado', 'off'))); re(); }
    if (x.dataset.svVal) { const k = x.dataset.svVal; guardar(cur(), d => { d.pasos[k].valor = Math.max(0, +x.value || 0); }); }
    if (x.dataset.svKwpos != null) { const i = +x.dataset.svKwpos; guardar(cur(), d => { if (d.seo.kw[i]) { d.seo.kw[i].pos = x.value; d.seo.kw[i].f = hoy(); } }); re(); }
    if (x.dataset.svRut) { const k = x.dataset.svRut; guardar(cur(), d => { d.seo.rut[k].on = x.checked; }); re(); }
    if (x.dataset.svGeorut) { const k = x.dataset.svGeorut; guardar(cur(), d => { d.geo.rut[k] = x.checked; }); re(); }
    if (x.dataset.svGeo != null) { const i = x.dataset.svGeo, ia = x.dataset.ia; guardar(cur(), d => { d.geo.res[i] = d.geo.res[i] || {}; d.geo.res[i][ia] = x.value ? { v: x.value, f: hoy() } : {}; }, x.value ? 'GEO ' + ia + ': ' + x.value : ''); re(); }
  });
  document.addEventListener('submit', e => {
    if (S.view !== 'svc-cfg') return; const f = e.target, g = id => ((f.querySelector('#' + id) || {}).value || '').trim();
    if (f.matches('[data-sv-kiform]')) { e.preventDefault(); const k = f.dataset.svKiform, id = 'sv-' + k, c = cli(cur());
      const v = { nombre: g(id + '-n'), horario: g(id + '-h'), tono: g(id + '-t'), tope: g(id + '-c').replace(/\D/g, ''), deriv: [...f.querySelectorAll('[name=deriv]:checked')].map(i => i.value) };
      if (k === 'whatsapp') { const [, emp] = ccEmp(c); if (emp) { emp.horario = v.horario; if (v.tope) emp.tope = +v.tope; emp.asistente = Object.assign({}, emp.asistente, { nombre: v.nombre, tono: v.tono }); ccSave(); } }
      guardar(cur(), d => { Object.assign(d.ki[k], v); }, 'KI ' + k + T(' gespeichert.', ' guardado.', ' saved.')); re(); }
    if (f.matches('[data-sv-seo]')) { e.preventDefault(); guardar(cur(), d => { Object.assign(d.seo, { paket: g('sv-s-p'), zona: g('sv-s-z'), servicios: g('sv-s-s'), perfil: g('sv-s-g'), web: g('sv-s-w'), competencia: g('sv-s-c') }); }, T('SEO gespeichert.', 'SEO guardado.', 'SEO saved.')); re(); }
    if (f.matches('[data-sv-kwadd]')) { e.preventDefault(); const t = g('sv-kw'); if (!t) return; guardar(cur(), d => { if (!d.seo.kw.some(w => w.t.toLowerCase() === t.toLowerCase())) d.seo.kw.push({ t, pos: '', f: '' }); }, T('Suchbegriff hinzugefügt.', 'Palabra añadida.', 'Keyword added.')); re(); }
    if (f.matches('[data-sv-geoadd]')) { e.preventDefault(); const t = g('sv-geo-q'); if (!t) return; guardar(cur(), d => { d.geo.preguntas.push(t); }, T('Frage hinzugefügt.', 'Pregunta añadida.', 'Question added.')); re(); }
  }, true);

  const css = document.createElement('style');
  css.textContent = `.sv-cli{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 14px}.sv-cli button,.sv-row button[aria-pressed]{min-height:44px;padding:8px 14px;border-radius:var(--r-m,12px);border:1px solid var(--line,#334);background:transparent;color:inherit;font:inherit;font-size:var(--t-s,14px);cursor:pointer}
.sv-cli button[aria-pressed=true],.sv-row button[aria-pressed=true]{background:var(--lime,#c6f36b);color:#10131a;border-color:transparent;font-weight:600}
.sv-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.sv-row input{flex:1;min-width:180px;min-height:44px}
.sv-pre .panel-b p{margin:0 0 10px}.sv-pre .btn{white-space:normal;text-align:left;max-width:100%}.sv,.sv .panel,.sv .panel-b{min-width:0;max-width:100%}.sv-pasos{display:flex;flex-direction:column;gap:2px}
.sv-paso{display:grid;grid-template-columns:minmax(200px,1fr) auto 250px;gap:10px 16px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line,#2a3040)}.sv-paso:last-child{border-bottom:0}
.sv-pt{display:flex;flex-direction:column;gap:2px}.sv-val{display:flex;gap:8px;align-items:center;justify-content:flex-end;font-size:var(--t-xs,12px)}.sv-val input{width:76px;min-height:40px}
.sv-p-off .sv-pt b,.sv-p-off>span{opacity:.55}.sv-off h2{opacity:.6}
.sv-row button.sv-m-auto[aria-pressed=true]{background:#22c55e}.sv-row button.sv-m-yo[aria-pressed=true]{background:#f5b301}.sv-row button.sv-m-off[aria-pressed=true]{background:#94a3b8}
.sv-sw{display:flex;gap:8px;align-items:center;min-height:44px}.sv-fs{border:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 18px}.sv-fs legend{margin-bottom:6px}
.sv-nc{margin:0 0 12px}.sv-tab{width:100%;border-collapse:collapse}.sv-tab th,.sv-tab td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line,#2a3040);vertical-align:top}.sv-tab input{width:76px}
.sv-scroll{overflow-x:auto;max-width:100%;width:0;min-width:100%}.sv-geo{display:flex;flex-direction:column;gap:4px;min-width:130px}.sv-geo-n{font-size:var(--t-xl,22px)}
.sv-json summary{cursor:pointer;padding:14px 18px;font-weight:600}.sv-json pre{max-height:320px;overflow:auto;font-size:12px;white-space:pre-wrap}.sv-log{margin:0;padding-left:18px}
@media(max-width:720px){.sv-paso{grid-template-columns:1fr}.sv-tab input{width:64px}}`;
  document.head.appendChild(css);
})();

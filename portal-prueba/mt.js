/* Portal del empleado (Mitarbeiter) con formato FIJO, igual en todas las empresas:
     Mein Tag · Meine Arbeit · Dateien senden · Chef (chat con foto) · Anträge (Urlaub, Frei-Wunsch…)
   El jefe, en «Mitarbeiter»: crea una o varias personas, hace la puesta en marcha de cada una (4 pasos, con vista previa
   exacta de lo que verá) y responde solicitudes, mensajes y archivos.
   Prueba: todo se guarda en este navegador (localStorage 'abweb-mt-<cliente>'). En real: servidor (n8n/Supabase) con rangos. */
(function () {
  'use strict';
  if (typeof viewPortal !== 'function' || typeof rail !== 'function' || typeof trGet !== 'function' || (typeof DEMO_MODO !== 'undefined' && DEMO_MODO === 'admin')) return;
  const L3 = (de, es, en) => (typeof lang !== 'undefined' && lang === 'es' ? es : typeof lang !== 'undefined' && lang === 'en' ? en : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toastX = m => { if (typeof toast === 'function') toast(m); };
  const U = () => S.perfil && S.perfil.usuario;
  const CID = () => U() && U().cliente_id;
  const KEY = () => 'abweb-mt-' + CID();
  const get = () => { let d; try { d = JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch (_) { d = null; } d = d || {}; ['perfiles', 'chat', 'hechos', 'leido'].forEach(k => { d[k] = d[k] || {}; }); ['antraege', 'dateien'].forEach(k => { d[k] = d[k] || []; }); return d; };
  const put = d => { try { localStorage.setItem(KEY(), JSON.stringify(d)); return true; } catch (_) { toastX(L3('Speicher voll: Datei zu groß.', 'Memoria llena: archivo demasiado grande.', 'Storage full: file too big.')); return false; } };
  const team = () => { try { return trGet(CID()); } catch (_) { return { leute: [], rollen: [] }; } };
  const persona = pid => (team().leute || []).find(x => x.id === pid);
  const yo = () => { const u = U(); return u && u.pid ? persona(u.pid) : null; };
  const esEmpleado = () => { const p = yo(); return !!(p && p.rolle !== 'inhaber'); };
  const esJefe = () => { const u = U(); return !!(u && u.rol === 'cliente' && !esEmpleado()); };
  const hoy = () => new Date().toLocaleDateString('sv-SE');
  const hora = t => new Date(t).toLocaleString(L3('de-DE', 'es-ES', 'en-GB'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const fdia = s => s ? new Date(s + 'T12:00').toLocaleDateString(L3('de-DE', 'es-ES', 'en-GB')) : '';
  const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const nm = o => (o && (o[typeof lang !== 'undefined' ? lang : 'de'] || o.de)) || '';
  const rolNom = id => nm((team().rollen || []).find(r => r.id === id)?.n) || id;

  // ---------- Herramientas posibles para «Meine Arbeit» ----------
  const SECN = k => (typeof TRBN !== 'undefined' && (TRBN[lang] || TRBN.de)[k]) || ({ einsatz: L3('Meine Einsätze', 'Mis servicios', 'My visits'), kasse: L3('Kasse', 'Caja', 'Till') })[k] || k;
  const APPN = { kellner: () => L3('App: Service', 'App: sala', 'App: floor'), kueche: () => L3('App: Küche', 'App: cocina', 'App: kitchen') };
  function herramientas(p) {
    const out = []; const u = U(); const tiene = k => (typeof has === 'function' ? has(k) : true);
    const rol = (team().rollen || []).find(r => r.id === (p && p.rolle)) || {};
    if (rol.app) out.push({ k: 'app:' + rol.app, n: APPN[rol.app] ? APPN[rol.app]() : rol.app });
    ['einsatz', 'dienstplan', 'termine', 'erinnerungen', 'kunden', 'cc', 'docs', 'kasse'].forEach(k => { if (k === 'docs' || k === 'erinnerungen' || k === 'kunden' || tiene(k)) out.push({ k, n: SECN(k) }); });
    return out;
  }
  const perfilDe = pid => { const d = get(); const p = persona(pid) || {}; const def = { arbeit: herramientas(p).slice(0, 2).map(h => h.k), zeiten: '', aufgaben: [], paso: 0, listo: false }; return Object.assign(def, d.perfiles[pid] || {}); };

  // ================= EMPLEADO =================
  const SECS = () => [['mt-tag', L3('Mein Tag', 'Mi día', 'My day'), 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'], ['mt-arbeit', L3('Meine Arbeit', 'Mi trabajo', 'My work'), 'M3 7h18v13H3zM8 7V4h8v3'], ['mt-dateien', L3('Datei senden', 'Enviar archivo', 'Send a file'), 'M12 16V4M7 9l5-5 5 5M4 20h16'], ['mt-chat', L3('Chef', 'Jefe', 'Boss'), 'M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z'], ['mt-antrag', L3('Anträge', 'Solicitudes', 'Requests'), 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9']];
  const ico = d => `<i class="wpi"><svg class="wps" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`;
  const sinLeer = (pid, quien) => { const d = get(); const L = d.chat[pid] || []; const t = (d.leido[pid] || {})[quien] || 0; return L.filter(m => m.von !== quien && m.t > t).length; };
  function navEmp(view, pid) {
    const n = sinLeer(pid, 'emp');
    return `<nav class="nav mt-nav" aria-label="Portal"><div class="mgin">${SECS().map(([k, l, i]) => `<a href="#/${k}"${view === k ? ' aria-current="page"' : ''}>${ico(i)}<span class="mt"><b>${l}</b></span>${k === 'mt-chat' && n ? `<span class="wpbd">${n}</span>` : ''}</a>`).join('')}</div></nav>`;
  }
  // Las 5 pantallas. «pv» = vista previa para el jefe (sin acciones).
  // ---- Kunden y Einsätze: quién va con qué cliente y a qué hora (usa el módulo de Einsätze que ya existe) ----
  const org = () => { try { if (typeof ecDB !== 'function') return null; const o = ecDB().org[ecCid()]; if (!o || !Array.isArray(o.visits) || !Array.isArray(o.klienten)) return null; return o.klienten.length || (typeof ecPT === 'function' && ecPT(o).addr) ? o : null; } catch (_) { return null; } };
  const kOf = (o, kid) => o.klienten.find(k => k.id === kid) || {};
  const ord = (a, b) => (a.date + a.ps) < (b.date + b.ps) ? -1 : 1;
  const einsDe = (o, pid, dd) => o.visits.filter(v => v.mid === pid && v.date === dd && v.st !== 'abgesagt').sort(ord);
  // Mein Tag (pensado para el móvil): a quién, dónde, su teléfono, ruta en Google Maps y llamar con un toque.
  const mapsUrl = a => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(a);
  const telUrl = t => 'tel:' + String(t).replace(/[^\d+]/g, '');
  function cardEins(pid) {
    const o = org(); if (!o) return '';
    let dd = hoy(), V = einsDe(o, pid, dd);
    if (!V.length) { const nx = o.visits.filter(v => v.mid === pid && v.date > hoy() && v.st !== 'abgesagt').sort(ord)[0]; if (nx) { dd = nx.date; V = einsDe(o, pid, dd); } }
    const tit = dd === hoy() ? L3('Heute bei meinen Kunden', 'Hoy con mis clientes', 'Today with my clients') : L3('Nächster Einsatztag', 'Próximo día de servicio', 'Next working day') + ': ' + fdia(dd);
    if (!V.length) return `<section class="panel mt-card mt-eins"><h2>${tit}</h2><p class="mut">${L3('Keine Einsätze geplant.', 'No tienes servicios.', 'No visits planned.')}</p></section>`;
    const li = (v, i) => { const k = kOf(o, v.kid);
      return `<li class="mt-stop"><span class="mt-stopn" aria-hidden="true">${i + 1}</span><div class="mt-stopb"><b class="mt-stopt">${E(v.ps)}–${E(v.pe)}</b><b class="mt-stopk">${E(k.name || '—')}</b>${k.addr ? `<span class="mt-stopa">${E(k.addr)}</span>` : ''}${k.tel ? `<span class="mt-stopa">${E(k.tel)}</span>` : ''}
        <div class="mt-stopbt">${k.addr ? `<a class="btn small primary" href="${mapsUrl(k.addr)}" target="_blank" rel="noopener">📍 ${L3('Route', 'Cómo llegar', 'Directions')}</a>` : ''}${k.tel ? `<a class="btn small" href="${telUrl(k.tel)}">📞 ${L3('Anrufen', 'Llamar', 'Call')}</a>` : ''}</div></div></li>`; };
    const dirs = V.map(v => kOf(o, v.kid).addr).filter(Boolean);
    const todo = dirs.length > 1 ? `<a class="btn small mt-ruta" href="https://www.google.com/maps/dir/${dirs.map(encodeURIComponent).join('/')}" target="_blank" rel="noopener">🗺 ${L3('Ganze Tour in Google Maps', 'Ruta completa en Google Maps', 'Whole route in Google Maps')}</a>` : '';
    return `<section class="panel mt-card mt-eins"><h2>${tit}</h2><ol class="mt-stops">${V.map(li).join('')}</ol>${todo}</section>`;
  }
  const zeitenAuto = pid => { const o = org(); if (!o) return ''; const V = einsDe(o, pid, hoy()); return V.length ? L3('Heute', 'Hoy', 'Today') + ' ' + V[0].ps + '–' + V[V.length - 1].pe + ' ' + L3('(aus deinen Einsätzen)', '(según tus servicios)', '(from your visits)') : ''; };
  function planJefe(P) {
    const o = org(); if (!o) return '';
    const dd = S.mtPlanDia || hoy(), V = o.visits.filter(v => v.date === dd && v.st !== 'abgesagt').sort(ord), nom = id => ((P.find(p => p.id === id) || persona(id) || {}).name) || id;
    return `<section class="panel mt-plan"><div class="panel-h"><div><h2>${L3('Wer geht wann zu wem', 'Quién va con quién y cuándo', 'Who goes where and when')}</h2><p class="mut small">${L3('Kunden sind die Personen, die ihr betreut. Mitarbeiter sind deine Leute. Hier verbindest du beide – die Person sieht es sofort in «Mein Tag».', 'Los clientes son las personas que atendéis. Los empleados son tu gente. Aquí unes los dos: la persona lo ve al momento en «Mi día».', 'Clients are the people you care for. Staff are your people. Connect them here: the person sees it at once in «My day».')}</p></div></div><div class="panel-b">
      <div class="mt-quien"><div><h3>${L3('Deine Kunden', 'Tus clientes', 'Your clients')} (${o.klienten.length})</h3><p class="small">${o.klienten.map(k => k.addr ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.addr)}" target="_blank" rel="noopener" title="${E(k.addr)}">${E(k.name)} 📍</a>` : E(k.name)).join(' · ') || '—'}</p><details><summary class="small">+ ${L3('Neuer Kunde', 'Cliente nuevo', 'New client')}</summary><div class="mt-row2"><input id="mt-k-n" placeholder="${E(L3('Name', 'Nombre', 'Name'))}" maxlength="60"><input id="mt-k-a" placeholder="${E(L3('Wo wohnt die Person? Straße, PLZ Ort', '¿Dónde vive? Calle, CP ciudad', 'Where do they live? Street, postcode town'))}" maxlength="120"><input id="mt-k-t" type="tel" inputmode="tel" placeholder="${E(L3('Telefon', 'Teléfono', 'Phone'))}" maxlength="30"><button type="button" class="btn small" data-mt-kneu>${L3('Anlegen', 'Crear', 'Add')}</button></div></details></div>
      <div><h3>${L3('Deine Mitarbeiter', 'Tus empleados', 'Your staff')} (${P.length})</h3><p class="small">${P.map(p => E(p.name)).join(' · ') || '—'}</p></div></div>
      <div class="mt-einsform"><select id="mt-e-m" aria-label="${E(L3('Mitarbeiter', 'Empleado', 'Staff'))}">${P.map(p => `<option value="${E(p.id)}">${E(p.name)}</option>`).join('')}</select><span>${L3('geht zu', 'va con', 'goes to')}</span><select id="mt-e-k" aria-label="${E(L3('Kunde', 'Cliente', 'Client'))}">${o.klienten.map(k => `<option value="${E(k.id)}">${E(k.name)}</option>`).join('')}</select><input type="date" id="mt-e-d" value="${E(dd)}" aria-label="${E(L3('Datum', 'Fecha', 'Date'))}"><span>${L3('von', 'de', 'from')}</span><input type="time" id="mt-e-a" value="09:00" aria-label="${E(L3('von', 'de', 'from'))}"><span>${L3('bis', 'a', 'to')}</span><input type="time" id="mt-e-b" value="12:00" aria-label="${E(L3('bis', 'a', 'to'))}"><button type="button" class="btn small primary" data-mt-eins>${L3('Eintragen', 'Apuntar', 'Add')}</button></div>
      <h3 class="mt-h3">${fdia(dd)}</h3>${V.length ? `<ul class="mt-list">${V.map(v => `<li><b>${E(nom(v.mid))}</b> → ${E(kOf(o, v.kid).name || '—')} · ${E(v.ps)}–${E(v.pe)} ${v.st === 'erledigt' ? `<span class="pill p-good">${L3('erledigt', 'hecho', 'done')}</span>` : `<button type="button" class="btn small" data-mt-edel="${E(v.id)}" aria-label="${E(L3('Löschen', 'Borrar', 'Delete'))}">✕</button>`}</li>`).join('')}</ul>` : `<p class="mut">${L3('An diesem Tag noch keine Einsätze.', 'Ese día aún no hay servicios.', 'No visits that day yet.')}</p>`}
    </div></section>`;
  }
  function pTag(pid, pv) {
    const p = persona(pid) || {}, f = perfilDe(pid), d = get(), hecho = ((d.hechos[pid] || {})[hoy()]) || [];
    const msgs = (d.chat[pid] || []).filter(m => m.von === 'jefe').slice(-2).reverse(), A = d.antraege.filter(a => a.pid === pid).slice(-3).reverse();
    return `<div class="head"><div><h1>${L3('Hallo', 'Hola', 'Hi')} ${E(p.name || '')}</h1><p class="sub">${new Date().toLocaleDateString(L3('de-DE', 'es-ES', 'en-GB'), { weekday: 'long', day: 'numeric', month: 'long' })}</p></div></div>
      <div class="mt-grid">${cardEins(pid)}<section class="panel mt-card"><h2>${L3('Meine Zeiten', 'Mi horario', 'My hours')}</h2><p>${f.zeiten ? E(f.zeiten).replace(/\n/g, '<br>') : zeitenAuto(pid) ? E(zeitenAuto(pid)) : `<span class="mut">${L3('Dein Chef hat noch keine Zeiten eingetragen.', 'Tu jefe aún no ha puesto horario.', 'Your boss has not set hours yet.')}</span>`}</p></section>
      <section class="panel mt-card"><h2>${L3('Heute zu tun', 'Para hoy', 'To do today')}</h2>${f.aufgaben.length ? `<ul class="mt-todo">${f.aufgaben.map((a, i) => `<li><label><input type="checkbox" data-mt-todo="${i}" ${hecho.includes(i) ? 'checked' : ''} ${pv ? 'disabled' : ''}> ${E(a)}</label></li>`).join('')}</ul>` : `<p class="mut">${L3('Keine Aufgaben für heute.', 'Nada para hoy.', 'Nothing for today.')}</p>`}</section>
      <section class="panel mt-card"><h2>${L3('Vom Chef', 'Del jefe', 'From your boss')}</h2>${msgs.length ? msgs.map(m => `<p class="mt-msgp">${m.img ? '📷 ' : ''}${E(m.txt || '')} <span class="mut small">${hora(m.t)}</span></p>`).join('') : `<p class="mut">${L3('Keine neuen Nachrichten.', 'Sin mensajes nuevos.', 'No new messages.')}</p>`}<a class="btn small" href="#/mt-chat">${L3('Zum Chat', 'Ir al chat', 'Open chat')}</a></section>
      <section class="panel mt-card"><h2>${L3('Meine Anträge', 'Mis solicitudes', 'My requests')}</h2>${A.length ? A.map(a => `<p>${E(TIPOS()[a.typ] || a.typ)} · ${fdia(a.von)}${a.bis && a.bis !== a.von ? '–' + fdia(a.bis) : ''} ${pill(a.st)}</p>`).join('') : `<p class="mut">${L3('Noch keine.', 'Ninguna todavía.', 'None yet.')}</p>`}<a class="btn small" href="#/mt-antrag">${L3('Neuer Antrag', 'Nueva solicitud', 'New request')}</a></section></div>`;
  }
  function pArbeit(pid, pv) {
    const f = perfilDe(pid), H = herramientas(persona(pid)), mis = H.filter(h => f.arbeit.includes(h.k));
    const app = mis.find(h => h.k.startsWith('app:'));
    const otras = mis.filter(h => !h.k.startsWith('app:'));
    const src = app ? 'gastro-app/index.html?vista=' + app.k.slice(4) + '&nombre=' + encodeURIComponent((S.perfil.cliente || {}).nombre || '') + '&persona=' + encodeURIComponent((persona(pid) || {}).name || '') : '';
    return `<div class="head"><div><h1>${L3('Meine Arbeit', 'Mi trabajo', 'My work')}</h1><p class="sub">${L3('Alles, was du für deine Arbeit brauchst. Mehr siehst du nicht – das legt dein Chef fest.', 'Todo lo que necesitas para tu trabajo. Nada más: lo decide tu jefe.', 'Everything you need for your work. Nothing else: your boss decides.')}</p></div></div>
      ${otras.length ? `<div class="mt-tools">${otras.map(h => pv ? `<span class="mt-tool">${E(h.n)}</span>` : `<a class="mt-tool" href="#/${h.k}">${E(h.n)} →</a>`).join('')}</div>` : ''}
      ${app ? (pv ? `<div class="mt-app-pv">📱 ${E(app.n)}</div>` : `<section class="panel"><div class="mt-frame${app.k === 'app:kellner' ? ' phone' : ''}"><iframe src="${E(src)}" title="${E(app.n)}"></iframe></div></section>`) : ''}
      ${!mis.length ? `<p class="mut">${L3('Dein Chef hat dir noch nichts freigegeben.', 'Tu jefe aún no te ha dado nada.', 'Your boss has not shared anything yet.')}</p>` : ''}`;
  }
  function pDateien(pid, pv) {
    const L = get().dateien.filter(x => x.pid === pid).slice().reverse();
    return `<div class="head"><div><h1>${L3('Datei senden', 'Enviar archivo', 'Send a file')}</h1><p class="sub">${L3('Foto, PDF oder Dokument direkt an deinen Chef, z. B. Krankmeldung, Stundenzettel, Foto vom Einsatz.', 'Foto, PDF o documento directo a tu jefe: baja médica, hoja de horas, foto del trabajo…', 'Photo, PDF or document straight to your boss: sick note, timesheet, photo of the job…')}</p></div></div>
      <section class="panel"><div class="panel-b mt-form"><label>${L3('Datei (max. 600 KB)', 'Archivo (máx. 600 KB)', 'File (max 600 KB)')}<input type="file" accept="image/*,application/pdf" data-mt-file ${pv ? 'disabled' : ''}></label><label>${L3('Kurze Nachricht (optional)', 'Mensaje corto (opcional)', 'Short note (optional)')}<input id="mt-fnota" maxlength="200" ${pv ? 'disabled' : ''}></label><p class="mut small">${L3('Die Datei geht nur an deinen Chef.', 'El archivo solo le llega a tu jefe.', 'Only your boss gets the file.')}</p></div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Gesendet', 'Enviados', 'Sent')}</h2></div><div class="panel-b">${L.length ? `<ul class="mt-list">${L.map(x => `<li>${x.img ? `<img src="${E(x.data)}" alt="" class="mt-th">` : '📄'} <b>${E(x.name)}</b> ${x.nota ? '· ' + E(x.nota) : ''} <span class="mut small">${hora(x.t)}</span> ${x.visto ? `<span class="pill p-good">${L3('gesehen', 'visto', 'seen')}</span>` : ''}</li>`).join('')}</ul>` : `<p class="mut">${L3('Noch nichts gesendet.', 'Nada enviado todavía.', 'Nothing sent yet.')}</p>`}</div></section>`;
  }
  function hilo(pid, lado, pv) {
    const L = get().chat[pid] || [];
    return `<div class="mt-chat" data-mt-hilo>${L.length ? L.map(m => `<div class="mt-b ${m.von === lado ? 'yo' : 'el'}">${m.img ? `<img src="${E(m.img)}" alt="">` : ''}${m.txt ? `<p>${E(m.txt)}</p>` : ''}<small>${hora(m.t)}</small></div>`).join('') : `<p class="mut">${L3('Noch keine Nachrichten.', 'Aún no hay mensajes.', 'No messages yet.')}</p>`}</div>
      <div class="mt-send"><label class="btn small mt-foto" title="${E(L3('Foto senden', 'Enviar foto', 'Send photo'))}">📷<input type="file" accept="image/*" data-mt-chatimg="${E(pid)}" data-lado="${lado}" hidden ${pv ? 'disabled' : ''}></label><input id="mt-txt-${E(pid)}" maxlength="500" placeholder="${E(L3('Nachricht schreiben…', 'Escribe un mensaje…', 'Write a message…'))}" ${pv ? 'disabled' : ''}><button type="button" class="btn small primary" data-mt-send="${E(pid)}" data-lado="${lado}" ${pv ? 'disabled' : ''}>${L3('Senden', 'Enviar', 'Send')}</button></div>`;
  }
  const pChat = (pid, pv) => `<div class="head"><div><h1>${L3('Chef', 'Jefe', 'Boss')}</h1><p class="sub">${L3('Schreib deinem Chef oder schick ein Foto. Kurz und klar.', 'Escribe a tu jefe o mándale una foto. Corto y claro.', 'Write to your boss or send a photo. Short and clear.')}</p></div></div><section class="panel"><div class="panel-b">${hilo(pid, 'emp', pv)}</div></section>`;
  const TIPOS = () => ({ urlaub: L3('Urlaub', 'Vacaciones', 'Holiday'), frei: L3('Frei-Wunsch', 'Día libre', 'Day off wish'), krank: L3('Krank', 'Enfermo/a', 'Sick'), tausch: L3('Schicht tauschen', 'Cambiar turno', 'Swap shift'), sonst: L3('Sonstiges', 'Otra cosa', 'Other') });
  const pill = st => `<span class="pill ${st === 'ok' ? 'p-good' : st === 'no' ? 'p-warn' : 'p-blue'}">${st === 'ok' ? L3('genehmigt', 'aprobada', 'approved') : st === 'no' ? L3('abgelehnt', 'rechazada', 'declined') : L3('offen', 'pendiente', 'pending')}</span>`;
  function pAntrag(pid, pv) {
    const T = TIPOS(), typ = S.mtTyp || 'urlaub', A = get().antraege.filter(a => a.pid === pid).slice().reverse();
    return `<div class="head"><div><h1>${L3('Anträge', 'Solicitudes', 'Requests')}</h1><p class="sub">${L3('Urlaub, freie Tage und mehr beantragen. Dein Chef antwortet hier.', 'Pide vacaciones, días libres y más. Tu jefe responde aquí.', 'Ask for holiday, days off and more. Your boss answers here.')}</p></div></div>
      <section class="panel"><div class="panel-b mt-form"><div class="mt-seg" role="group">${Object.keys(T).map(k => `<button type="button" class="btn small" data-mt-typ="${k}" aria-pressed="${typ === k}" ${pv ? 'disabled' : ''}>${T[k]}</button>`).join('')}</div>
        <div class="mt-2"><label>${L3('Von', 'Desde', 'From')}<input type="date" id="mt-von" value="${hoy()}" ${pv ? 'disabled' : ''}></label><label>${L3('Bis', 'Hasta', 'To')}<input type="date" id="mt-bis" value="${hoy()}" ${pv ? 'disabled' : ''}></label></div>
        <label>${L3('Notiz (optional)', 'Nota (opcional)', 'Note (optional)')}<input id="mt-anota" maxlength="200" ${pv ? 'disabled' : ''}></label><div class="vw-acts"><button type="button" class="btn small primary" data-mt-antrag ${pv ? 'disabled' : ''}>${L3('Antrag senden', 'Enviar solicitud', 'Send request')}</button></div></div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Meine Anträge', 'Mis solicitudes', 'My requests')}</h2></div><div class="panel-b">${A.length ? `<ul class="mt-list">${A.map(a => `<li><b>${E(T[a.typ] || a.typ)}</b> · ${fdia(a.von)}${a.bis && a.bis !== a.von ? '–' + fdia(a.bis) : ''} ${pill(a.st)}${a.nota ? `<br><span class="mut small">${E(a.nota)}</span>` : ''}${a.resp ? `<br><span class="small">${L3('Chef', 'Jefe', 'Boss')}: ${E(a.resp)}</span>` : ''}</li>`).join('')}</ul>` : `<p class="mut">${L3('Noch keine Anträge.', 'Aún no hay solicitudes.', 'No requests yet.')}</p>`}</div></section>`;
  }
  const PANT = { 'mt-tag': pTag, 'mt-arbeit': pArbeit, 'mt-dateien': pDateien, 'mt-chat': pChat, 'mt-antrag': pAntrag };
  const herrViews = pid => perfilDe(pid).arbeit.filter(k => !k.startsWith('app:'));

  // ================= JEFE =================
  function badgeJefe() { const d = get(); const ids = (team().leute || []).filter(p => p.rolle !== 'inhaber').map(p => p.id); return d.antraege.filter(a => a.st === 'offen').length + ids.reduce((n, id) => n + sinLeer(id, 'jefe'), 0) + d.dateien.filter(x => !x.visto).length; }
  const PASOS = () => [L3('Zugang', 'Acceso', 'Access'), L3('Meine Arbeit', 'Mi trabajo', 'My work'), L3('Mein Tag', 'Mi día', 'My day'), L3('Vorschau', 'Vista previa', 'Preview')];
  function pJefe() {
    const d = get(), P = (team().leute || []).filter(p => p.rolle !== 'inhaber'), R = (team().rollen || []).filter(r => r.id !== 'inhaber');
    if (S.mtSetup && persona(S.mtSetup)) return asistente(S.mtSetup);
    if (S.mtVer && persona(S.mtVer)) return ficha(S.mtVer);
    const opA = d.antraege.filter(a => a.st === 'offen').length, nm2 = P.reduce((n, p) => n + sinLeer(p.id, 'jefe'), 0), nf = d.dateien.filter(x => !x.visto).length;
    return `<div class="head"><div><h1>${L3('Mitarbeiter', 'Empleados', 'Staff')}</h1><p class="sub">${L3('Lege deine Leute an, richte für jede Person ihr Portal ein und beantworte Anträge, Nachrichten und Dateien. Jede Person sieht immer dasselbe klare Format: Mein Tag, Meine Arbeit, Datei senden, Chef, Anträge.', 'Crea a tu gente, prepara el portal de cada persona y responde solicitudes, mensajes y archivos. Cada persona ve siempre el mismo formato claro: Mi día, Mi trabajo, Enviar archivo, Jefe, Solicitudes.', 'Add your people, set up each person’s portal and answer requests, messages and files. Everyone always sees the same clear format: My day, My work, Send a file, Boss, Requests.')}</p></div></div>
      <div class="mt-kpis"><span class="pill ${opA ? 'p-warn' : 'p-good'}">${opA} ${L3('offene Anträge', 'solicitudes pendientes', 'open requests')}</span><span class="pill ${nm2 ? 'p-warn' : 'p-good'}">${nm2} ${L3('neue Nachrichten', 'mensajes nuevos', 'new messages')}</span><span class="pill ${nf ? 'p-warn' : 'p-good'}">${nf} ${L3('neue Dateien', 'archivos nuevos', 'new files')}</span></div>
      ${planJefe(P)}
      <section class="panel"><div class="panel-h"><h2>${L3('Deine Mitarbeiter', 'Tus empleados', 'Your staff')} (${P.length})</h2></div><div class="panel-b">${P.length ? `<ul class="mt-people">${P.map(p => { const f = perfilDe(p.id); const n = d.antraege.filter(a => a.pid === p.id && a.st === 'offen').length + sinLeer(p.id, 'jefe') + d.dateien.filter(x => x.pid === p.id && !x.visto).length; return `<li><div><b>${E(p.name)}</b> <span class="mut small">${E(rolNom(p.rolle))} · ${E(p.email || '')}</span><br>${f.listo ? `<span class="pill p-good">${L3('eingerichtet', 'preparado', 'set up')}</span>` : `<span class="pill p-warn">${L3('Einrichtung', 'Puesta en marcha', 'Setup')} ${Math.min(f.paso, 3)}/4</span>`} ${n ? `<span class="wpbd">${n}</span>` : ''}</div><div class="vw-acts"><button type="button" class="btn small${f.listo ? '' : ' primary'}" data-mt-setup="${E(p.id)}">${f.listo ? L3('Bearbeiten', 'Editar', 'Edit') : L3('Einrichten', 'Preparar', 'Set up')}</button><button type="button" class="btn small" data-mt-ver="${E(p.id)}">${L3('Öffnen', 'Abrir', 'Open')}</button></div></li>`; }).join('')}</ul>` : `<p class="mut">${L3('Noch niemand angelegt.', 'Todavía no hay nadie.', 'Nobody yet.')}</p>`}</div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Neue Leute anlegen', 'Añadir personas', 'Add people')}</h2></div><div class="panel-b mt-form">
        <label>${L3('Eine Person pro Zeile: Name, E-Mail', 'Una persona por línea: nombre, email', 'One person per line: name, email')}<textarea id="mt-neu" rows="3" placeholder="Lisa Beispiel, lisa@example.com&#10;Tom Muster, tom@example.com"></textarea></label>
        <div class="mt-2"><label>${L3('Rolle', 'Rol', 'Role')}<select id="mt-neu-rol">${R.map(r => `<option value="${E(r.id)}">${E(nm(r.n))}</option>`).join('')}</select></label><label>${L3('Einrichtung kopieren von', 'Copiar puesta en marcha de', 'Copy setup from')}<select id="mt-neu-de"><option value="">${L3('— neu —', '— nueva —', '— new —')}</option>${P.filter(p => perfilDe(p.id).listo).map(p => `<option value="${E(p.id)}">${E(p.name)}</option>`).join('')}</select></label></div>
        <div class="vw-acts"><button type="button" class="btn small primary" data-mt-crear>${L3('Anlegen', 'Crear', 'Add')}</button></div><p class="mut small">${L3('Eine oder viele auf einmal. Jede Person bekommt ihren eigenen Zugang; die Rechte änderst du unter «Team & Rechte».', 'Una o muchas a la vez. Cada persona tiene su propio acceso; los permisos se cambian en «Equipo y permisos».', 'One or many at once. Each person gets their own login; change rights under «Team & rights».')}</p></div></section>`;
  }
  function asistente(pid) {
    const p = persona(pid), f = perfilDe(pid), st = Math.max(0, Math.min(3, S.mtStep == null ? f.paso || 0 : S.mtStep)), R = (team().rollen || []).filter(r => r.id !== 'inhaber'), H = herramientas(p);
    let body = '';
    if (st === 0) body = `<label>${L3('Name', 'Nombre', 'Name')}<input id="mt-s-n" value="${E(p.name)}" maxlength="60"></label><label>${L3('E-Mail (für den Login)', 'Email (para entrar)', 'Email (for login)')}<input id="mt-s-e" type="email" value="${E(p.email || '')}"></label><label>${L3('Rolle', 'Rol', 'Role')}<select id="mt-s-r">${R.map(r => `<option value="${E(r.id)}" ${r.id === p.rolle ? 'selected' : ''}>${E(nm(r.n))}</option>`).join('')}</select></label>`;
    if (st === 1) body = `<p class="mut small">${L3('Was braucht diese Person für ihre Arbeit? Nur das wird angezeigt.', '¿Qué necesita esta persona para su trabajo? Solo eso se le mostrará.', 'What does this person need for work? Only that is shown.')}</p><div class="mt-checks">${H.map(h => `<label><input type="checkbox" data-mt-tool="${E(h.k)}" ${f.arbeit.includes(h.k) ? 'checked' : ''}> ${E(h.n)}</label>`).join('')}</div>`;
    if (st === 2) body = `<label>${L3('Arbeitszeiten (so sieht sie die Person)', 'Horario (así lo verá la persona)', 'Working hours (as the person sees them)')}<textarea id="mt-s-z" rows="3" placeholder="Mo–Fr 9–17 Uhr&#10;Sa nach Plan">${E(f.zeiten)}</textarea></label><label>${L3('Tägliche Aufgaben (eine pro Zeile)', 'Tareas diarias (una por línea)', 'Daily tasks (one per line)')}<textarea id="mt-s-a" rows="4" placeholder="${E(L3('Kasse zählen\nTische eindecken', 'Contar caja\nMontar mesas', 'Count till\nSet tables'))}">${E(f.aufgaben.join('\n'))}</textarea></label>`;
    if (st === 3) body = `<p class="mut small">${L3('Genau so sieht ' + p.name + ' das Portal. Tippe oben auf die Bereiche.', 'Así verá ' + p.name + ' el portal. Toca las secciones de arriba.', 'This is exactly how ' + p.name + ' sees the portal. Tap the sections above.')}</p><div class="mt-pv-tabs" role="group">${SECS().map(([k, l]) => `<button type="button" class="btn small" data-mt-pv="${k}" aria-pressed="${(S.mtPv || 'mt-tag') === k}">${l}</button>`).join('')}</div><div class="mt-phone" aria-label="${E(L3('Vorschau', 'Vista previa', 'Preview'))}">${PANT[S.mtPv || 'mt-tag'](pid, true)}</div>`;
    return `<div class="head"><div><h1>${L3('Einrichten', 'Puesta en marcha', 'Set up')}: ${E(p.name)}</h1><p class="sub">${L3('4 kurze Schritte. Am Ende siehst du genau, was die Person sieht.', '4 pasos cortos. Al final ves exactamente lo que verá la persona.', '4 short steps. At the end you see exactly what the person sees.')}</p></div></div>
      <ol class="mt-steps">${PASOS().map((n, i) => `<li class="${i === st ? 'on' : i < st ? 'ok' : ''}"><button type="button" data-mt-step="${i}">${i < st ? '✓ ' : (i + 1) + '. '}${n}</button></li>`).join('')}</ol>
      <section class="panel"><div class="panel-b mt-form">${body}</div></section>
      <div class="vw-acts mt-wiz"><button type="button" class="btn small" data-mt-back>${st ? L3('Zurück', 'Atrás', 'Back') : L3('Abbrechen', 'Cancelar', 'Cancel')}</button>${st < 3 ? `<button type="button" class="btn small primary" data-mt-next="${st}">${L3('Weiter', 'Siguiente', 'Next')}</button>` : `<button type="button" class="btn small primary" data-mt-fin>${L3('Fertig – Zugang freigeben', 'Listo: activar acceso', 'Done: activate access')}</button>`}</div>`;
  }
  function ficha(pid) {
    const p = persona(pid), d = get(), T = TIPOS(), A = d.antraege.filter(a => a.pid === pid).slice().reverse(), F = d.dateien.filter(x => x.pid === pid).slice().reverse();
    d.leido[pid] = Object.assign({}, d.leido[pid], { jefe: Date.now() }); F.forEach(x => { x.visto = true; }); put(d);
    return `<div class="head"><div><h1>${E(p.name)}</h1><p class="sub">${E(rolNom(p.rolle))} · ${E(p.email || '')}</p></div><div class="vw-acts"><button type="button" class="btn small" data-mt-volver>← ${L3('Alle', 'Todos', 'All')}</button><button type="button" class="btn small" data-mt-setup="${E(pid)}">${L3('Einrichtung', 'Puesta en marcha', 'Setup')}</button></div></div>
      <section class="panel"><div class="panel-h"><h2>${L3('Anträge', 'Solicitudes', 'Requests')}</h2></div><div class="panel-b">${A.length ? `<ul class="mt-list">${A.map(a => `<li><b>${E(T[a.typ] || a.typ)}</b> · ${fdia(a.von)}${a.bis && a.bis !== a.von ? '–' + fdia(a.bis) : ''} ${pill(a.st)}${a.nota ? `<br><span class="mut small">${E(a.nota)}</span>` : ''}${a.st === 'offen' ? `<div class="vw-acts"><button type="button" class="btn small primary" data-mt-ok="${E(a.id)}">${L3('Genehmigen', 'Aprobar', 'Approve')}</button><button type="button" class="btn small" data-mt-no="${E(a.id)}">${L3('Ablehnen', 'Rechazar', 'Decline')}</button></div>` : ''}</li>`).join('')}</ul>` : `<p class="mut">${L3('Keine Anträge.', 'Sin solicitudes.', 'No requests.')}</p>`}</div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Chat', 'Chat', 'Chat')}</h2></div><div class="panel-b">${hilo(pid, 'jefe', false)}</div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Dateien von', 'Archivos de', 'Files from')} ${E(p.name)}</h2></div><div class="panel-b">${F.length ? `<ul class="mt-list">${F.map(x => `<li>${x.img ? `<img src="${E(x.data)}" alt="" class="mt-th">` : '📄'} <a href="${E(x.data)}" download="${E(x.name)}">${E(x.name)}</a> ${x.nota ? '· ' + E(x.nota) : ''} <span class="mut small">${hora(x.t)}</span></li>`).join('')}</ul>` : `<p class="mut">${L3('Noch keine Dateien.', 'Aún no hay archivos.', 'No files yet.')}</p>`}</div></section>`;
  }

  // ================= Enganches =================
  const prevRail = rail;
  rail = function () {
    let h = prevRail.apply(this, arguments);
    if (esEmpleado()) return h.replace(/<nav class="nav"[\s\S]*<\/nav>/, navEmp(S.view, yo().id));
    if (esJefe() && !h.includes('href="#/mitarbeiter"')) {
      const n = badgeJefe();
      const a = `<a href="#/mitarbeiter"${S.view === 'mitarbeiter' ? ' aria-current="page"' : ''}>${ico('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8')}<span class="mt"><b>${L3('Mitarbeiter', 'Empleados', 'Staff')}</b></span>${n ? `<span class="wpbd">${n}</span>` : ''}</a>`;
      const i = h.indexOf('<div class="mgin">'); if (i >= 0) h = h.slice(0, i + 18) + a + h.slice(i + 18);
    }
    return h;
  };
  const shell = body => `<div class="shell">${rail()}<main class="main"><div class="wrap">${body}</div></main></div>`;
  const prevVP = viewPortal;
  viewPortal = function () {
    const v = S.view;
    if (esEmpleado()) {
      const pid = yo().id;
      if (PANT[v]) return shell(PANT[v](pid, false));
      if (v === 'account') return prevVP.apply(this, arguments);
      if (herrViews(pid).includes(v)) return prevVP.apply(this, arguments);
      S.view = 'mt-tag'; return shell(pTag(pid, false));
    }
    if (esJefe() && v === 'mitarbeiter') return shell(pJefe());
    return prevVP.apply(this, arguments);
  };
  const prevR = render;
  render = function () {
    const m = /^#\/([a-z-]+)/.exec(location.hash || ''), h = m && m[1];
    if (esEmpleado()) { if (h && (PANT[h] || h === 'account' || herrViews(yo().id).includes(h))) S.view = h; else if (!PANT[S.view] && S.view !== 'account' && !herrViews(yo().id).includes(S.view)) S.view = 'mt-tag'; }
    else if (esJefe() && h === 'mitarbeiter') S.view = 'mitarbeiter';
    const out = prevR.apply(this, arguments);
    const c = document.querySelector('[data-mt-hilo]'); if (c) c.scrollTop = c.scrollHeight;
    // Franja de prueba: dice de verdad en qué empresa y como quién has entrado (antes ponía siempre «Kevin, Be-keen»)
    const bn = document.querySelector('.demo'), u = U(), cl = S.perfil && S.perfil.cliente;
    if (bn && u && cl && !bn.dataset.mtBanner) { bn.dataset.mtBanner = '1'; const quien = esEmpleado() ? 'trabajador/a de ' + cl.nombre : 'jefe/a de ' + cl.nombre + ' (cliente de abWeb)'; bn.innerHTML = 'Prueba · entras como <b>' + E(u.nombre || u.email || '') + '</b>, ' + E(quien) + ' · no se guarda nada en la hoja ni se envía nada · <a href="index.html">Volver al inicio de la prueba</a>'; }
    return out;
  };

  // ================= Acciones =================
  function leerArchivo(file, max, cb) { if (file.size > max) { toastX(L3('Zu groß (max. ' + Math.round(max / 1024) + ' KB).', 'Demasiado grande (máx. ' + Math.round(max / 1024) + ' KB).', 'Too big (max ' + Math.round(max / 1024) + ' KB).')); return; } const r = new FileReader(); r.onload = () => cb(String(r.result)); r.readAsDataURL(file); }
  function enviar(pid, lado, txt, img) { const d = get(); (d.chat[pid] = d.chat[pid] || []).push({ von: lado, txt: txt || '', img: img || null, t: Date.now() }); d.leido[pid] = Object.assign({}, d.leido[pid], { [lado === 'emp' ? 'emp' : 'jefe']: Date.now() }); if (put(d)) render(); }
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest) return; const q = s => t.closest(s);
    let b;
    if ((b = q('[data-mt-send]'))) { const pid = b.dataset.mtSend, inp = document.getElementById('mt-txt-' + pid); const v = (inp && inp.value || '').trim(); if (!v) return; inp.value = ''; enviar(pid, b.dataset.lado, v); return; }
    if (q('[data-mt-eins]')) { const o = org(); if (!o) return; const g = id => (document.getElementById(id) || {}).value || '', m = g('mt-e-m'), k = g('mt-e-k'), dd = g('mt-e-d'), a = g('mt-e-a'), z = g('mt-e-b');
      if (!m || !k || !dd || !a || !z || z <= a) { toastX(L3('Bitte Person, Kunde, Datum und Zeiten prüfen.', 'Revisa persona, cliente, fecha y horas.', 'Check person, client, date and times.')); return; }
      S.mtPlanDia = dd; ecW((s2, o2) => { o2.visits.push({ id: 'v' + Date.now().toString(36), date: dd, mid: m, kid: k, ps: a, pe: z, as: '', ae: '', st: 'offen', reason: '', acts: [] }); });
      toastX(L3('Eingetragen: ', 'Apuntado: ', 'Added: ') + ((persona(m) || {}).name || '') + ' → ' + (kOf(org(), k).name || '') + ', ' + a + '–' + z); return; }
    if ((b = q('[data-mt-edel]'))) { const id = b.dataset.mtEdel; ecW((s2, o2) => { o2.visits = o2.visits.filter(v => v.id !== id); }); return; }
    if (q('[data-mt-kneu]')) { const n = ((document.getElementById('mt-k-n') || {}).value || '').trim(), ad = ((document.getElementById('mt-k-a') || {}).value || '').trim(), tl = ((document.getElementById('mt-k-t') || {}).value || '').trim(); if (!n) { toastX(L3('Bitte einen Namen eingeben.', 'Escribe un nombre.', 'Enter a name.')); return; }
      ecW((s2, o2) => { o2.klienten.push({ id: 'k' + Date.now().toString(36), name: n, addr: ad, tel: tl, lat: EC_HOME.lat, lng: EC_HOME.lng }); }); toastX(L3('Kunde angelegt: ', 'Cliente creado: ', 'Client added: ') + n); return; }
    if ((b = q('[data-mt-typ]'))) { S.mtTyp = b.dataset.mtTyp; render(); return; }
    if (q('[data-mt-antrag]')) { const pid = yo() && yo().id; if (!pid) return; const von = document.getElementById('mt-von').value, bis = document.getElementById('mt-bis').value || von; if (!von || bis < von) { toastX(L3('Bitte Datum prüfen.', 'Revisa las fechas.', 'Check the dates.')); return; } const d = get(); d.antraege.push({ id: nid(), pid, typ: S.mtTyp || 'urlaub', von, bis, nota: (document.getElementById('mt-anota').value || '').trim().slice(0, 200), st: 'offen', t: Date.now() }); put(d); toastX(L3('Antrag gesendet. Dein Chef antwortet hier.', 'Solicitud enviada. Tu jefe responderá aquí.', 'Request sent. Your boss will answer here.')); render(); return; }
    if ((b = q('[data-mt-ok],[data-mt-no]'))) { const d = get(), id = b.dataset.mtOk || b.dataset.mtNo, a = d.antraege.find(x => x.id === id); if (!a) return; a.st = b.dataset.mtOk ? 'ok' : 'no'; a.resp = a.st === 'ok' ? L3('Passt, genehmigt.', 'Vale, aprobada.', 'OK, approved.') : L3('Leider nicht möglich.', 'Lo siento, no es posible.', 'Sorry, not possible.'); put(d); render(); return; }
    if ((b = q('[data-mt-setup]'))) { S.mtSetup = b.dataset.mtSetup; S.mtVer = null; S.mtStep = null; S.mtPv = 'mt-tag'; render(); scrollTo(0, 0); return; }
    if ((b = q('[data-mt-ver]'))) { S.mtVer = b.dataset.mtVer; S.mtSetup = null; render(); scrollTo(0, 0); return; }
    if (q('[data-mt-volver]')) { S.mtVer = null; render(); return; }
    if ((b = q('[data-mt-step]'))) { guardarPaso(); S.mtStep = +b.dataset.mtStep; render(); return; }
    if ((b = q('[data-mt-pv]'))) { S.mtPv = b.dataset.mtPv; render(); return; }
    if ((b = q('[data-mt-next]'))) { if (!guardarPaso()) return; const st = +b.dataset.mtNext + 1; const d = get(); const pid = S.mtSetup; d.perfiles[pid] = Object.assign(perfilDe(pid), d.perfiles[pid] || {}, { paso: Math.max(perfilDe(pid).paso || 0, st) }); put(d); S.mtStep = st; render(); scrollTo(0, 0); return; }
    if (q('[data-mt-back]')) { const st = S.mtStep == null ? perfilDe(S.mtSetup).paso : S.mtStep; if (!st) { S.mtSetup = null; S.mtStep = null; } else { guardarPaso(); S.mtStep = st - 1; } render(); return; }
    if (q('[data-mt-fin]')) { const d = get(), pid = S.mtSetup; d.perfiles[pid] = Object.assign(perfilDe(pid), { paso: 4, listo: true }); put(d); const tm = team(), p = tm.leute.find(x => x.id === pid); if (p && typeof trPut === 'function') { p.st = p.st || 'eingeladen'; trPut(CID(), tm); } toastX(L3('Fertig. ' + (p ? p.name : '') + ' kann sich jetzt anmelden.', 'Listo. ' + (p ? p.name : '') + ' ya puede entrar.', 'Done. ' + (p ? p.name : '') + ' can log in now.')); S.mtSetup = null; S.mtStep = null; render(); return; }
    if (q('[data-mt-crear]')) {
      const lines = (document.getElementById('mt-neu').value || '').split('\n').map(l => l.split(',').map(x => x.trim())).filter(x => x[0]);
      if (!lines.length) { toastX(L3('Bitte mindestens einen Namen eintragen.', 'Escribe al menos un nombre.', 'Enter at least one name.')); return; }
      const rol = document.getElementById('mt-neu-rol').value, de = document.getElementById('mt-neu-de').value, tm = team(), d = get();
      const malos = lines.filter(([, em]) => em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)); if (malos.length) { toastX(L3('E-Mail prüfen: ', 'Revisa el email: ', 'Check email: ') + malos[0][1]); return; }
      lines.forEach(([name, email]) => { const id = 'm' + nid(); tm.leute.push({ id, name: name.slice(0, 60), email: (email || '').toLowerCase(), rolle: rol, st: 'eingeladen', p: {} }); if (de) d.perfiles[id] = Object.assign({}, perfilDe(de), { paso: 3, listo: false }); });
      if (typeof trPut === 'function') trPut(CID(), tm); put(d); document.getElementById('mt-neu').value = '';
      toastX(lines.length === 1 ? L3('Person angelegt. Jetzt einrichten.', 'Persona creada. Ahora prepárala.', 'Person added. Now set up.') : lines.length + L3(' Personen angelegt.', ' personas creadas.', ' people added.')); render(); return;
    }
  });
  function guardarPaso() {
    const pid = S.mtSetup; if (!pid) return true; const st = S.mtStep == null ? perfilDe(pid).paso || 0 : S.mtStep; const d = get(); const f = Object.assign(perfilDe(pid), d.perfiles[pid] || {});
    if (st === 0) { const n = (document.getElementById('mt-s-n') || {}).value, em = ((document.getElementById('mt-s-e') || {}).value || '').trim().toLowerCase(), r = (document.getElementById('mt-s-r') || {}).value; if (n === undefined) return true; if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toastX(L3('E-Mail prüfen.', 'Revisa el email.', 'Check the email.')); return false; } const tm = team(), p = tm.leute.find(x => x.id === pid); if (p) { p.name = n.trim().slice(0, 60) || p.name; p.email = em; p.rolle = r || p.rolle; if (typeof trPut === 'function') trPut(CID(), tm); } }
    if (st === 1) { const ks = [...document.querySelectorAll('[data-mt-tool]')]; if (ks.length) f.arbeit = ks.filter(x => x.checked).map(x => x.dataset.mtTool); }
    if (st === 2) { const z = document.getElementById('mt-s-z'), a = document.getElementById('mt-s-a'); if (z) f.zeiten = z.value.trim().slice(0, 300); if (a) f.aufgaben = a.value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12); }
    d.perfiles[pid] = f; put(d); return true;
  }
  document.addEventListener('change', e => {
    if (e.target && e.target.id === 'mt-e-d' && e.target.value) { S.mtPlanDia = e.target.value; render(); return; }
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.mtTodo != null && yo()) { const d = get(), pid = yo().id, h = (d.hechos[pid] = d.hechos[pid] || {}), L = new Set(h[hoy()] || []); t.checked ? L.add(+t.dataset.mtTodo) : L.delete(+t.dataset.mtTodo); h[hoy()] = [...L]; put(d); return; }
    if (t.dataset.mtFile !== undefined && t.files && t.files[0] && yo()) { const f = t.files[0]; leerArchivo(f, 600 * 1024, data => { const d = get(); d.dateien.push({ id: nid(), pid: yo().id, name: f.name.slice(0, 80), img: /^image\//.test(f.type), data, nota: ((document.getElementById('mt-fnota') || {}).value || '').trim().slice(0, 200), t: Date.now(), visto: false }); if (put(d)) { toastX(L3('An deinen Chef gesendet.', 'Enviado a tu jefe.', 'Sent to your boss.')); render(); } }); return; }
    if (t.dataset.mtChatimg && t.files && t.files[0]) { leerArchivo(t.files[0], 600 * 1024, data => enviar(t.dataset.mtChatimg, t.dataset.lado, '', data)); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id && e.target.id.startsWith('mt-txt-')) { e.preventDefault(); const b = document.querySelector(`[data-mt-send="${e.target.id.slice(7)}"]`); if (b) b.click(); } });

  const st = document.createElement('style');
  st.textContent = '.mt-nav .mgin{display:flex;flex-direction:column;gap:2px}.mt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}.mt-card{padding:16px 18px;margin:0}.mt-card h2{margin:0 0 8px;font-size:16px}.mt-card p{margin:0 0 8px}.mt-todo{list-style:none;margin:0;padding:0;display:grid;gap:6px}.mt-todo label{display:flex;gap:8px;align-items:flex-start}'
    + '.mt-tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin:0 0 14px}.mt-tool{display:block;padding:16px;border:1px solid var(--line);border-radius:14px;text-decoration:none;font-weight:600}.mt-frame{padding:12px}.mt-frame iframe{display:block;width:100%;height:min(820px,calc(100vh - 220px));min-height:520px;border:1px solid var(--line);border-radius:14px;background:#fff}.mt-frame.phone iframe{max-width:420px;margin:0 auto}.mt-app-pv{padding:24px;border:1px dashed var(--line);border-radius:14px;text-align:center}'
    + '.mt-form label{display:flex;flex-direction:column;gap:4px;margin:0 0 10px}.mt-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mt-seg,.mt-pv-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.mt-seg [aria-pressed="true"],.mt-pv-tabs [aria-pressed="true"]{outline:2px solid currentColor}.mt-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}.mt-list li{padding:8px 10px;border:1px solid var(--line);border-radius:10px}.mt-th{width:40px;height:40px;object-fit:cover;border-radius:6px;vertical-align:middle}'
    + '.mt-chat{max-height:420px;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:4px 2px 10px}.mt-b{max-width:78%;padding:8px 12px;border-radius:14px;background:rgba(127,127,127,.15)}.mt-b.yo{align-self:flex-end;background:rgba(198,244,50,.18)}.mt-b p{margin:0}.mt-b img{max-width:220px;border-radius:10px;display:block;margin:0 0 4px}.mt-b small{opacity:.6;font-size:11px}.mt-send{display:flex;gap:6px;align-items:center}.mt-send input{flex:1;min-width:0}.mt-foto{cursor:pointer}'
    + '.mt-kpis{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}.mt-people{list-style:none;margin:0;padding:0;display:grid;gap:8px}.mt-people li{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius:12px}.mt-checks{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}.mt-checks label{flex-direction:row!important;align-items:center;gap:8px}'
    + '.mt-stops{list-style:none;margin:0;padding:0;display:grid;gap:10px}.mt-stop{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--line);border-radius:var(--r-m,12px)}.mt-stopn{flex:0 0 28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#C7F36B;color:#0b1220;font-weight:700}.mt-stopb{display:grid;gap:2px;min-width:0}.mt-stopt{font-size:var(--t-m,14px)}.mt-stopk{font-size:var(--t-l,18px)}.mt-stopa{color:var(--mut);font-size:var(--t-m,14px)}.mt-stopbt{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.mt-stopbt .btn{min-height:44px}.mt-ruta{margin-top:12px;min-height:44px}'
    + '.mt-steps{list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px;padding:0}.mt-steps button{background:none;border:1px solid var(--line);border-radius:999px;padding:6px 12px;color:inherit;cursor:pointer;font:inherit;font-size:13px}.mt-steps li.on button{outline:2px solid #C6F432}.mt-steps li.ok button{opacity:.75}.mt-wiz{margin:12px 0}.mt-phone{max-width:420px;margin:0 auto;padding:14px;border:8px solid rgba(127,127,127,.35);border-radius:28px;max-height:640px;overflow:auto}.mt-phone .mt-grid{grid-template-columns:1fr}.mt-phone h1{font-size:22px}.mt-plan h3{font-size:14px;margin:12px 0 6px}.mt-quien{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}.mt-row2{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.mt-row2 input{flex:1 1 140px;min-width:0}.mt-einsform{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:10px 0}.mt-einsform select,.mt-einsform input{min-width:0;max-width:100%}.mt-eins{grid-column:1/-1}'
    + '@media(max-width:520px){.mt-2{grid-template-columns:1fr}.mt-b{max-width:90%}}';
  document.head.appendChild(st);
})();

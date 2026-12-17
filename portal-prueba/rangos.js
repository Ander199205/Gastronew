/* Rangos (paso 2 del prompt de rangos): el Super Admin no mira dentro de sus clientes.
   - «Ver como cliente» solo se abre si el servicio está «en montaje» (Gastro: Einrichtung), y entonces solo lo de montar
     (Carta, Diseño, Mesas y QR, Puesta en marcha), o si el cliente ha dado a abWeb un acceso de soporte con fecha de fin.
   - El cliente da y quita ese acceso en Sicherheit › «Zugriff von abWeb» (y en Gastro › Acceso de abWeb); todo queda registrado.
   - En la prueba, el permiso se guarda en este navegador (localStorage 'abweb-soporte'). En el portal real lo comprueba el servidor. */
(function () {
  'use strict';
  if (typeof render !== 'function' || typeof S === 'undefined') return;
  const ADMIN = typeof DEMO_MODO !== 'undefined' && DEMO_MODO === 'admin';
  const L3 = (de, es, en) => (typeof lang !== 'undefined' && lang === 'es' ? es : typeof lang !== 'undefined' && lang === 'en' ? en : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'abweb-soporte';
  const all = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { return {}; } };
  const save = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {} };
  const sop = cid => { const x = all()[cid]; return x && x.until && x.until > Date.now() ? x : null; };
  const log = (cid, txt) => { const o = all(); const x = o[cid] = o[cid] || { log: [] }; x.log = [{ t: Date.now(), txt }].concat(x.log || []).slice(0, 40); save(o); };
  const fecha = t => new Date(t).toLocaleString(L3('de-DE', 'es-ES', 'en-GB'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const SETUP = ['karte', 'design', 'tische', 'setup'];

  // ---------------- Super Admin ----------------
  if (ADMIN && typeof verComo === 'function') {
    const est = {}; // cliente_id -> estado de Gastro (einrichtung | test | aktiv); sin Gastro = entregado
    async function estado(cid) {
      if (est[cid]) return est[cid];
      try { const L = (S.gaAdm && S.gaAdm.restaurantes) || ((await portal('admin.gastro_lista')).datos || {}).restaurantes || []; L.forEach(r => { est[r.cliente_id] = r.estado; }); } catch (_) {}
      return (est[cid] = est[cid] || 'entregado');
    }
    const propio = id => !id || (S.perfil && S.perfil.usuario && id === S.perfil.usuario.cliente_id);
    const prevVC = verComo;
    verComo = async function (id) {
      if (propio(id)) { S.rgModo = null; return prevVC(id); }
      const e = await estado(id), s = sop(id);
      if (e === 'einrichtung') { S.rgModo = 'montaje'; S.gaGo = true; log(id, 'abWeb: Einrichtung geöffnet'); return prevVC(id); }
      if (s) { S.rgModo = 'soporte'; log(id, 'abWeb: Support-Zugriff genutzt'); return prevVC(id); }
      S.rgBlock = id; S.gaGo = false; render(); scrollTo(0, 0);
    };
    // Al recargar con un «ver como» guardado que ya no vale, se vuelve a la vista propia.
    let revisado = false;
    async function revisar() { if (revisado || !S.como || !S.perfil) return; revisado = true; const e = await estado(S.como); if (e === 'einrichtung') S.rgModo = 'montaje'; else if (sop(S.como)) S.rgModo = 'soporte'; else { S.rgBlock = S.como; S.rgModo = null; prevVC(S.perfil.usuario.cliente_id); } }

    const prevR = render;
    render = function () {
      if (S.como && S.rgModo === 'montaje') { if (S.view && S.view !== 'gastro') { S.view = 'gastro'; try { history.replaceState(null, '', '#/gastro'); } catch (_) {} } if (!SETUP.includes(S.gaTab)) S.gaTab = 'setup'; }
      if (S.como && S.rgModo === 'soporte' && !sop(S.como)) { S.rgBlock = S.como; S.rgModo = null; return prevVC(S.perfil.usuario.cliente_id); }
      const out = prevR.apply(this, arguments);
      try { pintarAdmin(); } catch (_) {}
      if (S.como && !S.rgModo) revisar();
      return out;
    };
    function pintarAdmin() {
      const main = document.querySelector('main'); if (!main) return;
      if (S.rgBlock && !S.como && !main.querySelector('.rg-block')) {
        const n = ((S.gaAdm && S.gaAdm.restaurantes || []).find(r => r.cliente_id === S.rgBlock) || {}).nombre || S.rgBlock;
        const d = document.createElement('section'); d.className = 'panel rg-block'; d.setAttribute('role', 'alert');
        d.innerHTML = `<b>🔒 ${L3('Kein Einblick in', 'Sin acceso a', 'No access to')} ${E(n)}</b><p>${L3('Der Dienst ist übergeben. Was der Kunde damit macht (Verkäufe, Reservierungen, Gäste, Chats, Team), ist seine Sache. Du siehst nur Dienste, Art und Einstellungen.', 'El servicio está entregado. Lo que el cliente hace con él (ventas, reservas, clientes, chats, equipo) es suyo. Tú solo ves los servicios, el tipo y la configuración.', 'The service is handed over. What the client does with it (sales, bookings, guests, chats, team) is theirs. You only see services, type and settings.')}</p><p class="mut small">${L3('Braucht er Hilfe? Er kann dir unter «Sicherheit › Zugriff von abWeb» Zugriff für 1, 24 oder 72 Stunden geben. Jeder Zugriff wird für ihn protokolliert.', '¿Necesita ayuda? Él puede darte acceso 1, 24 o 72 horas en «Sicherheit › Zugriff von abWeb». Cada acceso queda registrado para él.', 'Need help? They can grant you access for 1, 24 or 72 hours under «Sicherheit › Zugriff von abWeb». Every access is logged for them.')}</p><button type="button" class="btn small" data-rg="ok">${L3('Verstanden', 'Entendido', 'Got it')}</button>`;
        main.prepend(d);
      }
      if (S.como && S.rgModo) {
        const s = sop(S.como);
        if (!main.querySelector('.rg-modo')) { const d = document.createElement('p'); d.className = 'rg-modo'; d.setAttribute('role', 'status'); d.textContent = S.rgModo === 'montaje' ? L3('Einrichtungs-Modus: Du siehst nur, was du zum Einrichten brauchst (Karte, Design, Tische & QR, Einrichtung). Nach der Übergabe ist dieser Zugang zu.', 'Modo montaje: solo ves lo necesario para montar (carta, diseño, mesas y QR, puesta en marcha). Al entregar, este acceso se cierra.', 'Setup mode: you only see what you need to set up (menu, design, tables & QR, setup). After handover this access closes.') : L3('Support-Zugriff, vom Kunden erlaubt bis ', 'Acceso de soporte concedido por el cliente hasta ', 'Support access granted by the client until ') + (s ? fecha(s.until) : '') + L3('. Wird protokolliert.', '. Queda registrado.', '. It is logged.'); main.prepend(d); }
        if (S.rgModo === 'montaje') {
          document.querySelectorAll('[data-gat]').forEach(b => { if (!SETUP.includes(b.dataset.gat)) b.remove(); });
          document.querySelectorAll('aside.rail a[href^="#/"]').forEach(a => { if (!/^#\/gastro/.test(a.getAttribute('href'))) a.style.display = 'none'; });
        }
      }
      // Un servicio entregado no vuelve a «en montaje» desde abWeb: eso abriría su acceso sin permiso del cliente.
      document.querySelectorAll('[data-gaad][data-est="einrichtung"]').forEach(b => { if (est[b.dataset.gaad] === 'aktiv') b.remove(); });
      document.querySelectorAll('[data-as]').forEach(b => { const id = b.dataset.as; if (propio(id) || b.dataset.rg) return; b.dataset.rg = '1'; const e = est[id]; if (e && e !== 'einrichtung' && !sop(id)) { b.textContent = '🔒 ' + L3('Nur mit Freigabe', 'Solo con permiso', 'Only with consent'); b.title = L3('Der Kunde muss dir Zugriff geben.', 'El cliente tiene que darte acceso.', 'The client must grant you access.'); } });
    }
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rg="ok"]'); if (b) { S.rgBlock = null; render(); } });
    // Si la lista de Gastro llega después, recordar los estados.
    setInterval(() => { (S.gaAdm && S.gaAdm.restaurantes || []).forEach(r => { est[r.cliente_id] = r.estado; }); }, 1500);
  }

  // ---------------- Cliente (solo el jefe): dar y quitar acceso a abWeb ----------------
  if (!ADMIN) {
    const cid = () => S.perfil && S.perfil.usuario && S.perfil.usuario.cliente_id;
    const esJefe = () => { const u = S.perfil && S.perfil.usuario; if (!u) return false; if (!u.pid || typeof trGet !== 'function') return true; try { const pe = (trGet(u.cliente_id).leute || []).find(x => x.id === u.pid); return !pe || pe.rolle === 'inhaber'; } catch (_) { return true; } };
    function panel() {
      const c = cid(), s = sop(c), L = ((all()[c] || {}).log || []);
      return `<section class="panel rg-zug" aria-labelledby="rgzh"><div class="panel-h"><h2 id="rgzh">${L3('Zugriff von abWeb', 'Acceso de abWeb', 'Access by abWeb')}</h2></div><div class="panel-b">
        <p class="mut small">${L3('abWeb sieht nicht, was du in deinem Portal machst. Nur wenn du Hilfe brauchst, gibst du hier Zugriff – für eine begrenzte Zeit. Du kannst ihn jederzeit beenden.', 'abWeb no ve lo que haces en tu portal. Solo si necesitas ayuda, aquí le das acceso por un tiempo limitado. Puedes quitarlo cuando quieras.', 'abWeb does not see what you do in your portal. Only if you need help do you grant access here, for a limited time. You can end it at any time.')}</p>
        <p><span class="pill ${s ? 'p-warn' : 'p-good'}">${s ? L3('abWeb hat Zugriff bis ', 'abWeb tiene acceso hasta ', 'abWeb has access until ') + fecha(s.until) : L3('abWeb hat keinen Zugriff', 'abWeb no tiene acceso', 'abWeb has no access')}</span></p>
        <div class="vw-acts" style="flex-wrap:wrap;gap:6px">${[1, 24, 72].map(h => `<button type="button" class="btn small" data-rg-grant="${h}">${L3('Zugriff für ' + h + ' h erlauben', 'Permitir ' + h + ' h', 'Allow ' + h + ' h')}</button>`).join('')}${s ? `<button type="button" class="btn small primary" data-rg-revoke>${L3('Zugriff beenden', 'Quitar acceso', 'End access')}</button>` : ''}</div>
        <p class="small" style="margin-top:12px"><b>${L3('Protokoll', 'Registro', 'Log')}</b></p>${L.length ? `<ul class="rg-log">${L.slice(0, 10).map(x => `<li><span class="mut small">${E(fecha(x.t))}</span> ${E(x.txt)}</li>`).join('')}</ul>` : `<p class="mut small">${L3('Noch keine Einträge.', 'Sin registros todavía.', 'No entries yet.')}</p>`}</div></section>`;
    }
    const prevR = render;
    render = function () {
      const out = prevR.apply(this, arguments);
      try { if (S.view === 'sicherheit' && esJefe() && !document.querySelector('.rg-zug')) { const m = document.querySelector('main .wrap') || document.querySelector('main'); const first = m && m.querySelector('section.panel, .panel'); const t = document.createElement('template'); t.innerHTML = panel(); if (first) first.before(t.content.firstElementChild); else if (m) m.append(t.content.firstElementChild); } } catch (_) {}
      return out;
    };
    function dar(h) { const o = all(), c = cid(); const x = o[c] = o[c] || { log: [] }; x.until = h ? Date.now() + h * 3600e3 : null; save(o); log(c, h ? L3('Zugriff für abWeb erlaubt (' + h + ' h)', 'Acceso a abWeb permitido (' + h + ' h)', 'Access for abWeb allowed (' + h + ' h)') : L3('Zugriff für abWeb beendet', 'Acceso de abWeb quitado', 'Access for abWeb ended')); }
    document.addEventListener('click', e => {
      const t = e.target; if (!t || !t.closest) return;
      const g = t.closest('[data-rg-grant]'); if (g) { dar(+g.dataset.rgGrant); render(); return; }
      if (t.closest('[data-rg-revoke]')) { dar(0); render(); return; }
      // Gastro › Acceso de abWeb usa el mismo permiso
      const gx = t.closest('[data-gx="grant"],[data-gx="revoke"]'); if (gx && esJefe()) dar(gx.dataset.gx === 'grant' ? +gx.dataset.id : 0);
    }, true);
  }
  const st = document.createElement('style');
  st.textContent = '.rg-block{margin:0 0 16px;padding:16px 18px;border-left:4px solid #F5B83D}.rg-block p{margin:8px 0}.rg-modo{margin:0 0 12px;padding:10px 14px;border-radius:10px;background:#FFF4D6;color:#5C4200;font-size:14px}.rg-zug{margin:0 0 16px}.rg-log{margin:0;padding-left:18px}.rg-log li{margin:2px 0}';
  document.head.appendChild(st);
})();

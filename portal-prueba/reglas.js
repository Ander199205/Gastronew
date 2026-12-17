/* Rangos paso 3: el cliente pone sus reglas.
   - «Links & Zugänge» (#/links, solo el jefe): crea y retira sus propios enlaces: invitaciones para su equipo (con el rol
     que él elige) y enlaces para sus clientes (carta, reservar cita, formulario, archivos). Cada enlace dice qué abre,
     cuánto vale y cuántas veces se ha usado. Sus reglas por defecto: confirmar a cada persona nueva y caducar a los 30 días.
   - Un servicio que el cliente no tiene contratado muestra «No incluido en tu plan», aunque se escriba la dirección a mano.
   Prueba: se guarda en este navegador (localStorage 'abweb-links-<cliente>'). */
(function () {
  'use strict';
  if (typeof viewPortal !== 'function' || typeof rail !== 'function' || (typeof DEMO_MODO !== 'undefined' && DEMO_MODO === 'admin')) return;
  const L3 = (de, es, en) => (typeof lang !== 'undefined' && lang === 'es' ? es : typeof lang !== 'undefined' && lang === 'en' ? en : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cid = () => S.perfil && S.perfil.usuario && S.perfil.usuario.cliente_id;
  const KEY = () => 'abweb-links-' + cid();
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY()) || 'null') || { reglas: { ok: true, dias: 30 }, links: [] }; } catch (_) { return { reglas: { ok: true, dias: 30 }, links: [] }; } };
  const put = d => { try { localStorage.setItem(KEY(), JSON.stringify(d)); } catch (_) {} };
  const tiene = sv => (typeof has === 'function' ? has(sv) : true);
  const esJefe = () => { const u = S.perfil && S.perfil.usuario; if (!u || u.rol !== 'cliente') return false; if (!u.pid || typeof trGet !== 'function') return true; try { const pe = (trGet(u.cliente_id).leute || []).find(x => x.id === u.pid); return !pe || pe.rolle === 'inhaber'; } catch (_) { return true; } };
  const nm = o => (o && (o[typeof lang !== 'undefined' ? lang : 'de'] || o.de)) || '';
  const roles = () => { try { return (trGet(cid()).rollen || []).filter(r => r.id !== 'inhaber'); } catch (_) { return [{ id: 'mitarbeiter', n: { de: 'Mitarbeiter', es: 'Empleado', en: 'Staff' } }]; } };
  const RES = () => [
    ['karte', L3('Speisekarte (QR)', 'Carta (QR)', 'Menu (QR)'), 'gastro'],
    ['termin', L3('Termin buchen', 'Reservar cita', 'Book an appointment'), 'termine'],
    ['anfrage', L3('Anfrage-Formular', 'Formulario de consulta', 'Enquiry form'), 'anfragen'],
    ['dateien', L3('Dateien teilen', 'Compartir archivos', 'Share files'), null],
  ].filter(r => !r[2] || tiene(r[2]));
  const fecha = t => new Date(t).toLocaleDateString(L3('de-DE', 'es-ES', 'en-GB'));

  function filaLink(l) {
    const vivo = l.st === 'aktiv' && (!l.bis || l.bis > Date.now()) && (!l.max || (l.uses || 0) < l.max);
    const que = l.typ === 'team' ? L3('Team-Einladung als ', 'Invitación al equipo como ', 'Team invite as ') + E(nm((roles().find(r => r.id === l.rol) || {}).n) || l.rol) : L3('Für deine Kunden: ', 'Para tus clientes: ', 'For your customers: ') + E((RES().find(r => r[0] === l.res) || [, l.res])[1]);
    const lim = [l.max ? L3('max. ' + l.max + '× nutzbar', 'máx. ' + l.max + ' usos', 'max ' + l.max + ' uses') : L3('beliebig oft', 'sin límite de usos', 'unlimited uses'), l.bis ? L3('gültig bis ', 'válido hasta ', 'valid until ') + fecha(l.bis) : L3('ohne Ablauf', 'sin caducidad', 'no expiry'), l.typ === 'team' && l.ok ? L3('du bestätigst jede Person', 'confirmas a cada persona', 'you confirm each person') : ''].filter(Boolean).join(' · ');
    return `<li class="lk-row${vivo ? '' : ' off'}"><div><b>${E(l.name)}</b> <span class="pill ${vivo ? 'p-good' : 'p-warn'}">${vivo ? L3('aktiv', 'activo', 'active') : l.st === 'zurueck' ? L3('zurückgezogen', 'retirado', 'withdrawn') : L3('abgelaufen', 'caducado', 'expired')}</span>
      <p class="small">${que}</p><p class="mut small">${lim} · ${L3('genutzt', 'usado', 'used')}: ${l.uses || 0}</p>${vivo ? `<code class="lk-url">${E(l.url)}</code>` : ''}</div>
      <div class="vw-acts">${vivo ? `<button type="button" class="btn small" data-lk="copy" data-id="${E(l.id)}">${L3('Kopieren', 'Copiar', 'Copy')}</button><button type="button" class="btn small" data-lk="use" data-id="${E(l.id)}" title="${E(L3('Nur Test: zählt eine Nutzung', 'Solo prueba: cuenta un uso', 'Test only: counts one use'))}">${L3('Test-Nutzung', 'Uso de prueba', 'Test use')}</button><button type="button" class="btn small" data-lk="del" data-id="${E(l.id)}">${L3('Zurückziehen', 'Retirar', 'Withdraw')}</button>` : ''}</div></li>`;
  }
  function pagina() {
    const d = get(), typ = S.lkTyp || 'team', R = roles(), X = RES();
    const opt = (v, l, s) => `<option value="${E(v)}" ${s ? 'selected' : ''}>${E(l)}</option>`;
    return `<div class="head"><div><h1>${L3('Links & Zugänge', 'Enlaces y accesos', 'Links & access')}</h1><p class="sub">${L3('Deine Links, deine Regeln: Du entscheidest, wer welchen Link bekommt, was er damit öffnet und wie lange er gilt. abWeb sieht deine Links nicht.', 'Tus enlaces, tus reglas: tú decides quién recibe cada enlace, qué abre y cuánto tiempo vale. abWeb no ve tus enlaces.', 'Your links, your rules: you decide who gets which link, what it opens and how long it is valid. abWeb does not see your links.')}</p></div></div>
      <section class="panel"><div class="panel-h"><h2>${L3('Deine Regeln', 'Tus reglas', 'Your rules')}</h2></div><div class="panel-b lk-reglas">
        <label><input type="checkbox" data-lk-r="ok" ${d.reglas.ok ? 'checked' : ''}> ${L3('Neue Personen im Team bestätige ich selbst, bevor sie etwas sehen.', 'Confirmo yo a cada persona nueva del equipo antes de que vea nada.', 'I confirm each new team member before they see anything.')}</label>
        <label>${L3('Neue Links gelten standardmäßig', 'Los enlaces nuevos valen por defecto', 'New links are valid by default')} <select data-lk-r="dias">${[[7, L3('7 Tage', '7 días', '7 days')], [30, L3('30 Tage', '30 días', '30 days')], [0, L3('ohne Ablauf', 'sin caducidad', 'no expiry')]].map(([v, l]) => opt(v, l, +d.reglas.dias === v)).join('')}</select></label>
        <p class="mut small">${L3('Nur du (Inhaber) erstellst Links. Mitarbeiter sehen nur, was ihre Rolle unter «Team & Rechte» erlaubt.', 'Solo tú (dueño) creas enlaces. Los empleados solo ven lo que su rol permite en «Equipo y permisos».', 'Only you (owner) create links. Staff only see what their role allows in «Team & rights».')}</p></div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Neuer Link', 'Enlace nuevo', 'New link')}</h2></div><div class="panel-b lk-form">
        <div class="lk-seg" role="group"><button type="button" class="btn small" data-lk-t="team" aria-pressed="${typ === 'team'}">${L3('Für dein Team', 'Para tu equipo', 'For your team')}</button><button type="button" class="btn small" data-lk-t="kunden" aria-pressed="${typ === 'kunden'}">${L3('Für deine Kunden', 'Para tus clientes', 'For your customers')}</button></div>
        <label>${L3('Name (nur für dich)', 'Nombre (solo para ti)', 'Name (just for you)')}<input id="lk-n" maxlength="60" placeholder="${E(typ === 'team' ? L3('z. B. Neue Aushilfe Dezember', 'p. ej. Ayudante de diciembre', 'e.g. December helper') : L3('z. B. QR auf den Tischen', 'p. ej. QR de las mesas', 'e.g. QR on the tables'))}"></label>
        ${typ === 'team' ? `<label>${L3('Rolle (sieht nur, was diese Rolle erlaubt)', 'Rol (solo verá lo que permite este rol)', 'Role (only sees what this role allows)')}<select id="lk-x">${R.map(r => opt(r.id, nm(r.n), r.id === 'mitarbeiter')).join('')}</select></label>` : `<label>${L3('Was öffnet der Link?', '¿Qué abre el enlace?', 'What does the link open?')}<select id="lk-x">${X.map(r => opt(r[0], r[1])).join('')}</select></label>`}
        <label>${L3('Wie oft nutzbar?', '¿Cuántas veces se puede usar?', 'How many uses?')}<select id="lk-m">${(typ === 'team' ? [[1, L3('Einmal (eine Person)', 'Una vez (una persona)', 'Once (one person)')], [5, '5'], [0, L3('Beliebig oft', 'Sin límite', 'Unlimited')]] : [[0, L3('Beliebig oft', 'Sin límite', 'Unlimited')], [1, L3('Einmal', 'Una vez', 'Once')], [50, '50']]).map(([v, l], i) => opt(v, l, !i)).join('')}</select></label>
        <div class="vw-acts"><button type="button" class="btn small primary" data-lk="new">${L3('Link erstellen', 'Crear enlace', 'Create link')}</button></div></div></section>
      <section class="panel"><div class="panel-h"><h2>${L3('Deine Links', 'Tus enlaces', 'Your links')} (${d.links.length})</h2></div><div class="panel-b">${d.links.length ? `<ul class="lk-list">${d.links.map(filaLink).join('')}</ul>` : `<p class="mut">${L3('Noch keine Links. Erstelle oben deinen ersten.', 'Aún no hay enlaces. Crea el primero arriba.', 'No links yet. Create your first one above.')}</p>`}
        <p class="mut small">🧪 ${L3('Test: Links werden nur in diesem Browser gespeichert und öffnen noch nichts.', 'Prueba: los enlaces se guardan solo en este navegador y aún no abren nada.', 'Test: links are only stored in this browser and do not open anything yet.')}</p></div></section>`;
  }

  // Menú: «Links & Zugänge» solo para el jefe
  const prevRail = rail;
  rail = function () {
    const h = prevRail.apply(this, arguments);
    if (!esJefe() || h.includes('href="#/links"')) return h;
    const a = `<a href="#/links"${S.view === 'links' ? ' aria-current="page"' : ''}><i class="wpi"><svg class="wps" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span class="mt"><b>${L3('Links & Zugänge', 'Enlaces y accesos', 'Links & access')}</b></span></a>`;
    const i = h.indexOf('<div class="mgin">');
    return i < 0 ? h : h.slice(0, i + 18) + a + h.slice(i + 18);
  };
  const prevVP = viewPortal;
  viewPortal = function () {
    const v = S.view; let body = null;
    if (v === 'links' && esJefe()) body = pagina();
    else if (typeof SVC !== 'undefined' && SVC.includes(v) && !tiene(v) && typeof vLocked === 'function' && !(typeof isAdmin === 'function' && isAdmin())) body = vLocked(v);
    if (body == null) return prevVP.apply(this, arguments);
    return `<div class="shell">${rail()}<main class="main"><div class="wrap">${body}</div></main></div>`;
  };
  // Servicios no contratados: aunque otro módulo pinte la página, se sustituye por «No incluido en tu plan».
  const MAP = { anfragen: 'anfragen', angebote: 'angebote', termine: 'termine', belege: 'belege', bewertungen: 'bewertungen', panel: 'panel', web: 'web', dienstplan: 'dienstplan', einsatz: 'einsatz', kasse: 'kasse', cc: 'cc', seo: 'seo', anrufe: 'telefon', finanzen: 'finanz' };
  function bloquear() {
    const v = S.view, k = MAP[v], u = S.perfil && S.perfil.usuario; if (!k || !u || u.rol !== 'cliente' || tiene(k)) return;
    if (document.querySelector(`aside.rail a[href="#/${v}"]`)) return;
    const w = document.querySelector('main .wrap'); if (!w || w.querySelector('.rg-nope')) return;
    const txt = SVC.includes(v) && typeof vLocked === 'function' ? vLocked(v) : `<div class="head"><div><h1>${L3('Nicht in deinem Paket', 'No incluido en tu plan', 'Not in your plan')}</h1></div></div>`;
    w.innerHTML = `<div class="rg-nope">${txt}<p class="mut small">${L3('Dieser Bereich ist nicht in deinem Paket. Du kannst ihn bei abWeb anfragen.', 'Esta parte no está en tu plan. Puedes pedirla a abWeb.', 'This area is not in your plan. You can request it from abWeb.')} <a href="#/wuensche">${L3('Anfragen', 'Pedirla', 'Request it')}</a></p></div>`;
  }
  const prevR = render;
  render = function () { if (/^#\/links\b/.test(location.hash) && esJefe()) S.view = 'links'; const out = prevR.apply(this, arguments); try { bloquear(); } catch (_) {} return out; };

  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest) return;
    const tt = t.closest('[data-lk-t]'); if (tt) { S.lkTyp = tt.dataset.lkT; render(); return; }
    const b = t.closest('[data-lk]'); if (!b) return; const d = get(), a = b.dataset.lk, l = d.links.find(x => x.id === b.dataset.id);
    if (a === 'new') {
      const typ = S.lkTyp || 'team', n = (document.getElementById('lk-n').value || '').trim() || (typ === 'team' ? L3('Team-Einladung', 'Invitación al equipo', 'Team invite') : L3('Link für Kunden', 'Enlace para clientes', 'Customer link'));
      const x = document.getElementById('lk-x').value, m = +document.getElementById('lk-m').value, tok = Math.random().toString(36).slice(2, 10);
      d.links.unshift({ id: tok, typ, name: n, rol: typ === 'team' ? x : undefined, res: typ === 'kunden' ? x : undefined, max: m || 0, bis: +d.reglas.dias ? Date.now() + d.reglas.dias * 864e5 : 0, ok: typ === 'team' && d.reglas.ok, st: 'aktiv', uses: 0, url: 'https://portal.abwebsolutions.cloud/l/' + tok, creado: Date.now() });
      document.getElementById('lk-n').value = ''; put(d); if (typeof toast === 'function') toast(L3('Link erstellt.', 'Enlace creado.', 'Link created.')); render(); return;
    }
    if (!l) return;
    if (a === 'copy') { try { navigator.clipboard.writeText(l.url); } catch (_) {} if (typeof toast === 'function') toast(L3('Link kopiert.', 'Enlace copiado.', 'Link copied.')); return; }
    if (a === 'use') { l.uses = (l.uses || 0) + 1; put(d); render(); return; }
    if (a === 'del') { l.st = 'zurueck'; put(d); if (typeof toast === 'function') toast(L3('Link zurückgezogen. Er öffnet nichts mehr.', 'Enlace retirado. Ya no abre nada.', 'Link withdrawn. It no longer opens anything.')); render(); }
  });
  document.addEventListener('change', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.lkR) return; const d = get(); d.reglas[t.dataset.lkR] = t.type === 'checkbox' ? t.checked : +t.value; put(d); });
  const st = document.createElement('style');
  st.textContent = '.lk-reglas label,.lk-form label{display:flex;flex-direction:column;gap:4px;margin:0 0 10px}.lk-reglas label:has(input[type=checkbox]){flex-direction:row;align-items:flex-start;gap:8px}.lk-seg{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}.lk-seg [aria-pressed="true"]{outline:2px solid currentColor}.lk-list{list-style:none;margin:0;padding:0;display:grid;gap:10px}.lk-row{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius:12px}.lk-row.off{opacity:.6}.lk-row p{margin:4px 0}.lk-url{display:inline-block;max-width:100%;overflow-wrap:anywhere;font-size:12px;padding:2px 6px;border-radius:6px;background:rgba(127,127,127,.15)}';
  document.head.appendChild(st);
})();

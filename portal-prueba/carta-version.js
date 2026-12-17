/* Carta: borrador, publicar, deshacer, historial y permiso «Karte gestalten» (paso 4 del prompt «diseño de la carta»).
   Todo lo que se cambia en Design der Karte es un borrador (theme). Los clientes ven lo publicado (theme_live):
   la carta lee theme_live salvo con ?entwurf=1, que es la vista previa del editor.
   En Supabase será: theme = publicado y theme_draft = borrador (migración pendiente, solo al salir al mercado). */
(function () {
  'use strict';
  if (typeof viewPortal !== 'function' || typeof render !== 'function') return;
  const L3 = (de, en, es) => (typeof lang !== 'undefined' && lang === 'en' ? en : typeof lang !== 'undefined' && lang === 'es' ? es : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SH = () => window.__abgDemo, R = () => SH() && SH().db && SH().db.restaurants[0];
  const J = o => JSON.stringify(o || {}), clone = o => JSON.parse(J(o));
  const avisar = () => { const s = SH(); if (s) s.listeners.forEach(l => { try { l(); } catch (_) {} }); };
  let undo = [], last = null, hooked = null, skip = false;

  function init() {
    const r = R(); if (!r) return;
    if (!r.theme_live) r.theme_live = clone(r.theme);
    if (!r.theme_hist) r.theme_hist = [];
    if (hooked !== SH()) { hooked = SH(); last = J(r.theme); undo = []; hooked.listeners.add(() => {
      const r2 = R(); if (!r2) return; const now = J(r2.theme);
      if (now !== last) { if (!skip) { undo.push(last); if (undo.length > 30) undo.shift(); } skip = false; last = now; pintarBar(); }
    }); }
  }
  const staff = () => ((SH() && SH().db.staff) || []);
  const yo = () => (S.cvAs ? staff().find(s => s.id === S.cvAs) : null);
  const quien = () => (S.admin ? 'abWeb (Super Admin)' : yo() ? yo().display_name : L3('Inhaber', 'Owner', 'Dueño'));
  const puede = () => S.admin || !yo() || yo().role === 'owner' || !!yo().karte;
  const sucio = () => { const r = R(); return !!r && J(r.theme) !== J(r.theme_live); };
  const fecha = t => new Date(t).toLocaleString(L3('de-DE', 'en-GB', 'es-ES'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  function barHtml() {
    const r = R(); if (!r) return ''; const d = sucio(), H = r.theme_hist || [], v = S.cvView === 'live' ? 'live' : 'draft';
    const pueden = [L3('Inhaber', 'Owner', 'Dueño'), 'abWeb'].concat(staff().filter(s => s.role !== 'owner' && s.karte).map(s => s.display_name));
    return `<div class="panel-b cv" id="cv-bar">
      <p class="cv-st ${d ? 'cv-draft' : 'cv-ok'}" role="status"><b>${d ? L3('Entwurf', 'Draft', 'Borrador') : L3('Veröffentlicht', 'Published', 'Publicada')}</b> · ${d ? L3('Deine Gäste sehen noch die veröffentlichte Karte. Erst «Veröffentlichen» ändert sie.', 'Your guests still see the published menu. Only «Publish» changes it.', 'Tus clientes siguen viendo la carta publicada. Solo «Publicar» la cambia.') : L3('Deine Gäste sehen genau diese Karte.', 'Your guests see exactly this menu.', 'Tus clientes ven exactamente esta carta.')}</p>
      <div class="gx-row cv-acts"><button type="button" class="btn small" data-cv="undo" ${undo.length ? '' : 'disabled'}>↶ ${L3('Rückgängig', 'Undo', 'Deshacer')}</button><button type="button" class="btn small primary" data-cv="pub" ${d ? '' : 'disabled'}>${L3('Veröffentlichen', 'Publish', 'Publicar')}</button><button type="button" class="btn small" data-cv="drop" ${d ? '' : 'disabled'}>${L3('Entwurf verwerfen', 'Discard draft', 'Descartar borrador')}</button>
        <span class="cv-seg" role="group" aria-label="${L3('Vorschau', 'Preview', 'Vista previa')}"><button type="button" class="btn small" data-cv="view" data-v="draft" aria-pressed="${v === 'draft'}">${L3('Vorschau: Entwurf', 'Preview: draft', 'Vista: borrador')}</button><button type="button" class="btn small" data-cv="view" data-v="live" aria-pressed="${v === 'live'}">${L3('Wie Gäste es sehen', 'As guests see it', 'Como lo ven los clientes')}</button></span></div>
      <details class="cv-hist" data-cvh ${S.cvHist ? 'open' : ''}><summary>${L3('Versionen', 'Versions', 'Versiones')} (${H.length})</summary>${H.length ? `<ol>${H.map((h, i) => `<li><span>${E(fecha(h.t))} · ${E(h.who)}${i === 0 ? ` <span class="pill p-good">${L3('online', 'live', 'en línea')}</span>` : ''}</span><button type="button" class="btn small" data-cv="restore" data-i="${i}">${L3('In den Entwurf laden', 'Load into draft', 'Cargar en el borrador')}</button></li>`).join('')}</ol>` : `<p class="mut small">${L3('Noch nichts veröffentlicht. Jede Veröffentlichung wird hier gespeichert, damit du zurück kannst.', 'Nothing published yet. Each publish is kept here so you can go back.', 'Aún no has publicado nada. Cada publicación se guarda aquí para poder volver.')}</p>`}</details>
      <p class="mut small">${L3('Darf die Karte gestalten', 'May design the menu', 'Pueden diseñar la carta')}: ${E(pueden.join(', '))}. ${L3('Recht vergeben unter «Team & Rechte».', 'Grant it in «Team & rights».', 'El permiso se da en «Team & Rechte».')}
        ${S.admin ? '' : `<label class="cv-as">${L3('Testen als', 'Test as', 'Probar como')} <select data-cv-as><option value="">${L3('Inhaber', 'Owner', 'Dueño')}</option>${staff().filter(s => s.role !== 'owner').map(s => `<option value="${E(s.id)}" ${S.cvAs === s.id ? 'selected' : ''}>${E(s.display_name)}</option>`).join('')}</select></label>`}</p></div>`;
  }
  function pintarBar() { const b = document.getElementById('cv-bar'); if (!b) return; const t = document.createElement('template'); t.innerHTML = barHtml(); b.replaceWith(t.content.firstElementChild); }
  const lockHtml = () => `<div class="panel-b cv-lock" role="note"><b>🔒 ${L3('Du darfst die Karte nicht gestalten.', 'You may not design the menu.', 'No puedes diseñar la carta.')}</b> ${L3('Dafür brauchst du das Recht «Karte gestalten». Frag deinen Chef.', 'You need the «Design menu» right. Ask your boss.', 'Necesitas el permiso «Karte gestalten». Pídeselo a tu jefe.')}</div><style>#ce-box,#ce-look,.gx-split .gx-form,.gx-split .gx-preset{display:none!important}</style>`;

  const prev = viewPortal;
  viewPortal = function () {
    let h = prev.apply(this, arguments);
    if (S.view !== 'gastro' || S.gaTab !== 'design' || !R() || h.includes('id="cv-bar"')) return h;
    init();
    if (S.cvView !== 'live') h = h.replace('?vista=gast&', '?vista=gast&entwurf=1&');
    const k = h.indexOf('<div class="panel-b ce" id="ce-box"'); const at = k >= 0 ? k : h.indexOf('<div class="panel-b gx-form"'); if (at < 0) return h;
    return h.slice(0, at) + barHtml() + (puede() ? '' : lockHtml()) + h.slice(at);
  };
  // Team & Rechte: casilla «Karte gestalten» por persona (el dueño siempre puede)
  const prevR = render;
  render = function () {
    const out = prevR.apply(this, arguments);
    try {
      if (S.view === 'gastro' && S.gaTab === 'team' && SH()) document.querySelectorAll('.gx-person').forEach((row, i) => {
        const s = staff()[i]; if (!s || row.querySelector('.cv-perm')) return;
        const el = document.createElement('label'); el.className = 'cv-perm small';
        el.innerHTML = s.role === 'owner' ? `✓ ${L3('Karte gestalten', 'Design menu', 'Diseñar carta')}` : `<input type="checkbox" data-cv-perm="${E(s.id)}" ${s.karte ? 'checked' : ''}> ${L3('Karte gestalten', 'Design menu', 'Diseñar carta')}`;
        row.querySelector('.who') ? row.querySelector('.who').appendChild(el) : row.appendChild(el);
      });
    } catch (_) {}
    return out;
  };

  function iframeVista() { document.querySelectorAll('.gaframe iframe').forEach(f => { if (!/vista=gast/.test(f.src)) return; const u = f.getAttribute('src').replace('&entwurf=1', ''); f.setAttribute('src', S.cvView === 'live' ? u : u.replace('?vista=gast&', '?vista=gast&entwurf=1&')); }); }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-cv]'); if (!b || b.disabled) return;
    const r = R(); if (!r) return; const a = b.dataset.cv;
    if (a === 'undo' && undo.length) { const p = undo.pop(); skip = true; r.theme = JSON.parse(p); last = null; avisar(); last = J(r.theme); render(); }
    else if (a === 'pub') { if (!puede()) return; r.theme_live = clone(r.theme); r.theme_hist = [{ t: Date.now(), who: quien(), theme: clone(r.theme) }].concat(r.theme_hist || []).slice(0, 15); avisar(); render(); if (typeof toast === 'function') toast(L3('Veröffentlicht. Deine Gäste sehen jetzt die neue Karte.', 'Published. Your guests now see the new menu.', 'Publicada. Tus clientes ya ven la carta nueva.')); }
    else if (a === 'drop') { r.theme = clone(r.theme_live); avisar(); render(); }
    else if (a === 'restore') { const h = (r.theme_hist || [])[+b.dataset.i]; if (!h) return; r.theme = clone(h.theme); S.cvView = 'draft'; avisar(); render(); if (typeof toast === 'function') toast(L3('Version im Entwurf. Zum Übernehmen «Veröffentlichen».', 'Version loaded into the draft. «Publish» to apply it.', 'Versión cargada en el borrador. Pulsa «Publicar» para aplicarla.')); }
    else if (a === 'view') { S.cvView = b.dataset.v; iframeVista(); pintarBar(); }
  });
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-cvh]')) S.cvHist = e.target.open; }, true);
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.cvAs !== undefined) { S.cvAs = t.value || null; render(); return; }
    if (t.dataset.cvPerm) { const s = staff().find(x => x.id === t.dataset.cvPerm); if (s) { s.karte = t.checked; avisar(); if (typeof toast === 'function') toast(t.checked ? L3(s.display_name + ' darf jetzt die Karte gestalten.', s.display_name + ' may now design the menu.', s.display_name + ' ya puede diseñar la carta.') : L3('Recht entfernt.', 'Right removed.', 'Permiso quitado.')); } }
  });
  const st = document.createElement('style');
  st.textContent = '.cv{border-bottom:1px solid var(--line)}.cv-st{margin:0 0 8px;padding:8px 12px;border-radius:10px;font-size:14px}.cv-draft{background:#FFF4D6;color:#5C4200}.cv-ok{background:#E6F6EA;color:#1D5A2B}.cv-acts{flex-wrap:wrap;gap:6px;align-items:center}.cv-seg{display:inline-flex;gap:4px;margin-left:auto}.cv-seg [aria-pressed="true"]{outline:2px solid currentColor}.cv-hist{margin:10px 0 4px}.cv-hist ol{margin:6px 0 0;padding-left:20px}.cv-hist li{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:4px 0;flex-wrap:wrap}.cv-as{display:inline-flex;gap:6px;align-items:center;margin-left:6px}.cv-lock{background:#FDECEC;color:#7A1F1F;border-radius:10px;margin:12px 16px}.cv-perm{display:inline-flex;gap:6px;align-items:center;margin-top:4px}@media(max-width:520px){.cv-seg{margin-left:0}}';
  document.head.appendChild(st);
})();

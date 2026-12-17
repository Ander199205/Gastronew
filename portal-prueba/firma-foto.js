/* «Deine Firma»: en vez de la ciudad 3D (impersonal), una foto real de la empresa (el local, el comedor, el equipo)
   con los puntos de cada área encima: cuánto movimiento hay y si todo va bien. El dueño sube la foto y coloca los puntos.
   La ciudad 3D y la lista siguen como vistas opcionales. La foto se guarda en este navegador (prueba). */
(function () {
  'use strict';
  if (typeof cp3dHtml !== 'function' || typeof cpEdificios !== 'function') return;
  const CPx = (de, es, en) => (typeof CP === 'function' ? CP(de, es, en) : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = () => 'abweb-firma-foto-' + (typeof cpCid === 'function' ? cpCid() : 'x');
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY()) || '{}'); } catch (_) { return {}; } };
  const put = o => { try { localStorage.setItem(KEY(), JSON.stringify(o)); return true; } catch (_) { if (typeof toast === 'function') toast(CPx('Foto zu groß für diesen Browser.', 'La foto es demasiado grande para este navegador.', 'Photo too big for this browser.')); return false; } };
  const modo = () => (typeof cpSt === 'function' && cpSt().vistaFirma) || 'foto';
  const old3d = cp3dHtml;

  function marcas(B, f, edit) {
    const pos = f.pos || {};
    return B.map((b, i) => {
      const p = pos[b.k || b.n] || { x: 18 + (i % 3) * 32, y: 84 - Math.floor(i / 3) * 14 };
      const inner = `<span class="ffdot cp-${b.c}" aria-hidden="true"></span><b>${E(b.n)}</b> <em>${b.v}</em>`;
      const st = `left:${p.x}%;top:${p.y}%`;
      return edit
        ? `<button type="button" class="ffpin${S.ffSel === (b.k || b.n) ? ' sel' : ''}" style="${st}" data-ff-sel="${E(b.k || b.n)}" aria-pressed="${S.ffSel === (b.k || b.n)}">${inner}</button>`
        : `<a class="ffpin" style="${st}" href="${b.href}" aria-label="${E(b.n + ': ' + b.v + ' ' + b.sub)}">${inner}</a>`;
    }).join('');
  }
  function seg(m) {
    const o = [['foto', CPx('Foto', 'Foto', 'Photo')], ['3d', '3D'], ['lista', CPx('Liste', 'Lista', 'List')]];
    return `<span class="ffseg" role="group" aria-label="${CPx('Ansicht', 'Vista', 'View')}">${o.map(([k, l]) => `<button type="button" class="btn small ghost" data-ff-v="${k}" aria-pressed="${m === k}">${l}</button>`).join('')}</span>`;
  }
  // Restaurante: también las partes del local (mesas, cocina, platos listos) si hay Gastro.
  function gastro() {
    const d = window.__abgDemo && window.__abgDemo.db; if (!d || !d.tables) return [];
    try {
      const abiertas = (d.visits || []).filter(v => v.status === 'open').length, O = d.orders || [];
      const nuevos = O.filter(o => o.status === 'new').length, cocina = O.filter(o => o.status === 'new' || o.status === 'accepted').length, listos = O.filter(o => o.status === 'ready').length;
      return [
        { k: 'g-tische', n: CPx('Tische', 'Mesas', 'Tables'), v: abiertas, c: 'verde', href: '#/gastro', sub: CPx('besetzt von ', 'ocupadas de ', 'taken of ') + d.tables.length },
        { k: 'g-kueche', n: CPx('Küche', 'Cocina', 'Kitchen'), v: cocina, c: nuevos > 5 ? 'rojo' : nuevos ? 'ambar' : 'verde', href: '#/gastro', sub: CPx('Bestellungen offen', 'pedidos abiertos', 'open orders') },
        { k: 'g-pass', n: CPx('Zum Servieren', 'Para servir', 'To serve'), v: listos, c: listos ? 'ambar' : 'verde', href: '#/gastro', sub: CPx('Gerichte fertig', 'platos listos', 'dishes ready') },
      ];
    } catch (_) { return []; }
  }
  cp3dHtml = function () {
    const B = cpEdificios().concat(gastro()); if (!B.length) return '';
    const m = modo();
    if (m === '3d') { const h = old3d(); return h.replace(/<button type="button" class="btn small ghost" data-cp3d[^>]*>[^<]*<\/button>/, seg(m)); }
    const f = get(), edit = !!S.ffEdit && !!f.img;
    const lista = `<ul class="cpflat">${B.map(b => `<li><a href="${b.href}"><span class="cpdot cp-${b.c}"></span>${E(b.n)} <b>${b.v}</b> <small>${E(b.sub)}</small></a></li>`).join('')}</ul>`;
    let body;
    if (m === 'lista') body = lista;
    else if (!f.img) body = `<div class="ffempty"><p>${CPx('Zeig deine Firma, wie sie wirklich ist: lade ein Foto hoch, zum Beispiel dein Lokal von außen, den Gastraum oder dein Team. Darauf setzt du die Punkte für Küche, Tische, Team und mehr.', 'Muestra tu empresa tal como es: sube una foto, por ejemplo tu local por fuera, el comedor o tu equipo. Encima colocas los puntos de cocina, mesas, equipo y más.', 'Show your business as it really is: upload a photo, e.g. your place from outside, the dining room or your team. Then place the points for kitchen, tables, team and more.')}</p>
        <label class="btn small primary ffup">${CPx('Foto hochladen', 'Subir foto', 'Upload photo')}<input type="file" accept="image/jpeg,image/png,image/webp" data-ff-img hidden></label></div>${lista}`;
    else body = `<div class="ffwrap${edit ? ' edit' : ''}" ${edit ? 'data-ff-area' : ''}><img src="${E(f.img)}" alt="${CPx('Foto deiner Firma', 'Foto de tu empresa', 'Photo of your business')}">${marcas(B, f, edit)}</div>
      <div class="ffacts">${edit
        ? `<span class="mut small">${S.ffSel ? CPx('Jetzt auf die Stelle im Foto tippen.', 'Ahora toca el sitio en la foto.', 'Now tap the spot in the photo.') : CPx('Wähle einen Punkt und tippe dann auf die Stelle im Foto.', 'Elige un punto y toca el sitio de la foto.', 'Pick a point, then tap the spot in the photo.')}</span><button type="button" class="btn small primary" data-ff="fertig">${CPx('Fertig', 'Listo', 'Done')}</button>`
        : `<button type="button" class="btn small ghost" data-ff="edit">${CPx('Punkte verschieben', 'Mover puntos', 'Move points')}</button><label class="btn small ghost ffup">${CPx('Foto ändern', 'Cambiar foto', 'Change photo')}<input type="file" accept="image/jpeg,image/png,image/webp" data-ff-img hidden></label><button type="button" class="btn small ghost" data-ff="del">${CPx('Foto entfernen', 'Quitar foto', 'Remove photo')}</button>`}</div>`;
    return `<section class="panel cp3d ff" aria-labelledby="cp3dh"><div class="panel-h cp3dhd"><div><h2 id="cp3dh">${CPx('Deine Firma', 'Tu empresa', 'Your business')}</h2><p class="mut small">${CPx('Farbe = ob alles gut läuft · Zahl = wie viel los ist. Tipp auf einen Punkt.', 'Color = si todo va bien · Número = cuánto movimiento hay. Toca un punto.', 'Colour = whether all is well · Number = how busy. Tap a point.')}</p></div>${seg(m)}</div>${body}</section>`;
  };

  function comprimir(file, cb) {
    const rd = new FileReader();
    rd.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 1400 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.8)); }; im.onerror = () => cb(null); im.src = String(rd.result); };
    rd.readAsDataURL(file);
  }
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.matches || !t.matches('[data-ff-img]') || !t.files || !t.files[0]) return;
    const fl = t.files[0]; if (fl.size > 8 * 1024 * 1024) { if (typeof toast === 'function') toast(CPx('Foto zu groß (max. 8 MB).', 'Foto demasiado grande (máx. 8 MB).', 'Photo too big (max 8 MB).')); return; }
    comprimir(fl, url => { if (!url) return; const f = get(); f.img = url; if (put(f)) { S.ffEdit = true; S.ffSel = null; render(); } });
  });
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest) return;
    const v = t.closest('[data-ff-v]'); if (v) { const s = cpSt(); s.vistaFirma = v.dataset.ffV; s.vista3d = v.dataset.ffV === '3d' ? true : s.vista3d; cpPut(s); render(); return; }
    const a = t.closest('[data-ff]');
    if (a) { const k = a.dataset.ff; if (k === 'edit') { S.ffEdit = true; S.ffSel = null; } else if (k === 'fertig') { S.ffEdit = false; S.ffSel = null; } else if (k === 'del') { const f = get(); delete f.img; put(f); S.ffEdit = false; } render(); return; }
    const p = t.closest('[data-ff-sel]'); if (p) { e.preventDefault(); S.ffSel = p.dataset.ffSel; render(); return; }
    const area = t.closest('[data-ff-area]');
    if (area && S.ffSel) { const r = area.getBoundingClientRect(); const x = Math.max(12, Math.min(88, (e.clientX - r.left) / r.width * 100)), y = Math.max(4, Math.min(94, (e.clientY - r.top) / r.height * 100)); const f = get(); f.pos = { ...(f.pos || {}), [S.ffSel]: { x: +x.toFixed(1), y: +y.toFixed(1) } }; put(f); S.ffSel = null; render(); }
  });
  const st = document.createElement('style');
  st.textContent = '.ff .cp3dhd{flex-wrap:wrap}.ffseg{display:inline-flex;gap:4px;flex-wrap:wrap}.ffseg [aria-pressed="true"]{outline:2px solid currentColor}.ffwrap{position:relative;margin:0 16px 10px;border-radius:14px;overflow:hidden;background:#111}.ffwrap img{display:block;width:100%;max-height:440px;object-fit:cover}.ffwrap.edit{cursor:crosshair;outline:2px dashed #C6F432;outline-offset:-2px}.ffpin{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:rgba(15,17,22,.82);color:#fff;font-size:13px;line-height:1.2;text-decoration:none;border:1px solid rgba(255,255,255,.25);white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.35);cursor:pointer}.ffpin em{font-style:normal;font-weight:700}.ffpin.sel{outline:3px solid #C6F432}.ffdot{width:10px;height:10px;border-radius:50%;flex:none}.ffdot.cp-verde{background:#3BD16F}.ffdot.cp-ambar{background:#F5B83D}.ffdot.cp-rojo{background:#F2555A}.ffacts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 16px 14px}.ffempty{margin:0 16px 10px;padding:16px;border:1px dashed var(--line);border-radius:14px}.ffempty p{margin:0 0 10px}.ffup{cursor:pointer}@media(max-width:520px){.ffpin{font-size:11px;padding:4px 8px}.ffpin b{max-width:84px;overflow:hidden;text-overflow:ellipsis}}';
  document.head.appendChild(st);
})();

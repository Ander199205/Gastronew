/* Editor de la carta (paso 2 del prompt «diseño de la carta 100 % personal»).
   En Restaurant › Design der Karte, arriba: «Aufbau deiner Karte». Cada pieza de la carta se arrastra,
   se mueve con flechas, se enciende o se apaga y se rellena (portada, recomendaciones, horario, redes).
   Cada cambio se ve al momento en la carta de al lado, sin guardar: se escribe en theme.blocks
   de los datos compartidos (window.__abgDemo) y se avisa a la carta. La pantalla del portal no se repinta. */
(function () {
  'use strict';
  if (typeof viewPortal !== 'function') return;
  const L3 = (de, en, es) => (typeof lang !== 'undefined' && lang === 'en' ? en : typeof lang !== 'undefined' && lang === 'es' ? es : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SH = () => window.__abgDemo, R = () => SH() && SH().db && SH().db.restaurants[0];
  const LOCK = ['avoid', 'menu', 'info'];
  const NAME = {
    cover: () => L3('Titelbild & Begrüßung', 'Cover photo & welcome', 'Portada y bienvenida'),
    highlights: () => L3('Unsere Empfehlungen', 'Recommendations', 'Platos recomendados'),
    avoid: () => L3('Allergie-Filter', 'Allergy filter', 'Filtro de alérgenos'),
    cats: () => L3('Kategorien-Leiste', 'Category bar', 'Barra de categorías'),
    menu: () => L3('Speisekarte', 'Menu', 'Carta'),
    hours: () => L3('Öffnungszeiten', 'Opening hours', 'Horario'),
    social: () => L3('Instagram, Facebook, Website', 'Instagram, Facebook, website', 'Instagram, Facebook, web'),
    info: () => L3('Allergen- & Datenschutzhinweis', 'Allergen & privacy note', 'Aviso de alérgenos y privacidad'),
  };
  const DEF = () => [{ k: 'cover', on: false }, { k: 'highlights', on: false }, { k: 'avoid' }, { k: 'cats', on: true }, { k: 'menu' }, { k: 'hours', on: false }, { k: 'social', on: false }, { k: 'info' }];
  function blocks() {
    const r = R(); if (!r) return DEF(); const th = r.theme || {};
    const have = Array.isArray(th.blocks) ? th.blocks.map(b => ({ ...b })) : [];
    const ks = have.map(b => b.k);
    if (!have.length) return DEF();
    DEF().forEach(d => { if (!ks.includes(d.k)) have.splice(d.k === 'info' ? have.length : Math.max(0, have.length - 1), 0, { ...d, on: LOCK.includes(d.k) ? undefined : false }); });
    return have;
  }
  function guardar(list, repintar) {
    const r = R(); if (!r) return;
    r.theme = { ...(r.theme || {}), blocks: list };
    const s = SH(); s.listeners.forEach(l => { try { l(); } catch (_) {} });
    recargar();
    if (repintar) pintar();
  }
  // La carta de al lado lee el diseño al cargar: se recarga sola (sin repintar el portal).
  let tm = null;
  function recargar() { clearTimeout(tm); tm = setTimeout(() => { document.querySelectorAll('.gaframe iframe').forEach(f => { if (/vista=gast/.test(f.src)) { try { f.contentWindow.location.reload(); } catch (_) { f.src = f.src; } } }); }, 250); }
  const de = t => (t && (t.de || t.en || Object.values(t)[0])) || '';

  function opciones(b, i) {
    const r = R(), items = (SH() && SH().db.menu_items) || [];
    if (b.k === 'cover') return `<div class="ce-opt"><label>${L3('Foto (JPG, PNG, WebP · max. 600 KB)', 'Photo (JPG, PNG, WebP · max 600 KB)', 'Foto (JPG, PNG, WebP · máx. 600 KB)')}<input type="file" accept="image/jpeg,image/png,image/webp" data-ce-img="${i}" aria-label="Foto"></label>${b.img ? `<img src="${E(b.img)}" alt="" class="ce-thumb"><button type="button" class="btn small" data-ce="img-del" data-i="${i}">${L3('Foto entfernen', 'Remove photo', 'Quitar foto')}</button>` : ''}
      <label>${L3('Überschrift', 'Heading', 'Título')}<input data-ce-t="title" data-i="${i}" value="${E(de(b.title))}" maxlength="60" placeholder="${E(L3('z. B. Willkommen bei uns', 'e.g. Welcome', 'p. ej. Bienvenidos'))}"></label>
      <label>${L3('Text', 'Text', 'Texto')}<textarea data-ce-t="text" data-i="${i}" rows="2" maxlength="240">${E(de(b.text))}</textarea></label></div>`;
    if (b.k === 'highlights') { const sel = b.items || []; return `<div class="ce-opt"><label>${L3('Überschrift (leer = «Unsere Empfehlungen»)', 'Heading (empty = default)', 'Título (vacío = «Te recomendamos»)')}<input data-ce-t="title" data-i="${i}" value="${E(de(b.title))}" maxlength="60"></label>
      <p class="mut small">${L3('Bis zu 6 Gerichte wählen:', 'Pick up to 6 dishes:', 'Elige hasta 6 platos:')} ${sel.length}/6</p><div class="ce-dishes">${items.map(it => `<label class="ce-dish"><input type="checkbox" data-ce-dish="${E(it.id)}" data-i="${i}" ${sel.includes(it.id) ? 'checked' : ''} ${!sel.includes(it.id) && sel.length >= 6 ? 'disabled' : ''}>${E(de(it.name))}</label>`).join('')}</div></div>`; }
    if (b.k === 'hours') return `<div class="ce-opt"><label>${L3('Öffnungszeiten (eine Zeile pro Tag)', 'Opening hours (one line per day)', 'Horario (una línea por día)')}<textarea data-ce-t="text" data-i="${i}" rows="4" maxlength="400" placeholder="Mo–Fr 12–14:30, 18–22 Uhr&#10;Sa 18–23 Uhr&#10;So Ruhetag">${E(de(b.text))}</textarea></label></div>`;
    if (b.k === 'social') { const L = b.links || {}; return `<div class="ce-opt">${['instagram', 'facebook', 'web'].map(k => `<label>${k === 'web' ? 'Website' : k[0].toUpperCase() + k.slice(1)}<input data-ce-link="${k}" data-i="${i}" value="${E(L[k] || '')}" placeholder="https://" inputmode="url"></label>`).join('')}<p class="mut small">${L3('Nur Links mit https:// werden gezeigt.', 'Only https:// links are shown.', 'Solo se muestran enlaces con https://.')}</p></div>`; }
    return '';
  }
  function fila(b, i, n) {
    const fijo = LOCK.includes(b.k), on = fijo || b.on !== false, abierto = S.ceOpen === b.k, opt = opciones(b, i);
    return `<li class="ce-row${on ? '' : ' off'}" draggable="true" data-ce-i="${i}">
      <div class="ce-top"><span class="ce-grip" aria-hidden="true">⋮⋮</span><b>${NAME[b.k] ? NAME[b.k]() : E(b.k)}</b>
      ${fijo ? `<span class="ce-pf">${L3('Pflicht', 'Required', 'Obligatorio')}</span>` : `<label class="ce-sw"><input type="checkbox" data-ce="on" data-i="${i}" ${on ? 'checked' : ''}><span>${on ? L3('Sichtbar', 'Visible', 'Visible') : L3('Aus', 'Off', 'Oculto')}</span></label>`}
      <span class="ce-mv"><button type="button" class="btn small" data-ce="up" data-i="${i}" ${i ? '' : 'disabled'} aria-label="${L3('Nach oben', 'Move up', 'Subir')}">↑</button><button type="button" class="btn small" data-ce="down" data-i="${i}" ${i < n - 1 ? '' : 'disabled'} aria-label="${L3('Nach unten', 'Move down', 'Bajar')}">↓</button>${opt ? `<button type="button" class="btn small" data-ce="open" data-k="${b.k}" aria-expanded="${abierto}">${abierto ? L3('Schließen', 'Close', 'Cerrar') : L3('Bearbeiten', 'Edit', 'Editar')}</button>` : ''}</span></div>
      ${abierto ? opt : ''}</li>`;
  }
  function html() {
    const list = blocks();
    return `<div class="panel-b ce" id="ce-box"><p class="small"><b>${L3('Aufbau deiner Karte', 'Your menu layout', 'Estructura de tu carta')}</b> <span class="mut">${L3('Ziehen oder mit ↑ ↓ verschieben. Jede Änderung siehst du sofort rechts.', 'Drag or use ↑ ↓. Every change shows on the right straight away.', 'Arrastra o usa ↑ ↓. Cada cambio se ve al momento a la derecha.')}</span></p>
      <ol class="ce-list">${list.map((b, i) => fila(b, i, list.length)).join('')}</ol>
      <p class="mut small">${L3('Preise, Allergene und der Bestell-Knopf bleiben immer sichtbar. Texte auf Deutsch; die anderen Sprachen zeigen sie, bis du sie übersetzt.', 'Prices, allergens and the order button always stay visible. Texts in German; other languages show them until translated.', 'Precios, alérgenos y el botón de pedir siempre se ven. Textos en alemán; los demás idiomas los muestran hasta que los traduzcas.')}</p></div>`;
  }
  function pintar() { const box = document.getElementById('ce-box'); if (!box) return; const t = document.createElement('template'); t.innerHTML = html(); box.replaceWith(t.content.firstElementChild); }

  // Inserción en la página de diseño
  const prev = viewPortal;
  viewPortal = function () {
    let h = prev.apply(this, arguments);
    if (S.view !== 'gastro' || S.gaTab !== 'design' || h.includes('id="ce-box"') || !R()) return h;
    const k = h.indexOf('<div class="panel-b gx-form"'); if (k < 0) return h;
    return h.slice(0, k) + html() + h.slice(k);
  };

  // Acciones
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ce]'); if (!b || b.tagName === 'INPUT') return;
    const list = blocks(), i = +b.dataset.i, a = b.dataset.ce;
    if (a === 'up' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; guardar(list, true); }
    else if (a === 'down' && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; guardar(list, true); }
    else if (a === 'open') { S.ceOpen = S.ceOpen === b.dataset.k ? null : b.dataset.k; pintar(); }
    else if (a === 'img-del') { delete list[i].img; guardar(list, true); }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.closest || !t.closest('#ce-box')) return; const list = blocks(), i = +t.dataset.i;
    if (t.dataset.ce === 'on') { list[i].on = t.checked; return guardar(list, true); }
    if (t.dataset.ceT) { const v = t.value.trim(); list[i][t.dataset.ceT] = v ? { de: v } : undefined; return guardar(list, false); }
    if (t.dataset.ceLink) { const v = t.value.trim(); list[i].links = { ...(list[i].links || {}), [t.dataset.ceLink]: v || undefined }; if (v && !/^https:\/\//.test(v) && typeof toast === 'function') toast(L3('Bitte mit https:// beginnen.', 'Please start with https://.', 'Empieza por https://.')); return guardar(list, false); }
    if (t.dataset.ceDish) { const s = new Set(list[i].items || []); t.checked ? s.add(t.dataset.ceDish) : s.delete(t.dataset.ceDish); list[i].items = [...s].slice(0, 6); return guardar(list, true); }
    if (t.dataset.ceImg !== undefined && t.files && t.files[0]) {
      const f = t.files[0]; if (f.size > 600 * 1024) { if (typeof toast === 'function') toast(L3('Foto zu groß (max. 600 KB).', 'Photo too big (max 600 KB).', 'Foto demasiado grande (máx. 600 KB).')); t.value = ''; return; }
      const rd = new FileReader(); rd.onload = () => { const l2 = blocks(); l2[+t.dataset.ceImg].img = String(rd.result); l2[+t.dataset.ceImg].on = true; guardar(l2, true); }; rd.readAsDataURL(f);
    }
  });
  // Arrastrar y soltar
  let from = null;
  document.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('.ce-row'); if (!li) return; from = +li.dataset.ceI; li.classList.add('drag'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(from)); } catch (_) {} });
  document.addEventListener('dragover', e => { const li = e.target.closest && e.target.closest('.ce-row'); if (li && from !== null) { e.preventDefault(); document.querySelectorAll('.ce-row.over').forEach(x => x.classList.remove('over')); li.classList.add('over'); } });
  document.addEventListener('drop', e => { const li = e.target.closest && e.target.closest('.ce-row'); if (!li || from === null) return; e.preventDefault(); const to = +li.dataset.ceI, list = blocks(); const [m] = list.splice(from, 1); list.splice(to, 0, m); from = null; guardar(list, true); });
  document.addEventListener('dragend', () => { from = null; document.querySelectorAll('.ce-row.drag,.ce-row.over').forEach(x => x.classList.remove('drag', 'over')); });

  const st = document.createElement('style');
  st.textContent = `.ce-list{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}
.ce-row{border:1px solid var(--line,rgba(255,255,255,.14));border-radius:12px;padding:8px 10px;background:rgba(255,255,255,.03)}
.ce-row.off{opacity:.6}.ce-row.drag{opacity:.4}.ce-row.over{border-color:#C7F36B;box-shadow:0 0 0 2px rgba(199,243,107,.35)}
.ce-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ce-top b{flex:1;min-width:120px}
.ce-grip{cursor:grab;opacity:.6;letter-spacing:-2px;user-select:none}
.ce-pf{font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.25);opacity:.8}
.ce-sw{display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}.ce-sw input{width:18px;height:18px;accent-color:#C7F36B}
.ce-mv{display:inline-flex;gap:4px}.ce-mv .btn{min-width:36px}
.ce-opt{display:grid;gap:8px;margin-top:10px}.ce-opt label{display:grid;gap:4px;font-size:13px}
.ce-opt input:not([type=checkbox]),.ce-opt textarea{width:100%;font:inherit;font-size:16px;padding:8px 10px;border-radius:10px;border:1px solid var(--line,rgba(255,255,255,.2));background:rgba(0,0,0,.2);color:inherit}
.ce-thumb{width:100%;max-width:220px;aspect-ratio:16/9;object-fit:cover;border-radius:10px}
.ce-dishes{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:4px 10px}.ce-dish{display:flex!important;grid-template-columns:none!important;align-items:center;gap:6px}`;
  document.head.appendChild(st);
})();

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

  // Paso 4: textos en los 6 idiomas de la carta. Vacío = se muestra el alemán.
  const LANGS = ['de', 'en', 'es', 'it', 'fr', 'tr'];
  const LG = () => S.ceLang || 'de';
  const tl = o => (o && o[LG()]) || '';
  const ph = o => (LG() !== 'de' && o && o.de ? o.de : '');
  function faltan(lg) { return blocks().filter(b => b.on !== false).reduce((n, b) => n + ['title', 'text'].filter(k => b[k] && b[k].de && !b[k][lg]).length, 0); }
  function idiomas() { return `<div class="ce-lang" role="group" aria-label="${L3('Sprache der Texte', 'Text language', 'Idioma de los textos')}"><span class="small mut">${L3('Texte in', 'Texts in', 'Textos en')}:</span>${LANGS.map(l => { const f = l === 'de' ? 0 : faltan(l); return `<button type="button" class="btn small" data-ce="lang" data-l="${l}" aria-pressed="${LG() === l}">${l.toUpperCase()}${f ? ` <span class="ce-miss" title="${E(L3('fehlt', 'missing', 'falta'))}">${f}</span>` : ''}</button>`; }).join('')}</div>`; }
  function opciones(b, i) {
    const r = R(), items = (SH() && SH().db.menu_items) || [];
    if (b.k === 'cover') return `<div class="ce-opt"><label>${L3('Foto (JPG, PNG, WebP · max. 600 KB)', 'Photo (JPG, PNG, WebP · max 600 KB)', 'Foto (JPG, PNG, WebP · máx. 600 KB)')}<input type="file" accept="image/jpeg,image/png,image/webp" data-ce-img="${i}" aria-label="Foto"></label>${b.img ? `<img src="${E(b.img)}" alt="" class="ce-thumb"><button type="button" class="btn small" data-ce="img-del" data-i="${i}">${L3('Foto entfernen', 'Remove photo', 'Quitar foto')}</button>` : ''}
      <label>${L3('Überschrift', 'Heading', 'Título')}<input data-ce-t="title" data-i="${i}" value="${E(tl(b.title))}" maxlength="60" placeholder="${E(S.ceLang && S.ceLang !== 'de' ? ph(b.title) : L3('z. B. Willkommen bei uns', 'e.g. Welcome', 'p. ej. Bienvenidos'))}"></label>
      <label>${L3('Text', 'Text', 'Texto')}<textarea data-ce-t="text" data-i="${i}" rows="2" maxlength="240" placeholder="${E(ph(b.text))}">${E(tl(b.text))}</textarea></label></div>`;
    if (b.k === 'highlights') { const sel = b.items || []; return `<div class="ce-opt"><label>${L3('Überschrift (leer = «Unsere Empfehlungen»)', 'Heading (empty = default)', 'Título (vacío = «Te recomendamos»)')}<input data-ce-t="title" data-i="${i}" value="${E(tl(b.title))}" placeholder="${E(ph(b.title))}" maxlength="60"></label>
      <p class="mut small">${L3('Bis zu 6 Gerichte wählen:', 'Pick up to 6 dishes:', 'Elige hasta 6 platos:')} ${sel.length}/6</p><div class="ce-dishes">${items.map(it => `<label class="ce-dish"><input type="checkbox" data-ce-dish="${E(it.id)}" data-i="${i}" ${sel.includes(it.id) ? 'checked' : ''} ${!sel.includes(it.id) && sel.length >= 6 ? 'disabled' : ''}>${E(de(it.name))}</label>`).join('')}</div></div>`; }
    if (b.k === 'hours') return `<div class="ce-opt"><label>${L3('Öffnungszeiten (eine Zeile pro Tag)', 'Opening hours (one line per day)', 'Horario (una línea por día)')}<textarea data-ce-t="text" data-i="${i}" rows="4" maxlength="400" placeholder="Mo–Fr 12–14:30, 18–22 Uhr&#10;Sa 18–23 Uhr&#10;So Ruhetag">${E(tl(b.text))}</textarea></label></div>`;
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
      ${idiomas()}<ol class="ce-list">${list.map((b, i) => fila(b, i, list.length)).join('')}</ol>
      <p class="mut small">${L3('Preise, Allergene und der Bestell-Knopf bleiben immer sichtbar. Ohne Übersetzung zeigt die Karte den deutschen Text. Die Zahl an der Sprache sagt, wie viele Texte noch fehlen.', 'Prices, allergens and the order button always stay visible. Without a translation the menu shows the German text. The number on a language says how many texts are missing.', 'Precios, alérgenos y el botón de pedir siempre se ven. Sin traducción, la carta muestra el texto en alemán. El número en cada idioma dice cuántos textos faltan.')}</p></div>`;
  }

  // ---------- Paso 3: aspecto libre ----------
  const LAYS = () => [['', L3('Wie die ganze Karte', 'Like the whole menu', 'Como toda la carta')], ['fotos', L3('Kleine Fotos', 'Small photos', 'Fotos pequeñas')], ['gross', L3('Große Fotos', 'Large photos', 'Fotos grandes')], ['grid', L3('Raster, 2 Spalten', 'Grid, 2 columns', 'Cuadrícula, 2 columnas')], ['kompakt', L3('Kompakte Liste', 'Compact list', 'Lista compacta')], ['text', L3('Nur Text, elegant', 'Text only, elegant', 'Solo texto, elegante')]];
  const th = () => (R() && R().theme) || {};
  function setTheme(patch, repintar) { const r = R(); if (!r) return; r.theme = { ...(r.theme || {}), ...patch }; const s = SH(); s.listeners.forEach(l => { try { l(); } catch (_) {} }); recargar(); if (repintar) pintarLook(); }
  // Contraste WCAG entre dos colores #rrggbb
  function lum(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 1; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); }
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function avisos() {
    const t = th(), out = [], bg = t.bg || '#FBF6EF', tx = t.text || '#2A211B';
    if (ratio(tx, bg) < 4.5) out.push(L3('Text und Hintergrund haben zu wenig Kontrast: schwer zu lesen.', 'Text and background have too little contrast: hard to read.', 'El texto y el fondo tienen poco contraste: se lee mal.'));
    if (t.bg_kind === 'gradient' && t.bg2 && ratio(tx, t.bg2) < 4.5) out.push(L3('Das Ende des Verlaufs ist zu nah an der Textfarbe.', 'The end of the gradient is too close to the text colour.', 'El final del degradado se parece demasiado al color del texto.'));
    return out;
  }
  function lookHtml() {
    const t = th(), cats = ((SH() && SH().db.menu_categories) || []).slice().sort((a, b) => a.position - b.position), cl = t.cat_layout || {}, bk = t.bg_kind || 'color', av = avisos();
    const opt = (v, cur, l) => `<option value="${E(v)}"${String(v) === String(cur) ? ' selected' : ''}>${E(l)}</option>`;
    return `<div class="panel-b ce" id="ce-look"><p class="small"><b>${L3('Aussehen', 'Look', 'Aspecto')}</b> <span class="mut">${L3('Alles wirkt sofort in der Karte rechts.', 'Everything shows straight away on the right.', 'Todo se ve al momento a la derecha.')}</span></p>
      ${av.length ? `<div class="ce-warn" role="status">${av.map(a => `<p>⚠ ${E(a)}</p>`).join('')}</div>` : `<p class="ce-ok">✓ ${L3('Gut lesbar', 'Easy to read', 'Se lee bien')} · ${L3('Kontrast', 'Contrast', 'Contraste')} ${ratio(t.text || '#2A211B', t.bg || '#FBF6EF').toFixed(1)} : 1</p>`}
      <div class="ce-grid">
        <label>${L3('Hintergrund', 'Background', 'Fondo')}<select data-cl="bg_kind">${opt('color', bk, L3('Einfarbig', 'Plain colour', 'Color liso'))}${opt('gradient', bk, L3('Verlauf', 'Gradient', 'Degradado'))}${opt('image', bk, L3('Foto', 'Photo', 'Foto'))}</select></label>
        ${bk === 'gradient' ? `<label>${L3('Verlauf bis', 'Gradient to', 'Degradado hasta')}<input type="color" data-cl="bg2" value="${E(t.bg2 || '#EADBC8')}"></label>` : ''}
        ${bk === 'image' ? `<label>${L3('Hintergrundfoto (max. 600 KB)', 'Background photo (max 600 KB)', 'Foto de fondo (máx. 600 KB)')}<input type="file" accept="image/jpeg,image/png,image/webp" data-cl-img aria-label="Foto"></label>` : ''}
        <label>${L3('Ecken', 'Corners', 'Esquinas')}<select data-cl="radius">${opt('4px', t.radius || '16px', L3('Eckig', 'Square', 'Rectas'))}${opt('10px', t.radius || '16px', L3('Leicht rund', 'Slightly round', 'Algo redondeadas'))}${opt('16px', t.radius || '16px', L3('Rund', 'Round', 'Redondeadas'))}${opt('26px', t.radius || '16px', L3('Sehr rund', 'Very round', 'Muy redondeadas'))}</select></label>
        <label>${L3('Abstand', 'Spacing', 'Espaciado')}<select data-cl="density">${opt('compact', t.density || 'normal', L3('Eng', 'Tight', 'Compacto'))}${opt('normal', t.density || 'normal', L3('Normal', 'Normal', 'Normal'))}${opt('airy', t.density || 'normal', L3('Luftig', 'Airy', 'Amplio'))}</select></label>
      </div>
      ${t.logo_url ? `<p><button type="button" class="btn small" data-ce="logo-colors">${L3('Farben aus dem Logo übernehmen', 'Take colours from the logo', 'Coger los colores del logo')}</button></p>` : ''}
      <p class="small" style="margin-top:12px"><b>${L3('Aussehen pro Kategorie', 'Look per category', 'Aspecto de cada sección')}</b></p>
      <div class="ce-cats">${cats.map(c => `<label>${E(de(c.name))}<select data-cl-cat="${E(c.id)}">${LAYS().map(([v, l]) => opt(v, cl[c.id] || '', l)).join('')}</select></label>`).join('')}</div></div>`;
  }
  function pintarLook() { const box = document.getElementById('ce-look'); if (!box) return; const t = document.createElement('template'); t.innerHTML = lookHtml(); box.replaceWith(t.content.firstElementChild); }
  // Colores más usados del logo (sin blancos, negros ni grises)
  function coloresLogo(src, cb) {
    const img = new Image(); img.onload = () => { try { const c = document.createElement('canvas'), n = 48; c.width = n; c.height = n; const x = c.getContext('2d'); x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, cnt = {};
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; const [r, g, b] = [d[i], d[i + 1], d[i + 2]], mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 30 || mx < 40 || mn > 225) continue; const k = [r, g, b].map(v => Math.round(v / 32) * 32).map(v => Math.min(255, v).toString(16).padStart(2, '0')).join(''); cnt[k] = (cnt[k] || 0) + 1; }
      cb(Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(e => '#' + e[0])); } catch (_) { cb([]); } }; img.onerror = () => cb([]); img.src = src; }

  function pintar() { const box = document.getElementById('ce-box'); if (!box) return; const t = document.createElement('template'); t.innerHTML = html(); box.replaceWith(t.content.firstElementChild); }

  // Inserción en la página de diseño
  const prev = viewPortal;
  viewPortal = function () {
    let h = prev.apply(this, arguments);
    if (S.view !== 'gastro' || S.gaTab !== 'design' || h.includes('id="ce-box"') || !R()) return h;
    const k = h.indexOf('<div class="panel-b gx-form"'); if (k < 0) return h;
    return h.slice(0, k) + html() + lookHtml() + h.slice(k);
  };

  // Acciones
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ce]'); if (!b || b.tagName === 'INPUT') return;
    const list = blocks(), i = +b.dataset.i, a = b.dataset.ce;
    if (a === 'up' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; guardar(list, true); }
    else if (a === 'down' && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; guardar(list, true); }
    else if (a === 'lang') { S.ceLang = b.dataset.l; pintar(); }
    else if (a === 'open') { S.ceOpen = S.ceOpen === b.dataset.k ? null : b.dataset.k; pintar(); }
    else if (a === 'img-del') { delete list[i].img; guardar(list, true); }
    else if (a === 'logo-colors') coloresLogo(th().logo_url, cs => { if (!cs.length) { if (typeof toast === 'function') toast(L3('Im Logo keine klaren Farben gefunden.', 'No clear colours found in the logo.', 'No hay colores claros en el logo.')); return; } const p = { primary: cs[0] }; if (cs[1]) p.accent = cs[1]; setTheme(p, true); ['primary', 'accent'].forEach(k => { const el = document.getElementById('gxd-' + k); if (el && p[k]) el.value = p[k]; }); });
  });
  // Aspecto: cada cambio a la carta al momento. Colores y letras del formulario de siempre también en vivo.
  const LIVE = { 'gxd-primary': 'primary', 'gxd-accent': 'accent', 'gxd-bg': 'bg', 'gxd-text': 'text', 'gxd-fh': 'font_heading', 'gxd-fb': 'font_body', 'gxd-layout': 'layout' };
  document.addEventListener('change', e => {
    const t = e.target; if (!t || !t.closest) return;
    if (LIVE[t.id] && document.getElementById('ce-look')) { setTheme({ [LIVE[t.id]]: t.value }, true); return; }
    if (!t.closest('#ce-look')) return;
    if (t.dataset.cl) { setTheme({ [t.dataset.cl]: t.value }, true); return; }
    if (t.dataset.clCat) { const cl = { ...(th().cat_layout || {}) }; if (t.value) cl[t.dataset.clCat] = t.value; else delete cl[t.dataset.clCat]; setTheme({ cat_layout: cl }, false); return; }
    if (t.dataset.clImg !== undefined && t.files && t.files[0]) { const f = t.files[0]; if (f.size > 600 * 1024) { if (typeof toast === 'function') toast(L3('Foto zu groß (max. 600 KB).', 'Photo too big (max 600 KB).', 'Foto demasiado grande (máx. 600 KB).')); t.value = ''; return; } const rd = new FileReader(); rd.onload = () => setTheme({ bg_image: String(rd.result), bg_kind: 'image' }, true); rd.readAsDataURL(f); }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.closest || !t.closest('#ce-box')) return; const list = blocks(), i = +t.dataset.i;
    if (t.dataset.ce === 'on') { list[i].on = t.checked; return guardar(list, true); }
    if (t.dataset.ceT) { const v = t.value.trim(), cur = { ...(list[i][t.dataset.ceT] || {}) }; if (v) cur[LG()] = v; else delete cur[LG()]; list[i][t.dataset.ceT] = Object.keys(cur).length ? cur : undefined; guardar(list, false); document.querySelectorAll('.ce-lang [data-l]').forEach(x => { const f = x.dataset.l === 'de' ? 0 : faltan(x.dataset.l); x.innerHTML = x.dataset.l.toUpperCase() + (f ? ` <span class="ce-miss">${f}</span>` : ''); }); return; }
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
.ce-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px 12px}.ce-grid label,.ce-cats label{display:grid;gap:4px;font-size:13px}.ce-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px 12px}#ce-look select,#ce-look input[type=color]{width:100%;min-height:40px;font:inherit;font-size:16px;border-radius:10px}.ce-warn{border:1px solid #f5a524;background:rgba(245,165,36,.12);border-radius:10px;padding:6px 10px;margin:6px 0}.ce-warn p{margin:4px 0}.ce-ok{color:#C7F36B;margin:6px 0}
.ce-lang{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:0 0 8px}.ce-lang [aria-pressed="true"]{outline:2px solid currentColor}.ce-miss{display:inline-block;min-width:16px;padding:0 4px;border-radius:8px;background:#C2410C;color:#fff;font-size:11px;line-height:16px}
.ce-dishes{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:4px 10px}.ce-dish{display:flex!important;grid-template-columns:none!important;align-items:center;gap:6px}`;
  document.head.appendChild(st);
})();

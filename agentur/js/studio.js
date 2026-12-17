/* abweb solutions – Produkt-Studio: elegir por problema / producto, combinar con precio de paquete */
(() => {
  const root = document.querySelector('.studio'), dataEl = document.getElementById('studio-data');
  if (!root || !dataEl) return;
  const D = JSON.parse(dataEl.textContent), P = D.products;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LOC = { de: 'de-DE', en: 'en-GB', es: 'es-ES' }[D.lang] || 'de-DE';
  const eur = n => new Intl.NumberFormat(LOC, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  const body = $('.pv-body', root), tabs = $$('.stabs button', root), panels = $$('.opts', root);
  const sec = root.closest('section'); sec.classList.add('js-studio');
  const ico = (id, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${P[id].icon}</svg>`;
  let mode = 'problem', current = null; const picked = new Set();

  // ---------- vista previa ----------
  const drawFlow = id => {
    const n = P[id].nodes;
    body.innerHTML = '<div class="pvflow">' + n.map((x, i) =>
      `<div class="pvn${/n8n/i.test(x) ? ' core' : ''}" style="--i:${i}"><span class="nb">${i === 0 ? ico(id) : (/n8n/i.test(x) ? 'n8n' : i + 1)}</span><span>${x}</span></div>` +
      (i < n.length - 1 ? `<i class="pvc" style="--i:${i}"></i>` : '')).join('') + '</div>';
  };
  const drawHub = () => {
    const ids = [...picked];
    body.innerHTML = ids.length ? `<div class="hub"><div class="sats">${ids.map((id, i) => `<div class="sat" style="--i:${i}"><span class="nb">${ico(id)}</span>${P[id].name}</div>`).join('')}</div>
      <i class="hubline"></i><div class="hubcore">n8n · EU-Server</div><p class="hubnote">${D.hub}</p></div>` : `<p class="hubnote">${D.empty}</p>`;
  };

  // ---------- ficha ----------
  const lightSteps = art => {
    const li = $$('.flowl li', art); li.forEach(l => l.classList.remove('lit'));
    if (reduce) { li.forEach(l => l.classList.add('lit')); return; }
    li.forEach((l, k) => setTimeout(() => l.classList.add('lit'), 350 + k * 380));
  };
  const select = (id, opts = {}) => {
    if (!P[id]) return;
    current = id;
    $$('.opts:not(.combo) .opt', root).forEach(o => o.setAttribute('aria-pressed', o.dataset.id === id));
    $$('.pdet', root).forEach(a => a.classList.toggle('show', a.dataset.id === id));
    drawFlow(id); lightSteps($(`.pdet[data-id="${id}"]`, root));
    if (!opts.silent) history.replaceState(null, '', '#' + id);
    if (opts.scroll && matchMedia('(max-width: 960px)').matches) $('.sstage', root).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };

  // ---------- combinar ----------
  const calc = () => {
    const ids = [...picked], web = ids.includes('website'), autos = ids.filter(i => i !== 'website').length;
    const sum = ids.reduce((a, i) => a + P[i].setup, 0), month = ids.reduce((a, i) => a + P[i].monthly, 0);
    let pct = 0, pk = D.pk.none;
    if (web && autos >= 5) { pct = 20; pk = D.pk.all; } else if (web && autos >= 3) { pct = 15; pk = D.pk.w3; }
    else if (web && autos >= 1) { pct = 10; pk = D.pk.w1; } else if (!web && autos >= 2) { pct = 5; pk = D.pk.duo; }
    const tot = Math.floor(sum * (1 - pct / 100) / 10) * 10;
    const box = $('.ctotal', root), set = (k, v) => { $(`[data-c="${k}"]`, box).textContent = v; };
    const ok = ids.length >= 2; box.classList.toggle('empty', !ok);
    set('sum', ids.length ? eur(sum) : '–'); set('disc', pct ? '−' + pct + ' %' : '–'); set('pk', ok ? '· ' + pk : '');
    set('total', ok ? eur(tot) : '–'); set('month', ids.length ? eur(month) : '–');
    const a = $('[data-c="ask"]', box), svc = web && autos ? 'both' : web ? 'website' : 'automation';
    a.href = D.kontakt + '?p=' + encodeURIComponent(ids.map(i => P[i].name).join(', ')) + '&s=' + svc;
    drawHub();
  };

  // ---------- pestañas ----------
  const setMode = (m, focus) => {
    mode = m; sec.classList.toggle('combo-mode', m === 'combo');
    tabs.forEach(t => { const on = t.dataset.mode === m; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    panels.forEach(p => { p.hidden = p.dataset.mode !== m; });
    if (m === 'combo') calc(); else select(current || 'anfragen-autopilot', { silent: true });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setMode(t.dataset.mode));
    t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); setMode(tabs[(i + d + tabs.length) % tabs.length].dataset.mode, true); });
  });
  $$('.opts:not(.combo) .opt', root).forEach(o => o.addEventListener('click', () => select(o.dataset.id, { scroll: true })));
  $$('.opts.combo .opt', root).forEach(o => o.addEventListener('click', () => {
    const id = o.dataset.id; picked.has(id) ? picked.delete(id) : picked.add(id);
    o.setAttribute('aria-pressed', picked.has(id)); calc();
  }));

  // Enlaces de otras páginas (#anfragen-autopilot …) abren el estudio con ese producto
  const fromHash = () => { const h = decodeURIComponent(location.hash.slice(1)); if (P[h]) { setMode('product'); select(h, { silent: true }); } };
  addEventListener('hashchange', fromHash);
  setMode('problem'); select('anfragen-autopilot', { silent: true }); fromHash();
})();

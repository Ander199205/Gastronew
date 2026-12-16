/* abweb solutions – animaciones con sentido por sección. Usa GSAP/ScrollTrigger si están; si no, IntersectionObserver. */
(() => {
  const L = (document.documentElement.lang || 'de').slice(0, 2);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap, ST = window.ScrollTrigger; if (G && ST) G.registerPlugin(ST);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const TX = {
    de: { sol: 'So löst es der Autopilot', hint: 'Antippen zum Umdrehen', missed: 'verpasst', url: 'deine-website.de', go: 'Prüfen', ex: 'Beispiel', rep: 'Bericht',
      seats: '3 Pilotplätze', cmp: 'Vorher und nachher vergleichen', hbar: 'Anteil an einem Monat mit 40-Stunden-Woche',
      pains: [['Telefon-KI nimmt ab', 'Verpasste Anrufe werden angenommen – du bekommst eine Zusammenfassung.'],
               ['Angebot per Sprachnachricht', 'Du sprichst ein, der Entwurf liegt in deinem Rechnungsprogramm.'],
               ['E-Rechnung komplett', 'Sortiert, geprüft und vorbereitet auf die Pflicht ab 2027/2028.']] },
    en: { sol: 'How the Autopilot solves it', hint: 'Tap to flip', missed: 'missed', url: 'your-website.com', go: 'Check', ex: 'Example', rep: 'Report',
      seats: '3 pilot places', cmp: 'Compare before and after', hbar: 'Share of a month with a 40-hour week',
      pains: [['The phone AI answers', 'Missed calls are answered – you get a summary.'],
               ['Quote from a voice message', 'You speak, and the draft is waiting in your invoicing software.'],
               ['Complete e-invoicing', 'Sorted, checked and ready for the obligation from 2027/2028.']] },
    es: { sol: 'Así lo resuelve el piloto automático', hint: 'Toca para girar', missed: 'perdida', url: 'tu-web.es', go: 'Revisar', ex: 'Ejemplo', rep: 'Informe',
      seats: '3 plazas piloto', cmp: 'Comparar antes y después', hbar: 'Parte de un mes con jornada de 40 horas',
      pains: [['La IA del teléfono contesta', 'Las llamadas perdidas se atienden y recibes un resumen.'],
               ['Presupuesto desde un audio', 'Lo dictas y el borrador está en tu programa de facturación.'],
               ['Facturación electrónica completa', 'Ordenada, comprobada y preparada para la obligación de 2027/2028.']] }
  }[L] || {};

  // Activar al verse (una vez)
  const seen = (els, fn, th = .35) => {
    els = [].concat(els).filter(Boolean); if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(e => fn(e)); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), { threshold: th });
    els.forEach(e => io.observe(e));
  };
  const on = el => el.classList.add('on');
  const idx = (els) => els.forEach((e, i) => e.style.setProperty('--k', i));
  const scrub = (trigger, start, end, cb) => {
    if (G && ST && !reduce) ST.create({ trigger, start, end, scrub: .4, onUpdate: s => cb(s.progress) });
    else cb(1);
  };
  const countUp = (el, dur = 1200) => {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent)); if (!node) return;
    const m = node.textContent.match(/(\d{1,3}(?:[.,]\d{3})*)/); if (!m) return;
    const raw = m[1], val = parseInt(raw.replace(/[.,]/g, ''), 10), sep = raw.match(/[.,]/)?.[0] || '', tpl = node.textContent;
    const fmt = n => sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n);
    if (reduce) return; const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); node.textContent = tpl.replace(raw, fmt(Math.round(val * e))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  // ---------- 1 · «Kennst du das?»: problema → solución ----------
  const PS = [
    `<svg viewBox="0 0 120 64" aria-hidden="true"><g class="shake"><rect x="38" y="6" width="30" height="52" rx="7" fill="#12224a" stroke="#5ea0ff" stroke-width="2"/><rect x="47" y="11" width="12" height="3" rx="1.5" fill="#5ea0ff"/></g>
      <circle class="ringw" cx="53" cy="32" r="22" fill="none" stroke="#5ea0ff" stroke-width="2" opacity="0"/>
      <g class="late"><circle cx="76" cy="12" r="9" fill="#ff6b81"/><text x="76" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" font-family="Inter,sans-serif">!</text>
      <text x="90" y="16" font-size="11" fill="#ff9aab" font-family="Inter,sans-serif" font-weight="600">${TX.missed}</text></g></svg>`,
    `<svg viewBox="0 0 120 64" aria-hidden="true"><circle cx="44" cy="32" r="26" fill="#12224a" stroke="#5ea0ff" stroke-width="2"/>
      <line x1="44" y1="32" x2="44" y2="14" stroke="#8fc0ff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
      <rect class="hh" x="43" y="18" width="2.4" height="14" rx="1.2" fill="#fff"/><circle cx="44" cy="32" r="3" fill="#5ea0ff"/>
      <path class="moon" d="M96 12a14 14 0 1 0 10 24 11 11 0 1 1-10-24z" fill="#ffd38a"/></svg>`,
    `<svg viewBox="0 0 120 64" aria-hidden="true">${[0, 1, 2, 3].map(i => `<g class="pap" style="transition-delay:${.2 + i * .25}s"><rect x="${30 + i * 4}" y="${44 - i * 9}" width="46" height="14" rx="3" fill="#16244b" stroke="#2f4a8a" transform="rotate(${[-4, 3, -2, 5][i]} ${53 + i * 4} ${51 - i * 9})"/></g>`).join('')}
      <g class="late"><rect x="86" y="6" width="32" height="18" rx="4" fill="#3a1d24" stroke="#ff6b81"/><text x="102" y="19" text-anchor="middle" font-size="10" font-weight="700" fill="#ffb3bf" font-family="Inter,sans-serif">2027</text></g></svg>`
  ];
  $$('.pains .pain').forEach((c, i) => {
    const s = (TX.pains || [])[i]; if (!s) return;
    c.innerHTML = `<div class="flip"><div class="face front"><div class="psc">${PS[i]}</div>${c.innerHTML}<span class="hint">↻ ${TX.hint}</span></div>
      <div class="face back"><span class="sol">${TX.sol}</span><b>${s[0]}</b><p>${s[1]}</p></div></div>`;
    c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0'); c.setAttribute('aria-label', s[0]);
    if (reduce) { c.classList.add('static'); return; }
    const flip = () => c.classList.toggle('flipped');
    c.addEventListener('click', flip); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
    seen(c, el => { on(el); setTimeout(() => el.classList.add('flipped'), 2600 + i * 400); }, .6);
  });

  // ---------- 2 · Módulos: cada icono hace su tarea ----------
  const ACT = [
    '<i></i><i></i><i></i>',
    '<span><i></i><i></i><i></i></span>',
    [6, 14, 9, 18, 11, 16, 7].map((h, k) => `<i style="--k:${k};--h:${h}"></i>`).join(''),
    '<svg viewBox="0 0 40 40"><path d="M8 2h17l7 7v29H8z" fill="#12224a" stroke="#5ea0ff" stroke-width="2"/><path d="M13 14h14M13 20h14M13 26h8" stroke="#5ea0ff" stroke-width="2"/><g class="stamp"><circle cx="30" cy="30" r="9" fill="#1f9d55"/><path d="M26 30l3 3 5-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g></svg>',
    '<svg viewBox="0 0 90 18">' + [0, 1, 2, 3, 4].map(k => `<path class="st" style="--k:${k}" transform="translate(${k * 18} 0)" d="M9 1l2.4 5 5.4.8-3.9 3.8.9 5.4L9 13.5 4.2 16l.9-5.4L1.2 6.8 6.6 6z"/>`).join('') + '</svg>',
    '<svg viewBox="0 0 44 38">' + [16, 26, 20, 34].map((h, k) => `<rect class="bb" style="--k:${k}" x="${k * 11}" y="${38 - h}" width="8" height="${h}" rx="2" fill="url(#gbb)"/>`).join('') + '<defs><linearGradient id="gbb" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1d5fe0"/><stop offset="1" stop-color="#8fc0ff"/></linearGradient></defs></svg>'
  ];
  $$('.mods .card').forEach((c, i) => { if (!ACT[i]) return; c.insertAdjacentHTML('afterbegin', `<div class="act a${i}" aria-hidden="true">${ACT[i]}</div>`); seen(c, on, .5); });

  // ---------- 3 · Un día: reloj y línea con el scroll ----------
  const tline = $('.timeline');
  if (tline) {
    const items = $$('.tl', tline), times = items.map(t => { const [h, m] = (t.querySelector('time')?.textContent || '0:0').split(':').map(Number); return h * 60 + m; });
    const wrap = document.createElement('div'); wrap.className = 'tday';
    const clock = document.createElement('div'); clock.className = 'tclock'; clock.setAttribute('aria-hidden', 'true');
    clock.innerHTML = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="#0a1229" stroke="#2f4a8a" stroke-width="3"/>${[...Array(12)].map((_, k) => { const a = k / 12 * Math.PI * 2; return `<circle cx="${60 + 44 * Math.sin(a)}" cy="${60 - 44 * Math.cos(a)}" r="${k % 3 ? 1.6 : 3}" fill="#5ea0ff"/>`; }).join('')}
      <rect class="h" x="57.5" y="30" width="5" height="32" rx="2.5" fill="#fff"/><rect class="m" x="58.5" y="16" width="3" height="46" rx="1.5" fill="#8fc0ff"/><circle cx="60" cy="60" r="5" fill="#2f7bff"/></svg><span class="dg"></span>`;
    tline.parentNode.insertBefore(wrap, tline); wrap.append(clock, tline);
    const prog = document.createElement('i'); prog.className = 'tprog'; tline.appendChild(prog);
    const panel = tline.closest('.panel'); const sky = document.createElement('div'); sky.className = 'sky'; panel.prepend(sky);
    const H = $('.h', clock), M = $('.m', clock), dg = $('.dg', clock), t0 = times[0], t1 = times[times.length - 1];
    const setT = p => {
      const mins = t0 + (t1 - t0) * p, hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
      H.setAttribute('transform', `rotate(${(mins / 60 % 12) * 30} 60 60)`); M.setAttribute('transform', `rotate(${(mins % 60) * 6} 60 60)`);
      dg.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
      tline.style.setProperty('--p', p); panel.style.setProperty('--day', p);
      items.forEach((t, k) => t.classList.toggle('lit', mins >= times[k] - 1));
    };
    setT(0); scrub(tline, 'top 70%', 'bottom 55%', setT);
  }

  // ---------- 4 · Paquetes: Pro se adelanta, precio antiguo se tacha, precio cuenta ----------
  seen($$('.tiers .tier'), el => { on(el); const n = $('.new', el); if (n) countUp(n); });
  seen($$('.tiers3 .card'), on);

  // ---------- 5 · Plazas piloto ----------
  const pb = $('.pilotbox .lead');
  if (pb) { pb.insertAdjacentHTML('afterend', `<div class="seats" aria-hidden="true">${[0, 1, 2].map(k => `<i style="--k:${k}"></i>`).join('')}<span>${TX.seats}</span></div>`); seen($('.seats'), on, .6); }

  // ---------- 6 · Antes / después ----------
  $$('#referenz .ref').forEach(ref => {
    const sh = $$('.shot', ref); if (sh.length !== 2) return;
    const cmp = document.createElement('div'); cmp.className = 'cmp';
    const top = document.createElement('div'); top.className = 'cmp-top';
    cmp.append(sh[1]); top.append(sh[0]); cmp.append(top);
    cmp.insertAdjacentHTML('beforeend', `<input type="range" min="0" max="100" value="50" aria-label="${TX.cmp}"><div class="cmp-h"><span aria-hidden="true">⟷</span></div>`);
    ref.innerHTML = ''; ref.append(cmp); ref.classList.add('hascmp');
    const r = $('input', cmp), set = v => cmp.style.setProperty('--x', v + '%');
    r.addEventListener('input', () => set(r.value)); set(50);
    seen(cmp, () => { if (reduce || !G) return; const o = { v: 88 }; G.to(o, { v: 50, duration: 1.6, ease: 'power3.inOut', onUpdate: () => { set(o.v); r.value = o.v; } }); }, .5);
  });

  // ---------- 7 · Pasos conectados ----------
  $$('.steps').forEach(s => {
    const st = $$('.step', s); if (!st.length) return;
    s.classList.add('lined'); idx(st); st.forEach(x => x.insertAdjacentHTML('beforeend', '<i class="conn" aria-hidden="true"></i>'));
    seen(s, on, .4);
  });

  // ---------- 8 · Website-Check: escenas de los 3 pasos ----------
  const ws = $$('#so-gehts .step');
  if (ws.length === 3) {
    const SC = [
      `<svg viewBox="0 0 230 70"><rect x="2" y="18" width="160" height="34" rx="9" fill="#0a1229" stroke="#2f4a8a"/><text class="typed" x="14" y="40"></text><rect class="caret" x="14" y="27" width="2" height="16" fill="#8fc0ff"/>
        <rect x="170" y="18" width="58" height="34" rx="9" fill="#2f7bff"/><text x="199" y="40" text-anchor="middle" font-size="13" font-weight="600" fill="#fff" font-family="Inter,sans-serif">${TX.go}</text></svg>`,
      `<svg viewBox="0 0 160 70"><circle cx="50" cy="35" r="28" fill="none" stroke="#1c2a4d" stroke-width="7"/><circle class="arc" style="--d:.2s" cx="50" cy="35" r="28" fill="none" stroke="#2f7bff" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 50 35)"/>
        <text class="cnt" x="50" y="42" text-anchor="middle" font-size="20" font-weight="700" fill="#fff" font-family="Inter Tight,Inter,sans-serif">0</text><text x="96" y="40" font-size="12" fill="#ffe2b0" font-family="Inter,sans-serif">${TX.ex}</text></svg>`,
      `<svg viewBox="0 0 160 70"><g class="env" style="--d:.2s"><rect x="40" y="14" width="64" height="44" rx="6" fill="#12224a" stroke="#5ea0ff" stroke-width="2"/><path d="M40 18l32 22 32-22" fill="none" stroke="#5ea0ff" stroke-width="2"/></g>
        <g class="ok" style="--d:.2s"><circle cx="106" cy="16" r="11" fill="#1f9d55"/><path d="M101 16l4 4 6-7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
        <text x="124" y="62" font-size="11" fill="#9cc8ff" font-family="Inter,sans-serif">${TX.rep}</text></svg>`
    ];
    ws.forEach((s, i) => s.insertAdjacentHTML('afterbegin', `<div class="ssc" aria-hidden="true">${SC[i]}</div>`));
    const typed = $('.typed', ws[0]), caret = $('.caret', ws[0]), cnt = $('.cnt', ws[1]);
    const done = () => { typed.textContent = TX.url; caret.setAttribute('x', 14 + TX.url.length * 7.8); cnt.textContent = '70'; };
    seen($('#so-gehts .steps'), () => {
      ws.forEach(on);
      if (reduce) { done(); return; }
      let k = 0; const ty = setInterval(() => { k++; typed.textContent = TX.url.slice(0, k); caret.setAttribute('x', 14 + k * 7.8); if (k >= TX.url.length) clearInterval(ty); }, 85);
      const o = { v: 0 }; if (G) G.to(o, { v: 70, duration: 1.8, delay: .2, ease: 'power2.out', onUpdate: () => { cnt.textContent = Math.round(o.v); } }); else cnt.textContent = '70';
    }, .4);
  }

  // ---------- 9 · 10 áreas: escaneo ----------
  $$('.areas').forEach(a => {
    const ar = $$('.area', a); idx(ar); a.insertAdjacentHTML('afterbegin', '<i class="beam" aria-hidden="true"></i>');
    seen(a, el => { el.style.setProperty('--hh', el.offsetHeight + 'px'); on(el); }, .25);
  });

  // ---------- 10 · Flujos de producto: pulso que baja con el scroll ----------
  $$('.flowl').filter(f => !f.closest('.pdet')).forEach(f => {
    const li = $$('li', f); f.insertAdjacentHTML('beforeend', '<i class="fprog" aria-hidden="true"></i><i class="fdot" aria-hidden="true"></i>'); f.classList.add('run');
    const set = p => { f.style.setProperty('--p', p); li.forEach((l, k) => l.classList.toggle('lit', p >= k / Math.max(1, li.length - 1) - .02)); };
    set(0); scrub(f, 'top 78%', 'bottom 50%', set);
  });

  // ---------- 11 · Descuentos que giran ----------
  $$('#pakete').forEach(p => { idx($$('.tag.new', p)); seen(p, on, .3); });

  // ---------- 12 · Tabla de precios y calculadora ----------
  $$('.tbl').forEach(t => { idx($$('tbody tr', t)); t.classList.add('rows'); seen(t, on, .15); });
  const res = $('.res'), r1 = $('#r1'), r2 = $('#r2');
  if (res && r1 && r2) {
    $('.sub', res).insertAdjacentHTML('afterend', `<div class="hbar"><div><i></i></div><small>${TX.hbar}</small></div>`);
    const bar = $('.hbar i', res), num = $('#hrs');
    const upd = bump => { const h = r1.value * r2.value * 4.33 / 60; bar.style.width = Math.min(100, h / (40 * 4.33) * 100) + '%';
      if (bump && !reduce) { num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); } };
    [r1, r2].forEach(r => r.addEventListener('input', () => upd(true))); upd(false);
  }

  // ---------- 13 · Kontakt: próximos pasos ----------
  $$('.next').forEach(n => { idx($$('li', n)); seen(n, on, .4); });

  addEventListener('load', () => ST && ST.refresh());
})();

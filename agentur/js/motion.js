/* abWeb solutions – motion e interacción (GSAP 3 + ScrollTrigger, sin CDN) */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Interacciones que funcionan siempre (también sin GSAP) ----------
  // Luz que sigue al cursor dentro de paneles y tarjetas
  $$('.panel, .card, .frame, .flow').forEach(el => el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));
  if (reduce) return;

  // Inclinación 3D de tarjetas
  if (fine) $$('.card, .bcase, .bauto, .shot, .flow').forEach(el => {
    el.classList.add('tilt');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      const k = el.classList.contains('flow') ? 4 : 7;
      el.style.transform = `perspective(900px) rotateY(${x * k}deg) rotateX(${-y * k}deg) translateZ(0)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // Botones magnéticos
  if (fine) $$('.btn.pri, .btn.white').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  // Brillo que sigue al ratón por toda la página
  if (fine) { const g = document.createElement('div'); g.className = 'cursor-glow'; document.body.appendChild(g);
    addEventListener('pointermove', e => { g.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }, { passive: true }); }

  // Barra de progreso de lectura
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  addEventListener('scroll', () => { const h = document.documentElement; bar.style.transform = `scaleX(${h.scrollTop / (h.scrollHeight - h.clientHeight || 1)})`; }, { passive: true });

  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0); // en equipos lentos, saltar en vez de ralentizar

  // Partir títulos en palabras (respeta el <span class="hl">)
  function split(el) {
    const out = [];
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.innerHTML = '<span>' + w + '</span>'; frag.appendChild(s); out.push(s.firstChild);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') out.push(...split(n));
    });
    return out;
  }

  // ---------- Entrada de la portada ----------
  const hero = document.querySelector('.hero2');
  if (hero) {
    const h1w = split(hero.querySelector('h1'));
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.frame, .ap-hero', { opacity: 0, y: 30, scale: .98, duration: .8 })
      .from('.htxt .eyebrow', { opacity: 0, x: -20, duration: .5 }, '-=.3')
      .from(h1w, { yPercent: 110, rotateX: -70, opacity: 0, duration: .9, stagger: .08 }, '-=.2')
      .from('.htxt p, .htxt .btn, .trust', { opacity: 0, y: 20, stagger: .1, duration: .6 }, '-=.5')
      .from('.rc, .ring, .ar-pin svg', { opacity: 0, scale: .6, rotate: -15, stagger: .08, duration: .7, ease: 'back.out(1.7)' }, '-=.6')
      .from('.ar-feat > div', { opacity: 0, y: 24, stagger: .08, duration: .5 }, '-=.5')
      .from('.bcase, .bauto, .ccard', { opacity: 0, y: 30, stagger: .1, duration: .6 }, '-=.4');
    // Profundidad de la foto al hacer scroll
    if (document.getElementById('sys3d')) gsap.to('#sys3d', { yPercent: -15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  // ---------- Títulos de sección: palabra a palabra ----------
  $$('section h2').forEach(h => {
    const w = split(h);
    gsap.from(w, { yPercent: 110, rotateX: -60, opacity: 0, duration: .8, stagger: .05, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  $$('section .eyebrow, section .lead').forEach(el => gsap.from(el, { opacity: 0, y: 18, duration: .7, scrollTrigger: { trigger: el, start: 'top 90%' } }));

  // ---------- Paneles y tarjetas entran en 3D ----------
  $$('section .panel:not(#journey), .phero .box').forEach(p => gsap.from(p, { opacity: 0, y: 70, rotateX: 9, scale: .97, transformPerspective: 1400, transformOrigin: '50% 0%', duration: 1.1, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: p, start: 'top 92%' } }));
  const wide = innerWidth >= 1000;
  const enter = $$('section .card, section .shot, section .tbl, .final').filter(el => !(wide && el.closest('#produkte')));
  ScrollTrigger.batch(enter, {
    start: 'top 90%', once: true,
    onEnter: els => gsap.fromTo(els, { opacity: 0, y: 60, rotateX: 14, transformPerspective: 900 }, { opacity: 1, y: 0, rotateX: 0, duration: .9, stagger: .1, ease: 'power3.out', clearProps: 'transform' })
  });
  gsap.set(enter, { opacity: 0 });

  // ---------- El flujo n8n se «construye» ----------
  const fig = document.getElementById('fig');
  if (fig) gsap.from('#fig .node', { scale: 0, opacity: 0, duration: .7, stagger: { each: .15, from: 'center' }, ease: 'back.out(2)', scrollTrigger: { trigger: fig, start: 'top 80%' } });
  if (fig) gsap.from('#wires', { opacity: 0, duration: 1.2, delay: .4, scrollTrigger: { trigger: fig, start: 'top 80%' } });
  gsap.from('.log div', { opacity: 0, x: -20, stagger: .3, duration: .5, scrollTrigger: { trigger: '.log', start: 'top 90%' } });

  // ---------- Cifras que cuentan ----------
  $$('td.n, .card .price b').forEach(el => {
    const m = el.textContent.match(/(\d{1,3}(?:[.,]\d{3})*)/); if (!m) return;
    const raw = m[1], val = parseInt(raw.replace(/[.,]/g, ''), 10), sep = raw.match(/[.,]/)?.[0] || '';
    const fmt = n => sep ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep) : String(n);
    const tpl = el.textContent, o = { v: 0 };
    gsap.to(o, { v: val, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true },
      onUpdate: () => { el.textContent = tpl.replace(raw, fmt(Math.round(o.v))); } });
  });

  // ---------- Productos: recorrido horizontal con el scroll (escritorio) ----------
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1000px)', () => {
    const panel = document.querySelector('#produkte .panel'), grid = panel && panel.querySelector('.g3');
    if (!grid) return;
    grid.classList.add('hscroll'); $$('.card', grid).forEach(c => c.classList.add('hcard'));
    const dist = () => Math.max(0, grid.scrollWidth - grid.clientWidth);
    const tw = gsap.to(grid, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: panel, start: 'top 80px', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
    // cada tarjeta gira un poco según su posición
    $$('.card', grid).forEach(c => gsap.fromTo(c, { rotateY: 18, z: -80 }, { rotateY: -10, z: 0, ease: 'none', transformPerspective: 1000,
      scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }));
    return () => { grid.classList.remove('hscroll'); $$('.card', grid).forEach(c => c.classList.remove('hcard')); };
  });

  // ---------- Pasos de la portada: línea que se dibuja ----------
  if (document.querySelector('.steps7')) {
    gsap.from('.steps7 li', { opacity: 0, y: 40, rotateX: 40, transformPerspective: 600, stagger: .1, duration: .7, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.steps7', start: 'top 85%' } });
    gsap.fromTo('.steps7-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.steps7', start: 'top 85%', end: 'bottom 45%', scrub: true } });
  }

  // ---------- Bloque final: brillo en movimiento ----------
  gsap.to('.final', { backgroundPosition: '100% 50%', duration: 8, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  addEventListener('load', () => ScrollTrigger.refresh());
})();

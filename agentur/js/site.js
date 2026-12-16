/* abweb solutions – menú, botones, mini-escenas, calculadora, Website-Check y formulario (sin librerías) */
{
  const LANG = (document.documentElement.lang || 'de').slice(0, 2);
  const TX = {
    de: { min: 'Min.', rate: '€/Std.', h: 'Std.', loc: 'de-DE',
      bad: 'Bitte prüfe die markierten Felder.', err: 'Das hat leider nicht geklappt. Schreib mir gern per WhatsApp oder an info@abwebsolutions.cloud.' },
    en: { min: 'min', rate: '€/h', h: 'h', loc: 'en-GB',
      bad: 'Please check the highlighted fields.', err: 'Something went wrong. Feel free to message me on WhatsApp or at info@abwebsolutions.cloud.' },
    es: { min: 'min', rate: '€/h', h: 'h', loc: 'es-ES',
      bad: 'Revisa los campos marcados.', err: 'No se ha podido enviar. Escríbeme por WhatsApp o a info@abwebsolutions.cloud.' }
  }[LANG];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Menú móvil a pantalla completa ----------
  const burger = $('.burger'), mnav = $('#mnav');
  if (burger && mnav) {
    const close = $('.mclose', mnav);
    const set = o => { mnav.classList.toggle('open', o); document.body.classList.toggle('lock', o);
      burger.setAttribute('aria-expanded', o); mnav.setAttribute('aria-hidden', !o); if (o) close.focus(); else burger.focus(); };
    burger.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    mnav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && mnav.classList.contains('open')) set(false); });
  }

  // ---------- Cambio de idioma: misma página y misma sección ----------
  $$('[data-lang]').forEach(a => a.addEventListener('click', () => { if (location.hash) a.href = a.getAttribute('href').split('#')[0] + location.hash; }));

  // ---------- Botones: onda al pulsar ----------
  $$('.btn').forEach(b => b.addEventListener('pointerdown', e => {
    if (reduce) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, i = document.createElement('span');
    i.className = 'rip'; i.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(i); setTimeout(() => i.remove(), 700);
  }));

  // ---------- Mini-escenas: arrancan al verse ----------
  const anim = $$('[data-anim]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .3 });
    anim.forEach(el => io.observe(el));
  } else anim.forEach(el => el.classList.add('on'));

  // ---------- Estrellas UE del hero ----------
  $$('.eu').forEach(g => g.innerHTML = [...Array(12)].map((_, i) => { const a = i / 12 * Math.PI * 2;
    return `<text x="${37 + 30 * Math.sin(a)}" y="${37 - 30 * Math.cos(a) + 3}" text-anchor="middle" font-size="9">★</text>`; }).join(''));

  // ---------- Cables del ejemplo n8n ----------
  const fig = $('#fig'), wires = $('#wires');
  if (fig && wires) {
    const pts = [[18, 18], [80, 18], [80, 82], [20, 82]];
    const draw = () => {
      const W = fig.clientWidth, H = fig.clientHeight, cx = W / 2, cy = H / 2;
      wires.setAttribute('viewBox', `0 0 ${W} ${H}`);
      wires.innerHTML = `<defs><linearGradient id="wg"><stop offset="0" stop-color="#2f7bff" stop-opacity=".15"/><stop offset="1" stop-color="#5ea0ff" stop-opacity=".8"/></linearGradient></defs>` +
        pts.map(([x, y], k) => { const X = x / 100 * W, Y = y / 100 * H,
          d = k === 0 ? `M${X} ${Y} C${X} ${cy},${cx - 60} ${cy},${cx} ${cy}` : `M${cx} ${cy} C${cx + (X > cx ? 60 : -60)} ${cy},${X} ${cy},${X} ${Y}`;
          return `<path id="w${k}" d="${d}" fill="none" stroke="url(#wg)" stroke-width="2"/><path d="${d}" fill="none" stroke="#2f7bff" stroke-opacity=".12" stroke-width="8"/>` +
            (reduce ? '' : `<circle r="4" fill="#9cc8ff"><animateMotion dur="${2.2 + k * .4}s" repeatCount="indefinite" begin="${k * .5}s"><mpath href="#w${k}"/></animateMotion></circle>`); }).join('');
    };
    const wro = new ResizeObserver(draw); wro.observe(fig);
  }

  // ---------- Calculadora ----------
  const r1 = $('#r1'), r2 = $('#r2'), r3 = $('#r3');
  if (r1 && r2 && r3) {
    const fmt = n => new Intl.NumberFormat(TX.loc, { maximumFractionDigits: 0 }).format(n);
    const eur = n => new Intl.NumberFormat(TX.loc, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
    const calc = () => {
      for (const r of [r1, r2, r3]) r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
      $('#o1').textContent = r1.value; $('#o2').textContent = r2.value + ' ' + TX.min; $('#o3').textContent = r3.value + ' ' + TX.rate;
      const h = r1.value * r2.value * 4.33 / 60;
      $('#hrs').innerHTML = fmt(h) + '<small> ' + TX.h + '</small>';
      $('#eur').textContent = eur(h * r3.value); $('#yr').textContent = eur(h * r3.value * 12);
    };
    [r1, r2, r3].forEach(r => r.addEventListener('input', calc)); calc();
  }

  // ---------- Website-Check: escaneo con valores de ejemplo ----------
  const wb = $('#wcbox');
  if (wb) {
    const n = $('#wcnum'), a = $('#wcarc'), s = $('#wcstat'), bars = $('#wcbars'), S = +wb.dataset.score;
    const fin = () => { n.textContent = S; a.style.strokeDashoffset = 100 - S; s.textContent = wb.dataset.done; bars.classList.add('on'); wb.classList.add('play'); };
    if (reduce || !('IntersectionObserver' in window)) fin();
    else {
      let done = false;
      const wio = new IntersectionObserver((es, o) => { if (!es[0].isIntersecting || done) return; done = true; o.disconnect();
        wb.classList.add('play'); bars.classList.add('on'); s.textContent = wb.dataset.scan;
        const t0 = performance.now(), D = 4800;
        const step = t => { const p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3); n.textContent = Math.round(S * e); a.style.strokeDashoffset = 100 - S * e;
          if (p < 1) requestAnimationFrame(step); else s.textContent = wb.dataset.done; };
        requestAnimationFrame(step);
      }, { threshold: .35 });
      wio.observe(wb);
    }
  }

  // ---------- Formulario de consulta → n8n ----------
  $$('form.kf').forEach(f => {
    // Producto elegido en el Produkt-Studio → formulario rellenado
    const q = new URLSearchParams(location.search), qp = q.get('p'), qs = q.get('s');
    if (qp && f.elements.message && !f.elements.message.value) f.elements.message.value = ({ de: 'Ich interessiere mich für: ', en: 'I’m interested in: ', es: 'Me interesa: ' }[LANG] || '') + qp.slice(0, 200) + '\n\n';
    /* tanda4 */ if (qs) { const v = qs.replace(/[^a-z]/g, ''), a = ({ beides: 'both', automatisierung: 'automation', web: 'website' })[v] || v; const r = f.querySelector(`input[name=service][value="${a}"]`); if (r) r.checked = true; }
    const card = f.closest('.fcard'), st = $('.fstat', f), msg = f.elements.message, cnt = $('.cnt', f);
    if (msg && cnt) { const u = () => { cnt.textContent = msg.value.length + ' / ' + msg.maxLength; }; msg.addEventListener('input', u); u(); }
    const okMail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const check = () => {
      let ok = true;
      const mark = (el, bad) => { const w = el.closest('.fld, .chk'); if (w) w.classList.toggle('bad', bad); if (bad) ok = false; };
      mark(f.elements.name, !f.elements.name.value.trim());
      mark(f.elements.email, !okMail(f.elements.email.value.trim()));
      mark(f.elements.message, f.elements.message.value.trim().length < 10);
      mark(f.elements.consent, !f.elements.consent.checked);
      return ok;
    };
    $$('input, textarea', f).forEach(el => el.addEventListener('input', () => { const w = el.closest('.fld, .chk'); if (w && w.classList.contains('bad')) check(); }));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      if (d.website) return;
      if (!check()) { st.textContent = TX.bad; const b = $('.bad input, .bad textarea', f); if (b) b.focus(); return; }
      st.textContent = ''; f.dataset.state = 'sending'; f.querySelector('.send').disabled = true;
      try {
        const r = await fetch(f.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nombre: d.name, email: d.email, mensaje: ({ gastro: '[Gastro] ', ki: '[KI-Assistent] ' }[d.service] || '') + (d.firma ? '[' + d.firma + '] ' : '') + (d.tel ? '[Tel. ' + d.tel + '] ' : '') + d.message, consentimiento: true, servicio: ['website', 'automation', 'both'].includes(d.service) ? d.service : 'both', tel: d.tel || '', idioma: LANG, pagina: location.pathname,
            name: d.name, firma: d.firma || '', message: d.message, consent: true, service: d.service || 'both', seite: location.pathname }) });
        if (!r.ok) throw 0;
        f.reset(); card.classList.add('done'); const ok = $('.fok', card); ok.setAttribute('tabindex', '-1'); ok.focus();
      } catch { st.textContent = TX.err; }
      finally { f.dataset.state = ''; f.querySelector('.send').disabled = false; }
    });
  });
}

/* Barra de secciones (móvil): la página actual queda a la vista */
{
  const a = document.querySelector('.subnav a[aria-current=page]');
  if (a) { const w = a.parentElement; w.scrollLeft = a.offsetLeft - (w.clientWidth - a.offsetWidth) / 2; }
}

/* menu */
(function(){var mm=document.querySelector('nav.top .mm');if(!mm)return;var b=mm.querySelector('.mmbtn'),t=null;
var at=0;function set(o){if(o&&!mm.classList.contains('open'))at=Date.now();mm.classList.toggle('open',o);b.setAttribute('aria-expanded',o?'true':'false');}
var hov=matchMedia('(hover:hover)');
mm.addEventListener('mouseenter',function(){if(hov.matches){clearTimeout(t);set(true)}});
mm.addEventListener('mouseleave',function(){if(hov.matches){t=setTimeout(function(){set(false)},180)}});
b.addEventListener('click',function(){var o=mm.classList.contains('open');if(o&&Date.now()-at<500)return;set(!o)});
mm.addEventListener('focusout',function(e){if(!mm.contains(e.relatedTarget))set(false)});
document.addEventListener('click',function(e){if(!mm.contains(e.target))set(false)});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mm.classList.contains('open')){set(false);b.focus()}});})();
(function(){var c=document.querySelector('.subnav .snlst'),bg=document.querySelector('nav.top .burger');if(!c||!bg)return;
c.addEventListener('click',function(){bg.click();var g=document.querySelector('.mnav .mgrp');if(g){g.open=true;setTimeout(function(){g.querySelector('summary').focus()},60)}});})();

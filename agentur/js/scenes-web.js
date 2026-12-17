/* abWeb – escenas didácticas del recorrido «Webdesign» (7 pasos). Mismo uso que scenes.js: window.abScene(el, i). */
(() => {
  const B = '#2f7bff', B2 = '#5ea0ff', C = '#12224a', L = '#2a3c6b', S = '#c9d1dc', G = '#22c55e', P = '#eef3fb', N = '#123a8f', Y = '#f5b94a';
  const LG = (document.documentElement.lang || 'de').slice(0, 2);
  const T = ({
    de: { q: 'Ich brauche eine neue Website.', a: 'Gern! Was macht dein Betrieb?', old: 'deine-alte-seite.de', score: 'Website-Check', mob: 'Mobil', spd: 'Tempo', seo: 'Google',
          doc: 'ANGEBOT', l1: 'Website · 5 Seiten', l2: 'Google-Profil', l3: 'Kontaktformular', tot: 'ab 790 €', draft: 'Entwurf', logo: 'Dein Logo', btn: 'Anfragen',
          c1: 'Mobil', c2: 'Schnell', c3: 'SEO', c4: 'Impressum', url: 'www.dein-betrieb.de', live: 'ONLINE', srch: 'Dein Betrieb · Heilbronn', rev: '5,0 · Google',
          chg: 'Öffnungszeiten geändert', ok: 'Erledigt', vis: 'Besucher' },
    en: { q: 'I need a new website.', a: 'Sure! What does your business do?', old: 'your-old-site.com', score: 'Website check', mob: 'Mobile', spd: 'Speed', seo: 'Google',
          doc: 'QUOTE', l1: 'Website · 5 pages', l2: 'Google profile', l3: 'Contact form', tot: 'from €790', draft: 'Draft', logo: 'Your logo', btn: 'Enquire',
          c1: 'Mobile', c2: 'Fast', c3: 'SEO', c4: 'Legal', url: 'www.your-business.com', live: 'ONLINE', srch: 'Your business · Heilbronn', rev: '5.0 · Google',
          chg: 'Opening hours updated', ok: 'Done', vis: 'Visitors' },
    es: { q: 'Necesito una web nueva.', a: '¡Claro! ¿A qué se dedica tu negocio?', old: 'tu-web-antigua.es', score: 'Análisis web', mob: 'Móvil', spd: 'Velocidad', seo: 'Google',
          doc: 'OFERTA', l1: 'Web · 5 páginas', l2: 'Perfil de Google', l3: 'Formulario', tot: 'desde 790 €', draft: 'Borrador', logo: 'Tu logo', btn: 'Pedir',
          c1: 'Móvil', c2: 'Rápida', c3: 'SEO', c4: 'Aviso legal', url: 'www.tu-negocio.es', live: 'EN LÍNEA', srch: 'Tu negocio · Heilbronn', rev: '5,0 · Google',
          chg: 'Horario cambiado', ok: 'Hecho', vis: 'Visitas' },
  })[LG] || {};
  const d = s => `style="--d:${s}s"`;
  const tx = (x, y, t, sz = 11, fill = S, w = 600, a = 'middle') => `<text x="${x}" y="${y}" font-family="Inter,sans-serif" font-size="${sz}" font-weight="${w}" fill="${fill}" text-anchor="${a}">${t}</text>`;
  const check = (x, y, r = 9, dl = 0) => `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><circle r="${r}" fill="${G}"/><path d="m-${r * .45} 0 ${r * .33} ${r * .33} ${r * .6}-${r * .66}" fill="none" stroke="#fff" stroke-width="${r * .26}" stroke-linecap="round"/></g></g>`;
  const browser = (x, y, w, h, url, inner) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="8" fill="${C}" stroke="${L}"/>
    <rect width="${w}" height="16" rx="8" fill="#1c2a4d"/><rect y="8" width="${w}" height="8" fill="#1c2a4d"/>
    <circle cx="9" cy="8" r="2.5" fill="#ff6b6b"/><circle cx="17" cy="8" r="2.5" fill="${Y}"/><circle cx="25" cy="8" r="2.5" fill="${G}"/>
    ${url ? `<rect x="34" y="3.5" width="${w - 42}" height="9" rx="4.5" fill="${C}"/>${tx(40, 10.8, url, 7, S, 500, 'start')}` : ''}${inner}</g>`;
  const star = (x, y, s = 1, dl = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="pop" ${d(dl)}><path d="m0-8 2.4 5 5.5.6-4.1 3.7 1.2 5.4L0 4 -4.8 6.7l1.2-5.4-4.1-3.7 5.5-.6z" fill="${Y}"/></g></g>`;

  const SC = [
    // 1 · Erstgespräch: llamada y conversación sobre la web
    () => `
      <g transform="translate(70 100)"><circle class="ring" r="30" fill="none" stroke="${B}" stroke-width="2"/><circle class="ring" ${d(.6)} r="30" fill="none" stroke="${B}" stroke-width="2"/></g>
      <g transform="translate(48 55)"><g class="shake"><rect width="44" height="90" rx="9" fill="${C}" stroke="${B2}" stroke-width="2"/><rect x="6" y="10" width="32" height="62" rx="4" fill="${B}" opacity=".3"/>
        <path d="M15 30c0 10 5 18 14 22l4-5-6-4-3 2c-3-2-5-5-6-8l2-3-4-6z" fill="#fff"/><circle cx="22" cy="81" r="3" fill="${B2}"/></g></g>
      <g transform="translate(112 40)"><g class="pop" ${d(.5)}><rect width="190" height="36" rx="12" fill="${B}"/>${tx(12, 23, T.q, 11, '#fff', 600, 'start')}</g></g>
      <g transform="translate(112 88)"><g class="pop" ${d(1.3)}><rect width="190" height="36" rx="12" fill="${C}" stroke="${L}"/>${tx(12, 23, T.a, 11, S, 500, 'start')}</g></g>
      <g transform="translate(112 136)"><g class="pop" ${d(2)}><rect width="70" height="30" rx="12" fill="${C}" stroke="${L}"/>
        <circle class="blink" cx="22" cy="15" r="4" fill="${B2}"/><circle class="blink" ${d(.2)} cx="35" cy="15" r="4" fill="${B2}"/><circle class="blink" ${d(.4)} cx="48" cy="15" r="4" fill="${B2}"/></g></g>`,
    // 2 · Analyse: lupa sobre la web antigua + puntuación
    () => browser(22, 26, 170, 130, T.old, `
        <rect x="12" y="26" width="70" height="10" rx="2" fill="#33415f"/><rect x="12" y="44" width="146" height="34" rx="3" fill="#26365f"/>
        <rect x="12" y="86" width="40" height="30" rx="3" fill="#26365f"/><rect x="58" y="86" width="40" height="30" rx="3" fill="#26365f"/><rect x="104" y="86" width="54" height="30" rx="3" fill="#26365f"/>`) + `
      <g transform="translate(130 92)"><g class="slide from-l" ${d(.3)}><circle r="26" fill="${B}" fill-opacity=".12" stroke="#fff" stroke-width="4"/><path d="M19 19l16 16" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g></g>
      <g transform="translate(204 34)"><g class="pop" ${d(.9)}><rect width="104" height="132" rx="10" fill="${C}" stroke="${L}"/>${tx(52, 20, T.score, 10, B2, 700)}
        <circle cx="52" cy="52" r="20" fill="none" stroke="#26365f" stroke-width="6"/>
        <g class="fade" ${d(1.2)}><path d="M52 32 A20 20 0 0 1 54.5 71.8" fill="none" stroke="${Y}" stroke-width="6" stroke-linecap="round"/></g>
        ${tx(52, 57, '48', 14, '#fff', 700)}
        ${[[T.mob, '#ff6b6b'], [T.spd, Y], [T.seo, '#ff6b6b']].map((r, i) => `<g class="fade" ${d(1.6 + i * .25)}><circle cx="16" cy="${90 + i * 14}" r="4" fill="${r[1]}"/>${tx(26, 93 + i * 14, r[0], 9, S, 500, 'start')}</g>`).join('')}</g></g>`,
    // 3 · Angebot: documento con partidas y precio
    () => `
      <g transform="translate(92 14)"><g class="pop"><rect width="136" height="172" rx="8" fill="${P}"/>
        ${tx(12, 22, T.doc, 11, N, 700, 'start')}
        ${[T.l1, T.l2, T.l3].map((l, i) => `<g class="fade" ${d(.4 + i * .3)}>${tx(12, 46 + i * 18, l, 9, '#33415f', 500, 'start')}<circle cx="124" cy="${43 + i * 18}" r="3" fill="${B}"/></g>`).join('')}
        <rect x="12" y="100" width="112" height="1.5" fill="#9aa6be"/>
        <g class="fade" ${d(1.4)}>${tx(124, 118, T.tot, 12, N, 700, 'end')}</g>
        <path class="draw" ${d(1.9)} pathLength="1" d="M14 152c8-12 14 6 20-4s8-10 12 2 10-6 16-2 8 6 14 0" fill="none" stroke="${N}" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="12" y="160" width="60" height="1.5" fill="#9aa6be"/></g></g>
      ${check(232, 158, 18, 2.6)}`,
    // 4 · Entwurf: la web se va montando por bloques + colores
    () => browser(30, 18, 200, 164, '', `
        <g class="slide from-t" ${d(.2)}><rect x="10" y="24" width="180" height="16" rx="3" fill="#1c2a4d"/><rect x="16" y="29" width="34" height="6" rx="3" fill="${B2}"/>${tx(54, 35, T.logo, 7, S, 600, 'start')}
          <rect x="140" y="28" width="42" height="8" rx="4" fill="${B}"/></g>
        <g class="slide from-l" ${d(.6)}><rect x="10" y="46" width="180" height="54" rx="4" fill="#1d3466"/><rect x="20" y="58" width="90" height="9" rx="3" fill="#fff" opacity=".85"/>
          <rect x="20" y="72" width="70" height="6" rx="3" fill="${S}" opacity=".6"/><rect x="20" y="84" width="40" height="10" rx="5" fill="${B}"/>${tx(40, 91.5, T.btn, 6.5, '#fff', 700)}</g>
        ${[0, 1, 2].map(i => `<g class="slide from-b" ${d(1 + i * .25)}><rect x="${10 + i * 61}" y="106" width="57" height="48" rx="4" fill="#26365f"/><rect x="${16 + i * 61}" y="112" width="45" height="20" rx="3" fill="#33415f"/><rect x="${16 + i * 61}" y="138" width="34" height="5" rx="2.5" fill="${S}" opacity=".5"/></g>`).join('')}`) + `
      <g transform="translate(250 34)"><g class="pop" ${d(1.8)}><rect width="54" height="112" rx="10" fill="${C}" stroke="${L}"/>${tx(27, 18, T.draft, 9, B2, 700)}
        ${[B, '#1d3466', G, Y].map((c, i) => `<circle cx="27" cy="${38 + i * 22}" r="8" fill="${c}"/>`).join('')}</g></g>`,
    // 5 · Umsetzung & Test: ordenador, tablet y móvil con comprobaciones
    () => `
      <g class="pop" ${d(.1)}><rect x="20" y="30" width="130" height="86" rx="6" fill="${C}" stroke="${B2}"/><rect x="28" y="38" width="114" height="18" rx="2" fill="#1d3466"/><rect x="28" y="62" width="34" height="46" rx="2" fill="#26365f"/><rect x="68" y="62" width="34" height="46" rx="2" fill="#26365f"/><rect x="108" y="62" width="34" height="46" rx="2" fill="#26365f"/><rect x="70" y="116" width="30" height="10" fill="${L}"/><rect x="58" y="126" width="54" height="4" rx="2" fill="${L}"/></g>
      <g class="pop" ${d(.4)}><rect x="160" y="50" width="54" height="76" rx="6" fill="${C}" stroke="${B2}"/><rect x="166" y="57" width="42" height="14" rx="2" fill="#1d3466"/><rect x="166" y="76" width="42" height="18" rx="2" fill="#26365f"/><rect x="166" y="98" width="42" height="18" rx="2" fill="#26365f"/></g>
      <g class="pop" ${d(.7)}><rect x="224" y="66" width="30" height="60" rx="6" fill="${C}" stroke="${B2}"/><rect x="229" y="73" width="20" height="10" rx="2" fill="#1d3466"/><rect x="229" y="87" width="20" height="14" rx="2" fill="#26365f"/><rect x="229" y="105" width="20" height="14" rx="2" fill="#26365f"/></g>
      ${[T.c1, T.c2, T.c3, T.c4].map((c, i) => `<g transform="translate(${12 + i * 75} 160)"><g class="fade" ${d(1 + i * .35)}><rect width="70" height="24" rx="12" fill="#10331f" stroke="${G}"/>${tx(35, 16, c, 8.5, '#bff5d0', 600)}</g></g>${check(76 + i * 75, 160, 6, 1.1 + i * .35)}`).join('')}`,
    // 6 · Online: dirección propia, interruptor EN LÍNEA y resultado en Google
    () => browser(16, 16, 180, 100, T.url, `
        <rect x="10" y="24" width="160" height="34" rx="3" fill="#1d3466"/><rect x="18" y="33" width="80" height="7" rx="3" fill="#fff" opacity=".85"/><rect x="18" y="45" width="50" height="5" rx="2.5" fill="${S}" opacity=".6"/>
        <rect x="10" y="64" width="50" height="28" rx="3" fill="#26365f"/><rect x="65" y="64" width="50" height="28" rx="3" fill="#26365f"/><rect x="120" y="64" width="50" height="28" rx="3" fill="#26365f"/>`) + `
      <g transform="translate(206 30)"><rect class="track" ${d(.5)} width="96" height="40" rx="20" fill="#1c2a4d" stroke="${L}"/><g transform="translate(20 20)"><g class="knob" ${d(.5)} style="--d:.5s"><circle r="15" fill="#fff"/></g></g></g>
      <g transform="translate(254 92)"><g class="pop" ${d(.9)}>${tx(0, 0, T.live, 14, G, 700)}</g></g>
      <g transform="translate(16 128)"><g class="slide from-b" ${d(1.3)}><rect width="288" height="60" rx="10" fill="${P}"/>
        <circle cx="20" cy="20" r="7" fill="#4285F4"/>${tx(34, 24, T.srch, 11, '#1a0dab', 700, 'start')}${tx(34, 40, T.url, 9, '#188038', 500, 'start')}
        ${[0, 1, 2, 3, 4].map(i => star(210 + i * 14, 22, .9, 1.7 + i * .12)).join('')}${tx(280, 44, T.rev, 9, '#5f6368', 600, 'end')}</g></g>`,
    // 7 · Betreuung: cambio hecho y visitas que suben
    () => `
      <g transform="translate(20 26)"><g class="slide from-l" ${d(.2)}><rect width="150" height="44" rx="12" fill="${B}"/>${tx(12, 27, T.chg, 10, '#fff', 600, 'start')}</g></g>
      <g transform="translate(20 80)"><g class="pop" ${d(.9)}><rect width="96" height="34" rx="12" fill="#10331f" stroke="${G}"/>${tx(40, 22, T.ok, 11, '#bff5d0', 700)}</g></g>${check(100, 97, 9, 1.1)}
      <path d="M186 170H306M186 170V40" stroke="${L}" stroke-width="2"/>
      ${[30, 44, 40, 62, 74, 100].map((h, i) => `<rect class="growy" ${d(.4 + i * .15)} x="${194 + i * 18}" y="${170 - h}" width="12" height="${h}" rx="3" fill="${i === 5 ? B : '#2a4a8f'}"/>`).join('')}
      <path class="draw" ${d(1.4)} pathLength="1" d="M200 132 L218 120 L236 124 L254 102 L272 90 L290 64" fill="none" stroke="${B2}" stroke-width="2.5"/>
      ${tx(246, 32, T.vis, 10, B2, 700)}`
  ];

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: .35 }) : null;
  window.abScene = (el, i) => {
    if (!SC[i]) return;
    el.innerHTML = `<svg viewBox="0 0 320 200" role="img" aria-hidden="true">${SC[i]()}</svg>`;
    if (io) io.observe(el); else el.classList.add('play');
  };
  document.querySelectorAll('.scene[data-s]').forEach(el => window.abScene(el, +el.dataset.s));
})();

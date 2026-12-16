/* abWeb – escenas animadas (SVG + CSS) para los 7 pasos. Uso: <div class="scene" data-s="0..6"></div> */
(() => {
  const B = '#2f7bff', B2 = '#5ea0ff', C = '#12224a', L = '#2a3c6b', S = '#c9d1dc', G = '#22c55e';
  const LG = (document.documentElement.lang || 'de').slice(0, 2);
  const W = ({de:['Wobei kann ich helfen?','Neues Bad, bitte!','Kalender','WhatsApp','Rechnungen','E-Mail','ANGEBOT','Telefon','Angebot','Rechnung','Testphase · 14 Tage','Der Autopilot läuft','Bericht','AKTIV'],
    en:['How can I help?','A new bathroom!','Calendar','WhatsApp','Invoices','Email','QUOTE','Phone','Quote','Invoice','Test phase · 14 days','The Autopilot is running','Report','LIVE'],
    es:['¿En qué te ayudo?','¡Un baño nuevo!','Calendario','WhatsApp','Facturas','Correo','PRESUPUESTO','Teléfono','Presupuesto','Factura','Prueba · 14 días','El piloto automático funciona','Informe','ACTIVO']})[LG] || [];
  const w = (i, f) => W[i] || f;
  const d = s => `style="--d:${s}s"`;
  const txt = (x, y, t, sz = 11, fill = S, w = 600, a = 'middle') => `<text x="${x}" y="${y}" font-family="Inter,sans-serif" font-size="${sz}" font-weight="${w}" fill="${fill}" text-anchor="${a}">${t}</text>`;
  const SC = [
    // 1 · Erstgespräch: móvil que suena + conversación
    () => `
      <g transform="translate(80 100)"><circle class="ring" r="30" fill="none" stroke="${B}" stroke-width="2"/><circle class="ring" ${d(.6)} r="30" fill="none" stroke="${B}" stroke-width="2"/></g>
      <g transform="translate(58 55)"><g class="shake">
        <rect width="44" height="90" rx="9" fill="${C}" stroke="${B2}" stroke-width="2"/><rect x="6" y="10" width="32" height="62" rx="4" fill="${B}" opacity=".3"/>
        <path d="M15 30c0 10 5 18 14 22l4-5-6-4-3 2c-3-2-5-5-6-8l2-3-4-6z" fill="#fff"/><circle cx="22" cy="81" r="3" fill="${B2}"/></g></g>
      <g transform="translate(135 34)"><g class="pop" ${d(.5)}><rect width="150" height="36" rx="12" fill="${C}" stroke="${L}"/>${txt(12, 23, w(0,'Wobei kann ich helfen?'), 11, S, 500, 'start')}</g></g>
      <g transform="translate(165 82)"><g class="pop" ${d(1.2)}><rect width="120" height="36" rx="12" fill="${B}"/>${txt(12, 23, w(1,'Neues Bad, bitte!'), 11, '#fff', 600, 'start')}</g></g>
      <g transform="translate(135 130)"><g class="pop" ${d(1.9)}><rect width="70" height="32" rx="12" fill="${C}" stroke="${L}"/>
        <circle class="blink" cx="22" cy="16" r="4" fill="${B2}"/><circle class="blink" ${d(.2)} cx="35" cy="16" r="4" fill="${B2}"/><circle class="blink" ${d(.4)} cx="48" cy="16" r="4" fill="${B2}"/></g></g>`,
    // 2 · Analyse: tus programas se conectan
    () => {
      const ic = [[60, 48, w(2,'Kalender'), '<rect x="-11" y="-9" width="22" height="20" rx="3" fill="none" stroke="#fff" stroke-width="2"/><path d="M-11 -3h22M-5 -13v6M5 -13v6" stroke="#fff" stroke-width="2"/>'],
                  [260, 48, 'WhatsApp', '<path d="M-10 11l2-6a11 11 0 1 1 4 4z" fill="none" stroke="#fff" stroke-width="2"/>'],
                  [60, 152, w(4,'Rechnungen'), '<path d="M-8 -11h11l5 5v17h-16z" fill="none" stroke="#fff" stroke-width="2"/><path d="M-4 0h8M-4 5h8" stroke="#fff" stroke-width="2"/>'],
                  [260, 152, w(5,'E-Mail'), '<rect x="-12" y="-8" width="24" height="17" rx="3" fill="none" stroke="#fff" stroke-width="2"/><path d="m-12 -6 12 8 12 -8" fill="none" stroke="#fff" stroke-width="2"/>']];
      return ic.map((c, i) => `<path class="draw" ${d(.4 + i * .3)} pathLength="1" d="M160 100 L${c[0]} ${c[1]}" stroke="${B2}" stroke-width="2"/>`).join('') +
        ic.map((c, i) => `<g transform="translate(${c[0]} ${c[1]})"><g class="pop" ${d(.2 + i * .3)}><rect x="-22" y="-22" width="44" height="44" rx="12" fill="${C}" stroke="${L}"/>${c[3]}</g></g>
          <g transform="translate(${c[0]} ${c[1] + (c[1] < 100 ? -30 : 38)})"><g class="fade" ${d(.6 + i * .3)}>${txt(0, 0, c[2], 10)}</g></g>`).join('') +
        `<g transform="translate(160 100)"><circle class="ring" r="26" fill="none" stroke="${B}" stroke-width="2"/><g class="pop"><circle r="26" fill="${B}"/>${txt(0, 6, 'ab', 18, '#fff', 700)}</g></g>`;
    },
    // 3 · Festes Angebot: documento que se escribe y se firma
    () => `
      <g transform="translate(100 18)"><g class="pop"><rect width="120" height="164" rx="8" fill="#eef3fb"/>
        ${txt(12, 22, w(6,'ANGEBOT'), 11, '#123a8f', 700, 'start')}
        ${[38, 52, 66, 80].map((y, i) => `<rect class="grow" ${d(.4 + i * .25)} x="12" y="${y}" width="${[96, 80, 88, 70][i]}" height="6" rx="3" fill="#b9c6dd"/>`).join('')}
        <rect class="grow" ${d(1.5)} x="12" y="98" width="96" height="10" rx="3" fill="${B}"/>
        <path class="draw" ${d(1.9)} pathLength="1" d="M14 140c8-12 14 6 20-4s8-10 12 2 10-6 16-2 8 6 14 0" fill="none" stroke="#123a8f" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="12" y="148" width="60" height="1.5" fill="#9aa6be"/></g></g>
      <g transform="translate(205 150)"><g class="pop" ${d(2.6)}><circle r="20" fill="${G}"/><path d="m-9 0 6 6 12-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g>`,
    // 4 · Einrichtung: los módulos encajan y se encienden
    () => {
      const m = [[w(7,'Telefon'), 'l'], ['WhatsApp', 't'], [w(8,'Angebot'), 'b'], [w(9,'Rechnung'), 'r']];
      return `<rect x="70" y="30" width="180" height="140" rx="16" fill="none" stroke="${L}" stroke-dasharray="6 6"/>` +
        m.map((x, i) => { const cx = 80 + (i % 2) * 84, cy = 40 + Math.floor(i / 2) * 64;
          return `<g transform="translate(${cx} ${cy})"><g class="slide from-${x[1]}" ${d(.2 + i * .35)}><rect width="76" height="56" rx="10" fill="${C}" stroke="${B2}"/>
            ${txt(38, 34, x[0], 11)}<circle class="led" ${d(.8 + i * .35)} cx="64" cy="12" r="5" fill="#33415f"/></g></g>`; }).join('');
    },
    // 5 · Testphase: comprobaciones y barra de progreso
    () => `
      <g transform="translate(60 22)"><g class="pop"><rect width="200" height="156" rx="12" fill="${C}" stroke="${L}"/>
        ${txt(16, 24, w(10,'Testphase · 14 Tage'), 11, B2, 700, 'start')}
        ${[44, 70, 96].map((y, i) => `<rect x="16" y="${y}" width="${[120, 104, 128][i]}" height="10" rx="5" fill="#26365f"/>
          <g transform="translate(176 ${y + 5})"><g class="pop" ${d(.6 + i * .5)}><circle r="10" fill="${G}"/><path d="m-5 0 3.5 3.5 6.5-7" fill="none" stroke="#fff" stroke-width="2.5"/></g></g>`).join('')}
        <rect x="16" y="128" width="168" height="10" rx="5" fill="#1c2a4d"/><rect class="grow" ${d(.4)} style="--dur:2.2s" x="16" y="128" width="168" height="10" rx="5" fill="${B}"/></g></g>`,
    // 6 · Start: interruptor a LIVE
    () => `
      <g transform="translate(160 100)">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<g transform="rotate(${a})"><rect class="burst" ${d(.9)} x="70" y="-2" width="22" height="4" rx="2" fill="${B2}"/></g>`).join('')}</g>
      <rect class="track" ${d(.6)} x="100" y="75" width="120" height="50" rx="25" fill="#1c2a4d" stroke="${L}"/>
      <g transform="translate(125 100)"><g class="knob" ${d(.6)}><circle r="19" fill="#fff"/></g></g>
      <g transform="translate(160 52)"><g class="pop" ${d(1)}>${txt(0, 0, w(13,'LIVE'), 20, G, 700)}</g></g>
      <g transform="translate(160 158)"><g class="fade" ${d(1.3)}>${txt(0, 0, w(11,'Der Autopilot läuft'), 11)}</g></g>`,
    // 7 · Betreuung: gráfico mensual + informe
    () => `
      <path d="M40 165H220M40 165V35" stroke="${L}" stroke-width="2"/>
      ${[50, 72, 64, 95, 88, 118].map((h, i) => `<rect class="growy" ${d(.2 + i * .15)} x="${52 + i * 27}" y="${165 - h}" width="18" height="${h}" rx="4" fill="${i === 5 ? B : '#2a4a8f'}"/>`).join('')}
      <path class="draw" ${d(1.2)} pathLength="1" d="M61 108 L88 88 L115 96 L142 66 L169 74 L196 42" fill="none" stroke="${B2}" stroke-width="2.5"/>
      <g transform="translate(232 40)"><g class="slide from-r" ${d(1.6)}><g class="float"><rect width="74" height="54" rx="8" fill="#eef3fb"/><path d="m0 4 37 24 37-24" fill="none" stroke="#9aa6be" stroke-width="2"/>${txt(37, 46, w(12,'Bericht'), 10, '#123a8f', 700)}</g></g></g>`
  ];

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: .35 }) : null;
  window.abScene = (el, i) => {
    if (!SC[i]) return;
    el.innerHTML = `<svg viewBox="0 0 320 200" role="img" aria-hidden="true">${SC[i]()}</svg>`;
    if (io) io.observe(el); else el.classList.add('play');
  };
  document.querySelectorAll('.scene[data-s]').forEach(el => window.abScene(el, +el.dataset.s));
})();

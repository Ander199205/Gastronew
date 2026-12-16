/* abWeb – «Unter der Haube»: un dibujo didáctico por paso (formulario, llamada, calendario, correo, aviso…) dentro de .hdetail.
   Se engancha a pipeline3d.js sin tocarlo: cuando cambia el detalle, mira la pestaña y el paso activos y pinta la escena. */
(() => {
  const sec = document.getElementById('haube');
  if (!sec) return;
  const detail = sec.querySelector('.hdetail'), tabs = sec.querySelector('.htabs'), list = sec.querySelector('.hlist');
  const B = '#2f7bff', B2 = '#5ea0ff', C = '#12224a', L = '#2a3c6b', S = '#c9d1dc', G = '#22c55e', P = '#eef3fb', N = '#123a8f', Y = '#f5b94a', R = '#ff6b6b';
  const LG = (document.documentElement.lang || 'de').slice(0, 2);
  const T = ({
    de: { name: 'Name', msg: 'Nachricht', send: 'Senden', nm: 'Maria Schulz', m1: 'Neues Bad, Angebot?', eu: 'Server in der EU', saved: 'gespeichert',
          doc: 'ANGEBOT', ai: 'KI', mail: 'Danke für Ihre Anfrage!', sec: 'in 3 Sek.', new: 'Neue Anfrage', done: 'Erledigt', rem: 'Erinnerung in 24 h',
          caller: 'Unbekannte Nummer', miss: 'Du bist auf der Baustelle', route: 'weitergeleitet', q1: 'Wie ist Ihr Name?', q2: 'Ihre Nummer?', urg: 'Notfall? Nein',
          cb: 'Rückruf', sum: 'Anruf zusammengefasst', callb: 'Zurückrufen', night: '22:40 Uhr', free: 'frei', busy: 'belegt', q3: 'Dienstag 10 Uhr?', a3: 'Ja, passt!',
          conf: 'Termin bestätigt', urgent: 'Notfall → sofort an dich', newt: 'Neuer Termin', tomorrow: 'Morgen 10:00', remt: 'Erinnerung', rev: 'Danke für Ihre Bewertung!',
          ask: 'Wie zufrieden waren Sie?', ok: 'Freigeben', edit: 'Ändern', d: ['Mo', 'Di', 'Mi'] },
    en: { name: 'Name', msg: 'Message', send: 'Send', nm: 'Maria Smith', m1: 'New bathroom, quote?', eu: 'Server in the EU', saved: 'saved',
          doc: 'QUOTE', ai: 'AI', mail: 'Thanks for your enquiry!', sec: 'in 3 sec.', new: 'New enquiry', done: 'Done', rem: 'Reminder in 24 h',
          caller: 'Unknown number', miss: 'You are on site', route: 'forwarded', q1: 'What is your name?', q2: 'Your number?', urg: 'Emergency? No',
          cb: 'Call back', sum: 'Call summarised', callb: 'Call back', night: '10:40 pm', free: 'free', busy: 'busy', q3: 'Tuesday 10 am?', a3: 'Yes, perfect!',
          conf: 'Appointment confirmed', urgent: 'Emergency → straight to you', newt: 'New appointment', tomorrow: 'Tomorrow 10:00', remt: 'Reminder', rev: 'Thanks for your review!',
          ask: 'How happy were you?', ok: 'Approve', edit: 'Edit', d: ['Mon', 'Tue', 'Wed'] },
    es: { name: 'Nombre', msg: 'Mensaje', send: 'Enviar', nm: 'María López', m1: 'Baño nuevo, ¿oferta?', eu: 'Servidor en la UE', saved: 'guardado',
          doc: 'OFERTA', ai: 'IA', mail: '¡Gracias por tu consulta!', sec: 'en 3 s', new: 'Consulta nueva', done: 'Hecho', rem: 'Recordatorio a las 24 h',
          caller: 'Número desconocido', miss: 'Estás en una obra', route: 'desviada', q1: '¿Cómo se llama?', q2: '¿Su número?', urg: '¿Urgencia? No',
          cb: 'Devolver', sum: 'Llamada resumida', callb: 'Devolver llamada', night: '22:40', free: 'libre', busy: 'ocupado', q3: '¿Martes a las 10?', a3: '¡Sí, perfecto!',
          conf: 'Cita confirmada', urgent: 'Urgencia → a ti al momento', newt: 'Cita nueva', tomorrow: 'Mañana 10:00', remt: 'Recordatorio', rev: '¡Gracias por tu reseña!',
          ask: '¿Qué tal te atendimos?', ok: 'Aprobar', edit: 'Cambiar', d: ['Lu', 'Ma', 'Mi'] },
  })[LG];
  const d = s => `style="--d:${s}s"`;
  const tx = (x, y, t, sz = 11, fill = S, w = 600, a = 'middle') => `<text x="${x}" y="${y}" font-family="Inter,sans-serif" font-size="${sz}" font-weight="${w}" fill="${fill}" text-anchor="${a}">${t}</text>`;
  const check = (x, y, r = 9, dl = 0) => `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><circle r="${r}" fill="${G}"/><path d="m-${r * .45} 0 ${r * .33} ${r * .33} ${r * .6}-${r * .66}" fill="none" stroke="#fff" stroke-width="${r * .26}" stroke-linecap="round"/></g></g>`;
  const bubble = (x, y, w, t, mine, dl) => `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><rect width="${w}" height="26" rx="10" fill="${mine ? B : C}" stroke="${mine ? B : L}"/>${tx(10, 17, t, 9.5, mine ? '#fff' : S, 600, 'start')}</g></g>`;
  const phone = (x, y, inner, ring) => `${ring ? `<g transform="translate(${x + 22} ${y + 45})"><circle class="ring" r="28" fill="none" stroke="${B}" stroke-width="2"/><circle class="ring" ${d(.6)} r="28" fill="none" stroke="${B}" stroke-width="2"/></g>` : ''}
    <g transform="translate(${x} ${y})"><g class="${ring ? 'shake' : 'pop'}"><rect width="44" height="90" rx="9" fill="${C}" stroke="${B2}" stroke-width="2"/><rect x="5" y="10" width="34" height="64" rx="4" fill="#0b1633"/>${inner}<circle cx="22" cy="81" r="3" fill="${B2}"/></g></g>`;
  const server = (x, y, dl = 0) => `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><rect width="70" height="74" rx="10" fill="${C}" stroke="${B2}"/>
    ${[12, 30, 48].map((yy, i) => `<rect x="10" y="${yy}" width="50" height="12" rx="3" fill="#1d3466"/><circle class="blink" ${d(i * .25)} cx="52" cy="${yy + 6}" r="2.5" fill="${G}"/>`).join('')}
    ${tx(35, 70, 'EU', 9, B2, 700)}</g></g>`;
  const cal = (x, y, mark, dl = 0, slots) => {
    const rows = slots || [[T.busy, 0], [mark, 1], [T.free, 2]];
    return `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><rect width="120" height="110" rx="10" fill="${P}"/><rect width="120" height="22" rx="10" fill="${B}"/><rect y="12" width="120" height="10" fill="${B}"/>
      ${T.d.map((dd, i) => tx(22 + i * 38, 15, dd, 9, '#fff', 700)).join('')}
      ${rows.map((r, i) => `<g class="${r[1] === 1 ? 'pop' : ''}" ${r[1] === 1 ? d(dl + .7) : ''}><rect x="8" y="${30 + i * 26}" width="104" height="20" rx="5" fill="${r[1] === 0 ? '#c9d1dc' : r[1] === 1 ? G : '#dbe6fb'}"/>${tx(60, 44 + i * 26, r[0], 9, r[1] === 1 ? '#fff' : N, 700)}</g>`).join('')}</g></g>`;
  };
  const doc = (x, y, title, dl = 0) => `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><rect width="96" height="118" rx="8" fill="${P}"/>${tx(10, 20, title, 10, N, 700, 'start')}
    ${[34, 48, 62, 76].map((yy, i) => `<rect class="grow" ${d(dl + .4 + i * .25)} x="10" y="${yy}" width="${[76, 60, 70, 50][i]}" height="6" rx="3" fill="#b9c6dd"/>`).join('')}
    <rect class="grow" ${d(dl + 1.5)} x="10" y="94" width="76" height="10" rx="3" fill="${B}"/></g></g>`;
  const ai = (x, y, dl = 0) => `<g transform="translate(${x} ${y})"><g class="pop" ${d(dl)}><rect x="-22" y="-22" width="44" height="44" rx="12" fill="#2a1d55" stroke="#a78bfa"/>
    <path d="M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3z" fill="#c4b5fd"/>${tx(0, 36, T.ai, 10, '#c4b5fd', 700)}</g></g>`;
  const mail = (x, y, line, dl = 0) => `<g transform="translate(${x} ${y})"><g class="slide from-l" ${d(dl)}><rect width="150" height="70" rx="10" fill="${P}"/><path d="m0 6 75 34 75-34" fill="none" stroke="#9aa6be" stroke-width="2"/>${tx(75, 60, line, 9.5, N, 700)}</g></g>`;
  const notify = (x, y, title, body, btn, dl = 0, btn2) => `<g transform="translate(${x} ${y})"><g class="slide from-r" ${d(dl)}><rect width="170" height="${btn ? 82 : 56}" rx="12" fill="${C}" stroke="${B2}"/>
    <circle cx="18" cy="20" r="8" fill="${B}"/><path d="M14 20h8M18 16v8" stroke="#fff" stroke-width="0"/>${tx(32, 24, title, 10, '#fff', 700, 'start')}${tx(14, 44, body, 9, S, 500, 'start')}
    ${btn ? `<rect x="14" y="54" width="70" height="20" rx="10" fill="${G}"/>${tx(49, 68, btn, 9, '#fff', 700)}` : ''}${btn2 ? `<rect x="90" y="54" width="66" height="20" rx="10" fill="none" stroke="${L}"/>${tx(123, 68, btn2, 9, S, 600)}` : ''}</g></g>`;
  const arrow = (x1, y1, x2, y2, dl) => `<path class="draw" ${d(dl)} pathLength="1" d="M${x1} ${y1} L${x2} ${y2}" stroke="${B2}" stroke-width="2.5" stroke-dasharray="1" marker-end="url(#hsa)"/>`;
  const stars = (x, y, dl) => [0, 1, 2, 3, 4].map(i => `<g transform="translate(${x + i * 20} ${y})"><g class="pop" ${d(dl + i * .15)}><path d="m0-9 2.7 5.6 6.2.7-4.6 4.2 1.3 6.1L0 4.5-5.6 7.6l1.3-6.1-4.6-4.2 6.2-.7z" fill="${Y}"/></g></g>`).join('');

  // [módulo][paso] → escena
  const SC = [
    [ // Anfragen-Autopilot
      () => `<g transform="translate(70 12)"><g class="pop"><rect width="180" height="126" rx="10" fill="${P}"/>
          ${tx(12, 22, T.name, 9, '#5f6b85', 600, 'start')}<rect x="12" y="27" width="156" height="18" rx="4" fill="#fff" stroke="#c9d1dc"/><g class="fade" ${d(.5)}>${tx(18, 40, T.nm, 9.5, N, 600, 'start')}</g>
          ${tx(12, 60, T.msg, 9, '#5f6b85', 600, 'start')}<rect x="12" y="65" width="156" height="26" rx="4" fill="#fff" stroke="#c9d1dc"/><g class="fade" ${d(1)}>${tx(18, 82, T.m1, 9.5, N, 600, 'start')}</g>
          <g class="pop" ${d(1.5)}><rect x="98" y="98" width="70" height="20" rx="10" fill="${B}"/>${tx(133, 112, T.send, 9.5, '#fff', 700)}</g></g></g>`,
      () => `<g transform="translate(28 52)"><g class="slide from-l" ${d(.1)}><rect width="70" height="40" rx="8" fill="${P}"/>${tx(35, 25, '✉', 16, N, 700)}</g></g>${arrow(104, 72, 140, 72, .6)}${server(150, 34, .2)}
        <g transform="translate(232 50)"><g class="fade" ${d(1)}><rect width="76" height="44" rx="8" fill="#10331f" stroke="${G}"/>${tx(38, 19, T.saved, 9, '#bff5d0', 700)}${tx(38, 34, 'EU', 9, '#bff5d0', 600)}</g></g>${tx(185, 132, T.eu, 9, S, 500)}`,
      () => `${ai(80, 72, .1)}${arrow(110, 72, 150, 72, .5)}${doc(160, 14, T.doc, .7)}`,
      () => `${mail(40, 40, T.mail, .2)}${check(200, 44, 12, 1)}<g transform="translate(238 80)"><g class="fade" ${d(1.2)}>${tx(0, 0, T.sec, 12, G, 700)}</g></g>`,
      () => `${phone(36, 28, `<g class="fade" ${d(.5)}><rect x="8" y="22" width="28" height="18" rx="3" fill="${B}"/></g>`, false)}${notify(110, 34, T.new, T.nm + ' · ' + T.m1, T.done, .4)}<g transform="translate(110 132)"><g class="fade" ${d(1.2)}>${tx(0, 0, '⏰ ' + T.rem, 9.5, Y, 600, 'start')}</g></g>`,
    ],
    [ // Telefon-Assistent
      () => `${phone(60, 28, `${tx(22, 36, '📞', 14, '#fff', 400)}`, true)}<g transform="translate(130 40)"><g class="pop" ${d(.4)}><rect width="160" height="30" rx="10" fill="${C}" stroke="${L}"/>${tx(12, 19, T.caller, 9.5, S, 600, 'start')}</g></g>
        <g transform="translate(130 82)"><g class="pop" ${d(1)}><rect width="160" height="30" rx="10" fill="#2a1414" stroke="${R}"/>${tx(12, 19, '🦺 ' + T.miss, 9.5, '#ffd0d0', 600, 'start')}</g></g>`,
      () => `${phone(24, 28, '', false)}${arrow(76, 72, 124, 72, .4)}${server(130, 34, .2)}${arrow(206, 72, 244, 72, .9)}${ai(268, 72, 1.1)}<g transform="translate(165 130)"><g class="fade" ${d(1.3)}>${tx(0, 0, T.route + ' · 24/7', 9.5, B2, 600)}</g></g>`,
      () => `${ai(40, 70, 0)}${bubble(76, 14, 150, T.q1, false, .3)}${bubble(150, 46, 150, T.nm, true, .9)}${bubble(76, 78, 150, T.q2, false, 1.4)}${bubble(150, 110, 130, '✓ ' + T.urg, true, 1.9)}`,
      () => `${server(30, 36, 0)}${arrow(108, 72, 150, 72, .4)}${cal(160, 18, '📞 ' + T.cb + ' 14:00', .5)}`,
      () => `${phone(36, 28, '', false)}${notify(110, 34, T.sum, T.nm + ' · ' + T.m1, T.callb, .4)}`,
    ],
    [ // KI 24/7
      () => `${phone(60, 28, `${tx(22, 36, '🌙', 14, '#fff', 400)}`, true)}<g transform="translate(130 50)"><g class="pop" ${d(.4)}><rect width="150" height="44" rx="12" fill="${C}" stroke="${L}"/>${tx(75, 20, T.night, 12, '#fff', 700)}${tx(75, 36, T.caller, 9, S, 500)}</g></g>`,
      () => `${server(24, 36, 0)}${arrow(102, 72, 140, 72, .4)}${cal(150, 18, T.free + ' ✓', .5, [[T.busy, 0], [T.free, 2], [T.free + ' ✓', 1]])}`,
      () => `${ai(40, 70, 0)}${bubble(76, 22, 150, T.q3, false, .4)}${bubble(150, 60, 120, T.a3, true, 1)}<g transform="translate(76 100)"><g class="pop" ${d(1.6)}><rect width="160" height="30" rx="10" fill="#10331f" stroke="${G}"/>${tx(12, 19, '📅 ' + T.conf, 9.5, '#bff5d0', 700, 'start')}</g></g>`,
      () => `${mail(20, 20, T.conf, .2)}${check(180, 26, 11, .9)}<g transform="translate(176 92)"><g class="slide from-r" ${d(1.2)}><rect width="130" height="34" rx="10" fill="#2a1414" stroke="${R}"/>${tx(10, 21, '🚨 ' + T.urgent, 8.5, '#ffd0d0', 700, 'start')}</g></g>`,
      () => `${cal(24, 18, '✓ ' + T.newt, .1)}${notify(150, 40, T.newt, T.q3.replace('?', '') + ' · ' + T.nm, '', .6)}`,
    ],
    [ // Termine & Bewertungen
      () => `${cal(100, 18, T.newt + ' · ' + T.nm.split(' ')[0], .1)}`,
      () => `<g transform="translate(70 70)"><g class="shake"><path d="M-16 10h32l-4-6V-6a12 12 0 0 0-24 0V4z" fill="${Y}"/><circle cy="15" r="4" fill="${Y}"/></g></g>${notify(110, 40, T.remt, T.tomorrow + ' · ' + T.nm, '', .5)}`,
      () => `<g transform="translate(20 20)"><g class="pop"><rect width="130" height="70" rx="10" fill="${P}"/>${stars(0, 0, 0).replace(/translate\((\d+) 0\)/g, (m, x) => `translate(${+x + 18} 22)`)}${tx(14, 52, '„Top Arbeit!“', 10, N, 600, 'start')}</g></g>${ai(186, 56, .6)}${bubble(150, 104, 160, T.rev, true, 1.2)}`,
      () => `${phone(40, 28, '', false)}<g transform="translate(110 30)"><g class="slide from-r" ${d(.3)}><rect width="190" height="90" rx="12" fill="${P}"/>${tx(14, 26, T.ask, 11, N, 700, 'start')}<g transform="translate(16 52)">${stars(0, 0, .8)}</g></g></g>`,
      () => `${notify(60, 30, T.rev, '„Top Arbeit!“ ★★★★★', T.ok, .2, T.edit)}${check(250, 120, 12, 1.2)}`,
    ],
  ];

  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: .3 }) : null;
  let last = '';
  function paint() {
    const tb = tabs.querySelector('.on'), li = list.querySelector('li.on');
    const m = tb ? +tb.dataset.m : 0, n = li ? +li.dataset.n : 0;
    const f = SC[m] && SC[m][n];
    if (!f || detail.querySelector('.hsc')) return;
    const el = document.createElement('div'); el.className = 'scene hsc';
    el.innerHTML = `<svg viewBox="0 0 320 150" role="img" aria-hidden="true"><defs><marker id="hsa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 10 5 0 10z" fill="${B2}"/></marker></defs>${f()}</svg>`;
    detail.prepend(el);
    if (io) io.observe(el); else el.classList.add('play');
    last = m + ':' + n;
  }
  new MutationObserver(() => paint()).observe(detail, { childList: true });
  paint();
})();

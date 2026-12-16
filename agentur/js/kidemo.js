/* Demo simulada de los asistentes (KI 24/7 y Büro-Autopilot). Sin servidor: reproduce un guion.
   Marcado: <div class="kd" data-kd='{"labels":{...},"sc":[{"t":"Título","s":[["c","texto"],["a","texto"],["e","evento"]]}]}'> */
(function () {
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  document.querySelectorAll('.kd[data-kd]').forEach(function (root) {
    var D; try { D = JSON.parse(root.getAttribute('data-kd')); } catch (e) { return; }
    var L = D.labels, cur = 0, i = 0, timer = null, playing = false, quiet = false;
    var tabs = el('div', 'kd-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', L.tabs);
    var box = el('div', 'kd-box');
    var chat = el('div', 'kd-chat'); chat.setAttribute('aria-live', 'polite');
    var side = el('div', 'kd-side'); side.setAttribute('aria-live', 'polite');
    /* 07/12 accesibilidad: zonas con scroll accesibles con teclado */
    [[chat, L.chat], [side, L.side]].forEach(function (x) { x[0].tabIndex = 0; x[0].setAttribute('role', 'region'); x[0].setAttribute('aria-label', x[1]); });
    var chatH = el('p', 'kd-h', L.chat), sideH = el('p', 'kd-h', L.side);
    var cw = el('div', 'kd-col'); cw.appendChild(chatH); cw.appendChild(chat);
    var sw = el('div', 'kd-col kd-col2'); sw.appendChild(sideH); sw.appendChild(side);
    box.appendChild(cw); box.appendChild(sw);
    var ctr = el('div', 'kd-ctr');
    var bPlay = el('button', 'btn pri kd-play', L.play); bPlay.type = 'button';
    var bNext = el('button', 'btn sec kd-next', L.next); bNext.type = 'button';
    var bReset = el('button', 'btn sec kd-reset', L.reset); bReset.type = 'button';
    ctr.appendChild(bPlay); ctr.appendChild(bNext); ctr.appendChild(bReset);
    root.appendChild(tabs); root.appendChild(box); root.appendChild(ctr);
    var tbs = D.sc.map(function (s, k) {
      var b = el('button', 'kd-tab', s.t); b.type = 'button'; b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { pick(k); play(); });
      tabs.appendChild(b); return b;
    });
    function empty() {
      chat.innerHTML = ''; side.innerHTML = '';
      chat.appendChild(el('p', 'kd-empty', L.empty)); side.appendChild(el('p', 'kd-empty', L.emptySide));
    }
    function stop() { playing = false; clearTimeout(timer); bPlay.textContent = L.play; }
    function pick(k) {
      stop(); cur = k; i = 0; empty();
      tbs.forEach(function (b, n) { b.setAttribute('aria-selected', n === k ? 'true' : 'false'); });
      bNext.disabled = false;
    }
    function step() {
      var S = D.sc[cur].s; if (i >= S.length) { stop(); bNext.disabled = true; return false; }
      if (i === 0) { chat.innerHTML = ''; side.innerHTML = ''; }
      var st = S[i++], who = st[0], txt = st[1];
      if (who === 'e') {
        var c = el('div', 'kd-ev' + (RM || quiet ? '' : ' kd-in')); c.appendChild(el('span', 'kd-ok', '✓')); c.appendChild(el('span', '', txt)); side.appendChild(c);
      } else {
        var m = el('div', 'kd-msg kd-' + who + (RM || quiet ? '' : ' kd-in'));
        m.appendChild(el('span', 'kd-who', who === 'c' ? L.caller : L.ai)); m.appendChild(el('span', '', txt)); chat.appendChild(m);
        chat.scrollTop = chat.scrollHeight;
      }
      if (i >= S.length) { bNext.disabled = true; stop(); }
      return true;
    }
    function loop() { if (!playing) return; if (step()) timer = setTimeout(loop, RM ? 900 : 1700); }
    function play() { if (i >= D.sc[cur].s.length) pick(cur); playing = true; bPlay.textContent = L.pause; loop(); }
    bPlay.addEventListener('click', function () { if (playing) { stop(); return; } play(); });
    bNext.addEventListener('click', function () { stop(); if (i >= D.sc[cur].s.length) pick(cur); step(); });
    bReset.addEventListener('click', function () { pick(cur); });
    pick(0);
    /* 03/12 Ander: que no salga vacío. Se ve el primer ejemplo ya escrito y se reproduce solo al llegar a él. */
    quiet = true; while (step()) {} quiet = false; bNext.disabled = false;
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); pick(cur); play(); } }, { threshold: 0.35 });
      io.observe(box);
    }
  });
})();

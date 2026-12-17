/* abWeb – «So läuft's ab»: la cámara viaja por un camino de luz con 7 estaciones (Three.js + ScrollTrigger) */
(() => {
  const sec = document.getElementById('journey');
  if (!sec) return;
  const steps = JSON.parse(sec.dataset.steps || '[]'), you = sec.dataset.you || '';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 900px)').matches;
  const canvas = sec.querySelector('canvas'), box = sec.querySelector('.jtext'), dots = sec.querySelector('.jdots');
  // Versión ligera (móvil, sin WebGL o movimiento reducido): lista vertical animada
  if (!wide || reduce || !window.THREE || !window.gsap || !canvas) {
    sec.classList.add('flat');
    if (window.gsap && !reduce) gsap.utils.toArray('#journey .jlist li').forEach(li => gsap.from(li, { opacity: 0, x: -30, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: li, start: 'top 88%' } }));
    return;
  }
  const T = THREE;
  let R; try { R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { sec.classList.add('flat'); return; }
  sec.classList.add('live');
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .1, 200);
  S.fog = new T.FogExp2(0x070e22, .035);

  // Camino
  const pts = steps.map((_, i) => new T.Vector3(Math.sin(i * 1.3) * 3.2, Math.cos(i * .9) * 1.2, -i * 9));
  pts.unshift(new T.Vector3(0, .5, 8)); pts.push(new T.Vector3(pts[pts.length - 1].x, 0, pts[pts.length - 1].z - 10));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5);
  S.add(new T.Mesh(new T.TubeGeometry(curve, 400, .05, 8, false), new T.MeshBasicMaterial({ color: 0x5ea0ff, transparent: true, opacity: .9 })));
  S.add(new T.Mesh(new T.TubeGeometry(curve, 400, .22, 8, false), new T.MeshBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: .12, blending: T.AdditiveBlending, depthWrite: false })));

  // Partículas que fluyen por el camino
  const FN = 220, fp = new Float32Array(FN * 3), fo = [...Array(FN)].map(() => Math.random());
  const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(220,235,255,1)'); gr.addColorStop(.4, 'rgba(94,160,255,.7)'); gr.addColorStop(1, 'rgba(47,123,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  S.add(new T.Points(fg, new T.PointsMaterial({ size: .35, map: dot, transparent: true, depthWrite: false, blending: T.AdditiveBlending })));
  // Estrellas
  const sp = new Float32Array(900 * 3); for (let i = 0; i < sp.length; i += 3) { sp[i] = (Math.random() - .5) * 60; sp[i + 1] = (Math.random() - .5) * 30; sp[i + 2] = 10 - Math.random() * 90; }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
  S.add(new T.Points(sg, new T.PointsMaterial({ size: .08, color: 0x8fb8ff, transparent: true, opacity: .8 })));

  // Estaciones: anillo + número + título
  function tex(n, title) { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '700 220px "Inter Tight", Inter, sans-serif'; g.fillText(n, 256, 300);
    g.fillStyle = '#9cc8ff'; g.font = '600 44px Inter, sans-serif'; g.fillText(title, 256, 400, 480); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
  const stations = steps.map((s, i) => {
    const p = curve.getPointAt((i + 1) / (steps.length + 1)), g = new T.Group(); g.position.copy(p); g.position.x += (i % 2 ? 2.6 : -2.6); g.position.y += .8; g.scale.setScalar(.8);
    const ring = new T.Mesh(new T.TorusGeometry(1.6, .06, 16, 100), new T.MeshBasicMaterial({ color: 0x5ea0ff, transparent: true, opacity: .5 }));
    const ring2 = new T.Mesh(new T.TorusGeometry(1.9, .015, 8, 100), new T.MeshBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: .3 }));
    const disc = new T.Mesh(new T.CircleGeometry(1.55, 64), new T.MeshBasicMaterial({ color: 0x0d1d44, transparent: true, opacity: .55 }));
    const lbl = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), new T.MeshBasicMaterial({ map: tex(String(i + 1), s[0]), transparent: true, depthWrite: false }));
    lbl.position.z = .02; g.add(disc, ring, ring2, lbl); S.add(g); return { g, ring, ring2, disc, u: (i + 1) / (steps.length + 1) };
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => stations.forEach((st, i) => { const m = st.g.children[3].material; m.map.dispose(); m.map = tex(String(i + 1), steps[i][0]); m.needsUpdate = true; }));

  // Texto lateral y puntos de avance
  dots.innerHTML = steps.map((_, i) => `<i data-i="${i}"></i>`).join('');
  let cur = -1;
  function show(i) { if (i === cur) return; cur = i; const s = steps[i];
    box.innerHTML = `<div class="scene"></div><span class="jn">${String(i + 1).padStart(2, '0')} / ${String(steps.length).padStart(2, '0')}</span><h3>${s[0]}</h3><p>${s[1]}</p><p class="jy"><b>${you}</b> ${s[2]}</p>`;
    if (window.abScene) abScene(box.querySelector('.scene'), i);
    gsap.fromTo(box.children, { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: .06, duration: .5, ease: 'power3.out' });
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i)); }
  show(0);

  let prog = 0, smooth = 0;
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: () => '+=' + innerHeight * 4, pin: true, scrub: true, anticipatePin: 1,
    onUpdate: s => { prog = s.progress; show(Math.min(steps.length - 1, Math.floor(prog * steps.length))); } });

  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(canvas); size();
  let vis = false; new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) loop(); }).observe(canvas);
  const clock = new T.Clock(), look = new T.Vector3(); let raf = 0;
  function loop() { cancelAnimationFrame(raf); if (!vis) return; const t = clock.getElapsedTime();
    smooth += (prog - smooth) * .08;
    const u = Math.max(0, stations[0].u - .14 + smooth * (stations[stations.length - 1].u - stations[0].u));
    cam.position.copy(curve.getPointAt(Math.min(.98, u))); cam.position.y += 1.1;
    look.copy(curve.getPointAt(Math.min(1, u + .06))); cam.lookAt(look);
    stations.forEach(st => { const d = Math.abs(st.u - (u + .06)), a = Math.max(0, 1 - d * 12);
      st.ring.material.opacity = .35 + a * .65; st.ring.material.color.setHex(a > .5 ? 0x9cc8ff : 0x5ea0ff);
      st.g.scale.setScalar(.72 + a * .2); st.ring2.rotation.z = t * .5; st.g.lookAt(cam.position); });
    for (let k = 0; k < FN; k++) { fo[k] = (fo[k] + .0012) % 1; const p = curve.getPointAt(fo[k]); fp[k * 3] = p.x + Math.sin(k) * .15; fp[k * 3 + 1] = p.y + Math.cos(k) * .15; fp[k * 3 + 2] = p.z; }
    fg.attributes.position.needsUpdate = true;
    R.render(S, cam); raf = requestAnimationFrame(loop); }
})();

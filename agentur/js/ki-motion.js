/* abWeb – KI-Assistenten: movimiento 3D en las dos primeras secciones (Three.js r149).
   1) Tarjetas de asistentes (.kilist .kib): objeto 3D animado por tarjeta, inclinación 3D con el ratón,
      entrada con giro y pasos «So läuft es ab» que se encienden uno tras otro.
   2) «Was das System heute schon erledigt» (#funktionen): núcleo 3D con módulos en órbita y datos que entran,
      tarjetas que entran en 3D y checks que se dibujan. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const T = window.THREE;
  const kib = [...document.querySelectorAll('.kilist .kib')];
  const fsec = document.getElementById('funktionen');
  if (!kib.length && !fsec) return;
  document.documentElement.classList.add('kim');

  /* ---------- utilidades ---------- */
  const seen = (els, cb, opt) => {
    const io = new IntersectionObserver(es => es.forEach(e => cb(e.target, e.isIntersecting)), opt || { threshold: .2 });
    els.forEach(el => io.observe(el));
  };
  const tilt = el => {
    if (!fine || reduce) return;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); el.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
      el.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  };

  /* Escena 3D genérica en un canvas: build(S, cam) devuelve update(t, dt) */
  const stage = (canvas, build, camZ) => {
    if (!T) return;
    let R;
    try { R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return; }
    R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding;
    const S = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 100); cam.position.set(0, 0, camZ || 8);
    S.add(new T.HemisphereLight(0xcfe0ff, 0x0a1430, 1.1));
    const key = new T.DirectionalLight(0xffffff, 1.4); key.position.set(3, 5, 6); S.add(key);
    const rim = new T.PointLight(0x2f7bff, 2.2, 20); rim.position.set(-4, -1, 3); S.add(rim);
    const upd = build(S, cam);
    let w = 0, h = 0, on = false, last = 0, t0 = performance.now(), mx = 0, my = 0;
    const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    new ResizeObserver(size).observe(canvas); size();
    const host = canvas.closest('article,section') || canvas;
    if (fine) host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
    const loop = now => {
      if (!on) return;
      const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      cam.position.x += (mx * 1.2 - cam.position.x) * .05; cam.position.y += (-my * .8 - cam.position.y) * .05; cam.lookAt(0, 0, 0);
      upd(reduce ? 1.2 : t, dt); R.render(S, cam);
      if (!reduce) requestAnimationFrame(loop);
    };
    seen([canvas], (_, v) => { const was = on; on = v; if (v && !was) { last = performance.now(); requestAnimationFrame(loop); } }, { threshold: 0 });
  };

  const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .35, metalness: .25 }, o || {}));
  const glow = c => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
  const rbox = (w, h, d, r, mat) => { // caja con esquinas redondeadas (extrusión)
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 8 });
    g.translate(0, 0, -d / 2); return new T.Mesh(g, mat);
  };
  const star = (r, mat) => {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
    const g = new T.ExtrudeGeometry(s, { depth: .08, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 });
    g.center(); return new T.Mesh(g, mat);
  };
  const checkMesh = () => {
    const g = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(.42, 32, 16), M(0x22c55e, { emissive: 0x0d5a2a, emissiveIntensity: .6 }));
    const c = new T.CatmullRomCurve3([new T.Vector3(-.2, 0, .42), new T.Vector3(-.05, -.15, .42), new T.Vector3(.22, .18, .42)], false, 'catmullrom', 0);
    g.add(ball, new T.Mesh(new T.TubeGeometry(c, 12, .05, 8), M(0xffffff, { emissive: 0xffffff, emissiveIntensity: .5 }))); return g;
  };
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
  const back = x => { x = Math.max(0, Math.min(1, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const sparks = (S, n, col) => { // partículas
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) p[i] = (Math.random() - .5) * 8;
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    const pts = new T.Points(g, new T.PointsMaterial({ color: col || 0x5ea0ff, size: .05, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false }));
    S.add(pts); return pts;
  };

  /* ---------- 1) Tres escenas para las tarjetas ---------- */
  const SC = [
    // Anfragen: un sobre vuela a la bandeja, entra y aparece el check
    (S) => {
      const tray = new T.Group(); S.add(tray);
      const base = rbox(2.6, .5, 1.4, .12, M(0x16244a, { metalness: .5 })); base.rotation.x = -Math.PI / 2.3; base.position.y = -1.1; tray.add(base);
      const slot = new T.Mesh(new T.PlaneGeometry(2, .08), glow(0x2f7bff)); slot.position.set(0, -.85, .2); slot.rotation.x = -Math.PI / 2.3; tray.add(slot);
      const env = new T.Group(); S.add(env);
      env.add(rbox(1.6, 1.05, .06, .06, M(0xf3f6fc, { roughness: .5, metalness: 0 })));
      const fs = new T.Shape(); fs.moveTo(-.8, .52); fs.lineTo(.8, .52); fs.lineTo(0, -.08); fs.lineTo(-.8, .52);
      const flap = new T.Mesh(new T.ShapeGeometry(fs), M(0xdbe4f5, { side: T.DoubleSide, roughness: .5, metalness: 0 })); flap.position.z = .07; env.add(flap);
      const dot = new T.Mesh(new T.CircleGeometry(.12, 24), M(0x2f7bff, { emissive: 0x2f7bff, emissiveIntensity: .6 })); dot.position.set(.55, -.3, .08); env.add(dot);
      const ok = checkMesh(); ok.position.set(1.3, .5, .4); S.add(ok);
      const sp = sparks(S, 120);
      return t => {
        const k = (t % 4) / 4; // ciclo de 4 s
        const fly = ease(k / .45), drop = ease((k - .45) / .2);
        env.position.set(-3.4 + 3.4 * fly, 1.6 - 1.4 * fly - 1.0 * drop, 0);
        env.rotation.set(-.25 * fly - 1.0 * drop, .6 * (1 - fly) + Math.sin(t * 2) * .05, .25 * (1 - fly));
        env.scale.setScalar(1 - .45 * drop);
        env.visible = k < .68;
        slot.material.opacity = .35 + .6 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (k - .55) / .25))));
        const s = back((k - .62) / .18) * (k < .97 ? 1 : 0); ok.scale.setScalar(Math.max(.001, s)); ok.rotation.y = (1 - ease((k - .62) / .3)) * 3;
        tray.rotation.y = Math.sin(t * .6) * .15; sp.rotation.y = t * .05;
      };
    },
    // Telefon: el móvil vibra con ondas, la KI contesta con burbujas y llega el resumen
    (S) => {
      const ph = new T.Group(); S.add(ph);
      ph.add(rbox(1.05, 2.05, .14, .16, M(0x0f1a33, { metalness: .7, roughness: .25 })));
      const scr = new T.Mesh(new T.PlaneGeometry(.88, 1.78), new T.MeshBasicMaterial({ color: 0x1b3f9a })); scr.position.z = .12; ph.add(scr);
      const ic = new T.Mesh(new T.CircleGeometry(.2, 32), new T.MeshBasicMaterial({ color: 0x22c55e })); ic.position.set(0, -.55, .13); ph.add(ic);
      const rings = [0, 1, 2].map(() => { const r = new T.Mesh(new T.TorusGeometry(1, .025, 8, 64), glow(0x5ea0ff)); S.add(r); return r; });
      const bub = [0, 1, 2].map((i) => {
        const b = rbox(1.25 - i * .2, .42, .1, .18, M(i === 1 ? 0x2f7bff : 0xe9eefa, { emissive: i === 1 ? 0x0b2c8f : 0, emissiveIntensity: .4, metalness: .1 }));
        b.position.set(1.75, .9 - i * .62, 0); S.add(b); return b;
      });
      const sp = sparks(S, 90);
      return t => {
        const k = (t % 4.5) / 4.5, ring = k < .4;
        ph.rotation.z = ring ? Math.sin(t * 40) * .07 : 0; ph.rotation.y = -.35 + Math.sin(t * .7) * .12; ph.position.x = -.9;
        ic.material.color.setHex(ring ? 0x22c55e : 0x5ea0ff);
        rings.forEach((r, i) => { const p = ((t * .9 + i / 3) % 1); r.position.set(-.9, 0, -.1); r.scale.setScalar(.6 + p * 1.4); r.material.opacity = ring ? (1 - p) * .8 : 0; });
        bub.forEach((b, i) => { const s = back((k - .38 - i * .12) / .14) * (k < .95 ? 1 : 0); b.scale.setScalar(Math.max(.001, s)); b.rotation.y = -.3 + Math.sin(t + i) * .08; });
        sp.rotation.y = -t * .04;
      };
    },
    // Termine & Bewertungen: calendario con un día que se ilumina y cinco estrellas que llegan en órbita
    (S) => {
      const cal = new T.Group(); S.add(cal);
      cal.add(rbox(2.2, 2.1, .16, .14, M(0xeef2fa, { roughness: .55, metalness: 0 })));
      const top = rbox(2.2, .46, .2, .12, M(0x2f7bff, { emissive: 0x0b2c8f, emissiveIntensity: .5 })); top.position.y = .82; cal.add(top);
      const days = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const d = rbox(.36, .3, .08, .05, M(0xc9d5ec, { roughness: .6, metalness: 0 })); d.position.set(-.69 + c * .46, .25 - r * .42, .1); cal.add(d); days.push(d);
      }
      const hot = days[6];
      const stars = [0, 1, 2, 3, 4].map(() => { const s = star(.22, M(0xffc53d, { emissive: 0x7a4a00, emissiveIntensity: .7, metalness: .4 })); S.add(s); return s; });
      const sp = sparks(S, 90, 0xffd38a);
      return t => {
        const k = (t % 5) / 5;
        cal.rotation.y = -.45 + Math.sin(t * .6) * .15; cal.rotation.x = -.12; cal.position.set(-.5, .3, 0);
        const lift = Math.sin(Math.PI * Math.min(1, Math.max(0, k / .45)));
        hot.position.z = .1 + lift * .35; hot.material.color.setHex(k > .08 && k < .5 ? 0x2f7bff : 0xc9d5ec);
        hot.material.emissive.setHex(k > .08 && k < .5 ? 0x1d4fd6 : 0); hot.material.emissiveIntensity = .7;
        stars.forEach((s, i) => {
          const p = ease((k - .45 - i * .06) / .25), a = (1 - p) * 4 + i * .55 - 1.1;
          s.position.set(-.5 + Math.cos(a) * (1.6 - .2 * p) + 1.9 * p, -1.35 + Math.sin(a) * .6 * (1 - p) + p * .05, .8);
          s.position.x = (1 - p) * (-.5 + Math.cos(a) * 1.8) + p * (-.95 + i * .48);
          s.rotation.y = t * 2 + i; s.scale.setScalar(k > .45 && k < .97 ? Math.max(.001, p) : .001);
        });
        sp.rotation.y = t * .04;
      };
    }
  ];

  kib.forEach((card, i) => {
    tilt(card);
    // pasos encendidos en secuencia
    const lis = [...card.querySelectorAll('.kis li')];
    let n = -1, timer = 0;
    const tick = () => { lis.forEach((li, j) => li.classList.toggle('now', j === n)); lis.forEach((li, j) => li.classList.toggle('done', j < n)); n = (n + 1) % (lis.length + 1); };
    seen([card], (el, v) => {
      if (v) { el.classList.add('in'); if (!reduce && !timer && lis.length) { n = 0; tick(); timer = setInterval(tick, 1300); } }
      else if (timer) { clearInterval(timer); timer = 0; }
    });
    // objeto 3D
    if (T && SC[i % SC.length]) {
      const box = document.createElement('div'); box.className = 'kim3d'; box.setAttribute('aria-hidden', 'true');
      const cv = document.createElement('canvas'); box.appendChild(cv);
      (card.querySelector('.kit') || card).appendChild(box);
      stage(cv, SC[i % SC.length], 5.9);
    }
  });

  /* ---------- 2) #funktionen: núcleo 3D ---------- */
  if (fsec) {
    const panel = fsec.querySelector('.panel') || fsec, head = fsec.querySelector('.head');
    if (T && head) {
      const box = document.createElement('div'); box.className = 'kimcore'; box.setAttribute('aria-hidden', 'true');
      const cv = document.createElement('canvas'); box.appendChild(cv); panel.insertBefore(box, panel.firstChild);
      stage(cv, S => {
        const core = new T.Group(); S.add(core);
        core.add(new T.Mesh(new T.IcosahedronGeometry(1.15, 1), new T.MeshBasicMaterial({ color: 0x5ea0ff, wireframe: true, transparent: true, opacity: .55 })));
        const heart = new T.Mesh(new T.IcosahedronGeometry(.72, 3), M(0x2f7bff, { emissive: 0x1d4fd6, emissiveIntensity: .9, metalness: .6, roughness: .2 })); core.add(heart);
        const halo = new T.Mesh(new T.SphereGeometry(1.0, 32, 16), glow(0x2f7bff)); halo.material.opacity = .12; core.add(halo);
        const cols = [0x5ea0ff, 0x22c55e, 0xffc53d, 0xb48cff], mods = [], lines = [];
        cols.forEach((c, i) => {
          const m = rbox(.62, .62, .62, .1, M(c, { emissive: c, emissiveIntensity: .25, metalness: .4 })); S.add(m); mods.push(m);
          const g = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
          const l = new T.Line(g, new T.LineBasicMaterial({ color: c, transparent: true, opacity: .45 })); S.add(l); lines.push(l);
        });
        const orb = new T.Mesh(new T.TorusGeometry(2.6, .012, 6, 120), glow(0x2f7bff)); orb.material.opacity = .35; orb.rotation.x = Math.PI / 2.4; S.add(orb);
        const pk = cols.map(c => { const p = new T.Mesh(new T.SphereGeometry(.08, 12, 8), glow(c)); S.add(p); return p; });
        const sp = sparks(S, 260);
        return t => {
          core.rotation.y = t * .35; core.rotation.x = Math.sin(t * .4) * .25;
          heart.scale.setScalar(1 + Math.sin(t * 3) * .05);
          mods.forEach((m, i) => {
            const a = t * .45 + i * Math.PI / 2, p = new T.Vector3(Math.cos(a) * 2.6, Math.sin(a) * 2.6 * Math.cos(Math.PI / 2.4), Math.sin(a) * 2.6 * Math.sin(Math.PI / 2.4) * -1);
            p.applyAxisAngle(new T.Vector3(1, 0, 0), 0); m.position.copy(p); m.rotation.set(t * .8 + i, t * .6, 0);
            const pos = lines[i].geometry.attributes.position; pos.setXYZ(0, 0, 0, 0); pos.setXYZ(1, p.x, p.y, p.z); pos.needsUpdate = true;
            const f = (t * .7 + i * .25) % 1; pk[i].position.copy(p).multiplyScalar(1 - f); pk[i].scale.setScalar(1 + Math.sin(f * Math.PI));
          });
          sp.rotation.y = t * .03; sp.rotation.x = t * .01;
        };
      }, 9);
    }
    const cards = [...fsec.querySelectorAll('.fng')];
    cards.forEach((c, i) => { c.style.setProperty('--i', i); tilt(c); c.querySelectorAll('li').forEach((li, j) => li.style.setProperty('--j', j)); });
    seen(cards, (el, v) => { if (v) el.classList.add('in'); }, { threshold: .15 });
  }
})();

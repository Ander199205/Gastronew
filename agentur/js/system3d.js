/* abWeb solutions – sistema 3D: núcleo «ab» + módulos conectados con señales (Three.js r149)
   Uso: <canvas id="sys3d" data-labels='["Formular","E-Mail",...]' data-center="n8n"></canvas> */
(() => {
  const canvas = document.getElementById('sys3d');
  if (!canvas || !window.THREE) return;
  const T = THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 700, low = small && (navigator.hardwareConcurrency || 4) <= 4;
  let labels = []; try { labels = JSON.parse(canvas.dataset.labels || '[]'); } catch (e) {}
  const centerLabel = canvas.dataset.center || '';

  let R;
  try { R = new T.WebGLRenderer({ canvas, antialias: !low, alpha: true }); } catch (e) { return; }
  R.setPixelRatio(Math.min(devicePixelRatio, low ? 1.25 : 2));
  R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 100); cam.position.set(0, 0.6, 12);

  // Reflejos
  const pm = new T.PMREMGenerator(R), es = new T.Scene();
  es.add(new T.Mesh(new T.SphereGeometry(10, 48, 24), new T.ShaderMaterial({ side: T.BackSide,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.01,.02,.06),vec3(.1,.22,.6),smoothstep(-.3,1.,p.y));c+=vec3(1.)*smoothstep(.9,1.,dot(p,normalize(vec3(.5,.8,.4))))*3.;c+=vec3(.9,.95,1.)*smoothstep(.95,1.,dot(p,normalize(vec3(-.4,.2,1.))))*2.;gl_FragColor=vec4(c,1.);}' })));
  S.environment = pm.fromScene(es, .03).texture;

  const sys = new T.Group(); S.add(sys);

  // Núcleo: «ab» en metal dentro de un anillo de luz
  const silver = new T.MeshPhysicalMaterial({ color: 0xf0f3f8, metalness: 1, roughness: .2, clearcoat: 1 });
  const blue = new T.MeshPhysicalMaterial({ color: 0x2f7bff, metalness: .7, roughness: .2, clearcoat: 1, emissive: 0x0b2c8f, emissiveIntensity: .4 });
  const logo = new T.Group(), seg = low ? 40 : 80;
  const add = (g, m, x, y) => { const o = new T.Mesh(g, m); o.position.set(x, y, 0); logo.add(o); };
  add(new T.TorusGeometry(1, .32, 24, seg), silver, -1.3, 0); add(new T.CapsuleGeometry(.31, 1.45, 10, 20), silver, -.02, -.1);
  add(new T.CapsuleGeometry(.31, 2.55, 10, 20), blue, .62, .45); add(new T.TorusGeometry(.78, .32, 24, seg), blue, 1.6, 0);
  logo.scale.setScalar(.42); logo.position.x = -.06; sys.add(logo);
  const ringMat = new T.MeshBasicMaterial({ color: 0x5ea0ff, transparent: true, opacity: .55, blending: T.AdditiveBlending });
  const ring1 = new T.Mesh(new T.TorusGeometry(1.45, .015, 8, 120), ringMat); sys.add(ring1);
  const ring2 = new T.Mesh(new T.TorusGeometry(1.75, .008, 8, 120), ringMat.clone()); ring2.material.opacity = .3; ring2.rotation.x = Math.PI / 2.4; sys.add(ring2);
  const glow = new T.Mesh(new T.PlaneGeometry(6, 6), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec2 u;void main(){float d=distance(u,vec2(.5));gl_FragColor=vec4(.18,.48,1.,smoothstep(.5,0.,d)*(.32+.06*sin(t*1.5)));}' }));
  glow.position.z = -.6; sys.add(glow);

  // Paneles de cristal con texto (canvas → textura)
  function panelTex(text, sub) {
    const c = document.createElement('canvas'); c.width = 560; c.height = 200; const g = c.getContext('2d');
    const r = 36; g.beginPath(); g.moveTo(r, 4); g.arcTo(556, 4, 556, 196, r); g.arcTo(556, 196, 4, 196, r); g.arcTo(4, 196, 4, 4, r); g.arcTo(4, 4, 556, 4, r); g.closePath();
    const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, 'rgba(22,38,84,.92)'); gr.addColorStop(1, 'rgba(10,20,46,.92)');
    g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(94,160,255,.85)'; g.stroke();
    g.beginPath(); g.arc(70, 100, 34, 0, Math.PI * 2); g.fillStyle = '#2f7bff'; g.fill();
    g.fillStyle = '#fff'; g.font = '600 30px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(text).slice(0, 1).toUpperCase(), 70, 102);
    g.textAlign = 'left'; g.fillStyle = '#eef3ff'; g.font = '600 38px "Inter Tight", Inter, system-ui, sans-serif'; g.fillText(text, 124, sub ? 82 : 100, 410);
    if (sub) { g.fillStyle = '#93a0b8'; g.font = '400 26px Inter, system-ui, sans-serif'; g.fillText(sub, 124, 128, 410); }
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; return tx;
  }
  const panels = [], links = [];
  const k = +(canvas.dataset.spread || 1), n = labels.length, rx = (small ? 3.1 : 3.9) * k, ry = (small ? 2.5 : 2.2) * k;
  labels.forEach((l, i) => {
    const [txt, sub] = Array.isArray(l) ? l : [l, ''];
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const m = new T.Mesh(new T.PlaneGeometry(2.24, .8), new T.MeshBasicMaterial({ map: panelTex(txt, sub), transparent: true, depthWrite: false }));
    const home = new T.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, Math.sin(a * 2) * .6);
    m.userData = { home, ph: Math.random() * 6 }; m.position.copy(home); sys.add(m); panels.push(m);
  });
  // Conexiones núcleo ↔ módulo y entre vecinos
  const linePos = new Float32Array((n * 2) * 6); const lineGeo = new T.BufferGeometry(); lineGeo.setAttribute('position', new T.BufferAttribute(linePos, 3));
  sys.add(new T.LineSegments(lineGeo, new T.LineBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: .45, blending: T.AdditiveBlending, depthWrite: false })));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(220,235,255,1)'); gr.addColorStop(.35, 'rgba(94,160,255,.8)'); gr.addColorStop(1, 'rgba(47,123,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const PN = Math.max(6, n * 2), pPos = new Float32Array(PN * 3), pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3));
  sys.add(new T.Points(pGeo, new T.PointsMaterial({ size: .32, map: dot, transparent: true, depthWrite: false, blending: T.AdditiveBlending })));
  const pulses = [...Array(PN)].map((_, k) => ({ i: k % n, out: k % 2 === 0, t: Math.random(), v: .006 + Math.random() * .006 }));
  // Estrellas de fondo
  const stars = new T.BufferGeometry(), sp = new Float32Array((low ? 150 : 350) * 3);
  for (let i = 0; i < sp.length; i += 3) { sp[i] = (Math.random() - .5) * 30; sp[i + 1] = (Math.random() - .5) * 18; sp[i + 2] = -6 - Math.random() * 10; }
  stars.setAttribute('position', new T.BufferAttribute(sp, 3));
  S.add(new T.Points(stars, new T.PointsMaterial({ size: .06, color: 0x8fb8ff, transparent: true, opacity: .7 })));
  S.add(new T.AmbientLight(0x4466aa, .5)); const key = new T.DirectionalLight(0xffffff, 1.3); key.position.set(3, 4, 6); S.add(key);

  // Interacción
  let baseX = 0, tx = 0, ty = 0, cx = 0, cy = 0, drag = false, spin = 0, lx = 0, scrollK = 0;
  const host = canvas.closest('[data-sys-host]') || canvas.parentElement;
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; if (drag) { spin += (e.clientX - lx) * .008; lx = e.clientX; } });
  canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; }); addEventListener('pointerup', () => drag = false);
  host.addEventListener('pointerleave', () => { tx = ty = 0; });
  addEventListener('scroll', () => { const r = host.getBoundingClientRect(); scrollK = Math.min(1, Math.max(0, -r.top / (r.height || 1))); }, { passive: true });

  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h;
    const a = w / h; cam.position.z = a < 1 ? 15.5 : a < 1.4 ? 13 : 12; baseX = a > 1.35 ? (canvas.dataset.offset ? +canvas.dataset.offset : 1.2) : 0; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(canvas); size();
  let vis = true; new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) loop(); }).observe(canvas);

  const clock = new T.Clock(), tmp = new T.Quaternion(); let raf = 0, intro = 0;
  function loop() {
    cancelAnimationFrame(raf); if (!vis) return;
    const t = clock.getElapsedTime(); intro = Math.min(1, t / 1.8); const ease = 1 - Math.pow(1 - intro, 3);
    cx += (tx - cx) * .06; cy += (ty - cy) * .06; spin *= .95;
    sys.position.x = baseX; sys.rotation.y = cx * .45 + spin + Math.sin(t * .3) * .08; sys.rotation.x = cy * .25 - .05;
    logo.rotation.y = t * .6 + cx; logo.rotation.x = Math.sin(t * .8) * .15;
    ring1.rotation.z = t * .4; ring2.rotation.z = -t * .25; glow.material.uniforms.t.value = t;
    const spread = (.25 + .75 * ease) * (1 + scrollK * .35);
    tmp.copy(sys.quaternion).invert();
    panels.forEach((p, i) => { const h = p.userData.home; p.position.set(h.x * spread, h.y * spread + Math.sin(t * 1.2 + p.userData.ph) * .08, h.z);
      p.quaternion.copy(tmp); p.material.opacity = Math.min(1, ease * 1.4 - i * .05);
      linePos.set([0, 0, 0, p.position.x, p.position.y, p.position.z], i * 6);
      const q = panels[(i + 1) % n].position; linePos.set([p.position.x, p.position.y, p.position.z, q.x, q.y, q.z], (n + i) * 6); });
    lineGeo.attributes.position.needsUpdate = true;
    pulses.forEach((pu, k) => { pu.t += pu.v; if (pu.t > 1) { pu.t = 0; pu.i = (Math.random() * n) | 0; pu.out = !pu.out; }
      const P = panels[pu.i].position, f = pu.out ? pu.t : 1 - pu.t; pPos[k * 3] = P.x * f; pPos[k * 3 + 1] = P.y * f; pPos[k * 3 + 2] = P.z * f; });
    pGeo.attributes.position.needsUpdate = true;
    R.render(S, cam); if (!reduce) raf = requestAnimationFrame(loop);
  }
  canvas.classList.add('on');
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    // Redibuja textos cuando la fuente está cargada
    panels.forEach((p, i) => { const l = labels[i]; const [a, b] = Array.isArray(l) ? l : [l, '']; p.material.map.dispose(); p.material.map = panelTex(a, b); p.material.needsUpdate = true; });
  });
  loop();
})();

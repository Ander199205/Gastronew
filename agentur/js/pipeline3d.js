/* abWeb – «Unter der Haube»: cadena 3D Eingang → n8n → KI → Aktion → Du, con paquete de datos que la recorre.
   v2: tarjetas oscuras y opacas, texto nítido (sin tone mapping, 1024 px, anisotropía), enlaces por detrás, encuadre que siempre cabe. */
(() => {
  const sec = document.getElementById('haube');
  if (!sec) return;
  const mods = JSON.parse(sec.dataset.mods || '[]'), cats = JSON.parse(sec.dataset.cats || '[]');
  const canvas = sec.querySelector('canvas'), tabs = sec.querySelector('.htabs'), detail = sec.querySelector('.hdetail'), list = sec.querySelector('.hlist'), replay = sec.querySelector('.hreplay');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mod = 0, active = 0, auto = true, timer = 0;

  // Pestañas y texto (funciona también sin 3D)
  tabs.innerHTML = mods.map((m, i) => `<button type="button" role="tab" data-m="${i}">${m[0]}</button>`).join('');
  function setDetail(i) { active = i; const n = mods[mod][1][i];
    detail.innerHTML = `<span class="hc">${String(i + 1).padStart(2, '0')} · ${cats[i]}</span><h3>${n[0]}</h3><p>${n[1]}</p>`;
    if (window.gsap && !reduce) gsap.fromTo(detail.children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: .05, duration: .4 });
    list.querySelectorAll('li').forEach((li, k) => li.classList.toggle('on', k === i)); }
  function setMod(m) { mod = m; tabs.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === m); b.setAttribute('aria-selected', k === m); });
    const b = tabs.querySelector('.on'); if (b) tabs.scrollTo({ left: b.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
    list.innerHTML = mods[m][1].map((n, k) => `<li data-n="${k}"><span>${cats[k]}</span><b>${n[0]}</b></li>`).join('');
    if (scene) scene.relabel(); setDetail(0); restart(); }
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMod(+b.dataset.m); });
  list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) { auto = false; setDetail(+li.dataset.n); if (scene) scene.jump(+li.dataset.n); } });
  replay.addEventListener('click', () => restart());
  function restart() { auto = true; clearInterval(timer); let i = 0; setDetail(0); if (scene) scene.jump(0);
    if (reduce) return; timer = setInterval(() => { if (!auto) return clearInterval(timer); i++; if (i > 4) { clearInterval(timer); return; } setDetail(i); }, 2200); }

  let scene = null;
  if (window.THREE && canvas && !reduce) scene = build();
  setMod(0);

  function build() {
    const T = THREE; let R; try { R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
    sec.classList.add('live');
    R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping;
    const S = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 100);
    const pm = new T.PMREMGenerator(R), es = new T.Scene();
    es.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.02,.04,.1),vec3(.1,.2,.5),smoothstep(-.3,1.,p.y));c+=vec3(1.)*smoothstep(.95,1.,dot(p,normalize(vec3(.3,.8,.5))))*1.2;gl_FragColor=vec4(c,1.);}' })));
    S.environment = pm.fromScene(es, .03).texture;
    S.add(new T.AmbientLight(0x5577cc, .45)); const key = new T.DirectionalLight(0xffffff, .9); key.position.set(2, 4, 6); S.add(key);
    const grp = new T.Group(); S.add(grp);
    const ANI = R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : 1;

    function rr(w, h, r) { const s = new T.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; }
    const boxGeo = new T.ExtrudeGeometry(rr(2.4, 2, .3), { depth: .36, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 4, curveSegments: 12 }); boxGeo.center();
    // Cara frontal: placa oscura opaca + borde de color + categoría + título blanco grande
    const ACC = ['#7cb4ff', '#7cb4ff', '#b9a4ff', '#7cb4ff', '#4ade80'];
    function tex(i, cat, title) { const c = document.createElement('canvas'); c.width = 1024; c.height = 854; const g = c.getContext('2d');
      const r = 90, w = c.width, h = c.height; g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath();
      g.fillStyle = i === 4 ? '#06281a' : '#0a1633'; g.fill(); g.lineWidth = 12; g.strokeStyle = ACC[i]; g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1;
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = ACC[i]; g.font = '700 76px Inter, sans-serif'; g.fillText(cat.toUpperCase(), w / 2, 200);
      g.fillStyle = '#ffffff'; let fs = 124; const max = 880;
      const wrap = () => { g.font = `700 ${fs}px "Inter Tight", Inter, sans-serif`; const words = title.split(' '), lines = []; let ln = '';
        words.forEach(wd => { const t = ln ? ln + ' ' + wd : wd; if (g.measureText(t).width > max && ln) { lines.push(ln); ln = wd; } else ln = t; }); lines.push(ln); return lines; };
      let lines = wrap(); while ((lines.length > 3 || lines.some(l => g.measureText(l).width > max)) && fs > 64) { fs -= 6; lines = wrap(); }
      const lh = fs * 1.1, y0 = 470 - (lines.length - 1) * lh / 2 + fs * .35;
      lines.forEach((l, k) => g.fillText(l, w / 2, y0 + k * lh));
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = ANI; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }
    const nodes = [...Array(5)].map((_, i) => {
      const mat = new T.MeshPhysicalMaterial({ color: i === 4 ? 0x0f5132 : 0x10204a, metalness: .4, roughness: .3, clearcoat: .6, emissive: 0x000000 });
      const m = new T.Mesh(boxGeo, mat), face = new T.Mesh(new T.PlaneGeometry(2.3, 1.92), new T.MeshBasicMaterial({ toneMapped: false }));
      face.position.z = .25; const g = new T.Group(); g.add(m, face); g.userData = { i, mat, face, base: new T.Vector3() }; grp.add(g); return g; });
    const linkMat = new T.MeshBasicMaterial({ color: 0x5ea0ff, transparent: true, opacity: .55 });
    let links = [];
    const packet = new T.Mesh(new T.SphereGeometry(.16, 24, 16), new T.MeshBasicMaterial({ color: 0xdff0ff }));
    const halo = new T.Sprite(new T.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(150,200,255,1)'); gr.addColorStop(1, 'rgba(47,123,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), blending: T.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(1.2); packet.add(halo); grp.add(packet);

    let vertical = false;
    function layout() { const asp = canvas.clientWidth / canvas.clientHeight; vertical = asp < 1;
      nodes.forEach((n, i) => { n.userData.s = vertical ? 1.4 : 1.28; const p = vertical ? new T.Vector3(i % 2 ? 1.25 : -1.25, 5.6 - i * 2.8, 0) : new T.Vector3(-5.4 + i * 2.7, i % 2 ? -1.35 : 1.35, 0); n.userData.base.copy(p); n.position.copy(p); });
      links.forEach(l => { grp.remove(l); l.geometry.dispose(); });
      // Los enlaces van por detrás de las tarjetas (z negativo) para no cruzar el texto
      links = nodes.slice(0, 4).map((n, i) => { const a = n.userData.base.clone().setZ(-.3), b = nodes[i + 1].userData.base.clone().setZ(-.3);
        const c = new T.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).add(new T.Vector3(0, 0, -.9)), b);
        const m = new T.Mesh(new T.TubeGeometry(c, 40, .045, 8, false), linkMat); m.userData.curve = c; grp.add(m); return m; });
      // Encuadre: distancia para que quepa todo (alto y ancho) con margen
      const half = T.MathUtils.degToRad(cam.fov / 2), needH = vertical ? 14.4 : 6.0, needW = vertical ? 6.2 : 15.2;
      const d = Math.max((needH / 2) / Math.tan(half), (needW / 2) / (Math.tan(half) * asp));
      cam.position.set(0, vertical ? 0 : .4, d); cam.lookAt(0, 0, 0); }
    function relabel() { nodes.forEach((n, i) => { const f = n.userData.face.material; if (f.map) f.map.dispose(); f.map = tex(i, cats[i], mods[mod][1][i][0]); f.needsUpdate = true; }); }
    relabel(); (document.fonts ? document.fonts.ready : Promise.resolve()).then(relabel);
    let target = 0, pos = 0; function jump(i) { target = i; if (i === 0) pos = 0; }
    // Clic en un bloque 3D
    const ray = new T.Raycaster(), mv = new T.Vector2();
    canvas.addEventListener('click', e => { const r = canvas.getBoundingClientRect(); mv.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(mv, cam);
      const hit = ray.intersectObjects(nodes.flatMap(n => n.children))[0]; if (hit) { const i = hit.object.parent.userData.i; auto = false; setDetail(i); jump(i); } });
    let tx = 0, ty = 0; sec.addEventListener('pointermove', e => { const r = sec.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5); ty = ((e.clientY - r.top) / r.height - .5); });

    function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); layout(); }
    new ResizeObserver(size).observe(canvas); size();
    let vis = false; new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis) { restart(); loop(); } }).observe(canvas);
    const clock = new T.Clock(); let raf = 0;
    const hi = new T.Color(0x1a44a8), hiYou = new T.Color(0x15803d), off = new T.Color(0x000000);
    function loop() { cancelAnimationFrame(raf); if (!vis) return; const t = clock.getElapsedTime();
      target = active; pos += (target - pos) * .06;
      grp.rotation.y += ((vertical ? 0 : tx * .35) - grp.rotation.y) * .05; grp.rotation.x += ((vertical ? 0 : ty * .2) - grp.rotation.x) * .05;
      nodes.forEach((n, i) => { const on = Math.max(0, 1 - Math.abs(pos - i) * 1.5);
        n.position.y = n.userData.base.y + Math.sin(t * 1.3 + i) * .05; n.position.z = on * .6;
        n.scale.setScalar(n.userData.s * (1 + on * .06)); n.rotation.y = Math.sin(t * .6 + i) * .06;
        // Resalte: solo el borde/cuerpo se ilumina; la cara con el texto no cambia nunca → siempre legible
        n.userData.mat.emissive.copy(off).lerp(i === 4 ? hiYou : hi, on); n.userData.mat.emissiveIntensity = .9;
        const fm = n.userData.face.material; fm.color.setScalar(.62 + on * .38); });
      const k = Math.min(3, Math.floor(pos)), f = pos - k; const c = links[k].userData.curve; packet.position.copy(c.getPointAt(Math.min(1, f)));
      if (pos >= 3.98) packet.position.copy(nodes[4].position).setZ(nodes[4].position.z + .5);
      R.render(S, cam); raf = requestAnimationFrame(loop); }
    return { relabel, jump };
  }
})();

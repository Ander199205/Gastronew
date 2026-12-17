/* equipo-sync.js · El Dienstplan usa el MISMO equipo que «Team & Rechte» / «Mitarbeiter».
   Antes el Dienstplan traía 18 personas de ejemplo propias; ahora, si la empresa tiene gente en su equipo,
   esas son las únicas personas del plan (mismo id = mismo trabajador en Einsätze, Mein Tag y Dienstplan).
   Primera vez: plan de esta semana y la siguiente con turnos sacados de los Einsätze y guardias (Bereitschaft) por turnos.
   Además: el empleado ve «Mein Dienst» en Mein Tag; un Urlaub aprobado avisa de los turnos que se quedan sin cubrir. */
(function () {
  if (typeof d2DB !== 'function' || typeof trGet !== 'function') return;
  const cidAct = () => ((S.perfil || {}).cliente || {}).id || '';
  const lg = () => (typeof lang !== 'undefined' && lang) || 'de';
  const L3 = (de, es, en) => ({ de, es, en })[lg()] || de;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const gente = cid => { let t; try { t = trGet(cid); } catch (_) { return null; } const L = (t && t.leute || []).filter(p => p.rolle !== 'inhaber' && p.st !== 'entfernt'); return L.length ? { t, L } : null; };
  const rolNom = (t, id) => { const r = (t.rollen || []).find(x => x.id === id); return r ? (r.n && (r.n[lg()] || r.n.de) || r.id) : id; };
  const visitas = cid => { try { if (typeof ecDB !== 'function') return []; const o = ecDB().org[cid]; return o && Array.isArray(o.visits) ? o.visits.map(v => ({ ...v, kname: ((o.klienten || []).find(k => k.id === v.kid) || {}).name || '' })) : []; } catch (_) { return []; } };

  // Direcciones de los clientes (dónde viven) → pestaña «Adressen» del Dienstplan, con mapa, ruta y kilómetros
  function direcciones(D, cid) {
    let o = null; try { o = typeof ecDB === 'function' ? ecDB().org[cid] : null; } catch (_) {}
    const K = (o && o.klienten) || []; D.cfg.adressen = D.cfg.adressen || [];
    K.forEach(k => { if (!k.addr) return; const id = 'k-' + k.id, x = D.cfg.adressen.find(y => y.id === id);
      if (x) Object.assign(x, { name: k.name, adresse: k.addr }); else D.cfg.adressen.push({ id, name: k.name, adresse: k.addr, notiz: '', lat: k.lat, lon: k.lng }); });
    if (!D.cfg.firma && typeof EC_HOME !== 'undefined') D.cfg.firma = { adresse: ((S.perfil || {}).cliente || {}).nombre + ' · Büro Heilbronn', lat: EC_HOME.lat, lon: EC_HOME.lng };
    if (D.cfg.km_satz == null) D.cfg.km_satz = 0.30;
  }
  const zielesDe = (V, mid, f) => V.filter(v => v.mid === mid && v.date === f && v.st !== 'abgesagt').sort((a, b) => a.ps < b.ps ? -1 : 1).map(v => ({ aid: 'k-' + v.kid, hora: v.ps }));

  function sembrar(D, cid, ids) {
    const gastro = typeof has === 'function' && has('gastro');
    if (!gastro) {
      // Igual que el Dienstplan completo de Be-keen: Früh, Spät y Rufbereitschaft (guardia localizable, no cuenta como jornada)
      Object.keys(D.cfg.horario).forEach(k => { D.cfg.horario[k] = ['06:00', '22:00']; });
      const vs = D.cfg.vorlagen; if (!vs.some(v => v.tipo === 'ruf' || v.id === 'bereit' || v.id === 'ruf')) vs.push({ id: 'ruf', nk: 'ruf', name: 'Rufbereitschaft', von: '22:00', bis: '06:00', color: '#e9d5ff', tipo: 'ruf' });
      D.cfg.bedarf = D.cfg.bedarf || {}; const rid = (vs.find(v => v.tipo === 'ruf' || v.id === 'bereit' || v.id === 'ruf') || {}).id; if (rid && !D.cfg.bedarf[rid]) D.cfg.bedarf[rid] = { n: [1, 1, 1, 1, 1, 1, 1], rolle: '' };
      direcciones(D, cid);
    }
    const V = visitas(cid), lunes = d2Lunes(), ahora = new Date().toISOString().slice(0, 16).replace('T', ' '), rid = (D.cfg.vorlagen.find(v => v.tipo === 'ruf' || v.id === 'bereit' || v.id === 'ruf') || {}).id;
    let n = 0, g = 0; const add = (fecha, mid, von, bis, vorlage, ort, notiz, ziele) => D.dienste.push({ id: 'S' + (++n) + '-' + mid, fecha, mid, von, bis, vorlage: vorlage || '', ort: ort || '', notiz: notiz || '', cambiado: ahora, ...(ziele && ziele.length ? { ziele } : {}) });
    for (let i = 0; i < 14; i++) {
      const f = d2Add(lunes, i), wd = i % 7;
      ids.forEach((mid, j) => {
        if (D.dienste.some(s => s.mid === mid && s.fecha === f)) return;
        const mv = V.filter(v => v.mid === mid && v.date === f && v.st !== 'abgesagt').sort((a, b) => a.ps < b.ps ? -1 : 1);
        if (mv.length) add(f, mid, mv[0].ps, mv[mv.length - 1].pe, '', mv.map(v => v.kname).filter(Boolean).join(', '), 'Einsätze bei Kunden', zielesDe(V, mid, f));
        else if (wd < 5 && !V.some(v => v.mid === mid)) { const t = D.cfg.vorlagen.filter(v => v.tipo !== 'ruf' && v.id !== 'bereit' && v.id !== 'ruf')[j % 2]; if (t) add(f, mid, t.von, t.bis, t.id, '', ''); }
      });
      if (!gastro && rid && !D.dienste.some(s => s.fecha === f && s.vorlage === rid)) { const mid = ids[g++ % ids.length]; add(f, mid, '22:00', '06:00', rid, '', 'Rufbereitschaft: Telefon an, bei Notfall rausfahren'); }
    }
    D.tzSeed = 2;
  }

  // Ya no se borra nada: solo se quitan las personas de EJEMPLO; la gente real que hubiera en el plan se queda con sus turnos
  function sync(D) {
    const cid = cidAct(), G = cid && gente(cid); if (!G || !D || !Array.isArray(D.team)) return D;
    const sig = G.L.map(p => [p.id, p.name, p.email, p.rolle].join('|')).join(';') + '#v2';
    if (D.teamSync === sig) return D;
    const old = D.team, esEj = m => /^EJEMPLO /.test(String(m.nombre || ''));
    const nuevos = G.L.map((p, i) => { const prev = old.find(m => m.id === p.id) || old.find(m => m.email && p.email && String(m.email).toLowerCase() === String(p.email).toLowerCase()) || {};
      return Object.assign({ stunden: [40, 30, 30][i % 3], telefon: '', kanal: 'email' }, prev, { id: p.id, nombre: p.name, email: p.email || '', rolle: rolNom(G.t, p.rolle) }); });
    const extra = old.filter(m => !esEj(m) && !nuevos.some(x => x.id === m.id || (x.email && m.email && String(x.email).toLowerCase() === String(m.email).toLowerCase())));
    D.team = nuevos.concat(extra);
    const ids = D.team.map(m => m.id), dentro = s => ids.includes(s.mid);
    D.dienste = D.dienste.filter(dentro); D.krank = (D.krank || []).filter(dentro);
    const V = visitas(cid); D.dienste.forEach(s => { if (!s.ziele && s.notiz === 'Einsätze bei Kunden') { const z = zielesDe(V, s.mid, s.fecha); if (z.length) s.ziele = z; } });
    sembrar(D, cid, nuevos.map(m => m.id));
    D.teamSync = sig;
    try { localStorage.setItem(d2DB.K || 'abweb-prueba-dp2-v1', JSON.stringify(D)); } catch (_) {}
    return D;
  }
  const prevDB = d2DB;
  d2DB = function () { const D = prevDB.apply(this, arguments); return sync(D); };

  // Nota en la pestaña Team del Dienstplan: el equipo viene de «Mitarbeiter»
  const hoyS = () => new Date().toLocaleDateString('sv-SE');
  function misDienste(pid) {
    let D; try { D = d2DB(); } catch (_) { return null; } if (!D || !D.team.some(m => m.id === pid)) return null;
    const h = hoyS(), V = D.cfg.vorlagen || [];
    const prox = D.dienste.filter(s => s.mid === pid && s.fecha >= h).sort((a, b) => (a.fecha + a.von) < (b.fecha + b.von) ? -1 : 1).slice(0, 4);
    return prox.map(s => { const v = V.find(x => x.id === s.vorlage) || {}; return { ...s, vn: v.name || '', ruf: v.tipo === 'ruf' || s.vorlage === 'bereit' || s.vorlage === 'ruf' }; });
  }
  const fdia = s => new Date(s + 'T12:00').toLocaleDateString(L3('de-DE', 'es-ES', 'en-GB'), { weekday: 'short', day: 'numeric', month: 'numeric' });
  const persona = () => { const u = S.perfil && S.perfil.usuario; return u && u.pid ? u.pid : null; };

  // Después de pintar: «Mein Dienst» en Mein Tag (empleado) y aviso en Mitarbeiter (jefe)
  const prevR = render;
  render = function () {
    const out = prevR.apply(this, arguments);
    try {
      const pid = persona(), g = document.querySelector('.mt-grid');
      if (pid && S.view === 'mt-tag' && g && !g.querySelector('.es-dienst')) {
        const L = misDienste(pid);
        if (L) { const sec = document.createElement('section'); sec.className = 'panel mt-card es-dienst';
          sec.innerHTML = `<h2>${L3('Mein Dienst', 'Mis turnos', 'My shifts')}</h2>${L.length ? `<ul class="mt-list">${L.map(s => `<li><b>${E(fdia(s.fecha))}</b> ${E(s.von)}–${E(s.bis)}${s.ruf ? ` <span class="pill p-warn">${L3('Rufbereitschaft', 'Guardia', 'On call')}</span>` : s.vn ? ' · ' + E(s.vn) : ''}${s.ort ? `<br><span class="small mut">${E(s.ort)}</span>` : ''}</li>`).join('')}</ul>` : `<p class="mut">${L3('Keine Dienste geplant.', 'No tienes turnos.', 'No shifts planned.')}</p>`}`;
          const first = g.querySelector('.mt-eins'); if (first) first.after(sec); else g.prepend(sec); }
      }
      const plan = document.querySelector('.mt-plan .panel-b');
      if (plan && !plan.querySelector('.es-link')) { const p = document.createElement('p'); p.className = 'small es-link';
        p.innerHTML = `🗓 ${L3('Dienste und Bereitschaft für dieselben Leute planst du im', 'Los turnos y guardias de esta misma gente se planifican en el', 'Shifts and on-call for the same people are planned in the')} <a href="#/dienstplan">Dienstplan</a>.`; plan.prepend(p); }
      const dp = document.querySelector('[data-d2tsave]');
      if (dp && cidAct() && gente(cidAct()) && !document.querySelector('.es-dpnote')) { const p = document.createElement('p'); p.className = 'small es-dpnote mut';
        p.textContent = L3('Das Team kommt aus «Team › Mitarbeiter». Neue Leute legst du dort an, dann stehen sie hier automatisch.', 'El equipo viene de «Equipo › Empleados». Da de alta a la gente allí y aparece aquí sola.', 'The team comes from «Team › Staff». Add people there and they appear here automatically.');
        const sec = dp.closest('section') || dp.parentNode; sec.prepend(p); }
    } catch (_) {}
    return out;
  };

  // Urlaub/Frei aprobado → avisa de los turnos que quedan sin cubrir esos días
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-mt-ok]'); if (!b) return;
    setTimeout(() => { try {
      const k = 'abweb-mt-' + cidAct(), d = JSON.parse(localStorage.getItem(k) || '{}'), a = (d.antraege || []).find(x => x.id === b.dataset.mtOk);
      if (!a || a.st !== 'ok' || !/urlaub|frei|krank/.test(a.typ)) return;
      const D = d2DB(), bis = a.bis || a.von, n = D.dienste.filter(s => s.mid === a.pid && s.fecha >= a.von && s.fecha <= bis).length;
      if (n && typeof toast === 'function') toast(L3(n + ' Dienst(e) in dieser Zeit brauchen Ersatz – im Dienstplan tauschen.', n + ' turno(s) en esas fechas necesitan sustituto: cámbialos en el Dienstplan.', n + ' shift(s) in that period need cover: swap them in the Dienstplan.'));
    } catch (_) {} }, 50);
  }, true);
})();

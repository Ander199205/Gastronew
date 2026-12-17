/* abWeb Portal · menos menús y portada corta en el móvil (17-12).
   No quita ninguna página: junta en una entrada del menú las que son de la misma gente o
   del mismo calendario y pone pestañas arriba para pasar de una a otra.
   Se carga después de menu.js. */
(function () {
  'use strict';
  if (typeof rail !== 'function' || typeof viewPortal !== 'function') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : es);

  // [entrada que queda en el menú, título, [[vista, pestaña], ...]]
  const FAM = () => [
    ['mitarbeiter', T('Team', 'Equipo', 'Team'), T('Personen, Verträge, Rechte', 'Personas, contratos, permisos', 'People, contracts, permissions'),
      [['mitarbeiter', T('Mitarbeiter', 'Empleados', 'Staff')], ['personal', T('Personalakte', 'Fichas', 'Records')],
       ['vertraege', T('Arbeitsverträge', 'Contratos de trabajo', 'Employment contracts')], ['team', T('Rechte', 'Permisos', 'Permissions')]]],
    ['kalender', T('Kalender', 'Calendario', 'Calendar'), T('Tag, Woche, Termine', 'Día, semana, citas', 'Day, week, appointments'),
      [['kalender', T('Kalender', 'Calendario', 'Calendar')], ['termine', T('Termine & Buchung', 'Citas y reservas', 'Appointments & booking')]]],
  ];
  const clave = h => (h || '').replace(/^#\/?/, '').split(/[/?]/)[0];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Familia visible para este usuario: solo las vistas que su menú ya ofrece.
  function familias(nav) {
    const hay = new Set([...nav.querySelectorAll('a[href^="#/"]')].map(a => clave(a.getAttribute('href'))));
    return FAM().map(([k, tit, sub, vs]) => [k, tit, sub, vs.filter(([v]) => hay.has(v))]).filter(f => f[3].length > 1 && hay.has(f[0]));
  }

  let ultimas = [];
  const prevRail = rail;
  rail = function () {
    const h = prevRail.apply(this, arguments);
    try {
      const t = document.createElement('template'); t.innerHTML = h;
      const nav = t.content.querySelector('nav'); if (!nav) return h;
      ultimas = familias(nav);
      if (!ultimas.length) return h;
      ultimas.forEach(([k, tit, sub, vs]) => {
        const enFam = vs.some(([v]) => v === S.view);
        const sumar = vs.reduce((n, [v]) => { const a = nav.querySelector(`a[href="#/${v}"]`), e = a && a.querySelector('.wpb'); return n + (e ? parseInt(e.textContent, 10) || 0 : 0); }, 0);
        vs.forEach(([v]) => { if (v === k) return; nav.querySelectorAll(`a[href="#/${v}"]`).forEach(a => a.remove()); });
        const a = nav.querySelector(`a[href="#/${k}"]`); if (!a) return;
        const mt = a.querySelector('.mt');
        if (mt) mt.innerHTML = `<b>${esc(tit)}</b><small>${esc(sub)}</small>`;
        let em = a.querySelector('.wpb'); if (sumar) { if (!em) { em = document.createElement('em'); em.className = 'wpb'; a.appendChild(em); } em.textContent = sumar; }
        if (enFam) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      return t.innerHTML;
    } catch (e) { console.warn('ux-cliente rail', e); return h; }
  };

  // Pestañas arriba de cada página de la familia.
  const prevVP = viewPortal;
  viewPortal = function () {
    const h = prevVP.apply(this, arguments);
    try {
      const f = ultimas.find(([, , , vs]) => vs.some(([v]) => v === S.view)); if (!f) return h;
      const tabs = `<nav class="uxtabs" aria-label="${esc(f[1])}">${f[3].map(([v, l]) => `<a href="#/${v}"${v === S.view ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
      const m = /<div class="wrap[^"]*"[^>]*>/.exec(h); if (!m) return h;
      return h.slice(0, m.index + m[0].length) + tabs + h.slice(m.index + m[0].length);
    } catch (e) { console.warn('ux-cliente tabs', e); return h; }
  };

  // Portada en el móvil: lo urgente primero, el resto plegado con «Mehr anzeigen».
  const PLEGAR = ['.cp3d', '.hgrid', '.hpkg'];
  function plegar() {
    if (!matchMedia('(max-width: 640px)').matches || !/^(home|inicio)$/.test(S.view || '')) return;
    const w = document.querySelector('main .wrap'); if (!w || w.querySelector('.uxmas')) return;
    const piezas = PLEGAR.map(s => w.querySelector(':scope > ' + s)).filter(Boolean); if (!piezas.length) return;
    const abierto = sessionStorage.getItem('ux-portada') === '1';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn uxmas';
    const txt = o => o ? T('Weniger anzeigen', 'Ver menos', 'Show less') : T('Mehr anzeigen: Zahlen, Neuigkeiten, Leistungen', 'Ver más: cifras, novedades, servicios', 'Show more: figures, news, services');
    const pon = o => { piezas.forEach(p => p.classList.toggle('uxoculto', !o)); b.textContent = txt(o); b.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    b.addEventListener('click', () => { const o = b.getAttribute('aria-expanded') !== 'true'; sessionStorage.setItem('ux-portada', o ? '1' : '0'); pon(o); });
    piezas[0].before(b); pon(abierto);
  }
  const prevRender = typeof render === 'function' ? render : null;
  if (prevRender) render = function () { const r = prevRender.apply(this, arguments); try { plegar(); } catch (e) { console.warn('ux-cliente portada', e); } return r; };
  window.addEventListener('hashchange', () => setTimeout(plegar, 50));

  document.head.insertAdjacentHTML('beforeend', `<style id="ux-cliente-css">
.uxtabs{display:flex;gap:var(--e-2,8px);flex-wrap:wrap;margin:0 0 var(--e-4,16px)}
.uxtabs a{display:inline-flex;align-items:center;min-height:40px;padding:0 var(--e-4,16px);border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font-weight:600;font-size:var(--t-m,14px)}
.uxtabs a[aria-current="page"]{background:#C7F36B;border-color:#C7F36B;color:#0b1220}
.uxmas{width:100%;margin:var(--e-3,12px) 0}
.uxoculto{display:none!important}
@media (max-width:640px){.uxtabs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.uxtabs a{white-space:nowrap}}
</style>`);
})();

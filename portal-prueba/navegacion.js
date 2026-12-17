/* Navegación clara en el abWeb Portal (paso 1 del prompt «menús y alta de clientes»).
   1. El menú, el grupo y la pestaña activos se marcan en lima, y arriba de cada página sale la ruta (Grupo › Menú › Pestaña).
   2. En «Clientes nuevos», al terminar una tarea con un cliente, la vista sigue a ESE cliente a su fase nueva
      y lo marca en lima (antes se quedaba en la fase vieja y el cliente desaparecía).
   3. La fase elegida en «Clientes nuevos» se recuerda al recargar. */
(function () {
  'use strict';
  if (typeof render !== 'function' || typeof S !== 'object') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : es);
  const FK = 'nav-o10fil';

  // ---------- 1. Estilo: lima para lo activo ----------
  const st = document.createElement('style');
  st.textContent = `
aside.rail a[aria-current="page"]{background:rgba(199,243,107,.16)!important;box-shadow:inset 4px 0 0 #C7F36B!important;border-radius:10px;color:#fff!important}
aside.rail a[aria-current="page"] .mt b,aside.rail a[aria-current="page"] b{color:#C7F36B!important;font-weight:700}
aside.rail a[aria-current="page"] .wpi,aside.rail a[aria-current="page"] svg{color:#C7F36B!important}
aside.rail details.nav-act>summary{color:#C7F36B!important;position:relative}
aside.rail details.nav-act>summary:before{content:"";position:absolute;left:-14px;top:50%;margin-top:-3px;width:6px;height:6px;border-radius:50%;background:#C7F36B;box-shadow:0 0 8px #C7F36B}
main .seg a[aria-current="page"],main nav.seg a[aria-current="page"]{background:#C7F36B!important;color:#0b1020!important;border-color:#C7F36B!important;font-weight:700}
main [role="tab"][aria-selected="true"]{box-shadow:inset 0 -3px 0 #C7F36B!important}
.nav-ruta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 14px;font-size:13px;line-height:1.4;color:rgba(255,255,255,.62)}
.nav-ruta b{color:#C7F36B;font-weight:700}
.nav-ruta i{font-style:normal;opacity:.5}
.ab-light .nav-ruta,body.light .nav-ruta{color:#5b6474}
.ab-light .nav-ruta b,body.light .nav-ruta b{color:#3d6b00}
article.o10c.nav-sigue{outline:3px solid #C7F36B;outline-offset:3px;box-shadow:0 0 0 8px rgba(199,243,107,.15),0 0 32px rgba(199,243,107,.35)!important;transition:box-shadow .4s}
.nav-sigue-tag{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:#C7F36B;color:#0b1020;font-size:12px;font-weight:700;vertical-align:middle}
@media (max-width:700px){.nav-ruta{font-size:12px;margin-bottom:10px}}`;
  document.head.appendChild(st);

  // ---------- 2. Ruta arriba de cada página ----------
  const txt = el => (el ? (el.querySelector('.mt b, b') || el).textContent.replace(/\s+/g, ' ').trim() : '');
  function decorar() {
    const rail = document.querySelector('aside.rail');
    if (rail) rail.querySelectorAll('details.nav-act').forEach(d => d.classList.remove('nav-act'));
    const a = rail && rail.querySelector('a[aria-current="page"]');
    const g = a && a.closest('details');
    if (g) g.classList.add('nav-act');
    const wrap = document.querySelector('main .wrap');
    if (!wrap || !a) return;
    const old = wrap.querySelector(':scope > .nav-ruta'); if (old) old.remove();
    const grupo = g ? txt(g.querySelector('summary')).replace(/\d+$/, '').trim() : '';
    const menu = txt(a);
    const tabEl = wrap.querySelector('.seg a[aria-current="page"]');
    let tab = tabEl ? txt(tabEl) : '';
    if (S.view === 'ventas' && typeof o10DB === 'function') {
      const f = wrap.querySelector('[data-o10fil][aria-pressed="true"]');
      if (f) tab = f.textContent.replace(/\s*\(\d+\)\s*$/, '').trim();
    }
    const partes = [grupo, menu, tab && tab !== menu ? tab : ''].filter(Boolean);
    if (partes.length < 2) return;
    const nav = document.createElement('nav');
    nav.className = 'nav-ruta';
    nav.setAttribute('aria-label', T('Du bist hier', 'Estás aquí', 'You are here'));
    nav.innerHTML = partes.map((p, i) => (i === partes.length - 1 ? '<b>' : '<span>') + p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + (i === partes.length - 1 ? '</b>' : '</span>')).join('<i>›</i>');
    wrap.insertBefore(nav, wrap.firstChild);
  }

  // ---------- 3. Clientes nuevos: seguir al cliente ----------
  let sigue = null; // { id, f, hasta }
  const guardaFil = () => { try { sessionStorage.setItem(FK, String(S.o10Fil || 0)); } catch (_) {} };
  try { const f = sessionStorage.getItem(FK); if (f != null && S.o10Fil == null) S.o10Fil = +f; } catch (_) {}

  function antes(id) {
    if (!id || typeof o10DB !== 'function') return;
    if (sigue && sigue.id === id && Date.now() - sigue.t0 < 1500) return;
    const x = o10DB().L.find(y => y.id === id);
    if (x) sigue = { id, f: x.f, hasta: Date.now() + 8000, nuevo: true, scroll: true, t0: Date.now() };
  }
  window.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-o10a]');
    if (b) { antes(b.dataset.id); return; }
    const fl = e.target.closest && e.target.closest('[data-o10fil]');
    if (fl) { sigue = null; setTimeout(guardaFil, 0); }
  }, true);
  ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => window.addEventListener(ev, e => {
    const b = e.target.closest && e.target.closest('[data-o10a]'); if (b) antes(b.dataset.id);
  }, true));
  window.addEventListener('submit', e => {
    const f = e.target;
    if (f.matches && f.matches('[data-o10call]')) antes(f.dataset.o10call);
    else if (f.matches && f.matches('[data-o10pres]')) antes(f.dataset.o10pres);
  }, true);

  function seguir() {
    if (!sigue || S.view !== 'ventas' || typeof o10DB !== 'function') return false;
    if (Date.now() > sigue.hasta) { sigue = null; return false; }
    const x = o10DB().L.find(y => y.id === sigue.id);
    if (!x) return false;
    const fil = S.o10Fil || 0;
    const visible = fil === -1 ? !x.f : fil ? x.f === fil : x.f > 0 && x.f < 6;
    if (!sigue.cambiado && x.f !== sigue.f && !visible && x.f > 0) {
      sigue.cambiado = true; S.o10Fil = x.f; guardaFil(); render(); return true; // render vuelve a llamar a decorar/seguir
    }
    const card = document.getElementById('o10-' + (typeof o10E === 'function' ? o10E(x.id) : x.id));
    if (!card) return false;
    card.classList.add('nav-sigue');
    if (x.f !== sigue.f && !card.querySelector('.nav-sigue-tag')) {
      const h = card.querySelector('b, h3, h4, strong');
      if (h) { const t = document.createElement('span'); t.className = 'nav-sigue-tag'; t.textContent = T('Nächster Schritt', 'Siguiente paso', 'Next step'); h.after(t); }
    }
    if (sigue.scroll && x.f !== sigue.f) {
      sigue.scroll = false;
      setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    }
    return false;
  }

  // ---------- Enganche a render ----------
  const prev = render;
  render = function () {
    const r = prev.apply(this, arguments);
    try { if (!seguir()) decorar(); } catch (err) { console.warn('navegacion', err); }
    return r;
  };
  addEventListener('hashchange', () => { if (sigue && S.view !== 'ventas') sigue = null; });
  setTimeout(() => { try { decorar(); } catch (_) {} }, 0);
})();

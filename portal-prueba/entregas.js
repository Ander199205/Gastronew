/* «Dateien & Lieferungen» del portal del cliente (paso 4 del prompt «menús claros y alta de clientes»).
   - Pone en el menú la página de documentos que ya existía (#/docs) con el nombre «Dateien & Lieferungen».
   - Arriba de esa página, la lista de todo lo que abWeb prepara para ese cliente según sus módulos,
     con su estado: Fertig, In Arbeit o Demnächst. Así el portal enseña todo lo que se va generando.
   Textos para clientes en alemán y con «du» (también ES y EN). */
(function () {
  'use strict';
  if (typeof rail !== 'function' || typeof viewPortal !== 'function') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const cli = () => (S.perfil && S.perfil.cliente) || null;
  // Solo el jefe ve lo que abWeb le entrega: un Mitarbeiter (usuario con pid y rol distinto de inhaber) no.
  const esJefe = () => { const u = S.perfil.usuario; if (!u.pid || typeof trGet !== 'function') return true; try { const pe = (trGet(u.cliente_id).leute || []).find(x => x.id === u.pid); return !pe || pe.rolle === 'inhaber'; } catch (_) { return true; } };
  const esCliente = () => !!(cli() && S.perfil.usuario && S.perfil.usuario.rol === 'cliente' && esJefe());
  const titulo = () => T('Dateien & Lieferungen', 'Archivos y entregas', 'Files & deliveries');

  // Estados: ok = Fertig, wip = In Arbeit, soon = Demnächst
  const EST = { ok: () => T('Fertig', 'Listo', 'Ready'), wip: () => T('In Arbeit', 'En preparación', 'In progress'), soon: () => T('Demnächst', 'Próximamente', 'Coming soon') };
  function lista(c) {
    const sv = new Set(c.servicios || []), L = [];
    const add = (est, t, s, href, gat) => L.push({ est, t, s, href, gat });
    add('wip', T('Dein Angebot und Vertrag', 'Tu presupuesto y contrato', 'Your quote and contract'), T('Kommt unten in den Ordner «Vertrag».', 'Irá abajo, en la carpeta «Contrato».', 'Goes below, into the “Contract” folder.'));
    add('wip', T('Kurzanleitung für dein Portal', 'Guía rápida de tu portal', 'Quick guide to your portal'), T('Kommt unten in den Ordner «Material».', 'Irá abajo, en la carpeta «Material».', 'Goes below, into the “Material” folder.'));
    if (sv.has('gastro')) {
      add('ok', T('Speisekarte per QR in 6 Sprachen', 'Carta por QR en 6 idiomas', 'QR menu in 6 languages'), T('Mit Allergenen, Fotos und «Passt dazu».', 'Con alérgenos, fotos y «Passt dazu».', 'With allergens, photos and “Passt dazu”.'), '#/gastro', 'karte');
      add('ok', T('QR-Codes für deine Tische', 'Códigos QR de tus mesas', 'QR codes for your tables'), T('Zum Ausdrucken unter Tische & QR.', 'Para imprimir en Mesas y QR.', 'To print under Tables & QR.'), '#/gastro', 'tische');
      add('ok', T('Service-App und Küche', 'App de sala y cocina', 'Service app and kitchen'), T('Bestellen am Tisch, getrennte Rechnung, Küchenbildschirm.', 'Pedir en mesa, cuenta dividida, pantalla de cocina.', 'Ordering at the table, split bill, kitchen screen.'), '#/gastro', 'app');
      add('ok', T('Bewertungen und Umsatz', 'Valoraciones y ventas', 'Reviews and sales'), T('Sterne deiner Gäste und Zahlen pro Tag.', 'Estrellas de tus clientes y cifras por día.', 'Guest stars and daily figures.'), '#/gastro', 'umsatz');
      add('wip', T('QR-Aufsteller für die Tische', 'Soportes QR para las mesas', 'QR table stands'), T('Wir bringen sie dir beim Start vorbei.', 'Te los llevamos al empezar.', 'We bring them when you start.'));
      add('soon', T('Reservierung per Telefon (KI)', 'Reservas por teléfono (IA)', 'Phone bookings (AI)'), T('Noch nicht verfügbar.', 'Todavía no está disponible.', 'Not available yet.'));
      add('soon', T('Anbindung an deine Kasse', 'Conexión con tu caja', 'Link to your till'), T('Noch nicht verfügbar.', 'Todavía no está disponible.', 'Not available yet.'));
    }
    if (sv.has('web')) add('ok', T('Deine Website', 'Tu web', 'Your website'), c.web_url ? E(c.web_url) : T('Wir pflegen sie für dich.', 'Te la cuidamos nosotros.', 'We look after it.'), c.web_url || '#/web');
    if (sv.has('anfragen')) add('ok', T('Anfrage-Autopilot', 'Autopiloto de consultas', 'Enquiry autopilot'), T('Antwortet auf Anfragen von deiner Website.', 'Responde a las consultas de tu web.', 'Answers enquiries from your website.'), '#/anfragen');
    if (sv.has('telefon')) add('ok', T('KI-Telefonassistent', 'Asistente telefónico IA', 'AI phone assistant'), T('Nimmt Anrufe an, wenn du keine Zeit hast.', 'Atiende llamadas cuando no puedes.', 'Takes calls when you can’t.'), '#/anrufe');
    if (sv.has('dienstplan')) add('ok', T('Dienstplan', 'Turnos', 'Rota'), T('Wer wann arbeitet.', 'Quién trabaja y cuándo.', 'Who works when.'), '#/dienstplan');
    if (sv.has('cc')) add('ok', T('WhatsApp mit KI', 'WhatsApp con IA', 'WhatsApp with AI'), T('Nachrichten von Kunden und Team an einem Ort.', 'Mensajes de clientes y equipo en un sitio.', 'Client and team messages in one place.'), '#/cc');
    if (sv.has('seo')) add('ok', T('Monatlicher Sichtbarkeits-Bericht', 'Informe mensual de visibilidad', 'Monthly visibility report'), T('Wie du bei Google gefunden wirst.', 'Cómo te encuentran en Google.', 'How people find you on Google.'), '#/seo');
    if (sv.has('finanz')) add('ok', T('Finanzübersicht', 'Resumen de finanzas', 'Finance overview'), T('Deine Zahlen auf einen Blick.', 'Tus cifras de un vistazo.', 'Your figures at a glance.'), '#/finanzen');
    if (sv.has('bewertungen')) add('ok', T('Google-Bewertungen', 'Reseñas de Google', 'Google reviews'), T('Mehr Sterne auf Google.', 'Más estrellas en Google.', 'More stars on Google.'), '#/bewertungen');
    return L;
  }

  function seccion() {
    const c = cli(); if (!c) return '';
    const L = lista(c), n = k => L.filter(x => x.est === k).length;
    return `<section class="panel ent"><div class="panel-b"><h2>${T('Was abWeb für dich vorbereitet hat', 'Lo que abWeb ha preparado para ti', 'What abWeb has prepared for you')}</h2>
<p class="mut">${n('ok')} ${EST.ok()} · ${n('wip')} ${EST.wip()} · ${n('soon')} ${EST.soon()}</p>
<ul class="ent-l">${L.map(x => `<li class="ent-${x.est}"><span class="ent-e">${EST[x.est]()}</span><div><b>${x.t}</b><small>${x.s}</small></div>${x.href ? `<a class="btn sm" href="${E(x.href)}"${x.gat ? ` data-gat="${x.gat}"` : ''}${/^https?:/.test(x.href) ? ' target="_blank" rel="noopener"' : ''}>${T('Öffnen', 'Abrir', 'Open')}</a>` : ''}</li>`).join('')}</ul>
<p class="mut small">${T('Deine Dateien (Verträge, Fotos, Material) findest du darunter.', 'Tus archivos (contratos, fotos, material) están aquí debajo.', 'Your files (contracts, photos, material) are below.')}</p></div></section>`;
  }

  // Menú: la página de documentos entra en el menú con su nombre nuevo
  const prevRail = rail;
  rail = function () {
    let h = prevRail.apply(this, arguments);
    if (!esCliente() || h.includes('href="#/docs"')) return h;
    const a = `<a href="#/docs"${S.view === 'docs' ? ' aria-current="page"' : ''}><i class="wpi"><svg class="wps" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"></path></svg></i><span class="mt"><b>${titulo()}</b><small>${T('Alles, was wir für dich machen', 'Todo lo que hacemos para ti', 'Everything we make for you')}</small></span></a>`;
    const i = h.indexOf('<div class="mgin">');
    return i < 0 ? h : h.slice(0, i + 18) + a + h.slice(i + 18);
  };

  // Página: título nuevo y la lista arriba
  const prevVP = viewPortal;
  viewPortal = function () {
    let h = prevVP.apply(this, arguments);
    if (S.view !== 'docs' || !esCliente() || h.includes('class="panel ent"')) return h;
    h = h.replace(/<h1>[^<]*<\/h1>/, `<h1>${titulo()}</h1>`);
    const i = h.indexOf('<div class="head">'); const j = i >= 0 ? h.indexOf('</div></div>', i) : -1;
    if (j >= 0) return h.slice(0, j + 12) + seccion() + h.slice(j + 12);
    const w = h.indexOf('<div class="wrap">'); return w < 0 ? h : h.slice(0, w + 18) + seccion() + h.slice(w + 18);
  };

  const st = document.createElement('style');
  st.textContent = `.ent h2{margin:0 0 4px}.ent-l{list-style:none;margin:14px 0;padding:0;display:grid;gap:8px}
.ent-l li{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.1)}
.ent-l li div{flex:1;min-width:0}.ent-l b{display:block}.ent-l small{display:block;opacity:.75;overflow-wrap:anywhere}
.ent-e{flex:none;font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;min-width:92px;text-align:center}
.ent-ok .ent-e{background:#C7F36B;color:#0b1020}.ent-wip .ent-e{background:rgba(47,123,255,.25);color:#cfe0ff}.ent-soon .ent-e{border:1px dashed rgba(255,255,255,.35);opacity:.8}
.ent-soon b{opacity:.75}
@media(max-width:600px){.ent-l li{flex-wrap:wrap}.ent-e{min-width:0}}`;
  document.head.appendChild(st);
})();

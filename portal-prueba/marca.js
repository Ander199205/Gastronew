/* abWeb Portal · Paquete de marca de cada empresa (17-12).
   Una sola «Marke» por empresa (logo subido o creado, colores, letra, datos de la empresa) que
   leen la página de acceso, la invitación, los presupuestos, las facturas, los emails y la página
   donde los clientes de la empresa aceptan un presupuesto.
   Vive dentro de «Eigener Auftritt» (#/adresse) como pestañas nuevas: Marke, Dokumente, E-Mails.
   Guarda en el mismo sitio que ya usa el portal (ecDB().brand[cid]), así lo existente lo lee solo.
   Enviar: el portal no envía nada; llama a n8n («marca.enviar»). En la prueba queda en un registro. */
(function () {
  'use strict';
  if (typeof viewPortal !== 'function' || typeof ecBrand !== 'function' || typeof ecDB !== 'function') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : de);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Super Admin: su propia marca (abWeb) en #/marke. Nunca la de un cliente.
  const adm = () => typeof xEsAdminPanel === 'function' && xEsAdminPanel();
  const cid = () => { if (adm()) return 'abweb'; try { return ecCid(); } catch (_) { return ''; } };
  const ABWEB = { razon: 'abWeb solutions', gf: 'Ander Bautista Martinez', addr: 'Neuwiesenstraße 59, 74078 Heilbronn', tel: '0178 4784965', mail: 'info@abwebsolutions.cloud', web: 'https://abwebsolutions.cloud' };
  const jefe = () => !(typeof ecIsStaff === 'function' && ecIsStaff());
  const prueba = () => typeof DEMO_MODO !== 'undefined' && !!DEMO_MODO;
  const toastM = m => (typeof toast === 'function' ? toast(m) : console.log(m));
  const mix = (h, t) => (typeof ecMix === 'function' ? ecMix(h, t) : h);

  // ------------------------------------------------------------ datos
  const FONTS = { modern: ['Modern', "'Inter',system-ui,'Segoe UI',Arial,sans-serif"], klar: ['Klar', "'Space Grotesk','Inter',system-ui,Arial,sans-serif"], klassisch: ['Klassisch', "Georgia,'Times New Roman',serif"] };
  const DOCS = () => [['angebot', T('Angebot', 'Presupuesto', 'Quote')], ['ab', T('Auftragsbestätigung', 'Confirmación de pedido', 'Order confirmation')], ['rechnung', T('Rechnung', 'Factura', 'Invoice')],
    ['mahnung', T('Zahlungserinnerung', 'Recordatorio de pago', 'Payment reminder')], ['gutschrift', T('Gutschrift', 'Abono', 'Credit note')]];
  const DOCTXT = {
    angebot: ['vielen Dank für deine Anfrage. Gerne bieten wir dir folgende Leistungen an:', 'Das Angebot gilt {gueltig} Tage. Wir freuen uns auf deine Zusage.'],
    ab: ['vielen Dank für deinen Auftrag. Hiermit bestätigen wir:', 'Wir melden uns zum Start. Bei Fragen sind wir jederzeit für dich da.'],
    rechnung: ['vielen Dank für deinen Auftrag. Wir berechnen dir folgende Leistungen:', 'Bitte überweise den Betrag innerhalb von {tage} Tagen auf das unten genannte Konto.'],
    mahnung: ['sicher ist es dir nur durchgerutscht: Für die folgende Rechnung haben wir noch keinen Zahlungseingang gefunden.', 'Bitte überweise den offenen Betrag in den nächsten 7 Tagen. Hast du schon gezahlt? Dann ist diese Nachricht erledigt.'],
    gutschrift: ['wir schreiben dir folgenden Betrag gut:', 'Der Betrag wird mit deiner nächsten Rechnung verrechnet oder auf dein Konto überwiesen.'] };
  const MAILS = () => [
    ['angebot', T('Angebot verschickt', 'Presupuesto enviado', 'Quote sent'), 'Dein Angebot von {firma}', 'anbei findest du unser Angebot {nummer} über {betrag}.\n\nDu kannst es online ansehen und mit einem Klick annehmen.', 'Angebot ansehen'],
    ['angenommen', T('Angebot angenommen', 'Presupuesto aceptado', 'Quote accepted'), 'Danke für deine Zusage, {vorname}!', 'wir haben deine Zusage zu Angebot {nummer} erhalten. Wir melden uns in Kürze mit den nächsten Schritten.', 'Auftrag ansehen'],
    ['rechnung', T('Rechnung', 'Factura', 'Invoice'), 'Rechnung {nummer} von {firma}', 'anbei erhältst du die Rechnung {nummer} über {betrag}, fällig am {faellig}.\n\nVielen Dank für die gute Zusammenarbeit!', 'Rechnung öffnen'],
    ['erinnerung', T('Zahlungserinnerung', 'Recordatorio de pago', 'Payment reminder'), 'Kleine Erinnerung: Rechnung {nummer}', 'sicher ist es dir nur durchgerutscht: Die Rechnung {nummer} über {betrag} war am {faellig} fällig.\n\nHast du schon gezahlt? Dann ist diese Nachricht erledigt.', 'Rechnung öffnen'],
    ['termin', T('Termin bestätigt', 'Cita confirmada', 'Appointment confirmed'), 'Dein Termin am {datum}', 'dein Termin am {datum} um {uhrzeit} ist bestätigt. Wir freuen uns auf dich!\n\nFalls etwas dazwischenkommt, sag uns einfach kurz Bescheid.', 'Termin ansehen'],
    ['willkommen', T('Willkommen (neuer Kunde)', 'Bienvenida (cliente nuevo)', 'Welcome (new client)'), 'Willkommen bei {firma}', 'schön, dass du da bist! Ab jetzt findest du deine Angebote, Rechnungen und Termine an einem Ort.', 'Zu meinem Bereich']];
  const EJ = { vorname: 'Lena', nummer: 'AN-2026-0042', betrag: '1.249,50 €', faellig: '31.12.2026', datum: '22.12.2026', uhrzeit: '10:30', gueltig: 30, tage: 14 };

  function marca() {
    let b = {}; try { b = ecBrand(ecDB(), cid()); } catch (_) {}
    if (cid() === 'abweb') b = Object.assign({ firma: 'abWeb solutions', col: '#1f6ae6' }, b, { f: Object.assign({}, ABWEB, b.f || {}) });
    const f = Object.assign({ razon: b.firma || '', addr: b.addr || '', stnr: '', ustid: '', iban: '', bic: '', bank: '', tel: b.tel || '', web: '', mail: '', gf: '', hr: '', klein: false }, b.f || {});
    const doc = Object.assign({ kopf: 'links', zahl: 14, gueltig: 30, nr: { angebot: 'AN-{jahr}-', rechnung: 'RE-{jahr}-' } }, b.doc || {});
    doc.txt = Object.assign({}, DOCTXT, doc.txt || {});
    const mails = {}; MAILS().forEach(([k, , s, t, btn]) => { mails[k] = Object.assign({ betreff: s, anrede: 'Hallo {vorname},', text: t, button: btn }, (b.mails || {})[k] || {}); });
    return { firma: b.firma || f.razon, logo: b.logo || '', col: b.col || '#2563eb', acc: b.acc || mix(b.col || '#2563eb', 0.85), font: FONTS[b.font] ? b.font : 'modern', gruss: b.gruss || 'Viele Grüße', sig: b.sig || '', f, doc, mails, versiones: b.versiones || [], log: b.log || [], lg: b.lg || null };
  }
  function guardar(patch, msg) {
    const s = ecDB(), c = cid(); if (!c) return; s.brand = s.brand || {}; const cur = s.brand[c] || {};
    const snap = JSON.parse(JSON.stringify(Object.assign({}, cur, { versiones: undefined, log: undefined })));
    const vers = (cur.versiones || []).slice(0, 9); if (patch.__version) { vers.unshift({ fecha: new Date().toISOString(), snap }); delete patch.__version; }
    s.brand[c] = Object.assign(cur, patch, { versiones: vers }); if (typeof ecSave === 'function') ecSave(s); else localStorage.setItem('abweb-ec', JSON.stringify(s));
    if (msg) toastM(msg);
  }
  const fill = (t, m, d) => String(t || '').replace(/\{(\w+)\}/g, (x, k) => k === 'firma' ? m.firma : (d && d[k] != null ? d[k] : EJ[k] != null ? EJ[k] : x));

  // Contraste (WCAG) para avisar si el texto blanco no se lee sobre el color.
  const lum = h => { const n = parseInt(String(h).slice(1), 16); if (isNaN(n)) return 0; return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // ------------------------------------------------------------ creador de logo
  const SIMB = {
    keins: '', kreis: '<circle cx="0" cy="0" r="17" fill="none" stroke="currentColor" stroke-width="5"/>', blatt: '<path d="M-14 12C-14-8 2-16 16-16c0 18-10 30-30 28z" fill="currentColor"/>',
    haus: '<path d="M-16 2 0-13 16 2v14h-11v-9h-10v9h-11z" fill="currentColor"/>', stern: '<path d="m0-18 5 11 12 1-9 8 3 12L0 8l-11 6 3-12-9-8 12-1z" fill="currentColor"/>',
    herz: '<path d="M0 15S-17 4-17-6a9 9 0 0 1 17-4 9 9 0 0 1 17 4C17 4 0 15 0 15z" fill="currentColor"/>', welle: '<path d="M-18 4c6-8 12-8 18 0s12 8 18 0M-18-6c6-8 12-8 18 0s12 8 18 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
    blitz: '<path d="M3-18-12 3h10l-3 15 15-21H0z" fill="currentColor"/>', schere: '<g fill="none" stroke="currentColor" stroke-width="4"><circle cx="-9" cy="10" r="6"/><circle cx="9" cy="10" r="6"/><path d="M-5 5 12-16M5 5-12-16"/></g>' };
  function logoSvg(m, o) {
    const ini = (o.txt || m.firma || 'A').trim(), col = m.col, fam = FONTS[m.font][1].replace(/'/g, '');
    const badge = o.form === 'ohne' ? '' : o.form === 'rund' ? `<circle cx="50" cy="50" r="42" fill="${col}"/>` : `<rect x="8" y="8" width="84" height="84" rx="20" fill="${col}"/>`;
    const fg = o.form === 'ohne' ? col : '#fff';
    const inner = o.simb && o.simb !== 'keins' ? `<g transform="translate(50 50) scale(1.5)" style="color:${fg}">${SIMB[o.simb]}</g>` : `<text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-family="${fam}" font-weight="700" font-size="${ini.length > 2 ? 26 : 38}" fill="${fg}">${E(ini.slice(0, 3).toUpperCase())}</text>`;
    const nm = o.name !== false ? `<text x="112" y="${o.sub ? 46 : 58}" font-family="${fam}" font-weight="700" font-size="34" fill="#17253a">${E(m.firma)}</text>${o.sub ? `<text x="113" y="76" font-family="${fam}" font-size="17" letter-spacing="2" fill="#64758b">${E(o.sub.toUpperCase())}</text>` : ''}` : '';
    const w = o.name !== false ? Math.max(320, 130 + m.firma.length * 19) : 100;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 100" width="${w}" height="100">${badge}${inner}${nm}</svg>`;
  }
  const svgUrl = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  function svgAPng(svg, cb) { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), k = 480 / img.width; c.width = 480; c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL('image/png')); }; img.onerror = () => cb(svgUrl(svg)); img.src = svgUrl(svg); }
  const bajar = (url, nombre) => { const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); };

  // ------------------------------------------------------------ documentos
  const eur = n => (+n || 0).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const ejemploDoc = tipo => ({ tipo, nummer: tipo === 'angebot' ? 'AN-2026-0042' : tipo === 'rechnung' || tipo === 'mahnung' ? 'RE-2026-0107' : tipo === 'gutschrift' ? 'GS-2026-0003' : 'AB-2026-0018',
    datum: new Date().toLocaleDateString('de-DE'), kunde: { name: 'Bäckerei Sonne GmbH', person: 'Lena Sonne', addr: 'Marktplatz 3\n74072 Heilbronn' },
    pos: [{ txt: 'Website mit 5 Seiten', menge: 1, preis: 890 }, { txt: 'Wartung & Hosting (Monat)', menge: 1, preis: 29 }, { txt: 'Beratung (Stunde)', menge: 2.5, preis: 40 }], iva: 19 });
  function pflicht(m, tipo) {
    const f = m.f, falta = [];
    if (!f.razon) falta.push(T('Name des Unternehmens', 'Nombre de la empresa', 'Company name'));
    if (!f.addr) falta.push(T('Anschrift', 'Dirección', 'Address'));
    if (['rechnung', 'gutschrift', 'mahnung'].includes(tipo)) {
      if (!f.stnr && !f.ustid) falta.push(T('Steuernummer oder USt-IdNr.', 'Steuernummer o USt-IdNr.', 'Tax number or VAT ID'));
      if (!f.iban) falta.push('IBAN');
    }
    return falta;
  }
  function docHtml(m, d) {
    const fam = FONTS[m.font][1], col = m.col, f = m.f, t = m.doc.txt[d.tipo] || ['', ''], nombre = (DOCS().find(x => x[0] === d.tipo) || [, ''])[1];
    const neto = d.pos.reduce((s, p) => s + p.menge * p.preis, 0), iva = m.f.klein ? 0 : Math.round(neto * d.iva) / 100, total = neto + iva;
    const logo = m.logo ? `<img src="${E(m.logo)}" alt="${E(m.firma)}" style="max-height:56px;max-width:220px">` : `<b style="font-size:22px;color:${col}">${E(m.firma)}</b>`;
    const remit = `${E(f.razon || m.firma)} · ${E((f.addr || '').replace(/\n/g, ', '))}`;
    const kopf = m.doc.kopf === 'band' ? `<div style="background:${col};margin:-40px -48px 28px;padding:22px 48px;display:flex;justify-content:space-between;align-items:center">${m.logo ? `<span style="background:#fff;border-radius:10px;padding:6px 10px">${logo}</span>` : `<b style="font-size:22px;color:#fff">${E(m.firma)}</b>`}<span style="color:#fff;font-weight:700;font-size:20px">${E(nombre)}</span></div>`
      : `<div style="display:flex;justify-content:${m.doc.kopf === 'mitte' ? 'center' : 'space-between'};align-items:center;border-bottom:3px solid ${col};padding-bottom:14px;margin-bottom:24px">${logo}${m.doc.kopf === 'mitte' ? '' : `<span style="font-weight:700;font-size:20px;color:${col}">${E(nombre)}</span>`}</div>`;
    const filas = d.pos.map((p, i) => `<tr><td style="padding:8px 4px;border-bottom:1px solid #e3e7ee">${i + 1}</td><td style="padding:8px 4px;border-bottom:1px solid #e3e7ee">${E(p.txt)}</td><td style="padding:8px 4px;border-bottom:1px solid #e3e7ee;text-align:right">${String(p.menge).replace('.', ',')}</td><td style="padding:8px 4px;border-bottom:1px solid #e3e7ee;text-align:right">${eur(p.preis)}</td><td style="padding:8px 4px;border-bottom:1px solid #e3e7ee;text-align:right">${eur(p.menge * p.preis)}</td></tr>`).join('');
    const tx = s => E(fill(s, m, { gueltig: m.doc.gueltig, tage: m.doc.zahl })).replace(/\n/g, '<br>');
    const pie = [[E(f.razon || m.firma), E(f.addr).replace(/\n/g, '<br>'), f.gf ? 'Inhaber/GF: ' + E(f.gf) : ''], [f.tel ? 'Tel. ' + E(f.tel) : '', E(f.mail), E(f.web)], [f.stnr ? 'St.-Nr. ' + E(f.stnr) : '', f.ustid ? 'USt-IdNr. ' + E(f.ustid) : '', E(f.hr)], [E(f.bank), f.iban ? 'IBAN ' + E(f.iban) : '', f.bic ? 'BIC ' + E(f.bic) : '']]
      .map(c => `<div>${c.filter(Boolean).join('<br>')}</div>`).join('');
    return `<div class="mk-a4" style="font-family:${fam};color:#17253a;background:#fff;padding:40px 48px;font-size:13px;line-height:1.5">${kopf}
      <div style="font-size:10px;color:#64758b;text-decoration:underline;margin-bottom:6px">${remit}</div>
      <div style="display:flex;justify-content:space-between;gap:20px;margin-bottom:26px"><div>${E(d.kunde.name)}<br>${E(d.kunde.person)}<br>${E(d.kunde.addr).replace(/\n/g, '<br>')}</div>
      <div style="text-align:right"><b>${E(nombre)} ${E(d.nummer)}</b><br>${T('Datum', 'Fecha', 'Date')}: ${E(d.datum)}${d.tipo === 'rechnung' ? `<br>${T('Leistungsdatum', 'Fecha del servicio', 'Service date')}: ${E(d.datum)}` : ''}</div></div>
      <p>Hallo ${E(d.kunde.person.split(' ')[0])},</p><p>${tx(t[0])}</p>
      <table style="width:100%;border-collapse:collapse;margin:14px 0"><thead><tr style="color:${col};text-align:left"><th style="padding:6px 4px;border-bottom:2px solid ${col}">#</th><th style="padding:6px 4px;border-bottom:2px solid ${col}">${T('Leistung', 'Concepto', 'Item')}</th><th style="padding:6px 4px;border-bottom:2px solid ${col};text-align:right">${T('Menge', 'Cant.', 'Qty')}</th><th style="padding:6px 4px;border-bottom:2px solid ${col};text-align:right">${T('Einzelpreis', 'Precio', 'Price')}</th><th style="padding:6px 4px;border-bottom:2px solid ${col};text-align:right">${T('Gesamt', 'Importe', 'Total')}</th></tr></thead><tbody>${filas}</tbody></table>
      <table style="margin-left:auto;min-width:240px"><tr><td>${T('Netto', 'Neto', 'Net')}</td><td style="text-align:right">${eur(neto)}</td></tr>${m.f.klein ? '' : `<tr><td>${T('USt.', 'IVA', 'VAT')} ${d.iva} %</td><td style="text-align:right">${eur(iva)}</td></tr>`}<tr><td style="font-weight:700;border-top:2px solid ${col};padding-top:4px">${T('Gesamt', 'Total', 'Total')}</td><td style="font-weight:700;border-top:2px solid ${col};padding-top:4px;text-align:right">${eur(total)}</td></tr></table>
      ${m.f.klein ? `<p style="font-size:11px;color:#64758b">Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</p>` : ''}<p>${tx(t[1])}</p><p>${E(m.gruss)}<br>${E((m.sig || '').split('\n')[0] || m.firma)}</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;border-top:1px solid #e3e7ee;margin-top:30px;padding-top:10px;font-size:9.5px;color:#64758b">${pie}</div></div>`;
  }
  function imprimir(html, titulo) { const w = window.open('', '_blank'); if (!w) { toastM(T('Bitte Pop-ups erlauben.', 'Permite las ventanas emergentes.', 'Please allow pop-ups.')); return; }
    w.document.write(`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${E(titulo)}</title><style>@page{size:A4;margin:0}body{margin:0}.mk-a4{min-height:297mm;box-sizing:border-box}</style></head><body>${html}<script>setTimeout(function(){print()},300)<\/script></body></html>`); w.document.close(); }

  // ------------------------------------------------------------ emails
  function mailHtml(m, k, d) {
    const t = m.mails[k], fam = FONTS[m.font][1], col = m.col, dd = Object.assign({}, EJ, d || {});
    const par = fill(t.text, m, dd).split(/\n\s*\n/).map(p => `<p style="margin:0 0 12px">${E(p).replace(/\n/g, '<br>')}</p>`).join('');
    const f = m.f, logo = m.logo ? `<img src="${E(m.logo)}" alt="${E(m.firma)}" style="max-height:40px;max-width:180px;background:#fff;border-radius:8px;padding:4px 8px">` : `<b style="font-size:18px">${E(m.firma)}</b>`;
    return `<div class="mk-mail" style="background:#eef2f7;padding:18px;font-family:${fam}"><div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e3e7ee">
      <div style="background:${col};color:#fff;padding:16px 22px;display:flex;align-items:center;gap:12px">${logo}${m.logo ? `<b style="font-size:16px">${E(m.firma)}</b>` : ''}</div>
      <div style="padding:22px;color:#17253a;font-size:15px;line-height:1.6"><p style="margin:0 0 12px;font-weight:700">${E(fill(t.anrede, m, dd))}</p>${par}
      ${t.button ? `<p style="margin:18px 0"><span style="display:inline-block;background:${col};color:#fff;border-radius:10px;padding:12px 20px;font-weight:700">${E(t.button)}</span></p>` : ''}
      <p style="margin:18px 0 0">${E(m.gruss)}<br><b>${E((m.sig || '').split('\n')[0] || m.firma)}</b></p></div>
      <div style="background:${m.acc};color:#334155;font-size:11.5px;padding:12px 22px">${E(f.razon || m.firma)}${f.addr ? ' · ' + E(f.addr.replace(/\n/g, ', ')) : ''}${f.tel ? ' · ' + E(f.tel) : ''}${f.web ? ' · ' + E(f.web) : ''}</div></div></div>`;
  }

  // ------------------------------------------------------------ envío vía n8n
  async function enviar(plantilla, para, datos) {
    const m = marca(), c = cid(), item = { id: 'mk' + Date.now().toString(36), fecha: new Date().toISOString(), plantilla, para, estado: 'pendiente' };
    const payload = { empresa_id: c, plantilla, para, datos, marca: { firma: m.firma, logo: m.logo, col: m.col, acc: m.acc, font: m.font, gruss: m.gruss, sig: m.sig, f: m.f, mail: m.mails[plantilla] || null, doc: m.doc } };
    if (prueba()) item.estado = 'prueba';
    else { try { const j = await portal('marca.enviar', payload); item.estado = j && j.ok ? 'enviado' : 'error'; item.detalle = j && (j.codigo || ''); } catch (e) { item.estado = 'error'; item.detalle = String(e.message || e); } }
    const log = [item].concat(m.log).slice(0, 30); guardar({ log });
    return item;
  }
  window.abwebMarca = { marca, docHtml, mailHtml, enviar, logoSvg, pflicht, ejemploDoc };

  // ------------------------------------------------------------ página (pestañas en «Eigener Auftritt»)
  const TABS = () => [['marke', T('Marke', 'Marca', 'Brand')], ['doks', T('Dokumente', 'Documentos', 'Documents')], ['mails', T('E-Mails an Kunden', 'Emails a clientes', 'Client emails')]];
  const inp = (id, l, v, x) => `<div class="field"><label for="${id}">${l}</label><input id="${id}" value="${E(v)}" ${x || ''}></div>`;
  const ta = (id, l, v, r) => `<div class="field mk-span"><label for="${id}">${l}</label><textarea id="${id}" rows="${r || 3}">${E(v)}</textarea></div>`;

  function pMarke(m) {
    const lg = Object.assign({ txt: '', simb: 'keins', form: 'eckig', sub: '' }, S.mkLg || m.lg || {});
    const cw = contraste('#ffffff', m.col);
    return `<div class="mk-grid"><section class="panel mk-p"><h2>${T('Logo', 'Logo', 'Logo')}</h2>
      <div class="mk-logo">${m.logo ? `<img src="${E(m.logo)}" alt="Logo">` : `<span class="mut">${T('Noch kein Logo', 'Aún sin logo', 'No logo yet')}</span>`}</div>
      <div class="mk-row"><label class="btn small">${T('Eigenes Logo hochladen', 'Subir mi logo', 'Upload my logo')}<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" data-eclogo="1" hidden></label>${m.logo ? `<button type="button" class="btn small ghost" data-mk="logo-del">${T('Logo entfernen', 'Quitar logo', 'Remove logo')}</button>` : ''}</div>
      <p class="small mut">${T('PNG, JPG oder SVG, am besten mit transparentem Hintergrund. Es wird für E-Mail, Dokumente und das kleine Symbol angepasst.', 'PNG, JPG o SVG, mejor con fondo transparente. Se adapta al email, los documentos y el icono pequeño.', 'PNG, JPG or SVG, ideally transparent.')}</p>
      <details class="mk-crea" ${S.mkCrea ? 'open' : ''} data-mk-crea><summary><b>${T('Kein Logo? Hier eins erstellen', '¿Sin logo? Créalo aquí', 'No logo? Create one here')}</b></summary>
        <div class="mk-f2">${inp('mk-lg-txt', T('Buchstaben oder kurzer Name', 'Letras o nombre corto', 'Letters or short name'), lg.txt, 'maxlength="3" placeholder="' + E((m.firma || 'AB').split(/\s+/).map(w => w[0]).join('').slice(0, 2)) + '" data-mklg')}${inp('mk-lg-sub', T('Zusatz unter dem Namen', 'Texto bajo el nombre', 'Tagline'), lg.sub, 'maxlength="28" placeholder="z. B. Services" data-mklg')}</div>
        <p class="small"><b>${T('Symbol', 'Símbolo', 'Symbol')}</b></p><div class="mk-simb">${Object.keys(SIMB).map(k => `<button type="button" data-mk-simb="${k}" aria-pressed="${lg.simb === k}" title="${k}">${k === 'keins' ? 'Aa' : `<svg viewBox="-25 -25 50 50" width="28" height="28" style="color:currentColor">${SIMB[k]}</svg>`}</button>`).join('')}</div>
        <p class="small"><b>${T('Form', 'Forma', 'Shape')}</b></p><div class="seg" role="group">${[['eckig', T('Eckig', 'Cuadrada', 'Square')], ['rund', T('Rund', 'Redonda', 'Round')], ['ohne', T('Ohne Fläche', 'Sin fondo', 'No badge')]].map(([k, l]) => `<button type="button" data-mk-shape="${k}" aria-pressed="${lg.form === k}">${l}</button>`).join('')}</div>
        <div class="mk-lgprev">${logoSvg(m, lg)}</div>
        <div class="mk-row"><button type="button" class="btn small primary" data-mk="lg-usar">${T('Als mein Logo verwenden', 'Usar como mi logo', 'Use as my logo')}</button><button type="button" class="btn small" data-mk="lg-svg">SVG</button><button type="button" class="btn small" data-mk="lg-png">PNG</button></div></details></section>
      <section class="panel mk-p"><h2>${T('Farben & Schrift', 'Colores y letra', 'Colours & font')}</h2>
      <div class="mk-f2"><div class="field"><label for="mk-col">${T('Hauptfarbe', 'Color principal', 'Main colour')}</label><input id="mk-col" type="color" value="${E(m.col)}" data-mkcol="col"></div><div class="field"><label for="mk-acc">${T('Akzentfarbe (Flächen)', 'Color de acento (fondos)', 'Accent (backgrounds)')}</label><input id="mk-acc" type="color" value="${E(m.acc)}" data-mkcol="acc"></div></div>
      <p class="small ${cw < 4.5 ? 'mk-warn' : 'mut'}">${cw < 4.5 ? '⚠ ' + T('Weiße Schrift ist auf dieser Hauptfarbe schwer lesbar', 'El texto blanco se lee mal sobre este color', 'White text is hard to read on this colour') + ` (${cw.toFixed(1)}:1). ` + T('Nimm eine dunklere Farbe.', 'Elige un color más oscuro.', 'Pick a darker colour.') : '✓ ' + T('Gut lesbar', 'Se lee bien', 'Readable') + ` (${cw.toFixed(1)}:1)`}</p>
      <p class="small"><b>${T('Schrift', 'Letra', 'Font')}</b></p><div class="mk-fonts">${Object.entries(FONTS).map(([k, [n, fam]]) => `<button type="button" data-mk-font="${k}" aria-pressed="${m.font === k}" style="font-family:${fam}"><b>${n}</b><span>${E(m.firma || 'Aa Bb')}</span></button>`).join('')}</div></section>
      <section class="panel mk-p mk-span2"><h2>${T('Firmendaten (einmal eintragen, überall genutzt)', 'Datos de la empresa (una vez, en todas partes)', 'Company details (once, everywhere)')}</h2>
      <form class="mk-f4" data-mk-form="firma">${inp('mk-f-razon', T('Firmenname', 'Razón social', 'Legal name'), m.f.razon)}${inp('mk-f-gf', T('Inhaber/in oder Geschäftsführung', 'Titular o gerencia', 'Owner / MD'), m.f.gf)}
        <div class="field mk-span"><label for="mk-f-addr">${T('Anschrift', 'Dirección', 'Address')}</label><textarea id="mk-f-addr" rows="2">${E(m.f.addr)}</textarea></div>
        ${inp('mk-f-tel', T('Telefon', 'Teléfono', 'Phone'), m.f.tel, 'type="tel"')}${inp('mk-f-mail', 'E-Mail', m.f.mail, 'type="email"')}${inp('mk-f-web', 'Website', m.f.web)}${inp('mk-f-hr', T('Handelsregister (optional)', 'Registro mercantil (opcional)', 'Register (optional)'), m.f.hr, 'placeholder="HRB 12345, Amtsgericht Stuttgart"')}
        ${inp('mk-f-stnr', 'Steuernummer', m.f.stnr)}${inp('mk-f-ustid', 'USt-IdNr.', m.f.ustid, 'placeholder="DE123456789"')}${inp('mk-f-iban', 'IBAN', m.f.iban)}${inp('mk-f-bic', 'BIC', m.f.bic)}${inp('mk-f-bank', 'Bank', m.f.bank)}
        <label class="mk-ck mk-span"><input type="checkbox" id="mk-f-klein" ${m.f.klein ? 'checked' : ''}> ${T('Kleinunternehmer (§ 19 UStG): ohne Umsatzsteuer', 'Pequeña empresa (§ 19 UStG): sin IVA', 'Small business (§ 19 UStG): no VAT')}</label>
        <div class="mk-row mk-span"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form></section>
      <section class="panel mk-p mk-span2"><div class="panel-h"><div><h2>${T('So sieht es überall aus', 'Así se ve en todas partes', 'How it looks everywhere')}</h2><p class="mut">${T('Anmeldeseite, Einladung, Angebot und E-Mail lesen dieselbe Marke. Änderst du sie hier, ändert sich alles.', 'Acceso, invitación, presupuesto y email leen la misma marca. Si la cambias aquí, cambia todo.', 'Sign-in, invitation, quote and email read the same brand.')}</p></div></div>
      <div class="mk-todo"><div><p class="small"><b>${T('Angebot', 'Presupuesto', 'Quote')}</b></p><div class="mk-mini">${docHtml(m, ejemploDoc('angebot'))}</div></div><div><p class="small"><b>E-Mail</b></p><div class="mk-mini mk-mini-m">${mailHtml(m, 'angebot')}</div></div></div>
      ${m.versiones.length ? `<details class="mk-vers"><summary>${T('Frühere Versionen', 'Versiones anteriores', 'Earlier versions')} (${m.versiones.length})</summary><ul>${m.versiones.map((v, i) => `<li>${E(new Date(v.fecha).toLocaleString('de-DE'))} <button type="button" class="btn small" data-mk-ver="${i}">${T('Zurückholen', 'Recuperar', 'Restore')}</button></li>`).join('')}</ul></details>` : ''}</section></div>`;
  }

  function pDoks(m) {
    const tipo = S.mkDoc || 'angebot', t = m.doc.txt[tipo], falta = pflicht(m, tipo);
    return `<div class="mk-grid"><section class="panel mk-p"><h2>${T('Vorlage', 'Plantilla', 'Template')}</h2>
      <div class="seg mk-wrap" role="group">${DOCS().map(([k, l]) => `<button type="button" data-mk-doc="${k}" aria-pressed="${tipo === k}">${l}</button>`).join('')}</div>
      <p class="small"><b>${T('Kopf', 'Cabecera', 'Header')}</b></p><div class="seg" role="group">${[['links', T('Logo links', 'Logo a la izquierda', 'Logo left')], ['mitte', T('Logo mittig', 'Logo centrado', 'Logo centred')], ['band', T('Farbband', 'Banda de color', 'Colour band')]].map(([k, l]) => `<button type="button" data-mk-kopf="${k}" aria-pressed="${m.doc.kopf === k}">${l}</button>`).join('')}</div>
      <form data-mk-form="doc" data-tipo="${tipo}">${ta('mk-d-intro', T('Text am Anfang', 'Texto al principio', 'Opening text'), t[0], 3)}${ta('mk-d-fin', T('Text am Ende', 'Texto al final', 'Closing text'), t[1], 3)}
        <div class="mk-f2">${inp('mk-d-zahl', T('Zahlungsziel (Tage)', 'Plazo de pago (días)', 'Payment terms (days)'), m.doc.zahl, 'type="number" min="0" max="90"')}${inp('mk-d-gueltig', T('Angebot gültig (Tage)', 'Validez del presupuesto (días)', 'Quote valid (days)'), m.doc.gueltig, 'type="number" min="1" max="180"')}</div>
        <p class="small mut">${T('Platzhalter', 'Marcadores', 'Placeholders')}: {firma} {tage} {gueltig}</p>
        <div class="mk-row"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button><button type="button" class="btn" data-mk="pdf">${T('Als PDF ansehen', 'Ver como PDF', 'View as PDF')}</button></div></form>
      ${falta.length ? `<div class="mk-falta"><b>⚠ ${T('Für eine gültige', 'Para que sea válida la', 'For a valid')} ${E((DOCS().find(x => x[0] === tipo) || [, ''])[1])} ${T('fehlt noch', 'falta', 'still missing')}:</b><ul>${falta.map(x => `<li>${E(x)}</li>`).join('')}</ul><button type="button" class="btn small" data-mk-tab="marke">${T('In «Marke» ergänzen', 'Completar en «Marca»', 'Complete in «Brand»')}</button></div>` : `<p class="small mk-ok">✓ ${T('Alle Pflichtangaben sind da (§ 14 UStG).', 'Están todos los datos obligatorios (§ 14 UStG).', 'All mandatory details present.')}</p>`}
      <p class="small mut">${T('Rechnest du mit Lexware Office ab, kommt die Rechnung selbst mit dem Layout aus Lexware (dort Logo hochladen). Diese Vorlagen gelten dann für Angebote, Erinnerungen und die E-Mails dazu.', 'Si facturas con Lexware Office, la factura sale con el diseño de Lexware (sube allí tu logo). Estas plantillas valen entonces para presupuestos, recordatorios y sus emails.', 'If you invoice with Lexware Office, the invoice uses Lexware’s layout.')}</p></section>
      <section class="panel mk-p"><h2>${T('Vorschau', 'Vista previa', 'Preview')}</h2><div class="mk-a4w">${docHtml(m, ejemploDoc(tipo))}</div></section></div>`;
  }

  function pMails(m) {
    const k = S.mkMail || 'angebot', t = m.mails[k], dev = S.mkDev === 'mobil' ? 'mobil' : 'desk';
    const log = m.log.slice(0, 8);
    return `<div class="mk-grid"><section class="panel mk-p"><h2>${T('Vorlagen', 'Plantillas', 'Templates')}</h2>
      <ul class="mk-list">${MAILS().map(([kk, l]) => `<li><button type="button" data-mk-mail="${kk}" aria-current="${k === kk}">${E(l)}</button></li>`).join('')}<li><button type="button" data-ect="mail">${T('Einladung ans Team', 'Invitación al equipo', 'Team invitation')} ↗</button></li></ul>
      <form data-mk-form="mail" data-k="${k}">${inp('mk-m-betreff', T('Betreff', 'Asunto', 'Subject'), t.betreff, 'maxlength="120"')}${inp('mk-m-anrede', T('Anrede', 'Saludo', 'Greeting'), t.anrede, 'maxlength="60"')}${ta('mk-m-text', T('Nachricht', 'Mensaje', 'Message'), t.text, 7)}${inp('mk-m-button', T('Knopf', 'Botón', 'Button'), t.button, 'maxlength="40"')}
        <p class="small mut">${T('Platzhalter', 'Marcadores', 'Placeholders')}: {vorname} {firma} {nummer} {betrag} {faellig} {datum} {uhrzeit}</p>
        <div class="mk-row"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button><button type="button" class="btn" data-mk="test">${T('Test an mich', 'Prueba a mí', 'Test to me')}</button></div></form></section>
      <section class="panel mk-p"><div class="panel-h"><h2>${T('Vorschau', 'Vista previa', 'Preview')}</h2><div class="seg" role="group">${[['desk', T('Computer', 'Ordenador', 'Desktop')], ['mobil', T('Handy', 'Móvil', 'Phone')]].map(([d, l]) => `<button type="button" data-mk-dev="${d}" aria-pressed="${dev === d}">${l}</button>`).join('')}</div></div>
      <div class="mk-mailh"><span>${T('Von', 'De', 'From')}</span><b>${E(m.firma)}</b> &lt;mail@portal.abwebsolutions.cloud&gt; · ${T('Antwort an', 'Responder a', 'Reply to')} ${E(m.f.mail || '—')}<br><span>${T('Betreff', 'Asunto', 'Subject')}</span><b>${E(fill(t.betreff, m))}</b></div>
      <div class="mk-dev mk-dev-${dev}">${mailHtml(m, k)}</div>
      <h3 class="mk-h3">${T('Versandprotokoll', 'Registro de envíos', 'Send log')}</h3>${log.length ? `<ul class="mk-log">${log.map(x => `<li><span class="mk-st mk-st-${x.estado}">${x.estado === 'prueba' ? T('Test · nichts gesendet', 'Prueba · no se envió nada', 'Test · nothing sent') : x.estado === 'enviado' ? T('über n8n gesendet', 'enviado por n8n', 'sent via n8n') : x.estado === 'error' ? T('Fehler', 'Error', 'Error') : x.estado}</span> ${E((MAILS().find(z => z[0] === x.plantilla) || [, x.plantilla])[1])} → ${E(x.para)} <span class="mut small">${E(new Date(x.fecha).toLocaleString('de-DE'))}</span></li>`).join('')}</ul>` : `<p class="mut small">${T('Noch nichts verschickt.', 'Aún no se ha enviado nada.', 'Nothing sent yet.')}</p>`}</section></div>`;
  }

  const prevVP = viewPortal;
  viewPortal = function () {
    if (S.view === 'marke' && adm() && typeof ecSh === 'function') {
      try {
        if (!S.mkTab) S.mkTab = 'marke';
        const bar = `<div class="seg cctabs ectabs" role="group">${TABS().map(([t, l]) => `<button type="button" data-mk-tab="${t}" aria-pressed="${S.mkTab === t}">${l}</button>`).join('')}</div>`;
        const m = marca(), cuerpo = S.mkTab === 'doks' ? pDoks(m) : S.mkTab === 'mails' ? pMails(m) : pMarke(m);
        const tit = `<div class="head"><div><h1>${T('Meine Marke (abWeb)', 'Mi marca (abWeb)', 'My brand (abWeb)')}</h1><p class="mut">${T('Logo, Farben, Angebote, Rechnungen und E-Mails von abWeb an deine Kunden. Nur für dich, nicht für die Marke deiner Kunden.', 'Logo, colores, presupuestos, facturas y emails de abWeb a tus clientes. Solo lo tuyo, no la marca de tus clientes.', 'Logo, colours, quotes, invoices and emails from abWeb to your clients.')}</p></div></div>`;
        return ecSh(tit + bar + `<div class="mk">${cuerpo}</div>`);
      } catch (e) { console.warn('marca admin', e); }
    }
    const h = prevVP.apply(this, arguments);
    try {
      if (S.view !== 'adresse' || !jefe() || !cid()) return h;
      const k = h.indexOf('ectabs'); if (k < 0) return h;
      const ini = h.lastIndexOf('<div', k), fin = h.indexOf('</div>', k);
      let bar = h.slice(ini, fin);
      const mine = TABS().map(([t, l]) => `<button type="button" data-mk-tab="${t}" aria-pressed="${S.mkTab === t}">${l}</button>`).join('');
      if (S.mkTab) bar = bar.replace(/aria-pressed="true"/g, 'aria-pressed="false"');
      bar = bar.replace(/(<div[^>]*>)/, '$1' + mine);
      const antes = h.slice(0, ini), despues = h.slice(fin);
      if (!S.mkTab) return antes + bar + despues;
      const m = marca(), cuerpo = S.mkTab === 'doks' ? pDoks(m) : S.mkTab === 'mails' ? pMails(m) : pMarke(m);
      const cierre = h.lastIndexOf('</div></main>');
      return antes + bar + '</div>' + `<div class="mk">${cuerpo}</div>` + (cierre > fin ? h.slice(cierre) : '</div></main></div>');
    } catch (e) { console.warn('marca', e); return h; }
  };

  if (typeof rail === 'function') {
    const prevRail = rail;
    rail = function () {
      let h = prevRail.apply(this, arguments);
      try {
        if (!adm() || h.includes('href="#/marke"')) return h;
        const a = `<a href="#/marke" ${S.view === 'marke' ? 'aria-current="page"' : ''}><span class="mt"><b>${T('Meine Marke', 'Mi marca', 'My brand')}</b><small>${T('Logo, Dokumente, E-Mails', 'Logo, documentos, emails', 'Logo, documents, emails')}</small></span></a>`;
        const i = h.indexOf('<a href="#/account"');
        h = i >= 0 ? h.slice(0, i) + a + h.slice(i) : h.replace('</nav>', a + '</nav>');
      } catch (_) {}
      return h;
    };
  }

  // ------------------------------------------------------------ eventos
  const lgActual = () => Object.assign({ txt: '', simb: 'keins', form: 'eckig', sub: '' }, S.mkLg || marca().lg || {});
  const lgLeer = () => { const o = lgActual(), g = id => (document.getElementById(id) || {}).value; if (g('mk-lg-txt') != null) o.txt = g('mk-lg-txt'); if (g('mk-lg-sub') != null) o.sub = g('mk-lg-sub'); return o; };
  const redib = () => setTimeout(() => render(), 0);
  document.addEventListener('click', e => {
    const q = s => e.target.closest(s); let b;
    if ((b = q('[data-ect],[data-tpt]')) && S.mkTab) { S.mkTab = null; return; }
    if ((b = q('[data-mk-tab]'))) { e.preventDefault(); S.mkTab = b.dataset.mkTab; redib(); return; }
    if (!q('.mk')) return;
    if ((b = q('[data-mk-simb]'))) { S.mkLg = Object.assign(lgLeer(), { simb: b.dataset.mkSimb }); S.mkCrea = true; redib(); return; }
    if ((b = q('[data-mk-shape]'))) { S.mkLg = Object.assign(lgLeer(), { form: b.dataset.mkShape }); S.mkCrea = true; redib(); return; }
    if ((b = q('[data-mk-font]'))) { guardar({ font: b.dataset.mkFont, __version: true }, T('Schrift gespeichert.', 'Letra guardada.', 'Font saved.')); redib(); return; }
    if ((b = q('[data-mk-doc]'))) { S.mkDoc = b.dataset.mkDoc; redib(); return; }
    if ((b = q('[data-mk-kopf]'))) { const m = marca(); guardar({ doc: Object.assign({}, m.doc, { kopf: b.dataset.mkKopf }) }); redib(); return; }
    if ((b = q('[data-mk-mail]'))) { S.mkMail = b.dataset.mkMail; redib(); return; }
    if ((b = q('[data-mk-dev]'))) { S.mkDev = b.dataset.mkDev; redib(); return; }
    if ((b = q('[data-mk-ver]'))) { const m = marca(), v = m.versiones[+b.dataset.mkVer]; if (!v) return; guardar(Object.assign({}, v.snap, { __version: true }), T('Version zurückgeholt.', 'Versión recuperada.', 'Version restored.')); redib(); return; }
    if ((b = q('[data-mk]'))) {
      const a = b.dataset.mk, m = marca();
      if (a === 'logo-del') { guardar({ logo: '', __version: true }, T('Logo entfernt.', 'Logo quitado.', 'Logo removed.')); redib(); }
      if (a === 'lg-svg') bajar(svgUrl(logoSvg(m, lgLeer())), 'logo.svg');
      if (a === 'lg-png') svgAPng(logoSvg(m, lgLeer()), u => bajar(u, 'logo.png'));
      if (a === 'lg-usar') { const o = lgLeer(); svgAPng(logoSvg(m, o), u => { guardar({ logo: u, lg: o, __version: true }, T('Logo übernommen: jetzt überall zu sehen.', 'Logo aplicado: ya se ve en todas partes.', 'Logo applied everywhere.')); S.mkLg = null; S.mkCrea = false; render(); }); }
      if (a === 'pdf') { const tipo = S.mkDoc || 'angebot'; imprimir(docHtml(m, ejemploDoc(tipo)), tipo); }
      if (a === 'test') { const para = (S.perfil && S.perfil.usuario && S.perfil.usuario.email) || 'ich'; enviar(S.mkMail || 'angebot', para, EJ).then(x => { toastM(x.estado === 'prueba' ? T('Test: im echten Portal schickt n8n diese E-Mail an dich. Hier wird nichts gesendet.', 'Prueba: en el portal real n8n te manda este email. Aquí no se envía nada.', 'Test: in the real portal n8n sends this to you.') : x.estado === 'enviado' ? T('Gesendet.', 'Enviado.', 'Sent.') : T('Fehler beim Senden.', 'Error al enviar.', 'Send error.')); render(); }); }
    }
  }, true);
  document.addEventListener('change', e => {
    const x = e.target; if (!x.closest || !x.closest('.mk')) return;
    if (x.dataset.mkcol) { guardar({ [x.dataset.mkcol]: x.value, __version: true }); redib(); }
    if (x.closest('[data-mk-crea]') && x.matches('[data-mklg]')) { S.mkLg = lgLeer(); S.mkCrea = true; redib(); }
  });
  document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-mk-crea]')) S.mkCrea = e.target.open; }, true);
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('.mk [data-mk-form]')) return; e.preventDefault();
    const g = id => (f.querySelector('#' + id) || {}).value, m = marca(), k = f.dataset.mkForm;
    if (k === 'firma') { const nf = {}; ['razon', 'gf', 'addr', 'tel', 'mail', 'web', 'hr', 'stnr', 'ustid', 'iban', 'bic', 'bank'].forEach(c => { nf[c] = (g('mk-f-' + c) || '').trim(); }); nf.klein = !!(f.querySelector('#mk-f-klein') || {}).checked;
      if (nf.iban && !/^[A-Z]{2}\d{2}[A-Z0-9 ]{10,32}$/i.test(nf.iban)) { toastM(T('Die IBAN sieht nicht richtig aus.', 'La IBAN no parece correcta.', 'IBAN looks wrong.')); return; }
      if (nf.ustid && !/^[A-Z]{2}[A-Z0-9]{8,12}$/i.test(nf.ustid.replace(/\s/g, ''))) { toastM(T('Die USt-IdNr. sieht nicht richtig aus (z. B. DE123456789).', 'La USt-IdNr. no parece correcta (p. ej. DE123456789).', 'VAT ID looks wrong.')); return; }
      guardar(Object.assign({ f: nf, __version: true }, nf.tel ? { tel: nf.tel } : {}, nf.addr ? { addr: nf.addr } : {}), T('Firmendaten gespeichert: gelten jetzt für Dokumente und E-Mails.', 'Datos guardados: ya valen para documentos y emails.', 'Saved.')); }
    if (k === 'doc') { const tipo = f.dataset.tipo, txt = Object.assign({}, m.doc.txt, { [tipo]: [g('mk-d-intro') || '', g('mk-d-fin') || ''] });
      guardar({ doc: Object.assign({}, m.doc, { txt, zahl: Math.max(0, Math.min(90, +g('mk-d-zahl') || 0)), gueltig: Math.max(1, Math.min(180, +g('mk-d-gueltig') || 30)) }), __version: true }, T('Vorlage gespeichert.', 'Plantilla guardada.', 'Template saved.')); }
    if (k === 'mail') { const kk = f.dataset.k, mails = Object.assign({}, (ecDB().brand || {})[cid()] && ecDB().brand[cid()].mails); mails[kk] = { betreff: g('mk-m-betreff'), anrede: g('mk-m-anrede'), text: g('mk-m-text'), button: g('mk-m-button') };
      guardar({ mails, __version: true }, T('E-Mail-Vorlage gespeichert.', 'Plantilla de email guardada.', 'Email template saved.')); }
    redib();
  }, true);

  // ------------------------------------------------------------ paso 5: lo que ven los clientes de la empresa
  // Presupuestos del módulo «Angebote»: la vista lleva la marca y n8n recibe la marca con la petición.
  if (typeof portal === 'function') {
    const prevPortal = portal;
    portal = async function (accion, datos) {
      const usar = /^angebote\.(crear|enviar)$|^rechnung|^mahnung/.test(accion || '') && cid() && jefe();
      if (usar) { try { const m = marca(); datos = Object.assign({}, datos, { marca: { firma: m.firma, logo: m.logo, col: m.col, acc: m.acc, font: m.font, f: m.f, doc: m.doc, mail: m.mails.angebot } }); } catch (_) {} }
      const j = await prevPortal.call(this, accion, datos);
      try {
        if (usar && accion === 'angebote.crear' && j && j.ok && j.datos && j.datos.angebot) {
          const a = j.datos.angebot, m = marca();
          const d = { tipo: 'angebot', nummer: a.id, datum: new Date().toLocaleDateString('de-DE'), kunde: { name: a.nombre || '', person: a.nombre || '', addr: a.email || '' }, iva: 19,
            pos: (a.posiciones || []).map(p => ({ txt: p.bezeichnung, menge: +p.menge || 1, preis: +p.preis || 0 })) };
          j.datos.vista = docHtml(m, d);
        }
      } catch (e) { console.warn('marca angebot', e); }
      return j;
    };
  }
  // Página de aceptación del presupuesto: cabecera con el logo y el color de la empresa.
  if (typeof xSignView === 'function') {
    const prevSV = xSignView;
    xSignView = function (r) { const h = prevSV.apply(this, arguments); try { const m = marca(); return `<div class="mk-sghead" style="background:${E(m.col)}">${m.logo ? `<img src="${E(m.logo)}" alt="">` : ''}<b>${E(m.firma)}</b></div>` + h; } catch (_) { return h; } };
  }
  // Los colores del portal del equipo y la página de acceso ya leen ecBrand (logo y color): no hace falta más.

  document.head.insertAdjacentHTML('beforeend', `<style id="marca-css">
.mk-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:var(--e-4,16px);align-items:start}.mk-span2{grid-column:1/-1}
.mk-p{padding:var(--e-5,20px)}.mk-p h2{margin:0 0 12px;font-size:var(--t-l,18px)}.mk-h3{font-size:var(--t-base,15px);margin:18px 0 8px}
.mk-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
.mk-logo{display:grid;place-items:center;min-height:96px;border:1px dashed var(--line);border-radius:var(--r-m,12px);background:#fff;margin-bottom:8px}.mk-logo img{max-height:80px;max-width:90%}
.mk-crea{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}.mk-crea summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
.mk-f2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mk-f4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.mk-span{grid-column:1/-1}
.mk .field{display:grid;gap:4px}.mk .field input,.mk .field textarea{width:100%;box-sizing:border-box}.mk input[type=color]{height:44px;padding:2px;width:100%}
.mk-simb{display:flex;flex-wrap:wrap;gap:6px}.mk-simb button{width:48px;height:48px;border:1px solid var(--line);border-radius:var(--r-s,8px);background:transparent;color:inherit;cursor:pointer}.mk-simb button[aria-pressed=true]{outline:3px solid #C7F36B}
.mk-lgprev{background:#fff;border-radius:var(--r-m,12px);padding:12px;margin:12px 0;overflow:auto}.mk-lgprev svg{max-width:100%;height:auto}
.mk-fonts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mk-fonts button{display:grid;gap:4px;text-align:left;padding:10px;border:1px solid var(--line);border-radius:var(--r-m,12px);background:transparent;color:inherit;cursor:pointer;min-height:64px}.mk-fonts button[aria-pressed=true]{outline:3px solid #C7F36B}.mk-fonts span{font-size:var(--t-s,13px);opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mk-warn{color:#f59e0b}.mk-ok{color:#2fbf71}.mk-falta{border:1px solid #f59e0b;border-radius:var(--r-m,12px);padding:10px 14px;margin:12px 0}.mk-falta ul{margin:6px 0 8px 18px;padding:0}
.mk-ck{display:flex;gap:8px;align-items:center;min-height:44px}
.mk-todo{display:grid;grid-template-columns:1fr 1fr;gap:16px}.mk-mini{height:340px;overflow:hidden;border-radius:var(--r-m,12px);border:1px solid var(--line);position:relative}.mk-mini .mk-a4{transform:scale(.55);transform-origin:0 0;width:182%}.mk-mini-m .mk-mail{transform:scale(.8);transform-origin:0 0;width:125%}
.mk-a4w{overflow:auto;border-radius:var(--r-m,12px);border:1px solid var(--line);max-height:760px}.mk-a4w .mk-a4{min-width:560px}
.mk-wrap{flex-wrap:wrap}.mk-list{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:4px}.mk-list button{width:100%;text-align:left;min-height:44px;padding:0 12px;border:1px solid var(--line);border-radius:var(--r-s,8px);background:transparent;color:inherit;cursor:pointer}.mk-list button[aria-current=true]{background:#C7F36B;color:#0b1220;border-color:#C7F36B}
.mk-mailh{font-size:var(--t-s,13px);padding:8px 0 10px;line-height:1.7}.mk-mailh span{display:inline-block;min-width:70px;color:var(--mut)}
.mk-dev-mobil{max-width:380px;margin:0 auto;border:8px solid rgba(127,127,127,.35);border-radius:28px;overflow:hidden}
.mk-log{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:var(--t-s,13px)}.mk-st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:var(--t-xs,12px);border:1px solid var(--line)}.mk-st-enviado{border-color:#2fbf71;color:#2fbf71}.mk-st-error{border-color:#ef4444;color:#ef4444}.mk-st-prueba{border-color:#f59e0b;color:#f59e0b}
.mk-vers{margin-top:12px}.mk-vers li{margin:6px 0}
.mk-sghead{display:flex;align-items:center;gap:12px;color:#fff;margin:-4px -4px 14px;padding:12px 16px;border-radius:12px}.mk-sghead img{max-height:36px;background:#fff;border-radius:8px;padding:3px 8px}
@media (max-width:900px){.mk-grid,.mk-todo{grid-template-columns:1fr}.mk-f4{grid-template-columns:1fr 1fr}}
@media (max-width:560px){.mk-f2,.mk-f4,.mk-fonts{grid-template-columns:1fr}}
</style>`);
})();

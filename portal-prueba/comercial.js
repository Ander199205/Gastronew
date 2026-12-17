/* Módulo comercial del abWeb Portal: el ciclo completo de un cliente en una sola ficha.
   Captación → conversación → presupuesto → aceptación → contrato → proyecto → automatización → factura → cobro.
   Diseño: https://claude.ai/artifact/My7s83M5vrGTzebFdthNcm · Base de datos: supabase/migrations/20261217000013_comercial.sql

   - Super Admin (abWeb) trabaja en la empresa «abweb»; cada jefe de una empresa cliente, en la suya.
     Nadie ve datos de otra empresa (igual que la RLS de la migración 13).
   - El cliente final ve sus presupuestos, facturas y abonos en «Meine Angebote» y acepta o rechaza ahí.
   - Prueba: los datos viven en este navegador (localStorage abweb-prueba-cm-v1). Las mismas reglas que la base de datos:
     presupuesto enviado = congelado; factura emitida = fija; «pagada» solo por proveedor o cobro manual con motivo.
   - Lo que no está conectado (Lexware Office, Stripe, Yousign, n8n) lo dice en pantalla. Nada se simula como hecho.
   Va antes de menu.js (que coloca los enlaces en el grupo «Comercial»). No toca Dienstplan, Gastro ni Equipo. */
(function () {
  'use strict';
  if (typeof rail !== 'function' || typeof viewPortal !== 'function' || typeof S !== 'object') return;
  const T = (de, es, en) => (typeof OS === 'function' ? OS(de, es, en) : es);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = () => (typeof lang !== 'undefined' && lang === 'en' ? 'en-GB' : 'de-DE');
  const eur = n => new Intl.NumberFormat(loc(), { style: 'currency', currency: 'EUR' }).format(+n || 0);
  const r2 = n => Math.round((+n || 0) * 100) / 100;
  const hoy = (d = 0) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
  const ahora = () => new Date().toISOString();
  const fd = iso => { if (!iso) return ''; const [y, m, d] = String(iso).slice(0, 10).split('-'); return `${d}.${m}.${y}`; };
  const id = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const toastT = m => { if (typeof toast === 'function') toast(m); };
  const adm = () => typeof isAdmin === 'function' && isAdmin() && !(S.perfil && S.perfil.viendo_como);
  const staff = () => typeof cpStaff === 'function' && cpStaff();
  const jefe = () => adm() || (typeof cpJefe === 'function' && cpJefe());
  const cidCliente = () => (typeof cpCid === 'function' ? cpCid() : ((S.perfil || {}).cliente || {}).id || '');
  const tid = () => (adm() ? 'abweb' : cidCliente());

  // ------------------------------------------------------------ datos (por empresa)
  const K = 'abweb-prueba-cm-v1';
  const all = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (_) { return {}; } };
  const saveAll = a => { try { localStorage.setItem(K, JSON.stringify(a)); } catch (_) {} };
  function db(t = tid()) { const a = all(); if (!a[t]) { a[t] = semilla(t); saveAll(a); } return a[t]; }
  function put(d, t = tid()) { const a = all(); a[t] = d; saveAll(a); }
  function vacia(nombre) {
    return { empresa: { razon: nombre, dir: '', stnr: '', ustid: '', klein: false, iva: 19, dias: 14, iban: '', fact: 'lexware', pie: '' },
      series: [{ id: 'S1', pre: 'AB', anio: new Date().getFullYear(), sig: 1 }],
      servicios: [], workflows: [], plantillas: [], contactos: [], exps: [], eventos: [], mensajes: [], tareas: [], pres: [],
      acept: [], contratos: [], proyectos: [], ejecs: [], facturas: [], cobros: [], subs: [], proveedores: [], gastos: [],
      conex: { lexware: false, stripe: false, firma: false, n8n: false } };
  }
  function semilla(t) {
    const nom = (typeof DB === 'object' && (DB.clientes || []).find(c => c.cliente_id === t) || {}).nombre || (t === 'abweb' ? 'abWeb solutions' : t);
    const d = vacia(nom);
    if (t !== 'abweb') { d.series[0].pre = 'RE'; return d; }
    // Catálogo de abWeb = los productos y precios que ya usa el portal (catálogo del check).
    try {
      const P = (typeof CHK !== 'undefined' && CHK.PROD) || {};
      Object.keys(P).forEach((k, i) => {
        const pr = typeof o10Precio === 'function' ? o10Precio(k) : { u: 0, m: 0 };
        d.servicios.push({ id: 'SV-' + k, cod: k.toUpperCase().slice(0, 20), nombre: (P[k].de || P[k].es || k), cat: 'abWeb', tipo: 'fijo',
          precio: pr.u || 0, alta: 0, cuota: pr.m || 0, per: pr.m ? 'mensual' : '', iva: 19, coste: 0, wf: '', plant: ['PL-1'], activo: true, orden: i });
      });
    } catch (_) {}
    [['Webseite / Website', 'WEB-INDIV', 'a_medida', 0, 0], ['Wartung & Hosting', 'WARTUNG', 'fijo', 0, 29], ['Beratung (Stunde)', 'BERATUNG', 'hora', 40, 0]]
      .forEach(([n, c, tp, p, q]) => { if (!d.servicios.some(s => s.cod === c)) d.servicios.push({ id: 'SV-' + c, cod: c, nombre: n, cat: 'abWeb', tipo: tp, precio: p, alta: 0, cuota: q, per: q ? 'mensual' : '', iva: 19, coste: 0, wf: '', plant: c === 'WARTUNG' ? ['PL-1', 'PL-2'] : ['PL-1'], activo: true }); });
    d.plantillas.push({ id: 'PL-1', tipo: 'servicio', nombre: 'Dienstleistungsvertrag', v: 1, activa: true,
      cuerpo: 'Dienstleistungsvertrag\n\nzwischen {{empresa.razon}} und {{cliente.empresa}} ({{cliente.nombre}}).\n\nLeistung: {{servicios}}\nPreis: {{precio}} (einmalig) und {{cuota}} pro Monat.\nBeginn: {{inicio}}. Zahlungsbedingungen: {{condiciones}}.\nMindestlaufzeit: {{permanencia}} Monate. Kündigung: {{cancelacion}}.' });
    d.plantillas.push({ id: 'PL-2', tipo: 'avv', nombre: 'Auftragsverarbeitungsvertrag (AVV)', v: 1, activa: true, cuerpo: 'AVV nach Art. 28 DSGVO zwischen {{empresa.razon}} (Auftragsverarbeiter) und {{cliente.empresa}} (Verantwortlicher).' });
    // Las solicitudes que ya hay en «Clientes nuevos» entran en la bandeja (se marcan con su origen).
    try {
      if (typeof o10DB === 'function') o10DB().L.forEach(x => {
        entrada(d, x.src === 'check' ? 'web' : 'manual', { empresa: x.firma, nombre: x.nombre, email: x.email, telefono: x.tel, servicio: (x.prods || []).map(p => (typeof o10PN === 'function' ? o10PN(p) : p)).join(', '),
          mensaje: ((x.log || [])[0] || {}).txt || '' }, 'o10-' + x.id, (x.log || [])[0] && (x.log[0].t + 'T09:00:00Z'));
      });
    } catch (_) {}
    return d;
  }

  // ------------------------------------------------------------ reglas (las mismas que la migración 13)
  function ev(d, exp, etapa, texto, obj, oid) { d.eventos.push({ id: id('EV'), exp, etapa, texto: texto || '', obj: obj || '', oid: oid || '', at: ahora(), por: who() }); }
  function who() { try { return S.perfil.usuario.email || S.perfil.usuario.nombre || ''; } catch (_) { return ''; } }
  const norm = s => String(s || '').replace(/\D/g, '');
  function entrada(d, canal, x, ext, cuando) {
    if (ext) { const ya = d.mensajes.find(m => m.ext === ext) || d.exps.find(e => e.ext === ext); if (ya) return ya.exp || ya.id; }
    const em = String(x.email || '').trim().toLowerCase(); let c = em && d.contactos.find(k => k.email === em), dup = false;
    if (!c && norm(x.telefono).length >= 6) { c = d.contactos.find(k => norm(k.tel) === norm(x.telefono)); dup = !!c; }
    if (!c) { c = { id: id('KO'), empresa: x.empresa || '', nombre: x.nombre || '', email: em, tel: x.telefono || '', dir: x.direccion || '', sector: x.sector || '', portal: x.portal || '' }; d.contactos.push(c); }
    let e = d.exps.find(z => z.con === c.id && !['finalizado', 'perdido'].includes(z.estado));
    if (!e) {
      e = { id: id('EX'), con: c.id, titulo: x.empresa || x.nombre || em || 'Anfrage', estado: 'lead', serv: x.servicio || '', nec: x.mensaje || '', canal, resp: '',
        inAt: cuando || ahora(), outAt: '', creado: cuando || ahora(), ext: ext || '', dup };
      d.exps.push(e); ev(d, e.id, 'recibido', T('Anfrage über ', 'Consulta por ', 'Enquiry via ') + canal);
    } else { e.inAt = cuando || ahora(); if (dup) e.dup = true; }
    if (x.mensaje) d.mensajes.push({ id: id('MS'), exp: e.id, dir: 'entrante', canal, asunto: x.asunto || '', txt: x.mensaje, at: cuando || ahora(), ext: ext || '' });
    return e.id;
  }
  const P_EST = { borrador: 1 };
  function recalc(p) {
    if (p.estado !== 'borrador') return p;
    let u = 0, iv = 0, rec = 0;
    p.lin.forEach(l => { l.imp = r2(l.cant * l.precio * (1 - (l.desc || 0) / 100));
      if (l.cobro === 'unico') { u += l.imp; iv += r2(l.imp * l.iva / 100); } else rec += l.cobro === 'anual' ? r2(l.imp / 12) : l.imp; });
    const f = 1 - (p.desc || 0) / 100; p.neto = r2(u * f); p.iva = r2(iv * f); p.total = r2(p.neto + p.iva); p.rec = r2(rec); return p;
  }
  async function huella(p) {
    const txt = JSON.stringify({ n: p.nr, l: p.lin, c: p.plan, d: p.desc, k: p.cond, v: p.valido });
    try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    catch (_) { let h = 0; for (const ch of txt) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'h' + (h >>> 0).toString(16); }
  }
  async function enviar(d, p) {
    if (p.estado !== 'borrador') throw T('Schon gesendet.', 'Ya enviado.', 'Already sent.');
    if (!p.lin.length) throw T('Keine Positionen.', 'Sin líneas.', 'No items.');
    recalc(p); p.nr = p.nr || 'ANG-' + new Date().getFullYear() + '-' + String(d.pres.filter(x => x.nr).length + 1).padStart(3, '0');
    p.huella = await huella(p); p.estado = 'enviado'; p.env = ahora();
    const e = d.exps.find(x => x.id === p.exp); e.estado = 'pendiente_aceptacion'; e.outAt = ahora();
    ev(d, p.exp, 'presupuesto_enviado', T('Angebot ', 'Presupuesto ', 'Quote ') + p.nr + T(' gesendet', ' enviado', ' sent'), 'pres', p.id);
  }
  function duplicar(d, p) {
    const n = JSON.parse(JSON.stringify(p)); Object.assign(n, { id: id('PR'), v: (p.v || 1) + 1, copia: p.id, estado: 'borrador', nr: '', huella: '', env: '' });
    if (p.estado === 'enviado') p.estado = 'sustituido';
    d.pres.push(recalc(n)); ev(d, p.exp, 'presupuesto_creado', T('Angebot v', 'Presupuesto v', 'Quote v') + n.v, 'pres', n.id); return n;
  }
  // El cliente final decide. Al aceptar se crea todo de una vez (como presupuesto_decidir en la base de datos).
  function decidir(d, p, dec, motivo) {
    if (p.estado !== 'enviado') throw T('Nicht mehr offen.', 'Ya no está pendiente.', 'No longer open.');
    if (p.valido && p.valido < hoy()) throw T('Abgelaufen.', 'Caducado.', 'Expired.');
    d.acept.push({ id: id('AC'), pres: p.id, dec, nombre: who(), ua: navigator.userAgent.slice(0, 120), huella: p.huella, motivo: motivo || '', at: ahora() });
    p.estado = dec; const e = d.exps.find(x => x.id === p.exp);
    if (dec === 'rechazado') { e.estado = 'perdido'; ev(d, e.id, 'presupuesto_rechazado', motivo || T('Angebot abgelehnt', 'Presupuesto rechazado', 'Quote declined'), 'pres', p.id); return; }
    ev(d, e.id, 'presupuesto_aceptado', T('Angebot angenommen von ', 'Presupuesto aceptado por ', 'Quote accepted by ') + who(), 'pres', p.id);
    e.estado = 'activo';
    const pr = { id: id('PJ'), exp: e.id, pres: p.id, nombre: e.titulo + ' · ' + p.nr, estado: 'creado', resp: e.resp, ini: hoy(), fin: '', repo: '', carpeta: '', costes: [], creado: ahora() };
    d.proyectos.push(pr); ev(d, e.id, 'proyecto_creado', T('Projekt angelegt', 'Proyecto creado', 'Project created'), 'proj', pr.id);
    p.lin.forEach(l => {
      const s = d.servicios.find(x => x.id === l.serv), w = s && s.wf && d.workflows.find(x => x.id === s.wf);
      if (l.coste) pr.costes.push({ id: id('CO'), txt: l.txt, imp: r2(l.coste * l.cant), per: l.cobro, fecha: hoy() });
      if (s) d.ejecs.push({ id: id('EJ'), wf: s.wf || '', proj: pr.id, serv: s.id, txt: l.txt, estado: w && w.n8n && w.activo ? 'pendiente' : 'sin_automatizacion', at: ahora() });
      (s && s.plant || []).forEach(pid => { const t = d.plantillas.find(x => x.id === pid && x.activa); if (t && !d.contratos.some(c => c.pres === p.id && c.plant === pid))
        d.contratos.push({ id: id('VT'), exp: e.id, pres: p.id, plant: pid, v: t.v, estado: 'borrador', ini: hoy(), perm: 12, canc: T('3 Monate zum Laufzeitende', '3 meses antes del fin', '3 months before end'), creado: ahora() }); });
      if (l.cobro !== 'unico') d.subs.push({ id: id('AB'), exp: e.id, proj: pr.id, lin: l.id, txt: l.txt, imp: l.imp, iva: l.iva, per: l.cobro, estado: 'activa', ini: hoy(), prox: hoy(), fin: '' });
    });
    [[T('Vertrag prüfen und zur Unterschrift senden', 'Revisar el contrato y enviarlo a firmar', 'Check contract and send for signature'), 1],
     [T('Kick-off mit dem Kunden planen', 'Planificar el arranque con el cliente', 'Plan the kick-off'), 3],
     [T('Projektordner und Zugänge vorbereiten', 'Preparar carpeta y accesos', 'Prepare folder and access'), 3]]
      .forEach(([t, n]) => d.tareas.push({ id: id('TA'), exp: e.id, proj: pr.id, txt: t, resp: e.resp, vence: hoy(n), hecha: false, auto: true }));
    (p.plan.length ? p.plan : [{ txt: T('Rechnung', 'Factura', 'Invoice'), pct: 100, mom: 'aceptacion' }]).forEach(c => {
      const neto = c.imp != null && c.imp !== '' ? r2(c.imp) : r2(p.neto * c.pct / 100), iva = p.neto ? r2(p.iva * neto / p.neto) : 0;
      d.facturas.push({ id: id('RE'), exp: e.id, pres: p.id, plan: c.txt, estado: 'borrador', nr: '', fecha: c.mom === 'aceptacion' ? hoy() : '', vence: '', mom: c.mom,
        lin: [{ txt: c.txt + ' · ' + p.nr, cant: 1, precio: neto, iva: neto ? r2(iva / neto * 100) : 0 }], neto, iva, total: r2(neto + iva), pagado: 0, creado: ahora() });
    });
  }
  function aprobar(d, f) { if (f.estado !== 'borrador') throw f.estado; if (f.total <= 0) throw T('Betrag 0.', 'Importe 0.', 'Amount 0.'); f.estado = 'por_emitir'; f.aprob = who(); f.aprobAt = ahora(); }
  function emitirPropia(d, f) {
    if (f.estado !== 'por_emitir') throw f.estado;
    if (d.empresa.fact !== 'propia') throw T('Lexware Office stellt die Rechnung aus (noch nicht verbunden).', 'La emite Lexware Office (todavía no conectado).', 'Lexware Office issues it (not connected yet).');
    const y = new Date().getFullYear(); let s = d.series.find(x => x.anio === y); if (!s) { s = { id: id('S'), pre: d.series[0] ? d.series[0].pre : 'RE', anio: y, sig: 1 }; d.series.push(s); }
    f.nr = `${s.pre}-${y}-${String(s.sig).padStart(4, '0')}`; s.sig++; f.estado = 'emitida'; f.fecha = hoy(); f.vence = hoy(+d.empresa.dias || 14);
    ev(d, f.exp, 'factura_emitida', T('Rechnung ', 'Factura ', 'Invoice ') + f.nr, 'fac', f.id);
  }
  function cobroManual(d, f, imp, motivo) {
    if (!['emitida', 'vencida'].includes(f.estado)) throw T('Nur ausgestellte Rechnungen.', 'Solo facturas emitidas.', 'Issued invoices only.');
    if (String(motivo || '').trim().length < 5) throw T('Bitte Grund angeben (mind. 5 Zeichen).', 'Indica el motivo (mín. 5 caracteres).', 'Give a reason (5+ characters).');
    imp = r2(imp); if (!(imp > 0)) throw T('Betrag fehlt.', 'Falta el importe.', 'Amount missing.');
    d.cobros.push({ id: id('ZA'), fac: f.id, imp, origen: 'manual', motivo, por: who(), at: ahora() });
    f.pagado = r2(f.pagado + imp); if (f.pagado >= f.total) { f.estado = 'pagada'; ev(d, f.exp, 'pago_recibido', T('Zahlung (manuell): ', 'Pago (manual): ', 'Payment (manual): ') + motivo, 'fac', f.id); }
  }
  function cuotas(d) {
    let n = 0;
    d.subs.filter(s => s.estado === 'activa' && s.prox <= hoy()).forEach(s => {
      if (!d.facturas.some(f => f.sub === s.id && f.periodo === s.prox)) {
        const iva = r2(s.imp * s.iva / 100);
        d.facturas.push({ id: id('RE'), exp: s.exp, sub: s.id, periodo: s.prox, plan: s.txt, estado: 'borrador', nr: '', lin: [{ txt: `${s.txt} (${fd(s.prox).slice(3)})`, cant: 1, precio: s.imp, iva: s.iva }], neto: s.imp, iva, total: r2(s.imp + iva), pagado: 0, creado: ahora() }); n++;
      }
      const x = new Date(s.prox); if (s.per === 'anual') x.setFullYear(x.getFullYear() + 1); else x.setMonth(x.getMonth() + 1); s.prox = x.toISOString().slice(0, 10);
    });
    d.facturas.forEach(f => { if (f.estado === 'emitida' && f.vence && f.vence < hoy()) f.estado = 'vencida'; });
    return n;
  }

  // ------------------------------------------------------------ etiquetas
  const EST = () => ({ lead: T('Neu', 'Nuevo', 'New'), oportunidad: T('Chance', 'Oportunidad', 'Opportunity'), presupuesto_enviado: T('Angebot gesendet', 'Presupuesto enviado', 'Quote sent'),
    pendiente_aceptacion: T('Wartet auf Zusage', 'Pendiente de aceptar', 'Awaiting decision'), activo: T('Aktiv', 'Activo', 'Active'), finalizado: T('Abgeschlossen', 'Finalizado', 'Closed'),
    recurrente: T('Stammkunde', 'Recurrente', 'Recurring'), perdido: T('Verloren', 'Perdido', 'Lost') });
  const FEST = () => ({ borrador: T('Entwurf', 'Borrador', 'Draft'), por_emitir: T('Freigegeben', 'Aprobada', 'Approved'), emitida: T('Offen', 'Emitida', 'Issued'), pagada: T('Bezahlt', 'Pagada', 'Paid'),
    vencida: T('Überfällig', 'Vencida', 'Overdue'), anulada: T('Storniert', 'Anulada', 'Cancelled') });
  const PEST = () => ({ borrador: T('Entwurf', 'Borrador', 'Draft'), enviado: T('Gesendet', 'Enviado', 'Sent'), aceptado: T('Angenommen', 'Aceptado', 'Accepted'), rechazado: T('Abgelehnt', 'Rechazado', 'Declined'), sustituido: T('Ersetzt', 'Sustituido', 'Replaced') });
  const ETAPAS = () => [
    ['recibido', T('Kunde eingegangen', 'Cliente recibido', 'Client received')], ['conversacion', T('Erstes Gespräch', 'Primera conversación', 'First conversation')],
    ['necesidad', T('Bedarf erkannt', 'Necesidad identificada', 'Need identified')], ['presupuesto_creado', T('Angebot erstellt', 'Presupuesto creado', 'Quote created')],
    ['presupuesto_enviado', T('Angebot gesendet', 'Presupuesto enviado', 'Quote sent')], ['presupuesto_aceptado', T('Angebot angenommen', 'Presupuesto aceptado', 'Quote accepted')],
    ['contrato_generado', T('Vertrag erstellt', 'Contrato generado', 'Contract created')], ['proyecto_creado', T('Projekt angelegt', 'Proyecto creado', 'Project created')],
    ['en_ejecucion', T('In Arbeit', 'Trabajo en ejecución', 'In progress')], ['entregado', T('Übergeben', 'Trabajo entregado', 'Delivered')],
    ['factura_emitida', T('Rechnung gestellt', 'Factura emitida', 'Invoice issued')], ['pago_recibido', T('Zahlung erhalten', 'Pago recibido', 'Payment received')],
    ['servicio_activo', T('Service aktiv / beendet', 'Servicio activo o cerrado', 'Service active / closed')]];
  const pill = (txt, c) => `<span class="cm-pill cm-${c}">${E(txt)}</span>`;
  const semaforo = e => { if (['finalizado', 'perdido'].includes(e.estado)) return 'gris'; if (!e.inAt || (e.outAt && e.outAt >= e.inAt)) return 'verde';
    const h = (Date.now() - new Date(e.inAt)) / 36e5; return h > 48 ? 'rojo' : h > 24 ? 'naranja' : 'verde'; };
  const con = (d, e) => d.contactos.find(c => c.id === e.con) || {};
  const conex = (ok, n) => ok ? pill(n + ' ✓', 'verde') : pill(n + ': ' + T('nicht verbunden', 'no conectado', 'not connected'), 'gris');

  // ------------------------------------------------------------ menú
  const LINKS = () => [
    ['cm-panel', T('Überblick Vertrieb', 'Panel comercial', 'Sales overview'), T('Was jetzt wichtig ist', 'Lo que necesita tu atención', 'What needs you')],
    ['cm-bandeja', T('Anfragen & Kunden', 'Bandeja y expedientes', 'Inbox & files'), T('Alle Kanäle, eine Akte', 'Todos los canales, una ficha', 'All channels, one file')],
    ['cm-catalogo', T('Leistungen & Preise', 'Catálogo y precios', 'Services & prices'), T('Grundlage für Angebote', 'Base de los presupuestos', 'Basis for quotes')],
    ['cm-facturas', T('Rechnungen & Abos', 'Facturas y cobros', 'Invoices & billing'), T('Offen, bezahlt, überfällig', 'Pendientes, pagadas, vencidas', 'Open, paid, overdue')],
    ['cm-contratos', T('Verträge', 'Contratos', 'Contracts'), T('Vorlagen und Unterschriften', 'Plantillas y firmas', 'Templates and signatures')],
    ['cm-auto', T('Automatisierungen', 'Automatizaciones', 'Automations'), T('n8n je Leistung', 'n8n por servicio', 'n8n per service')],
    ['cm-costes', T('Kosten & Gewinn', 'Costes y rentabilidad', 'Costs & profit'), T('Lieferanten, Ausgaben, Marge', 'Proveedores, gastos, margen', 'Suppliers, spend, margin')],
    ['cm-empresa', T('Firmendaten', 'Datos de empresa', 'Company data'), T('Steuer, Bank, Rechnungen', 'Fiscal, banco, facturas', 'Tax, bank, invoices')]];
  const VIEWS = new Set(['cm-panel', 'cm-bandeja', 'cm-exp', 'cm-catalogo', 'cm-facturas', 'cm-contratos', 'cm-auto', 'cm-costes', 'cm-empresa', 'cm-mis']);
  const misCosas = () => { if (adm() || staff() || !cidCliente()) return null; const d = db('abweb'), ks = d.contactos.filter(c => c.portal === cidCliente()).map(c => c.id);
    const ex = d.exps.filter(e => ks.includes(e.con)).map(e => e.id); return ex.length ? { d, ex } : null; };
  const link = (v, b, s, n) => `<a href="#/${v}" ${S.view === v || (v === 'cm-bandeja' && S.view === 'cm-exp') ? 'aria-current="page"' : ''}><span class="mt"><b>${E(b)}</b>${s ? `<small>${E(s)}</small>` : ''}</span>${n ? `<em class="wpb">${n}</em>` : ''}</a>`;
  const prevRail = rail;
  rail = function () {
    let h = prevRail.apply(this, arguments);
    try {
      if (!S.perfil || h.includes('href="#/cm-panel"') || h.includes('href="#/cm-mis"')) return h;
      let add = '';
      // Clientes: ya tienen «Angebote & Rechnungen», «Projekte» y «Lieferanten»; no duplicar el menú.
      if (adm()) { const d = db(), urg = d.exps.filter(e => semaforo(e) === 'rojo').length; add = LINKS().map(([v, b, s]) => link(v, b, s, v === 'cm-bandeja' ? urg : 0)).join(''); }
      const m = misCosas(); if (m) add += link('cm-mis', T('Meine Angebote & Rechnungen', 'Mis presupuestos y facturas', 'My quotes & invoices'), T('von abWeb', 'de abWeb', 'from abWeb'), m.d.pres.filter(p => m.ex.includes(p.exp) && p.estado === 'enviado').length);
      const k = h.lastIndexOf('</nav>'); return k > 0 && add ? h.slice(0, k) + add + h.slice(k) : h;
    } catch (e) { console.warn('comercial rail', e); return h; }
  };
  const prevVP = viewPortal;
  viewPortal = function () {
    if (!S.perfil || !VIEWS.has(S.view)) return prevVP.apply(this, arguments);
    if (S.view === 'cm-mis' ? !misCosas() : !jefe()) return prevVP.apply(this, arguments);
    let body; try { body = vista(); } catch (e) { console.error(e); body = `<p class="err">${E(e.message || e)}</p>`; }
    return `<div class="shell">${rail()}<main class="main"><div class="wrap cm">${aviso()}${body}</div></main></div>`;
  };
  const aviso = () => `<p class="cm-aviso">${T('Test: Daten nur in diesem Browser. Die Datenbank (Supabase, Migration 13) ist bereit, aber noch nicht verbunden.', 'Prueba: los datos se guardan solo en este navegador. La base de datos (Supabase, migración 13) está lista pero aún sin conectar.', 'Test: data stays in this browser. The database (Supabase, migration 13) is ready but not connected yet.')}</p>`;
  function vista() {
    switch (S.view) {
      case 'cm-panel': return vPanel(); case 'cm-bandeja': return vBandeja(); case 'cm-exp': return vExp();
      case 'cm-catalogo': return vCatalogo(); case 'cm-facturas': return vFacturas(); case 'cm-contratos': return vContratos();
      case 'cm-auto': return vAuto(); case 'cm-costes': return vCostes(); case 'cm-empresa': return vEmpresa(); case 'cm-mis': return vMis();
    }
    return '';
  }
  const qp = k => { const m = location.hash.match(new RegExp('[?&]' + k + '=([^&]+)')); return m ? decodeURIComponent(m[1]) : ''; };
  const head = (t, s, extra = '') => `<div class="head cm-head"><div><h1>${E(t)}</h1>${s ? `<p class="mut">${E(s)}</p>` : ''}</div>${extra}</div>`;

  // ------------------------------------------------------------ Panel
  function vPanel() {
    const d = db(); cuotas(d); put(d);
    const L = [], add = (c, t, s, href) => L.push({ c, t, s, href });
    d.exps.forEach(e => { const s = semaforo(e); if (s === 'rojo') add('rojo', T('Seit über 48 h ohne Antwort: ', 'Más de 48 h sin respuesta: ', 'No reply for 48 h+: ') + e.titulo, con(d, e).email, '#/cm-exp?id=' + e.id);
      else if (s === 'naranja') add('naranja', T('Seit 24 h ohne Antwort: ', '24 h sin respuesta: ', 'No reply for 24 h: ') + e.titulo, con(d, e).email, '#/cm-exp?id=' + e.id); });
    d.facturas.filter(f => f.estado === 'vencida').forEach(f => add('rojo', T('Rechnung überfällig: ', 'Factura vencida: ', 'Invoice overdue: ') + f.nr, eur(f.total - f.pagado), '#/cm-facturas'));
    d.subs.filter(s => s.estado === 'impago').forEach(s => add('rojo', T('Zahlung fehlgeschlagen: ', 'Pago fallido: ', 'Payment failed: ') + s.txt, '', '#/cm-facturas?tab=abos'));
    d.ejecs.filter(x => x.estado === 'error').forEach(x => add('rojo', T('Automatisierung mit Fehler: ', 'Automatización con error: ', 'Automation failed: ') + x.txt, '', '#/cm-auto'));
    d.facturas.filter(f => f.estado === 'borrador').forEach(f => add('naranja', T('Rechnung freigeben: ', 'Factura por aprobar: ', 'Approve invoice: ') + (f.plan || ''), eur(f.total), '#/cm-facturas'));
    d.contratos.filter(c => c.estado === 'borrador').forEach(c => add('naranja', T('Vertrag prüfen und senden', 'Revisar y enviar contrato', 'Check and send contract'), (d.exps.find(e => e.id === c.exp) || {}).titulo, '#/cm-exp?id=' + c.exp));
    d.pres.filter(p => p.estado === 'enviado' && p.valido && p.valido < hoy(7)).forEach(p => add('naranja', T('Angebot läuft bald ab: ', 'Presupuesto caduca pronto: ', 'Quote expires soon: ') + p.nr, fd(p.valido), '#/cm-exp?id=' + p.exp));
    d.tareas.filter(t => !t.hecha && t.vence && t.vence < hoy()).forEach(t => add('naranja', T('Aufgabe überfällig: ', 'Tarea atrasada: ', 'Task overdue: ') + t.txt, fd(t.vence), t.exp ? '#/cm-exp?id=' + t.exp : '#/cm-bandeja'));
    d.proyectos.filter(p => p.fin && p.fin < hoy() && !['entregado', 'cerrado'].includes(p.estado)).forEach(p => add('rojo', T('Projekt verspätet: ', 'Proyecto retrasado: ', 'Project late: ') + p.nombre, fd(p.fin), '#/cm-exp?id=' + p.exp));
    const ord = { rojo: 0, naranja: 1 }; L.sort((a, b) => ord[a.c] - ord[b.c]);
    const mes = hoy().slice(0, 7), cobMes = d.cobros.filter(c => c.at.slice(0, 7) === mes).reduce((s, c) => s + c.imp, 0);
    const mrr = d.subs.filter(s => s.estado === 'activa').reduce((s, x) => s + (x.per === 'anual' ? x.imp / 12 : x.imp), 0);
    const costesMes = d.proyectos.flatMap(p => p.costes).reduce((s, c) => s + (c.per === 'mensual' ? c.imp : c.per === 'anual' ? c.imp / 12 : 0), 0) + d.proveedores.filter(p => p.activo).reduce((s, p) => s + (p.per === 'mensual' ? +p.coste : p.per === 'anual' ? p.coste / 12 : 0), 0);
    const k = (t, v, s, href, c) => `<a class="cm-kpi ${c ? 'cm-k-' + c : ''}" href="${href}"><small>${E(t)}</small><b>${v}</b>${s ? `<span>${E(s)}</span>` : ''}</a>`;
    const n = f => d.exps.filter(f).length;
    return head(T('Überblick Vertrieb', 'Panel comercial', 'Sales overview'), T('Rot = dringend, Orange = bitte ansehen, Grün = alles gut.', 'Rojo = urgente, naranja = requiere atención, verde = correcto.', 'Red = urgent, orange = needs attention, green = fine.'),
      `<a class="btn primary" href="#/cm-bandeja?nuevo=1">+ ${T('Neue Anfrage', 'Nueva solicitud', 'New enquiry')}</a>`)
      + `<section class="panel cm-prio"><div class="panel-h"><h2>${T('Braucht dich jetzt', 'Atención prioritaria', 'Needs you now')}</h2>${pill(L.length ? L.length + '' : T('Alles erledigt', 'Todo al día', 'All clear'), L.length ? (L[0].c) : 'verde')}</div>`
      + (L.length ? `<ul class="cm-list">${L.slice(0, 12).map(x => `<li class="cm-${x.c}"><a href="${x.href}"><b>${E(x.t)}</b>${x.s ? `<span class="mut">${E(x.s)}</span>` : ''}</a></li>`).join('')}</ul>`
        : `<p class="cm-ok">${T('Nichts Dringendes. Gut gemacht.', 'Nada urgente. Todo en orden.', 'Nothing urgent.')}</p>`) + `</section>`
      + `<h2 class="cm-h2">${T('Vertrieb', 'Ventas', 'Sales')}</h2><div class="cm-kpis">`
      + k(T('Neue Anfragen', 'Nuevos clientes', 'New enquiries'), n(e => e.estado === 'lead'), '', '#/cm-bandeja?f=lead')
      + k(T('Ohne Antwort', 'Sin responder', 'Unanswered'), n(e => ['rojo', 'naranja'].includes(semaforo(e))), '', '#/cm-bandeja', n(e => semaforo(e) === 'rojo') ? 'rojo' : '')
      + k(T('Angebote offen', 'Presupuestos pendientes', 'Quotes open'), d.pres.filter(p => p.estado === 'enviado').length, eur(d.pres.filter(p => p.estado === 'enviado').reduce((s, p) => s + p.neto, 0)), '#/cm-bandeja?f=pendiente_aceptacion')
      + k(T('Angebote angenommen', 'Presupuestos aceptados', 'Quotes accepted'), d.pres.filter(p => p.estado === 'aceptado').length, '', '#/cm-bandeja?f=activo', 'verde')
      + k(T('Verträge zu unterschreiben', 'Contratos por firmar', 'Contracts to sign'), d.contratos.filter(c => ['borrador', 'enviado'].includes(c.estado)).length, '', '#/cm-contratos')
      + k(T('Projekte in Arbeit', 'Proyectos en ejecución', 'Projects running'), d.proyectos.filter(p => ['creado', 'en_ejecucion'].includes(p.estado)).length,
          d.proyectos.filter(p => p.fin && p.fin < hoy() && !['entregado', 'cerrado'].includes(p.estado)).length + ' ' + T('verspätet', 'retrasados', 'late'), '#/cm-bandeja?f=activo')
      + `</div><h2 class="cm-h2">${T('Geld', 'Dinero', 'Money')}</h2><div class="cm-kpis">`
      + k(T('Rechnungen offen', 'Facturas pendientes', 'Invoices open'), eur(d.facturas.filter(f => ['emitida', 'vencida'].includes(f.estado)).reduce((s, f) => s + f.total - f.pagado, 0)), d.facturas.filter(f => f.estado === 'vencida').length + ' ' + T('überfällig', 'vencidas', 'overdue'), '#/cm-facturas', d.facturas.some(f => f.estado === 'vencida') ? 'rojo' : '')
      + k(T('Eingegangen (Monat)', 'Cobrado este mes', 'Received (month)'), eur(cobMes), '', '#/cm-facturas?tab=pagos', 'verde')
      + k(T('Wiederkehrend / Monat', 'Ingresos recurrentes / mes', 'Recurring / month'), eur(mrr), d.subs.filter(s => s.estado === 'activa').length + ' ' + T('aktive Abos', 'abonos activos', 'active subscriptions'), '#/cm-facturas?tab=abos')
      + k(T('Nächste Verlängerungen', 'Próximas renovaciones', 'Upcoming renewals'), d.subs.filter(s => s.estado === 'activa' && s.prox <= hoy(30)).length, T('in 30 Tagen', 'en 30 días', 'in 30 days'), '#/cm-facturas?tab=abos')
      + k(T('Laufende Kosten / Monat', 'Costes fijos / mes', 'Running costs / month'), eur(costesMes), T('Marge: ', 'Margen: ', 'Margin: ') + (mrr ? Math.round((mrr - costesMes) / mrr * 100) + ' %' : '—'), '#/cm-costes')
      + `</div><p class="cm-conex">${conex(d.conex.lexware, 'Lexware Office')} ${conex(d.conex.stripe, 'Stripe')} ${conex(d.conex.firma, 'Yousign')} ${conex(d.conex.n8n, 'n8n')}</p>`;
  }

  // ------------------------------------------------------------ Bandeja
  function vBandeja() {
    const d = db(), f = qp('f') || S.cmF || 'abiertos', qq = (S.cmQ || '').toLowerCase();
    const filtros = [['abiertos', T('Offen', 'Abiertos', 'Open')], ['lead', EST().lead], ['oportunidad', EST().oportunidad], ['pendiente_aceptacion', EST().pendiente_aceptacion], ['activo', EST().activo], ['recurrente', EST().recurrente], ['finalizado', EST().finalizado], ['perdido', EST().perdido]];
    const L = d.exps.filter(e => f === 'abiertos' ? !['finalizado', 'perdido'].includes(e.estado) : e.estado === f)
      .filter(e => !qq || (e.titulo + ' ' + JSON.stringify(con(d, e))).toLowerCase().includes(qq))
      .sort((a, b) => ({ rojo: 0, naranja: 1, verde: 2, gris: 3 }[semaforo(a)] - { rojo: 0, naranja: 1, verde: 2, gris: 3 }[semaforo(b)]) || String(b.inAt).localeCompare(a.inAt));
    const cnt = k => d.exps.filter(e => k === 'abiertos' ? !['finalizado', 'perdido'].includes(e.estado) : e.estado === k).length;
    const nuevo = qp('nuevo') || S.cmNuevo;
    return head(T('Anfragen & Kunden', 'Bandeja y expedientes', 'Inbox & files'), T('Web, E-Mail, Portal und von Hand: alles landet hier, jeder Kunde hat eine Akte.', 'Web, email, portal y alta manual: todo llega aquí y cada cliente tiene su ficha.', 'Web, email, portal and manual: everything lands here, one file per client.'),
      `<button class="btn primary" data-cm="nuevo">+ ${T('Neue Anfrage', 'Nueva solicitud', 'New enquiry')}</button>`)
      + (nuevo ? formNuevo() : '')
      + `<div class="cm-bar"><div class="cm-chips" role="group">${filtros.map(([k, t]) => `<a class="cm-chip" href="#/cm-bandeja?f=${k}" aria-pressed="${f === k}">${E(t)} <b>${cnt(k)}</b></a>`).join('')}</div>
         <input class="cm-in" id="cm-q" type="search" placeholder="${T('Suchen…', 'Buscar…', 'Search…')}" value="${E(S.cmQ || '')}" data-cm-in="q"></div>`
      + (L.length ? `<div class="panel"><ul class="cm-rows">${L.map(e => { const c = con(d, e), s = semaforo(e);
          return `<li><a href="#/cm-exp?id=${e.id}" class="cm-row"><i class="cm-dot cm-${s}" title="${s}"></i><span class="cm-rt"><b>${E(e.titulo)}</b><small class="mut">${E([c.nombre, c.email, c.tel].filter(Boolean).join(' · '))}</small></span>
            <span class="cm-rm">${pill(EST()[e.estado], e.estado === 'activo' ? 'verde' : e.estado === 'perdido' ? 'gris' : 'azul')}${e.dup ? pill(T('Mögliches Duplikat', 'Posible duplicado', 'Possible duplicate'), 'naranja') : ''}<small class="mut">${E(e.canal)} · ${fd(e.inAt)}</small></span></a></li>`; }).join('')}</ul></div>`
        : `<div class="panel cm-empty"><p>${T('Hier ist nichts.', 'No hay nada aquí.', 'Nothing here.')}</p></div>`);
  }
  function formNuevo() {
    const cls = typeof DB === 'object' ? (DB.clientes || []).filter(c => c.cliente_id !== 'abweb') : [];
    const f = (k, l, t = 'text', req) => `<div class="field"><label for="cmn-${k}">${E(l)}${req ? ' *' : ''}</label><input id="cmn-${k}" type="${t}" ${req ? 'required' : ''}></div>`;
    return `<form class="panel cm-form" data-cm-form="nuevo"><div class="panel-h"><h2>${T('Neue Anfrage erfassen', 'Registrar solicitud', 'Add enquiry')}</h2><button type="button" class="btn small" data-cm="nuevo-x">${T('Schließen', 'Cerrar', 'Close')}</button></div><div class="cm-grid">
      ${f('empresa', T('Firma', 'Empresa', 'Company'))}${f('nombre', T('Ansprechpartner', 'Persona de contacto', 'Contact person'), 'text', 1)}${f('email', 'E-Mail', 'email')}${f('telefono', T('Telefon', 'Teléfono', 'Phone'), 'tel')}
      ${f('direccion', T('Adresse', 'Dirección', 'Address'))}${f('sector', T('Branche', 'Sector', 'Sector'))}${f('servicio', T('Gewünschte Leistung', 'Servicio solicitado', 'Requested service'))}
      <div class="field"><label for="cmn-canal">${T('Kanal', 'Canal', 'Channel')}</label><select id="cmn-canal"><option value="manual">${T('Von Hand', 'Manual', 'Manual')}</option><option value="email">E-Mail</option><option value="telefono">${T('Telefon', 'Teléfono', 'Phone')}</option><option value="web">Web</option><option value="portal">Portal</option><option value="whatsapp" disabled>WhatsApp (${T('nicht verbunden', 'no conectado', 'not connected')})</option></select></div>
      ${adm() ? `<div class="field"><label for="cmn-portal">${T('Hat schon Portal-Zugang', 'Ya tiene acceso al portal', 'Already has portal access')}</label><select id="cmn-portal"><option value="">—</option>${cls.map(c => `<option value="${E(c.cliente_id)}">${E(c.nombre)}</option>`).join('')}</select></div>` : ''}
      <div class="field cm-span"><label for="cmn-mensaje">${T('Bedarf / Nachricht', 'Necesidad / mensaje', 'Need / message')}</label><textarea id="cmn-mensaje" rows="3"></textarea></div></div>
      <div class="cm-act"><button class="btn primary">${T('Akte anlegen', 'Crear ficha', 'Create file')}</button></div></form>`;
  }

  // ------------------------------------------------------------ Expediente
  function etapasHechas(d, e) {
    const st = new Set(d.eventos.filter(x => x.exp === e.id).map(x => x.etapa));
    if (d.mensajes.some(m => m.exp === e.id && m.dir !== 'entrante') || d.eventos.some(x => x.exp === e.id && x.etapa === 'conversacion')) st.add('conversacion');
    if (e.estado !== 'lead') st.add('necesidad');
    if (d.pres.some(p => p.exp === e.id)) st.add('presupuesto_creado');
    if (d.contratos.some(c => c.exp === e.id)) st.add('contrato_generado');
    const pj = d.proyectos.filter(p => p.exp === e.id);
    if (pj.some(p => p.estado !== 'creado')) st.add('en_ejecucion');
    if (pj.some(p => ['entregado', 'cerrado'].includes(p.estado))) st.add('entregado');
    if (d.subs.some(s => s.exp === e.id && s.estado === 'activa') || ['finalizado', 'recurrente'].includes(e.estado)) st.add('servicio_activo');
    return st;
  }
  function vExp() {
    const d = db(), e = d.exps.find(x => x.id === qp('id'));
    if (!e) return head(T('Akte nicht gefunden', 'Ficha no encontrada', 'File not found')) + `<a class="btn" href="#/cm-bandeja">← ${T('Zur Liste', 'A la lista', 'Back')}</a>`;
    const c = con(d, e), st = etapasHechas(d, e), ET = ETAPAS(), sig = ET.findIndex(([k]) => !st.has(k));
    const tab = S.cmTab || 'todo';
    const P = d.pres.filter(p => p.exp === e.id), PJ = d.proyectos.filter(p => p.exp === e.id), F = d.facturas.filter(f => f.exp === e.id), V = d.contratos.filter(x => x.exp === e.id), AB = d.subs.filter(s => s.exp === e.id);
    const tabs = [['todo', T('Verlauf', 'Historial', 'Timeline')], ['angebote', T('Angebote', 'Presupuestos', 'Quotes') + ` (${P.length})`], ['projekt', T('Projekt & Verträge', 'Proyecto y contratos', 'Project & contracts')], ['geld', T('Rechnungen & Abos', 'Facturas y abonos', 'Invoices & subscriptions') + ` (${F.length})`], ['daten', T('Daten', 'Datos', 'Details')]];
    return `<p class="cm-back"><a href="#/cm-bandeja">← ${T('Anfragen & Kunden', 'Bandeja', 'Inbox')}</a></p>`
      + head(e.titulo, [c.nombre, c.email, c.tel].filter(Boolean).join(' · '), `<div class="cm-hact">${pill(EST()[e.estado], 'azul')} <i class="cm-dot cm-${semaforo(e)}"></i>
          <select class="cm-in" data-cm-sel="estado" data-id="${e.id}" aria-label="${T('Phase', 'Fase', 'Stage')}">${Object.entries(EST()).map(([k, t]) => `<option value="${k}" ${k === e.estado ? 'selected' : ''}>${E(t)}</option>`).join('')}</select></div>`)
      + `<ol class="cm-steps">${ET.map(([k, t], i) => `<li class="${st.has(k) ? 'ok' : i === sig ? 'now' : ''}"><span>${i + 1}</span><b>${E(t)}</b></li>`).join('')}</ol>`
      + (sig >= 0 ? `<div class="cm-next"><b>${T('Nächster Schritt: ', 'Siguiente paso: ', 'Next step: ')}${E(ET[sig][1])}</b> ${siguiente(d, e, ET[sig][0])}</div>` : '')
      + `<div class="cm-tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" data-cm="tab" data-k="${k}" aria-selected="${tab === k}">${E(t)}</button>`).join('')}</div>`
      + (tab === 'todo' ? tVerlauf(d, e) : tab === 'angebote' ? tAngebote(d, e, P) : tab === 'projekt' ? tProyecto(d, e, PJ, V) : tab === 'geld' ? tGeld(d, e, F, AB) : tDatos(d, e, c));
  }
  function siguiente(d, e, k) {
    const b = (a, t, x = '') => `<button class="btn small primary" data-cm="${a}" data-id="${e.id}" ${x}>${E(t)}</button>`;
    if (k === 'conversacion' || k === 'recibido') return b('tab', T('Antworten', 'Responder', 'Reply'), 'data-k="todo"');
    if (k === 'necesidad') return b('oportunidad', T('Zur Chance machen', 'Convertir en oportunidad', 'Make opportunity'));
    if (k === 'presupuesto_creado') return b('pres-nuevo', T('Angebot erstellen', 'Crear presupuesto', 'Create quote'));
    if (k === 'presupuesto_enviado') return b('tab', T('Angebot prüfen und senden', 'Revisar y enviar presupuesto', 'Review and send quote'), 'data-k="angebote"');
    if (k === 'presupuesto_aceptado') return `<span class="mut">${T('Der Kunde entscheidet in seinem Bereich.', 'El cliente decide en su área privada.', 'The client decides in their area.')}</span>`;
    if (['contrato_generado', 'proyecto_creado', 'en_ejecucion', 'entregado'].includes(k)) return b('tab', T('Projekt öffnen', 'Abrir proyecto', 'Open project'), 'data-k="projekt"');
    return b('tab', T('Rechnungen öffnen', 'Abrir facturas', 'Open invoices'), 'data-k="geld"');
  }
  function tVerlauf(d, e) {
    const items = [
      ...d.mensajes.filter(m => m.exp === e.id).map(m => ({ at: m.at, c: m.dir, h: `<b>${m.dir === 'entrante' ? T('Kunde', 'Cliente', 'Client') : m.dir === 'interno' ? T('Interne Notiz', 'Nota interna', 'Internal note') : T('Du', 'Tú', 'You')}</b> · ${E(m.canal)}${m.asunto ? ' · ' + E(m.asunto) : ''}<p>${E(m.txt).replace(/\n/g, '<br>')}</p>` })),
      ...d.eventos.filter(x => x.exp === e.id).map(x => ({ at: x.at, c: 'ev', h: `<span class="mut">${E(x.texto)}${x.por ? ' · ' + E(x.por) : ''}</span>` }))
    ].sort((a, b) => b.at.localeCompare(a.at));
    const T_ = d.tareas.filter(t => t.exp === e.id);
    return `<div class="cm-2col"><section class="panel"><div class="panel-h"><h2>${T('Gespräch', 'Conversación', 'Conversation')}</h2></div>
      <form class="cm-form cm-msg" data-cm-form="msg" data-id="${e.id}"><div class="cm-seg" role="group">
        ${[['saliente', T('Antwort', 'Respuesta', 'Reply')], ['interno', T('Notiz', 'Nota interna', 'Note')], ['llamada', T('Anruf', 'Llamada', 'Call')]].map(([k, t]) => `<label><input type="radio" name="cm-tipo" value="${k}" ${k === (S.cmTipo || 'saliente') ? 'checked' : ''}> ${E(t)}</label>`).join('')}</div>
        <textarea id="cm-msg-txt" rows="3" required placeholder="${T('Schreiben…', 'Escribe…', 'Write…')}"></textarea>
        <div class="cm-act"><span class="mut cm-small">${T('Antworten gehen per E-Mail raus, sobald n8n verbunden ist; bis dahin wird nur gespeichert.', 'Las respuestas saldrán por email cuando n8n esté conectado; mientras tanto solo se guardan.', 'Replies are emailed once n8n is connected; until then they are only saved.')}</span><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form>
      <ul class="cm-feed">${items.map(x => `<li class="cm-f-${x.c}"><time>${fd(x.at)} ${String(x.at).slice(11, 16)}</time>${x.h}</li>`).join('') || `<li class="mut">—</li>`}</ul></section>
      <section class="panel"><div class="panel-h"><h2>${T('Aufgaben', 'Tareas', 'Tasks')}</h2></div>
      <ul class="cm-tasks">${T_.map(t => `<li><label><input type="checkbox" data-cm-chk="tarea" data-id="${t.id}" ${t.hecha ? 'checked' : ''}> <span class="${t.hecha ? 'cm-done' : ''}">${E(t.txt)}</span></label>${t.vence ? `<small class="${!t.hecha && t.vence < hoy() ? 'cm-rojo-t' : 'mut'}">${fd(t.vence)}</small>` : ''}</li>`).join('') || `<li class="mut">${T('Keine Aufgaben.', 'Sin tareas.', 'No tasks.')}</li>`}</ul>
      <form class="cm-form cm-inline" data-cm-form="tarea" data-id="${e.id}"><input id="cm-ta-txt" class="cm-in" required placeholder="${T('Neue Aufgabe', 'Nueva tarea', 'New task')}"><input id="cm-ta-d" class="cm-in" type="date" value="${hoy(2)}"><button class="btn">+</button></form></section></div>`;
  }
  function tDatos(d, e, c) {
    const f = (k, l, v, t = 'text') => `<div class="field"><label for="cmd-${k}">${E(l)}</label><input id="cmd-${k}" type="${t}" value="${E(v)}"></div>`;
    return `<form class="panel cm-form" data-cm-form="datos" data-id="${e.id}"><div class="panel-h"><h2>${T('Kundendaten und Bedarf', 'Datos y necesidad', 'Details and need')}</h2></div><div class="cm-grid">
      ${f('empresa', T('Firma', 'Empresa', 'Company'), c.empresa)}${f('nombre', T('Ansprechpartner', 'Contacto', 'Contact'), c.nombre)}${f('email', 'E-Mail', c.email, 'email')}${f('tel', T('Telefon', 'Teléfono', 'Phone'), c.tel)}
      ${f('dir', T('Adresse', 'Dirección', 'Address'), c.dir)}${f('sector', T('Branche', 'Sector', 'Sector'), c.sector)}${f('serv', T('Gewünschte Leistung', 'Servicio solicitado', 'Requested service'), e.serv)}${f('resp', T('Zuständig', 'Responsable', 'Owner'), e.resp)}
      <div class="field cm-span"><label for="cmd-nec">${T('Bedarf', 'Necesidad', 'Need')}</label><textarea id="cmd-nec" rows="4">${E(e.nec)}</textarea></div></div>
      <p class="mut cm-small">${T('Kanal: ', 'Canal: ', 'Channel: ')}${E(e.canal)} · ${T('Eingang: ', 'Entrada: ', 'Received: ')}${fd(e.creado)}${c.portal ? ' · Portal: ' + E(c.portal) : ''}</p>
      <div class="cm-act"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form>`;
  }

  // ------------------------------------------------------------ Presupuestos (constructor)
  function tAngebote(d, e, P) {
    const ab = S.cmPres && P.find(p => p.id === S.cmPres);
    const lista = `<section class="panel"><div class="panel-h"><h2>${T('Angebote', 'Presupuestos', 'Quotes')}</h2><button class="btn small primary" data-cm="pres-nuevo" data-id="${e.id}">+ ${T('Neues Angebot', 'Nuevo presupuesto', 'New quote')}</button></div>
      ${P.length ? `<div class="tbl"><table><thead><tr><th>${T('Nr.', 'Nº', 'No.')}</th><th>${T('Status', 'Estado', 'Status')}</th><th>${T('Einmalig', 'Único', 'One-off')}</th><th>${T('Monatlich', 'Mensual', 'Monthly')}</th><th></th></tr></thead><tbody>
        ${P.slice().reverse().map(p => `<tr><td>${E(p.nr || T('Entwurf', 'Borrador', 'Draft'))} <small class="mut">v${p.v || 1}</small></td><td>${pill(PEST()[p.estado], p.estado === 'aceptado' ? 'verde' : p.estado === 'rechazado' ? 'rojo' : p.estado === 'enviado' ? 'naranja' : 'gris')}</td><td>${eur(p.total)}</td><td>${eur(p.rec)}</td>
        <td class="cm-r"><button class="btn small" data-cm="pres-abrir" data-id="${p.id}">${p.estado === 'borrador' ? T('Bearbeiten', 'Editar', 'Edit') : T('Ansehen', 'Ver', 'View')}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="cm-empty">${T('Noch kein Angebot.', 'Todavía no hay presupuesto.', 'No quote yet.')}</p>`}</section>`;
    return (ab ? constructor(d, e, ab) : '') + lista;
  }
  function constructor(d, e, p) {
    const ed = p.estado === 'borrador', dis = ed ? '' : 'disabled', svs = d.servicios.filter(s => s.activo);
    const cob = { unico: T('einmalig', 'único', 'one-off'), mensual: T('monatlich', 'mensual', 'monthly'), anual: T('jährlich', 'anual', 'yearly') };
    const ac = d.acept.find(a => a.pres === p.id);
    return `<section class="panel cm-builder" id="cm-b"><div class="panel-h"><h2>${E(p.nr || T('Angebot (Entwurf)', 'Presupuesto (borrador)', 'Quote (draft)'))} · v${p.v || 1}</h2>${pill(PEST()[p.estado], ed ? 'gris' : 'azul')}</div>
      ${ed ? `<div class="cm-steps-b"><span>1 ${T('Leistungen', 'Servicios', 'Services')}</span><span>2 ${T('Preise & Rabatt', 'Precios y descuento', 'Prices & discount')}</span><span>3 ${T('Zahlungsplan', 'Plan de cobros', 'Payment plan')}</span><span>4 ${T('Senden', 'Enviar', 'Send')}</span></div>
        <div class="cm-inline"><select id="cm-add-sv" class="cm-in" aria-label="${T('Leistung', 'Servicio', 'Service')}"><option value="">${T('Leistung aus dem Katalog…', 'Servicio del catálogo…', 'Service from catalogue…')}</option>${svs.map(s => `<option value="${s.id}">${E(s.nombre)} · ${s.tipo === 'a_medida' ? T('nach Aufwand', 'a medida', 'custom') : eur(s.precio)}${s.cuota ? ' + ' + eur(s.cuota) + '/' + (s.per === 'anual' ? T('Jahr', 'año', 'yr') : T('Monat', 'mes', 'mo')) : ''}</option>`).join('')}</select>
        <button class="btn" data-cm="lin-add" data-id="${p.id}">+ ${T('Hinzufügen', 'Añadir', 'Add')}</button><button class="btn" data-cm="lin-libre" data-id="${p.id}">+ ${T('Freie Position', 'Línea libre', 'Free line')}</button></div>` : ''}
      <div class="tbl"><table class="cm-lt"><thead><tr><th>${T('Leistung', 'Concepto', 'Item')}</th><th>${T('Menge', 'Cant.', 'Qty')}</th><th>${T('Zahlung', 'Cobro', 'Billing')}</th><th>${T('Katalog', 'Catálogo', 'List')}</th><th>${T('Preis für diesen Kunden', 'Precio para este cliente', 'Price for this client')}</th><th>${T('Rabatt %', 'Dto. %', 'Disc. %')}</th><th>${T('MwSt %', 'IVA %', 'VAT %')}</th><th>${T('Summe', 'Importe', 'Amount')}</th><th></th></tr></thead><tbody>
      ${p.lin.map((l, i) => `<tr><td><input class="cm-in" data-cm-lin="txt" data-i="${i}" value="${E(l.txt)}" ${dis}></td><td><input class="cm-in cm-n" type="number" min="0.25" step="0.25" data-cm-lin="cant" data-i="${i}" value="${l.cant}" ${dis}></td>
        <td><select class="cm-in" data-cm-lin="cobro" data-i="${i}" ${dis}>${Object.entries(cob).map(([k, t]) => `<option value="${k}" ${k === l.cobro ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
        <td class="mut">${l.cat != null ? eur(l.cat) : '—'}</td><td><input class="cm-in cm-n ${l.cat != null && +l.precio !== +l.cat ? 'cm-esp' : ''}" type="number" min="0" step="0.01" data-cm-lin="precio" data-i="${i}" value="${l.precio}" ${dis}></td>
        <td><input class="cm-in cm-n" type="number" min="0" max="100" data-cm-lin="desc" data-i="${i}" value="${l.desc || 0}" ${dis}></td><td><input class="cm-in cm-n" type="number" min="0" max="100" data-cm-lin="iva" data-i="${i}" value="${l.iva}" ${dis}></td>
        <td><b>${eur(r2(l.cant * l.precio * (1 - (l.desc || 0) / 100)))}</b></td><td>${ed ? `<button class="btn small" data-cm="lin-del" data-i="${i}" aria-label="${T('Entfernen', 'Quitar', 'Remove')}">×</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="9" class="mut">${T('Füge oben eine Leistung hinzu.', 'Añade arriba un servicio.', 'Add a service above.')}</td></tr>`}</tbody></table></div>
      <div class="cm-2col"><div><div class="cm-grid">
        <div class="field"><label for="cm-p-desc">${T('Gesamtrabatt % (einmalig)', 'Descuento total % (único)', 'Total discount % (one-off)')}</label><input id="cm-p-desc" type="number" min="0" max="100" data-cm-p="desc" value="${p.desc || 0}" ${dis}></div>
        <div class="field"><label for="cm-p-val">${T('Gültig bis', 'Válido hasta', 'Valid until')}</label><input id="cm-p-val" type="date" data-cm-p="valido" value="${p.valido || ''}" ${dis}></div>
        <div class="field cm-span"><label for="cm-p-cond">${T('Besondere Bedingungen', 'Condiciones especiales', 'Special terms')}</label><textarea id="cm-p-cond" rows="2" data-cm-p="cond" ${dis}>${E(p.cond || '')}</textarea></div></div>
        <h3>${T('Zahlungsplan', 'Plan de cobros', 'Payment plan')}</h3>
        ${ed ? `<div class="cm-inline">${[['100', T('100 % bei Zusage', '100 % al aceptar', '100% on acceptance')], ['5050', T('50 % Start / 50 % Übergabe', '50 % inicio / 50 % entrega', '50% start / 50% delivery')], ['303040', '30 / 30 / 40 %']].map(([k, t]) => `<button class="btn small" data-cm="plan" data-k="${k}">${E(t)}</button>`).join('')}</div>` : ''}
        <ul class="cm-plan">${p.plan.map(c => `<li>${E(c.txt)} · <b>${c.imp != null && c.imp !== '' ? eur(c.imp) : c.pct + ' %'}</b> · <span class="mut">${E({ aceptacion: T('bei Zusage', 'al aceptar', 'on acceptance'), inicio: T('bei Start', 'al empezar', 'at start'), entrega: T('bei Übergabe', 'al entregar', 'on delivery'), fecha: fd(c.fecha) }[c.mom] || '')}</span></li>`).join('') || `<li class="mut">${T('Ohne Plan: eine Rechnung bei Zusage.', 'Sin plan: una factura al aceptar.', 'No plan: one invoice on acceptance.')}</li>`}</ul>
        ${p.lin.some(l => l.cobro !== 'unico') ? `<p class="mut cm-small">${T('Monatliche und jährliche Positionen werden nach der Zusage als Abo abgerechnet.', 'Las líneas mensuales y anuales se cobran como abono tras la aceptación.', 'Monthly and yearly items become a subscription after acceptance.')}</p>` : ''}</div>
        <div class="cm-tot"><dl><dt>${T('Einmalig netto', 'Único neto', 'One-off net')}</dt><dd>${eur(p.neto)}</dd><dt>${T('MwSt', 'IVA', 'VAT')}</dt><dd>${eur(p.iva)}</dd><dt><b>${T('Einmalig gesamt', 'Total único', 'One-off total')}</b></dt><dd><b>${eur(p.total)}</b></dd><dt>${T('Laufend netto / Monat', 'Recurrente neto / mes', 'Recurring net / month')}</dt><dd>${eur(p.rec)}</dd></dl>
          ${p.lin.some(l => l.cat != null && +l.precio !== +l.cat) ? `<p class="cm-small"><span class="cm-esp-l"></span> ${T('Sonderpreis für diesen Kunden', 'Precio especial para este cliente', 'Special price for this client')}</p>` : ''}
          ${p.huella ? `<p class="mut cm-small cm-mono">${T('Fingerabdruck', 'Huella', 'Fingerprint')}: ${p.huella.slice(0, 16)}…</p>` : ''}
          ${ac ? `<p class="cm-small">${pill(PEST()[ac.dec], ac.dec === 'aceptado' ? 'verde' : 'rojo')} ${fd(ac.at)} ${ac.at.slice(11, 16)} · ${E(ac.nombre)}${ac.motivo ? ' · ' + E(ac.motivo) : ''}</p>` : ''}</div></div>
      <div class="cm-act">${ed ? `<button class="btn" data-cm="pres-guardar">${T('Entwurf speichern', 'Guardar borrador', 'Save draft')}</button><button class="btn primary" data-cm="pres-enviar" data-id="${p.id}">${T('An Kunden senden', 'Enviar al cliente', 'Send to client')}</button>` : ''}
        <button class="btn" data-cm="pres-dup" data-id="${p.id}">${T('Duplizieren', 'Duplicar', 'Duplicate')}</button><button class="btn" data-cm="pres-pdf" data-id="${p.id}">PDF</button><button class="btn" data-cm="pres-cerrar">${T('Schließen', 'Cerrar', 'Close')}</button></div>
      ${!ed && p.estado === 'enviado' ? `<p class="mut cm-small">${T('Der Kunde sieht das Angebot in seinem Bereich «Meine Angebote» und nimmt es dort an oder lehnt es ab. Der Versand per E-Mail läuft über n8n, sobald es verbunden ist.', 'El cliente lo ve en su área «Mis presupuestos» y lo acepta o rechaza allí. El envío por email irá por n8n cuando esté conectado.', 'The client sees it under “My quotes” and accepts or declines there. Email delivery runs via n8n once connected.')}</p>` : ''}</section>`;
  }
  function pdf(d, p) {
    const e = d.exps.find(x => x.id === p.exp), c = con(d, e), em = d.empresa, w = window.open('', '_blank'); if (!w) return toastT(T('Pop-up blockiert.', 'Ventana bloqueada.', 'Pop-up blocked.'));
    w.document.write(`<!doctype html><html lang="de"><meta charset="utf-8"><title>${E(p.nr || 'Angebot')}</title><style>body{font:14px/1.5 Inter,system-ui,sans-serif;color:#111;max-width:760px;margin:40px auto;padding:0 24px}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin:16px 0}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}td.r,th.r{text-align:right}.tot{margin-left:auto;width:300px}.mut{color:#555;font-size:12px}</style>
      <p class="mut">${E(em.razon)} · ${E(em.dir)}</p><h1>Angebot ${E(p.nr || '(Entwurf)')}</h1><p>${E(c.empresa || '')}<br>${E(c.nombre || '')}<br>${E(c.dir || '')}</p><p class="mut">Datum: ${fd(p.env || hoy())}${p.valido ? ' · gültig bis ' + fd(p.valido) : ''}</p>
      <table><tr><th>Leistung</th><th class="r">Menge</th><th class="r">Preis</th><th class="r">Summe</th><th>Zahlung</th></tr>${p.lin.map(l => `<tr><td>${E(l.txt)}</td><td class="r">${l.cant}</td><td class="r">${eur(l.precio)}${l.desc ? ' −' + l.desc + ' %' : ''}</td><td class="r">${eur(l.imp != null ? l.imp : l.cant * l.precio)}</td><td>${{ unico: 'einmalig', mensual: 'monatlich', anual: 'jährlich' }[l.cobro]}</td></tr>`).join('')}</table>
      <table class="tot"><tr><td>Netto (einmalig)</td><td class="r">${eur(p.neto)}</td></tr><tr><td>MwSt</td><td class="r">${eur(p.iva)}</td></tr><tr><th>Gesamt</th><th class="r">${eur(p.total)}</th></tr><tr><td>Laufend / Monat (netto)</td><td class="r">${eur(p.rec)}</td></tr></table>
      ${p.plan.length ? `<p><b>Zahlungsplan:</b> ${p.plan.map(c => E(c.txt)).join(' · ')}</p>` : ''}${p.cond ? `<p><b>Bedingungen:</b> ${E(p.cond)}</p>` : ''}${em.klein ? '<p class="mut">Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.</p>' : ''}
      ${p.huella ? `<p class="mut">Prüfsumme: ${p.huella}</p>` : ''}<script>print()<\/script></html>`);
    w.document.close();
  }

  // ------------------------------------------------------------ Proyecto, contratos y paquete para Claude
  function brief(d, e, pj) {
    const c = con(d, e), p = d.pres.find(x => x.id === pj.pres) || { lin: [] };
    return `# Projekt-Brief: ${pj.nombre}\n\n## Kunde\n- Firma: ${c.empresa || '-'}\n- Ansprechpartner: ${c.nombre || '-'}\n- Branche: ${c.sector || '-'}\n\n## Auftrag (Angebot ${p.nr || '-'}, angenommen)\n${p.lin.map(l => `- ${l.txt} (${l.cobro})`).join('\n')}\n\n## Ziele und Bedarf\n${e.nec || '-'}\n${p.cond ? '\n## Bedingungen\n' + p.cond + '\n' : ''}\n## Wo gearbeitet wird\n- Repository: ${pj.repo || 'NOCH FESTLEGEN'}\n- Ordner: ${pj.carpeta || 'NOCH FESTLEGEN'}\n\n## Regeln für Claude\n- Nur in diesem Repository und Ordner arbeiten. Keine neuen Projekte oder Ordner woanders anlegen.\n- Nichts außerhalb des Auftrags ändern. Bestehende Funktionen nicht entfernen.\n- Texte für Kunden auf Deutsch mit «du».\n- Nichts veröffentlichen oder zusammenführen ohne Freigabe von abWeb.\n`;
  }
  function tProyecto(d, e, PJ, V) {
    const EJ = d.ejecs.filter(x => PJ.some(p => p.id === x.proj));
    const ests = { creado: T('Angelegt', 'Creado', 'Created'), en_ejecucion: T('In Arbeit', 'En ejecución', 'In progress'), entregado: T('Übergeben', 'Entregado', 'Delivered'), cerrado: T('Abgeschlossen', 'Cerrado', 'Closed'), pausado: T('Pausiert', 'Pausado', 'Paused') };
    const proy = PJ.map(pj => { const bf = brief(d, e, pj), cost = pj.costes.reduce((s, c) => s + c.imp, 0);
      return `<section class="panel"><div class="panel-h"><h2>${E(pj.nombre)}</h2><select class="cm-in" data-cm-sel="proj-estado" data-id="${pj.id}">${Object.entries(ests).map(([k, t]) => `<option value="${k}" ${k === pj.estado ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <form class="cm-form" data-cm-form="proj" data-id="${pj.id}"><div class="cm-grid">
          <div class="field"><label for="pj-resp-${pj.id}">${T('Verantwortlich', 'Responsable', 'Owner')}</label><input id="pj-resp-${pj.id}" value="${E(pj.resp)}"></div>
          <div class="field"><label for="pj-fin-${pj.id}">${T('Geplantes Ende', 'Fin previsto', 'Planned end')}</label><input id="pj-fin-${pj.id}" type="date" value="${E(pj.fin)}"></div>
          <div class="field"><label for="pj-repo-${pj.id}">${T('Repository', 'Repositorio', 'Repository')}</label><input id="pj-repo-${pj.id}" placeholder="Ander199205/…" value="${E(pj.repo)}"></div>
          <div class="field"><label for="pj-dir-${pj.id}">${T('Ordner', 'Carpeta', 'Folder')}</label><input id="pj-dir-${pj.id}" placeholder="clientes/…" value="${E(pj.carpeta)}"></div></div>
          <div class="cm-act"><button class="btn">${T('Speichern', 'Guardar', 'Save')}</button></div></form>
        <p class="mut cm-small">${T('Kosten im Projekt: ', 'Costes del proyecto: ', 'Project costs: ')}${eur(cost)} · <a href="#/cm-costes">${T('Rentabilität', 'Rentabilidad', 'Profitability')}</a></p>
        <details class="cm-brief"><summary>${T('Paket für Claude', 'Paquete para Claude', 'Package for Claude')} ${pj.repo && pj.carpeta ? pill(T('bereit', 'listo', 'ready'), 'verde') : pill(T('Repo und Ordner fehlen', 'Faltan repo y carpeta', 'Repo and folder missing'), 'naranja')}</summary>
          <p class="mut cm-small">${T('Claude kann von außen keine Projekte anlegen. Dieser Brief kommt als brief.md und CLAUDE.md in den Projektordner; Claude liest ihn, wenn du das Repository öffnest.', 'Claude no permite crear proyectos desde fuera. Este brief va como brief.md y CLAUDE.md a la carpeta del proyecto; Claude lo lee al abrir el repositorio.', 'Claude cannot create projects from outside. This brief goes into the project folder as brief.md and CLAUDE.md; Claude reads it when you open the repository.')}</p>
          <textarea class="cm-in cm-mono" rows="12" readonly id="cm-brief-${pj.id}">${E(bf)}</textarea>
          <div class="cm-act"><button class="btn" data-cm="copiar" data-t="cm-brief-${pj.id}">${T('Kopieren', 'Copiar', 'Copy')}</button><button class="btn" data-cm="bajar" data-t="cm-brief-${pj.id}" data-n="brief.md">${T('Als brief.md laden', 'Descargar brief.md', 'Download brief.md')}</button></div></details></section>`; }).join('');
    const contratos = `<section class="panel"><div class="panel-h"><h2>${T('Verträge', 'Contratos', 'Contracts')}</h2></div>${V.length ? `<ul class="cm-rows">${V.map(v => { const t = d.plantillas.find(x => x.id === v.plant) || {};
      return `<li class="cm-row"><span class="cm-rt"><b>${E(t.nombre || '—')}</b><small class="mut">v${v.v} · ${fd(v.creado)}</small></span><span class="cm-rm">${pill({ borrador: T('Entwurf', 'Borrador', 'Draft'), enviado: T('Zur Unterschrift', 'Enviado a firmar', 'Out for signature'), firmado: T('Unterschrieben', 'Firmado', 'Signed') }[v.estado] || v.estado, v.estado === 'firmado' ? 'verde' : 'naranja')}
        <button class="btn small" data-cm="vt-ver" data-id="${v.id}">${T('Ansehen', 'Ver', 'View')}</button>${v.estado === 'borrador' ? `<button class="btn small primary" data-cm="vt-firma" data-id="${v.id}">${T('Zur Unterschrift', 'Enviar a firmar', 'Send for signature')}</button>` : ''}</span></li>`; }).join('')}</ul>` : `<p class="cm-empty">${T('Verträge entstehen automatisch, wenn der Kunde zusagt (je nach Leistung).', 'Los contratos se generan al aceptar el cliente (según el servicio).', 'Contracts are created on acceptance (per service).')}</p>`}
      ${S.cmVt ? `<pre class="cm-pre">${E(contratoTxt(d, d.contratos.find(x => x.id === S.cmVt)))}</pre>` : ''}</section>`;
    const auto = EJ.length ? `<section class="panel"><div class="panel-h"><h2>${T('Automatisierungen', 'Automatizaciones', 'Automations')}</h2></div><ul class="cm-rows">${EJ.map(x => `<li class="cm-row"><span class="cm-rt"><b>${E(x.txt)}</b></span><span class="cm-rm">${ejPill(x)}</span></li>`).join('')}</ul></section>` : '';
    return (PJ.length ? proy : `<section class="panel"><p class="cm-empty">${T('Das Projekt entsteht automatisch, wenn der Kunde das Angebot annimmt.', 'El proyecto se crea solo cuando el cliente acepta el presupuesto.', 'The project is created when the client accepts.')}</p></section>`) + contratos + auto;
  }
  const ejPill = x => ({ pendiente: pill(T('Wartet auf n8n (nicht verbunden)', 'Esperando a n8n (no conectado)', 'Waiting for n8n (not connected)'), 'naranja'), sin_automatizacion: pill(T('Keine Automatisierung', 'Sin automatización', 'No automation'), 'gris'),
    correcta: pill(T('Erledigt', 'Correcta', 'Done'), 'verde'), error: pill(T('Fehler', 'Error', 'Error'), 'rojo'), enviada: pill(T('Gesendet', 'Enviada', 'Sent'), 'azul') }[x.estado] || x.estado);
  function contratoTxt(d, v) {
    if (!v) return ''; const t = d.plantillas.find(x => x.id === v.plant) || { cuerpo: '' }, e = d.exps.find(x => x.id === v.exp) || {}, c = con(d, e), p = d.pres.find(x => x.id === v.pres) || { lin: [] };
    const M = { 'empresa.razon': d.empresa.razon, 'cliente.empresa': c.empresa || c.nombre, 'cliente.nombre': c.nombre, servicios: p.lin.map(l => l.txt).join(', '), precio: eur(p.total), cuota: eur(p.rec), inicio: fd(v.ini), condiciones: p.cond || '-', permanencia: v.perm, cancelacion: v.canc };
    return t.cuerpo.replace(/\{\{([\w.]+)\}\}/g, (_, k) => M[k] != null ? M[k] : '{{' + k + '}}');
  }

  // ------------------------------------------------------------ Facturas y abonos
  function filaFac(d, f, conCliente) {
    const e = d.exps.find(x => x.id === f.exp) || {};
    const c = { borrador: 'gris', por_emitir: 'naranja', emitida: 'azul', pagada: 'verde', vencida: 'rojo', anulada: 'gris' }[f.estado];
    let acc = '';
    if (f.estado === 'borrador') acc = `<button class="btn small primary" data-cm="fac-aprobar" data-id="${f.id}">${T('Freigeben', 'Aprobar', 'Approve')}</button>`;
    else if (f.estado === 'por_emitir') acc = d.empresa.fact === 'propia' ? `<button class="btn small primary" data-cm="fac-emitir" data-id="${f.id}">${T('Ausstellen', 'Emitir', 'Issue')}</button>` : `<span class="mut cm-small">${T('wartet auf Lexware (nicht verbunden)', 'espera a Lexware (no conectado)', 'waiting for Lexware (not connected)')}</span>`;
    else if (['emitida', 'vencida'].includes(f.estado)) acc = `<button class="btn small" data-cm="fac-cobro" data-id="${f.id}">${T('Zahlung von Hand', 'Cobro manual', 'Manual payment')}</button>`;
    return `<tr><td>${E(f.nr || '—')}</td>${conCliente ? `<td><a href="#/cm-exp?id=${f.exp}">${E(e.titulo || '')}</a></td>` : ''}<td>${E(f.plan || '')}</td><td>${fd(f.fecha)}</td><td>${fd(f.vence)}</td><td class="cm-r">${eur(f.total)}</td><td class="cm-r">${eur(f.pagado)}</td><td>${pill(FEST()[f.estado], c)}</td><td class="cm-r">${acc}</td></tr>`
      + (S.cmCobro === f.id ? `<tr><td colspan="${conCliente ? 9 : 8}"><form class="cm-form cm-inline" data-cm-form="cobro" data-id="${f.id}"><input id="cm-cb-imp" class="cm-in cm-n" type="number" step="0.01" min="0.01" value="${r2(f.total - f.pagado)}" aria-label="${T('Betrag', 'Importe', 'Amount')}"><input id="cm-cb-mot" class="cm-in" required minlength="5" placeholder="${T('Grund, z. B. Überweisung am 17.12. laut Kontoauszug', 'Motivo, p. ej. transferencia del 17-12 según extracto', 'Reason, e.g. bank transfer on 17 Dec')}"><button class="btn primary">${T('Buchen', 'Registrar', 'Record')}</button></form></td></tr>` : '');
  }
  const thFac = cc => `<thead><tr><th>${T('Nr.', 'Nº', 'No.')}</th>${cc ? `<th>${T('Kunde', 'Cliente', 'Client')}</th>` : ''}<th>${T('Was', 'Concepto', 'What')}</th><th>${T('Datum', 'Fecha', 'Date')}</th><th>${T('Fällig', 'Vence', 'Due')}</th><th class="cm-r">${T('Betrag', 'Importe', 'Amount')}</th><th class="cm-r">${T('Bezahlt', 'Pagado', 'Paid')}</th><th>${T('Status', 'Estado', 'Status')}</th><th></th></tr></thead>`;
  function tGeld(d, e, F, AB) {
    return `<section class="panel"><div class="panel-h"><h2>${T('Rechnungen', 'Facturas', 'Invoices')}</h2></div>${F.length ? `<div class="tbl"><table>${thFac(false)}<tbody>${F.map(f => filaFac(d, f, false)).join('')}</tbody></table></div>` : `<p class="cm-empty">${T('Rechnungen entstehen aus dem Zahlungsplan des angenommenen Angebots.', 'Las facturas salen del plan de cobros del presupuesto aceptado.', 'Invoices come from the accepted quote’s payment plan.')}</p>`}</section>`
      + (AB.length ? `<section class="panel"><div class="panel-h"><h2>${T('Abos', 'Abonos', 'Subscriptions')}</h2></div>${tablaAbos(d, AB)}</section>` : '');
  }
  function tablaAbos(d, AB) {
    const est = { activa: T('Aktiv', 'Activa', 'Active'), pausada: T('Pausiert', 'Pausada', 'Paused'), cancelada: T('Gekündigt', 'Cancelada', 'Cancelled'), impago: T('Zahlung fehlgeschlagen', 'Impago', 'Payment failed') };
    return `<div class="tbl"><table><thead><tr><th>${T('Leistung', 'Servicio', 'Service')}</th><th class="cm-r">${T('Betrag', 'Cuota', 'Amount')}</th><th>${T('Rhythmus', 'Periodicidad', 'Interval')}</th><th>${T('Nächste Rechnung', 'Próximo cobro', 'Next invoice')}</th><th>${T('Status', 'Estado', 'Status')}</th><th></th></tr></thead><tbody>
      ${AB.map(s => `<tr><td>${E(s.txt)}</td><td class="cm-r"><input class="cm-in cm-n" type="number" step="0.01" min="0" value="${s.imp}" data-cm-sub="imp" data-id="${s.id}" ${s.estado === 'cancelada' ? 'disabled' : ''} aria-label="${T('Betrag', 'Cuota', 'Amount')}"></td>
        <td><select class="cm-in" data-cm-sub="per" data-id="${s.id}" ${s.estado === 'cancelada' ? 'disabled' : ''}><option value="mensual" ${s.per === 'mensual' ? 'selected' : ''}>${T('monatlich', 'mensual', 'monthly')}</option><option value="anual" ${s.per === 'anual' ? 'selected' : ''}>${T('jährlich', 'anual', 'yearly')}</option></select></td>
        <td>${s.estado === 'activa' ? fd(s.prox) : '—'}</td><td>${pill(est[s.estado], s.estado === 'activa' ? 'verde' : s.estado === 'impago' ? 'rojo' : 'gris')}</td>
        <td class="cm-r">${s.estado === 'activa' ? `<button class="btn small" data-cm="sub" data-k="pausada" data-id="${s.id}">${T('Pausieren', 'Pausar', 'Pause')}</button>` : s.estado !== 'cancelada' ? `<button class="btn small" data-cm="sub" data-k="activa" data-id="${s.id}">${T('Fortsetzen', 'Reanudar', 'Resume')}</button>` : ''}
          ${s.estado !== 'cancelada' ? `<button class="btn small" data-cm="sub" data-k="cancelada" data-id="${s.id}">${T('Kündigen', 'Cancelar', 'Cancel')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function vFacturas() {
    const d = db(), tab = qp('tab') || 'rechnungen', ff = S.cmFF || 'todas';
    const tabs = [['rechnungen', T('Rechnungen', 'Facturas', 'Invoices')], ['abos', T('Abos', 'Abonos', 'Subscriptions')], ['pagos', T('Zahlungen', 'Pagos', 'Payments')]];
    let body = '';
    if (tab === 'rechnungen') {
      const fl = [['todas', T('Alle', 'Todas', 'All')], ['borrador', FEST().borrador], ['por_emitir', FEST().por_emitir], ['emitida', FEST().emitida], ['vencida', FEST().vencida], ['pagada', FEST().pagada]];
      const L = d.facturas.filter(f => ff === 'todas' || f.estado === ff).slice().reverse();
      body = `<div class="cm-chips">${fl.map(([k, t]) => `<button class="cm-chip" data-cm="ff" data-k="${k}" aria-pressed="${ff === k}">${E(t)} <b>${d.facturas.filter(f => k === 'todas' || f.estado === k).length}</b></button>`).join('')}</div>
        <section class="panel">${L.length ? `<div class="tbl"><table>${thFac(true)}<tbody>${L.map(f => filaFac(d, f, true)).join('')}</tbody></table></div>` : `<p class="cm-empty">—</p>`}</section>
        <p class="mut cm-small">${d.empresa.fact === 'lexware' ? T('Rechnungsnummer, Archiv und E-Rechnung kommen von Lexware Office. Freigegebene Rechnungen warten, bis Lexware verbunden ist.', 'El número, el archivo legal y la E-Rechnung los pone Lexware Office. Las aprobadas esperan hasta que Lexware esté conectado.', 'Number, archive and e-invoice come from Lexware Office. Approved invoices wait until Lexware is connected.') : T('Eigene Nummernfolge ohne Lücken. Ausgestellte Rechnungen können nicht mehr geändert werden.', 'Numeración propia sin huecos. Una factura emitida ya no se puede cambiar.', 'Own gapless numbering. Issued invoices cannot be changed.')}
          «${T('Bezahlt', 'Pagada', 'Paid')}» ${T('nur durch Stripe/Bank oder von Hand mit Grund.', 'solo por Stripe/banco o a mano con motivo.', 'only via Stripe/bank or manually with a reason.')}</p>`;
    } else if (tab === 'abos') {
      body = `<div class="cm-act cm-left"><button class="btn" data-cm="cuotas">${T('Fällige Monatsrechnungen erstellen', 'Generar cuotas pendientes', 'Create due subscription invoices')}</button></div><section class="panel">${d.subs.length ? tablaAbos(d, d.subs) : `<p class="cm-empty">${T('Noch keine Abos.', 'Todavía no hay abonos.', 'No subscriptions yet.')}</p>`}</section>`;
    } else {
      body = `<section class="panel">${d.cobros.length ? `<div class="tbl"><table><thead><tr><th>${T('Datum', 'Fecha', 'Date')}</th><th>${T('Rechnung', 'Factura', 'Invoice')}</th><th>${T('Herkunft', 'Origen', 'Source')}</th><th>${T('Grund', 'Motivo', 'Reason')}</th><th class="cm-r">${T('Betrag', 'Importe', 'Amount')}</th></tr></thead><tbody>
        ${d.cobros.slice().reverse().map(c => `<tr><td>${fd(c.at)}</td><td>${E((d.facturas.find(f => f.id === c.fac) || {}).nr || '')}</td><td>${E(c.origen)}</td><td>${E(c.motivo || '')}</td><td class="cm-r">${eur(c.imp)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="cm-empty">${T('Noch keine Zahlungen.', 'Todavía no hay pagos.', 'No payments yet.')}</p>`}</section>
        <p class="cm-conex">${conex(d.conex.stripe, 'Stripe')} <span class="mut cm-small">${T('Mit Stripe kommen Zahlungen automatisch per Webhook (jede Meldung zählt nur einmal).', 'Con Stripe los pagos llegan solos por webhook (cada aviso cuenta una sola vez).', 'With Stripe, payments arrive via webhook (each event counts once).')}</span></p>`;
    }
    return head(T('Rechnungen & Abos', 'Facturas y cobros', 'Invoices & billing'), T('Rechnung gestellt ist nicht gleich bezahlt.', 'Factura emitida no es lo mismo que pago recibido.', 'Issued is not the same as paid.'))
      + `<div class="cm-tabs" role="tablist">${tabs.map(([k, t]) => `<a role="tab" href="#/cm-facturas?tab=${k}" aria-selected="${tab === k}">${E(t)}</a>`).join('')}</div>` + body;
  }

  // ------------------------------------------------------------ Catálogo
  function vCatalogo() {
    const d = db(), ed = S.cmSv && d.servicios.find(s => s.id === S.cmSv);
    const tipo = { fijo: T('Festpreis', 'Precio fijo', 'Fixed'), hora: T('pro Stunde', 'Por hora', 'Hourly'), a_medida: T('nach Aufwand', 'A medida', 'Custom') };
    const L = d.servicios.slice().sort((a, b) => (b.activo - a.activo) || a.nombre.localeCompare(b.nombre));
    return head(T('Leistungen & Preise', 'Catálogo y precios', 'Services & prices'), T('Angebote nehmen ihre Preise von hier. Für einzelne Kunden kannst du im Angebot einen Sonderpreis setzen.', 'Los presupuestos toman los precios de aquí. En cada presupuesto puedes poner un precio especial para ese cliente.', 'Quotes take prices from here; set special prices per client in the quote.'),
      `<button class="btn primary" data-cm="sv-nuevo">+ ${T('Neue Leistung', 'Nuevo servicio', 'New service')}</button>`)
      + (ed ? formServicio(d, ed) : '')
      + `<section class="panel"><div class="tbl"><table><thead><tr><th>${T('Leistung', 'Servicio', 'Service')}</th><th>${T('Art', 'Tipo', 'Type')}</th><th class="cm-r">${T('Preis', 'Precio', 'Price')}</th><th class="cm-r">${T('Einrichtung', 'Alta', 'Setup')}</th><th class="cm-r">${T('Laufend', 'Cuota', 'Recurring')}</th><th class="cm-r">${T('Kosten', 'Coste', 'Cost')}</th><th class="cm-r">${T('Marge', 'Margen', 'Margin')}</th><th>n8n</th><th></th></tr></thead><tbody>
        ${L.map(s => { const v = (+s.precio || 0) + (+s.alta || 0) + (+s.cuota || 0) * 12, m = v ? Math.round((v - (+s.coste || 0) * (s.cuota ? 12 : 1)) / v * 100) : null;
          return `<tr class="${s.activo ? '' : 'cm-off'}"><td><b>${E(s.nombre)}</b><br><small class="mut">${E(s.cod)}</small></td><td>${tipo[s.tipo]}</td><td class="cm-r">${s.tipo === 'a_medida' ? '—' : eur(s.precio)}</td><td class="cm-r">${s.alta ? eur(s.alta) : '—'}</td><td class="cm-r">${s.cuota ? eur(s.cuota) + '/' + (s.per === 'anual' ? T('J.', 'año', 'yr') : T('M.', 'mes', 'mo')) : '—'}</td>
            <td class="cm-r">${s.coste ? eur(s.coste) : '—'}</td><td class="cm-r">${m == null ? '—' : m + ' %'}</td><td>${s.wf ? pill((d.workflows.find(w => w.id === s.wf) || {}).nombre || '?', 'azul') : `<span class="mut cm-small">${T('keine', 'ninguna', 'none')}</span>`}</td>
            <td class="cm-r"><button class="btn small" data-cm="sv-edit" data-id="${s.id}">${T('Bearbeiten', 'Editar', 'Edit')}</button></td></tr>`; }).join('')}</tbody></table></div></section>`;
  }
  function formServicio(d, s) {
    const f = (k, l, v, t = 'text', x = '') => `<div class="field"><label for="sv-${k}">${E(l)}</label><input id="sv-${k}" type="${t}" value="${E(v)}" ${x}></div>`;
    return `<form class="panel cm-form" data-cm-form="servicio" data-id="${s.id}"><div class="panel-h"><h2>${E(s.nombre || T('Neue Leistung', 'Nuevo servicio', 'New service'))}</h2><button type="button" class="btn small" data-cm="sv-x">${T('Schließen', 'Cerrar', 'Close')}</button></div><div class="cm-grid">
      ${f('nombre', T('Name', 'Nombre', 'Name'), s.nombre, 'text', 'required')}${f('cod', T('Kürzel', 'Código', 'Code'), s.cod, 'text', 'required pattern="[A-Za-z0-9_-]{1,24}"')}${f('cat', T('Kategorie', 'Categoría', 'Category'), s.cat)}
      <div class="field"><label for="sv-tipo">${T('Preisart', 'Tipo de precio', 'Price type')}</label><select id="sv-tipo">${[['fijo', T('Festpreis', 'Precio fijo', 'Fixed')], ['hora', T('pro Stunde', 'Por hora', 'Hourly')], ['a_medida', T('nach Aufwand', 'A medida', 'Custom')]].map(([k, t]) => `<option value="${k}" ${k === s.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      ${f('precio', T('Preis (netto)', 'Precio (neto)', 'Price (net)'), s.precio, 'number', 'min="0" step="0.01"')}${f('alta', T('Einrichtung einmalig', 'Coste inicial de alta', 'One-off setup'), s.alta, 'number', 'min="0" step="0.01"')}
      ${f('cuota', T('Laufender Betrag', 'Cuota recurrente', 'Recurring amount'), s.cuota, 'number', 'min="0" step="0.01"')}
      <div class="field"><label for="sv-per">${T('Rhythmus', 'Periodicidad', 'Interval')}</label><select id="sv-per"><option value="">—</option><option value="mensual" ${s.per === 'mensual' ? 'selected' : ''}>${T('monatlich', 'mensual', 'monthly')}</option><option value="anual" ${s.per === 'anual' ? 'selected' : ''}>${T('jährlich', 'anual', 'yearly')}</option></select></div>
      ${f('iva', T('MwSt %', 'IVA %', 'VAT %'), s.iva, 'number', 'min="0" max="100"')}${f('coste', T('Kosten Lieferant', 'Coste de proveedor', 'Supplier cost'), s.coste, 'number', 'min="0" step="0.01"')}
      <div class="field"><label for="sv-wf">${T('n8n-Automatisierung', 'Automatización n8n', 'n8n automation')}</label><select id="sv-wf"><option value="">${T('keine', 'ninguna', 'none')}</option>${d.workflows.map(w => `<option value="${w.id}" ${w.id === s.wf ? 'selected' : ''}>${E(w.nombre)}</option>`).join('')}</select></div>
      <div class="field"><label for="sv-act">${T('Aktiv', 'Activo', 'Active')}</label><select id="sv-act"><option value="1" ${s.activo ? 'selected' : ''}>${T('Ja', 'Sí', 'Yes')}</option><option value="0" ${s.activo ? '' : 'selected'}>${T('Nein (nicht mehr anbieten)', 'No (ya no se ofrece)', 'No')}</option></select></div>
      <fieldset class="field cm-span"><legend>${T('Verträge, die diese Leistung braucht', 'Contratos que necesita este servicio', 'Contracts this service needs')}</legend>${d.plantillas.map(p => `<label class="cm-ck"><input type="checkbox" name="sv-pl" value="${p.id}" ${(s.plant || []).includes(p.id) ? 'checked' : ''}> ${E(p.nombre)}</label>`).join('')}</fieldset></div>
      <div class="cm-act"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form>`;
  }

  // ------------------------------------------------------------ Contratos (plantillas)
  function vContratos() {
    const d = db(), pl = S.cmPl && d.plantillas.find(p => p.id === S.cmPl);
    const tipos = ['servicio', 'mantenimiento', 'hosting', 'automatizacion', 'recurrente', 'nda', 'avv', 'renovacion', 'modificacion', 'otro'];
    return head(T('Verträge', 'Contratos', 'Contracts'), T('Vorlagen mit Platzhaltern. Je Leistung legst du im Katalog fest, welche Verträge nötig sind.', 'Plantillas con campos automáticos. En el catálogo eliges qué contratos necesita cada servicio.', 'Templates with placeholders; the catalogue decides which apply.'),
      `<button class="btn primary" data-cm="pl-nueva">+ ${T('Neue Vorlage', 'Nueva plantilla', 'New template')}</button>`)
      + (pl ? `<form class="panel cm-form" data-cm-form="plantilla" data-id="${pl.id}"><div class="panel-h"><h2>${E(pl.nombre || '…')} · v${pl.v}</h2><button type="button" class="btn small" data-cm="pl-x">${T('Schließen', 'Cerrar', 'Close')}</button></div><div class="cm-grid">
          <div class="field"><label for="pl-n">${T('Name', 'Nombre', 'Name')}</label><input id="pl-n" required value="${E(pl.nombre)}"></div><div class="field"><label for="pl-t">${T('Art', 'Tipo', 'Type')}</label><select id="pl-t">${tipos.map(t => `<option ${t === pl.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="field cm-span"><label for="pl-c">${T('Text', 'Texto', 'Text')}</label><textarea id="pl-c" rows="10" class="cm-mono">${E(pl.cuerpo)}</textarea></div></div>
          <p class="mut cm-small">${T('Platzhalter: ', 'Campos: ', 'Placeholders: ')}{{empresa.razon}} {{cliente.empresa}} {{cliente.nombre}} {{servicios}} {{precio}} {{cuota}} {{inicio}} {{condiciones}} {{permanencia}} {{cancelacion}}. ${T('Speichern erzeugt eine neue Version; bestehende Verträge behalten ihre.', 'Guardar crea una versión nueva; los contratos ya hechos conservan la suya.', 'Saving creates a new version.')}</p>
          <div class="cm-act"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form>` : '')
      + `<section class="panel"><div class="tbl"><table><thead><tr><th>${T('Vorlage', 'Plantilla', 'Template')}</th><th>${T('Art', 'Tipo', 'Type')}</th><th>${T('Version', 'Versión', 'Version')}</th><th>${T('Verträge', 'Contratos', 'Contracts')}</th><th></th></tr></thead><tbody>
        ${d.plantillas.map(p => `<tr><td>${E(p.nombre)}</td><td>${E(p.tipo)}</td><td>v${p.v}</td><td>${d.contratos.filter(c => c.plant === p.id).length}</td><td class="cm-r"><button class="btn small" data-cm="pl-edit" data-id="${p.id}">${T('Bearbeiten', 'Editar', 'Edit')}</button></td></tr>`).join('')}</tbody></table></div></section>`
      + `<p class="cm-conex">${conex(d.conex.firma, 'Yousign')} <span class="mut cm-small">${T('Unterschrieben wird erst, wenn der Anbieter es meldet. Ohne Verbindung bleibt der Vertrag «zur Unterschrift».', 'Solo pasa a firmado cuando el proveedor lo confirma. Sin conexión se queda «enviado a firmar».', 'Signed only when the provider confirms.')}</span></p>`;
  }

  // ------------------------------------------------------------ Automatizaciones
  function vAuto() {
    const d = db();
    return head(T('Automatisierungen', 'Automatizaciones', 'Automations'), T('Jede Leistung startet ihren eigenen n8n-Workflow, wenn der Kunde zusagt. Ohne Workflow steht «keine Automatisierung».', 'Cada servicio lanza su propio workflow de n8n al aceptar el cliente. Sin workflow se ve «sin automatización».', 'Each service starts its own n8n workflow on acceptance.'))
      + `<section class="panel"><div class="panel-h"><h2>Workflows</h2></div><div class="tbl"><table><thead><tr><th>${T('Name', 'Nombre', 'Name')}</th><th>${T('n8n-ID', 'ID en n8n', 'n8n ID')}</th><th>${T('Leistungen', 'Servicios', 'Services')}</th><th>${T('Aktiv', 'Activo', 'Active')}</th><th></th></tr></thead><tbody>
        ${d.workflows.map(w => `<tr><td><input class="cm-in" data-cm-wf="nombre" data-id="${w.id}" value="${E(w.nombre)}"></td><td><input class="cm-in cm-mono" data-cm-wf="n8n" data-id="${w.id}" placeholder="${T('leer = nicht verbunden', 'vacío = no conectado', 'empty = not connected')}" value="${E(w.n8n || '')}"></td>
          <td>${d.servicios.filter(s => s.wf === w.id).map(s => E(s.nombre)).join(', ') || '—'}</td><td><input type="checkbox" data-cm-wf="activo" data-id="${w.id}" ${w.activo ? 'checked' : ''} aria-label="${T('Aktiv', 'Activo', 'Active')}"></td><td></td></tr>`).join('')}
        <tr><td colspan="5"><form class="cm-inline" data-cm-form="wf"><input id="cm-wf-n" class="cm-in" required placeholder="${T('Neuer Workflow, z. B. «Website anlegen»', 'Nuevo workflow, p. ej. «Crear web»', 'New workflow')}"><input id="cm-wf-id" class="cm-in cm-mono" placeholder="n8n ID"><button class="btn">+</button></form></td></tr></tbody></table></div></section>
      <section class="panel"><div class="panel-h"><h2>${T('Ausführungen', 'Registro de ejecuciones', 'Runs')}</h2></div>${d.ejecs.length ? `<div class="tbl"><table><thead><tr><th>${T('Wann', 'Cuándo', 'When')}</th><th>${T('Leistung', 'Servicio', 'Service')}</th><th>${T('Projekt', 'Proyecto', 'Project')}</th><th>${T('Status', 'Estado', 'Status')}</th><th>${T('Fehler', 'Error', 'Error')}</th></tr></thead><tbody>
        ${d.ejecs.slice().reverse().map(x => `<tr><td>${fd(x.at)}</td><td>${E(x.txt)}</td><td>${E((d.proyectos.find(p => p.id === x.proj) || {}).nombre || '')}</td><td>${ejPill(x)}</td><td>${E(x.error || '')}</td></tr>`).join('')}</tbody></table></div>` : `<p class="cm-empty">${T('Noch nichts gelaufen.', 'Todavía no se ha ejecutado nada.', 'Nothing has run yet.')}</p>`}</section>
      <p class="cm-conex">${conex(d.conex.n8n, 'n8n')} <span class="mut cm-small">${T('Sobald verbunden, startet das Portal den Workflow mit Kunde, Projekt, Leistung und Optionen und schreibt das Ergebnis hier hinein.', 'Al conectar, el portal lanza el workflow con cliente, proyecto, servicio y opciones, y apunta aquí el resultado.', 'Once connected, the portal runs the workflow and records the result here.')}</span></p>`;
  }

  // ------------------------------------------------------------ Costes y rentabilidad
  function vCostes() {
    const d = db();
    const fila = p => { const fac = d.facturas.filter(f => f.pres === p.pres && ['emitida', 'pagada', 'vencida'].includes(f.estado)).reduce((s, f) => s + f.neto, 0),
      cob = d.cobros.filter(c => d.facturas.some(f => f.id === c.fac && f.pres === p.pres)).reduce((s, c) => s + c.imp, 0), pr = d.pres.find(x => x.id === p.pres) || {},
      cost = p.costes.reduce((s, c) => s + c.imp, 0) + d.gastos.filter(g => g.proj === p.id).reduce((s, g) => s + (+g.neto || 0), 0), venta = (pr.neto || 0);
      return `<tr><td><a href="#/cm-exp?id=${p.exp}">${E(p.nombre)}</a></td><td class="cm-r">${eur(venta)}</td><td class="cm-r">${eur(fac)}</td><td class="cm-r">${eur(cob)}</td><td class="cm-r">${eur(cost)}</td><td class="cm-r"><b>${eur(venta - cost)}</b></td><td class="cm-r">${venta ? Math.round((venta - cost) / venta * 100) + ' %' : '—'}</td></tr>`; };
    return head(T('Kosten & Gewinn', 'Costes y rentabilidad', 'Costs & profit'), T('Was du verlangst, was es dich kostet und was dir bleibt, je Projekt.', 'Lo que cobras, lo que te cuesta y lo que te queda, por proyecto.', 'What you charge, what it costs, what you keep.'))
      + `<section class="panel"><div class="panel-h"><h2>${T('Rentabilität je Projekt', 'Rentabilidad por proyecto', 'Profit per project')}</h2></div>${d.proyectos.length ? `<div class="tbl"><table><thead><tr><th>${T('Projekt', 'Proyecto', 'Project')}</th><th class="cm-r">${T('Verkauf', 'Venta', 'Sale')}</th><th class="cm-r">${T('Berechnet', 'Facturado', 'Invoiced')}</th><th class="cm-r">${T('Bezahlt', 'Cobrado', 'Paid')}</th><th class="cm-r">${T('Kosten', 'Costes', 'Costs')}</th><th class="cm-r">${T('Gewinn', 'Beneficio', 'Profit')}</th><th class="cm-r">${T('Marge', 'Margen', 'Margin')}</th></tr></thead><tbody>${d.proyectos.map(fila).join('')}</tbody></table></div>` : `<p class="cm-empty">—</p>`}</section>
      <section class="panel"><div class="panel-h"><h2>${T('Lieferanten', 'Proveedores', 'Suppliers')}</h2></div><div class="tbl"><table><thead><tr><th>${T('Name', 'Nombre', 'Name')}</th><th>${T('Leistung', 'Servicio', 'Service')}</th><th class="cm-r">${T('Kosten', 'Coste', 'Cost')}</th><th>${T('Rhythmus', 'Periodicidad', 'Interval')}</th><th>${T('Verlängerung', 'Renovación', 'Renewal')}</th><th></th></tr></thead><tbody>
        ${d.proveedores.map(p => `<tr class="${p.activo ? '' : 'cm-off'}"><td>${E(p.nombre)}</td><td>${E(p.serv)}</td><td class="cm-r">${eur(p.coste)}</td><td>${E(p.per)}</td><td class="${p.renov && p.renov < hoy(30) ? 'cm-rojo-t' : ''}">${fd(p.renov)}</td><td class="cm-r"><button class="btn small" data-cm="prov-off" data-id="${p.id}">${p.activo ? T('Beenden', 'Dar de baja', 'End') : T('Aktivieren', 'Activar', 'Activate')}</button></td></tr>`).join('')}
        <tr><td colspan="6"><form class="cm-inline" data-cm-form="prov"><input id="cm-pv-n" class="cm-in" required placeholder="${T('Name, z. B. Hostinger', 'Nombre, p. ej. Hostinger', 'Name')}"><input id="cm-pv-s" class="cm-in" placeholder="${T('Leistung', 'Servicio', 'Service')}"><input id="cm-pv-c" class="cm-in cm-n" type="number" step="0.01" min="0" placeholder="€"><select id="cm-pv-p" class="cm-in"><option value="mensual">${T('monatlich', 'mensual', 'monthly')}</option><option value="anual">${T('jährlich', 'anual', 'yearly')}</option><option value="unico">${T('einmalig', 'único', 'one-off')}</option></select><input id="cm-pv-r" class="cm-in" type="date" aria-label="${T('Verlängerung', 'Renovación', 'Renewal')}"><button class="btn">+</button></form></td></tr></tbody></table></div></section>
      <section class="panel"><div class="panel-h"><h2>${T('Ausgaben', 'Gastos', 'Expenses')}</h2></div><div class="tbl"><table><thead><tr><th>${T('Datum', 'Fecha', 'Date')}</th><th>${T('Was', 'Concepto', 'What')}</th><th>${T('Lieferant', 'Proveedor', 'Supplier')}</th><th>${T('Projekt', 'Proyecto', 'Project')}</th><th class="cm-r">${T('Netto', 'Neto', 'Net')}</th></tr></thead><tbody>
        ${d.gastos.slice().reverse().map(g => `<tr><td>${fd(g.fecha)}</td><td>${E(g.txt)}</td><td>${E((d.proveedores.find(p => p.id === g.prov) || {}).nombre || '')}</td><td>${E((d.proyectos.find(p => p.id === g.proj) || {}).nombre || '')}</td><td class="cm-r">${eur(g.neto)}</td></tr>`).join('')}
        <tr><td colspan="5"><form class="cm-inline" data-cm-form="gasto"><input id="cm-g-f" class="cm-in" type="date" value="${hoy()}"><input id="cm-g-t" class="cm-in" required placeholder="${T('Was', 'Concepto', 'What')}"><select id="cm-g-p" class="cm-in"><option value="">${T('Lieferant', 'Proveedor', 'Supplier')}</option>${d.proveedores.map(p => `<option value="${p.id}">${E(p.nombre)}</option>`).join('')}</select><select id="cm-g-j" class="cm-in"><option value="">${T('Projekt', 'Proyecto', 'Project')}</option>${d.proyectos.map(p => `<option value="${p.id}">${E(p.nombre)}</option>`).join('')}</select><input id="cm-g-n" class="cm-in cm-n" type="number" step="0.01" min="0" required placeholder="€"><button class="btn">+</button></form></td></tr></tbody></table></div></section>`;
  }

  // ------------------------------------------------------------ Empresa
  function vEmpresa() {
    const d = db(), m = d.empresa, f = (k, l, v, t = 'text', x = '') => `<div class="field"><label for="em-${k}">${E(l)}</label><input id="em-${k}" type="${t}" value="${E(v)}" ${x}></div>`;
    return head(T('Firmendaten', 'Datos de empresa', 'Company data'), T('Nur für deine Firma. Andere Firmen im Portal sehen davon nichts.', 'Solo de tu empresa. Las demás empresas del portal no ven nada de esto.', 'Only your company; others see none of it.'))
      + `<form class="panel cm-form" data-cm-form="empresa"><div class="cm-grid">
        ${f('razon', T('Firmenname', 'Razón social', 'Legal name'), m.razon, 'text', 'required')}${f('dir', T('Adresse', 'Dirección', 'Address'), m.dir)}${f('stnr', T('Steuernummer', 'Número fiscal', 'Tax number'), m.stnr)}${f('ustid', 'USt-IdNr.', m.ustid)}
        ${f('iva', T('Standard-MwSt %', 'IVA por defecto %', 'Default VAT %'), m.iva, 'number', 'min="0" max="100"')}${f('dias', T('Zahlungsziel (Tage)', 'Días de pago', 'Payment terms (days)'), m.dias, 'number', 'min="0" max="120"')}${f('iban', 'IBAN', m.iban)}
        <div class="field"><label for="em-klein">${T('Kleinunternehmer (§ 19 UStG)', 'Kleinunternehmer (§ 19 UStG)', 'Small business (§ 19 UStG)')}</label><select id="em-klein"><option value="0">${T('Nein', 'No', 'No')}</option><option value="1" ${m.klein ? 'selected' : ''}>${T('Ja, ohne MwSt', 'Sí, sin IVA', 'Yes, no VAT')}</option></select></div>
        <div class="field"><label for="em-fact">${T('Wer stellt Rechnungen aus?', '¿Quién emite las facturas?', 'Who issues invoices?')}</label><select id="em-fact"><option value="lexware">Lexware Office (${T('empfohlen', 'recomendado', 'recommended')})</option><option value="propia" ${m.fact === 'propia' ? 'selected' : ''}>${T('Das Portal (eigene Nummern)', 'El portal (numeración propia)', 'The portal (own numbers)')}</option></select></div>
        ${f('serie', T('Präfix Rechnungsnummer', 'Prefijo de factura', 'Invoice prefix'), (d.series[0] || {}).pre || 'RE', 'text', 'pattern="[A-Z0-9-]{1,12}"')}
        <div class="field cm-span"><label for="em-pie">${T('Fußzeile auf Rechnungen', 'Pie de factura', 'Invoice footer')}</label><textarea id="em-pie" rows="2">${E(m.pie)}</textarea></div></div>
        <div class="cm-act"><button class="btn primary">${T('Speichern', 'Guardar', 'Save')}</button></div></form>
      <section class="panel"><div class="panel-h"><h2>${T('Verbindungen', 'Conexiones', 'Connections')}</h2></div><ul class="cm-rows">
        ${[['lexware', 'Lexware Office', T('Rechnungen, Nummern, E-Rechnung, Bank', 'Facturas, números, E-Rechnung, banco', 'Invoices, numbers, e-invoice, bank')], ['stripe', 'Stripe', T('Karte und SEPA-Lastschrift, Abos, Webhooks', 'Tarjeta y SEPA, suscripciones, webhooks', 'Card and SEPA, subscriptions, webhooks')], ['firma', 'Yousign', T('Elektronische Unterschrift', 'Firma electrónica', 'E-signature')], ['n8n', 'n8n', T('E-Mails und Workflows je Leistung', 'Emails y workflows por servicio', 'Emails and workflows per service')]]
          .map(([k, n, s]) => `<li class="cm-row"><span class="cm-rt"><b>${n}</b><small class="mut">${s}</small></span><span class="cm-rm">${conex(d.conex[k], n)}</span></li>`).join('')}</ul>
        <p class="mut cm-small">${T('Verbinden geht nur mit dem echten Konto. Hier wird nichts vorgetäuscht.', 'Solo se conecta con la cuenta real. Aquí no se simula nada.', 'Connecting needs the real account. Nothing is faked here.')}</p></section>`;
  }

  // ------------------------------------------------------------ Área del cliente final
  function vMis() {
    const m = misCosas(), d = m.d, P = d.pres.filter(p => m.ex.includes(p.exp) && !['borrador', 'sustituido'].includes(p.estado)), F = d.facturas.filter(f => m.ex.includes(f.exp) && ['emitida', 'pagada', 'vencida', 'anulada'].includes(f.estado)), AB = d.subs.filter(s => m.ex.includes(s.exp));
    return head(T('Meine Angebote & Rechnungen', 'Mis presupuestos y facturas', 'My quotes & invoices'), T('Von abWeb solutions. Hier kannst du Angebote annehmen oder ablehnen.', 'De abWeb solutions. Aquí aceptas o rechazas los presupuestos.', 'From abWeb solutions. Accept or decline quotes here.'))
      + P.map(p => `<section class="panel cm-mis"><div class="panel-h"><h2>${T('Angebot', 'Presupuesto', 'Quote')} ${E(p.nr)}</h2>${pill(PEST()[p.estado], p.estado === 'aceptado' ? 'verde' : p.estado === 'enviado' ? 'naranja' : 'gris')}</div>
        <ul class="cm-plan">${p.lin.map(l => `<li>${E(l.txt)} · <b>${eur(l.imp)}</b> <span class="mut">${{ unico: T('einmalig', 'único', 'one-off'), mensual: T('pro Monat', 'al mes', 'per month'), anual: T('pro Jahr', 'al año', 'per year') }[l.cobro]}</span></li>`).join('')}</ul>
        <p>${T('Einmalig gesamt: ', 'Total único: ', 'One-off total: ')}<b>${eur(p.total)}</b> · ${T('laufend: ', 'recurrente: ', 'recurring: ')}<b>${eur(p.rec)}</b>/${T('Monat', 'mes', 'month')} (${T('netto', 'neto', 'net')})${p.valido ? ' · ' + T('gültig bis ', 'válido hasta ', 'valid until ') + fd(p.valido) : ''}</p>
        ${p.cond ? `<p class="mut">${E(p.cond)}</p>` : ''}
        <div class="cm-act cm-left"><button class="btn" data-cm="pres-pdf" data-id="${p.id}" data-t="abweb">PDF</button>${p.estado === 'enviado' ? `<button class="btn primary" data-cm="mis-si" data-id="${p.id}">${T('Angebot annehmen', 'Aceptar presupuesto', 'Accept quote')}</button><button class="btn" data-cm="mis-no" data-id="${p.id}">${T('Ablehnen', 'Rechazar', 'Decline')}</button>` : ''}</div>
        ${p.estado === 'enviado' ? `<p class="mut cm-small">${T('Mit «Annehmen» bestätigst du das Angebot verbindlich. Wir speichern Datum, Uhrzeit, deinen Namen und eine Prüfsumme des Angebots.', 'Al aceptar confirmas el presupuesto. Guardamos fecha, hora, tu nombre y una huella del presupuesto.', 'Accepting confirms the quote; we store date, time, your name and a checksum.')}</p>` : ''}</section>`).join('')
      + (F.length ? `<section class="panel"><div class="panel-h"><h2>${T('Rechnungen', 'Facturas', 'Invoices')}</h2></div><div class="tbl"><table><thead><tr><th>${T('Nr.', 'Nº', 'No.')}</th><th>${T('Datum', 'Fecha', 'Date')}</th><th>${T('Fällig', 'Vence', 'Due')}</th><th class="cm-r">${T('Betrag', 'Importe', 'Amount')}</th><th>${T('Status', 'Estado', 'Status')}</th></tr></thead><tbody>${F.map(f => `<tr><td>${E(f.nr)}</td><td>${fd(f.fecha)}</td><td>${fd(f.vence)}</td><td class="cm-r">${eur(f.total)}</td><td>${pill(FEST()[f.estado], f.estado === 'pagada' ? 'verde' : f.estado === 'vencida' ? 'rojo' : 'azul')}</td></tr>`).join('')}</tbody></table></div></section>` : '')
      + (AB.length ? `<section class="panel"><div class="panel-h"><h2>${T('Laufende Leistungen', 'Servicios activos', 'Active services')}</h2></div><ul class="cm-plan">${AB.map(s => `<li>${E(s.txt)} · ${eur(s.imp)} / ${s.per === 'anual' ? T('Jahr', 'año', 'year') : T('Monat', 'mes', 'month')} · ${pill(s.estado, s.estado === 'activa' ? 'verde' : 'gris')}</li>`).join('')}</ul></section>` : '');
  }

  // ------------------------------------------------------------ acciones
  const val = i => { const el = document.getElementById(i); return el ? el.value.trim() : ''; };
  const presAbierto = d => d.pres.find(p => p.id === S.cmPres);
  function guarda(d, msg) { put(d); setTimeout(() => { render(); if (msg) toastT(msg); }, 0); }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-cm]'); if (!b || !document.querySelector('.wrap.cm')) return;
    const a = b.dataset.cm, idd = b.dataset.id; e.preventDefault();
    const mis = a.startsWith('mis-') || b.dataset.t === 'abweb', d = mis ? db('abweb') : db();
    try {
      switch (a) {
        case 'nuevo': S.cmNuevo = true; if (S.view !== 'cm-bandeja') location.hash = '#/cm-bandeja'; render(); break;
        case 'nuevo-x': S.cmNuevo = false; history.replaceState(null, '', '#/cm-bandeja'); render(); break;
        case 'tab': S.cmTab = b.dataset.k; render(); break;
        case 'oportunidad': { const x = d.exps.find(z => z.id === idd); x.estado = 'oportunidad'; ev(d, x.id, 'necesidad', T('Zur Chance gemacht', 'Convertido en oportunidad', 'Made opportunity')); guarda(d); break; }
        case 'pres-nuevo': { const x = d.exps.find(z => z.id === idd); const p = { id: id('PR'), exp: x.id, v: 1, estado: 'borrador', lin: [], plan: [], desc: 0, cond: '', valido: hoy(30), neto: 0, iva: 0, total: 0, rec: 0, creado: ahora() };
          d.pres.push(p); ev(d, x.id, 'presupuesto_creado', T('Angebot angelegt', 'Presupuesto creado', 'Quote created'), 'pres', p.id); S.cmPres = p.id; S.cmTab = 'angebote'; guarda(d); setTimeout(() => { const z = document.getElementById('cm-b'); if (z) z.scrollIntoView({ behavior: 'smooth' }); }, 60); break; }
        case 'pres-abrir': S.cmPres = idd; render(); setTimeout(() => { const z = document.getElementById('cm-b'); if (z) z.scrollIntoView({ behavior: 'smooth' }); }, 60); break;
        case 'pres-cerrar': S.cmPres = null; render(); break;
        case 'lin-add': { const p = presAbierto(d), s = d.servicios.find(x => x.id === val('cm-add-sv')); if (!s) return toastT(T('Leistung wählen.', 'Elige un servicio.', 'Pick a service.'));
          const iva = d.empresa.klein ? 0 : (+s.iva || 19);
          if (s.tipo !== 'a_medida' || !s.cuota) p.lin.push({ id: id('LI'), serv: s.id, txt: s.nombre, cant: 1, cobro: 'unico', cat: +s.precio, precio: +s.precio, desc: 0, iva, coste: s.cuota ? 0 : +s.coste || 0 });
          if (+s.alta) p.lin.push({ id: id('LI'), serv: s.id, txt: s.nombre + ' · ' + T('Einrichtung', 'alta', 'setup'), cant: 1, cobro: 'unico', cat: +s.alta, precio: +s.alta, desc: 0, iva, coste: 0 });
          if (+s.cuota) p.lin.push({ id: id('LI'), serv: s.id, txt: s.nombre + ' · ' + T('laufend', 'cuota', 'recurring'), cant: 1, cobro: s.per || 'mensual', cat: +s.cuota, precio: +s.cuota, desc: 0, iva, coste: +s.coste || 0 });
          p.lin = p.lin.filter(l => !(l.serv === s.id && l.cobro === 'unico' && !l.precio && s.cuota && s.tipo === 'fijo' && !s.precio));
          recalc(p); guarda(d); break; }
        case 'lin-libre': { const p = presAbierto(d); p.lin.push({ id: id('LI'), serv: '', txt: T('Leistung', 'Concepto', 'Item'), cant: 1, cobro: 'unico', cat: null, precio: 0, desc: 0, iva: d.empresa.klein ? 0 : d.empresa.iva, coste: 0 }); recalc(p); guarda(d); break; }
        case 'lin-del': { const p = presAbierto(d); if (p.estado !== 'borrador') return; p.lin.splice(+b.dataset.i, 1); recalc(p); guarda(d); break; }
        case 'plan': { const p = presAbierto(d); if (p.estado !== 'borrador') return;
          p.plan = { '100': [{ txt: T('Rechnung bei Zusage', 'Factura al aceptar', 'Invoice on acceptance'), pct: 100, mom: 'aceptacion' }],
            '5050': [{ txt: T('Anzahlung 50 %', 'Anticipo 50 %', 'Deposit 50%'), pct: 50, mom: 'aceptacion' }, { txt: T('Schlussrechnung 50 %', 'Final 50 %', 'Final 50%'), pct: 50, mom: 'entrega' }],
            '303040': [{ txt: T('Anzahlung 30 %', 'Anticipo 30 %', 'Deposit 30%'), pct: 30, mom: 'aceptacion' }, { txt: T('Zwischenrechnung 30 %', 'Intermedia 30 %', 'Interim 30%'), pct: 30, mom: 'inicio' }, { txt: T('Schlussrechnung 40 %', 'Final 40 %', 'Final 40%'), pct: 40, mom: 'entrega' }] }[b.dataset.k];
          guarda(d); break; }
        case 'pres-guardar': guarda(d, T('Entwurf gespeichert.', 'Borrador guardado.', 'Draft saved.')); break;
        case 'pres-enviar': { const p = d.pres.find(x => x.id === idd); await enviar(d, p); guarda(d, T('Gesendet. Der Kunde sieht es in seinem Bereich.', 'Enviado. El cliente lo ve en su área.', 'Sent. The client sees it in their area.')); break; }
        case 'pres-dup': { const n = duplicar(d, d.pres.find(x => x.id === idd)); S.cmPres = n.id; guarda(d, T('Kopie als Entwurf angelegt.', 'Copia creada como borrador.', 'Copy created as draft.')); break; }
        case 'pres-pdf': pdf(d, d.pres.find(x => x.id === idd)); break;
        case 'mis-si': case 'mis-no': { const p = d.pres.find(x => x.id === idd); let mot = '';
          if (a === 'mis-no') { mot = prompt(T('Magst du uns sagen, warum? (optional)', '¿Nos dices por qué? (opcional)', 'Tell us why? (optional)')) || ''; }
          else if (!confirm(T('Angebot verbindlich annehmen?', '¿Aceptar el presupuesto?', 'Accept the quote?'))) return;
          decidir(d, p, a === 'mis-si' ? 'aceptado' : 'rechazado', mot); put(d, 'abweb'); render(); toastT(a === 'mis-si' ? T('Danke! Angenommen.', '¡Gracias! Aceptado.', 'Thanks! Accepted.') : T('Abgelehnt.', 'Rechazado.', 'Declined.')); break; }
        case 'vt-ver': S.cmVt = S.cmVt === idd ? null : idd; render(); break;
        case 'vt-firma': { const v = d.contratos.find(x => x.id === idd); v.estado = 'enviado'; v.env = ahora(); ev(d, v.exp, 'contrato_generado', T('Vertrag zur Unterschrift bereit (Yousign nicht verbunden: bitte PDF selbst senden)', 'Contrato listo para firmar (Yousign no conectado: envía el PDF tú)', 'Contract ready to sign (Yousign not connected)'), 'vt', v.id);
          guarda(d, T('Bereit. Yousign ist noch nicht verbunden: «unterschrieben» erst, wenn der Anbieter es meldet.', 'Listo. Yousign aún no está conectado: «firmado» solo cuando lo confirme el proveedor.', 'Ready. Yousign not connected yet.')); break; }
        case 'fac-aprobar': aprobar(d, d.facturas.find(x => x.id === idd)); guarda(d, T('Freigegeben.', 'Aprobada.', 'Approved.')); break;
        case 'fac-emitir': emitirPropia(d, d.facturas.find(x => x.id === idd)); guarda(d, T('Ausgestellt.', 'Emitida.', 'Issued.')); break;
        case 'fac-cobro': S.cmCobro = S.cmCobro === idd ? null : idd; render(); break;
        case 'ff': S.cmFF = b.dataset.k; render(); break;
        case 'cuotas': { const n = cuotas(d); guarda(d, n + ' ' + T('Rechnungen als Entwurf erstellt.', 'facturas creadas en borrador.', 'invoices created as drafts.')); break; }
        case 'sub': { const s = d.subs.find(x => x.id === idd), k = b.dataset.k;
          if (k === 'cancelada' && !confirm(T('Abo wirklich kündigen?', '¿Cancelar el abono?', 'Cancel subscription?'))) return;
          s.estado = k; if (k === 'cancelada') s.fin = hoy(); ev(d, s.exp, k === 'cancelada' ? 'cerrado' : 'servicio_activo', 'Abo: ' + k, 'sub', s.id); guarda(d); break; }
        case 'sv-nuevo': { const s = { id: id('SV'), cod: '', nombre: '', cat: '', tipo: 'fijo', precio: 0, alta: 0, cuota: 0, per: '', iva: d.empresa.iva, coste: 0, wf: '', plant: [], activo: true, nuevo: true }; d.servicios.push(s); S.cmSv = s.id; put(d); render(); break; }
        case 'sv-edit': S.cmSv = idd; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
        case 'sv-x': { const s = d.servicios.find(x => x.id === S.cmSv); if (s && s.nuevo) d.servicios = d.servicios.filter(x => x !== s); S.cmSv = null; guarda(d); break; }
        case 'pl-nueva': { const p = { id: id('PL'), tipo: 'otro', nombre: '', v: 1, activa: true, cuerpo: '' }; d.plantillas.push(p); S.cmPl = p.id; guarda(d); break; }
        case 'pl-edit': S.cmPl = idd; render(); break;
        case 'pl-x': S.cmPl = null; d.plantillas = d.plantillas.filter(p => p.nombre); guarda(d); break;
        case 'prov-off': { const p = d.proveedores.find(x => x.id === idd); p.activo = !p.activo; guarda(d); break; }
        case 'copiar': { const t = document.getElementById(b.dataset.t); try { await navigator.clipboard.writeText(t.value); } catch (_) { t.select(); document.execCommand('copy'); } toastT(T('Kopiert.', 'Copiado.', 'Copied.')); break; }
        case 'bajar': { const t = document.getElementById(b.dataset.t), u = URL.createObjectURL(new Blob([t.value], { type: 'text/markdown' })), l = document.createElement('a'); l.href = u; l.download = b.dataset.n; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); break; }
      }
    } catch (err) { toastT(String(err && err.message || err)); }
  });
  // Cambios en campos (sin botón)
  document.addEventListener('change', e => {
    const el = e.target; if (!document.querySelector('.wrap.cm')) return;
    const d = db();
    if (el.dataset.cmLin != null) { const p = presAbierto(d); if (!p || p.estado !== 'borrador') return; const l = p.lin[+el.dataset.i], k = el.dataset.cmLin; l[k] = ['txt', 'cobro'].includes(k) ? el.value : +el.value || 0; recalc(p); guarda(d); }
    else if (el.dataset.cmP != null) { const p = presAbierto(d); if (!p || p.estado !== 'borrador') return; p[el.dataset.cmP] = el.dataset.cmP === 'desc' ? +el.value || 0 : el.value; recalc(p); guarda(d); }
    else if (el.dataset.cmSel === 'estado') { const x = d.exps.find(z => z.id === el.dataset.id); x.estado = el.value; ev(d, x.id, ['finalizado', 'perdido'].includes(el.value) ? 'cerrado' : el.value === 'oportunidad' ? 'necesidad' : 'conversacion', T('Phase: ', 'Fase: ', 'Stage: ') + EST()[el.value]); guarda(d); }
    else if (el.dataset.cmSel === 'proj-estado') { const p = d.proyectos.find(z => z.id === el.dataset.id); p.estado = el.value; if (el.value === 'en_ejecucion') ev(d, p.exp, 'en_ejecucion', T('Arbeit begonnen', 'Trabajo en ejecución', 'Work started'), 'proj', p.id); if (el.value === 'entregado') ev(d, p.exp, 'entregado', T('Übergeben', 'Entregado', 'Delivered'), 'proj', p.id); guarda(d); }
    else if (el.dataset.cmChk === 'tarea') { const t = d.tareas.find(z => z.id === el.dataset.id); t.hecha = el.checked; guarda(d); }
    else if (el.dataset.cmSub) { const s = d.subs.find(z => z.id === el.dataset.id); if (s.estado === 'cancelada') return; s[el.dataset.cmSub] = el.dataset.cmSub === 'imp' ? r2(el.value) : el.value; ev(d, s.exp, 'servicio_activo', T('Abo geändert', 'Abono modificado', 'Subscription changed'), 'sub', s.id); guarda(d, T('Gespeichert.', 'Guardado.', 'Saved.')); }
    else if (el.dataset.cmWf) { const w = d.workflows.find(z => z.id === el.dataset.id), k = el.dataset.cmWf; w[k] = k === 'activo' ? el.checked : el.value.trim(); guarda(d); }
    else if (el.name === 'cm-tipo') S.cmTipo = el.value;
  });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.cmIn === 'q') { S.cmQ = e.target.value; clearTimeout(S.cmQt); S.cmQt = setTimeout(() => { render(); const q = document.getElementById('cm-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }, 250); } });
  document.addEventListener('submit', e => {
    const f = e.target.closest && e.target.closest('[data-cm-form]'); if (!f) return; e.preventDefault();
    const d = db(), k = f.dataset.cmForm, idd = f.dataset.id;
    try {
      if (k === 'nuevo') {
        const x = { empresa: val('cmn-empresa'), nombre: val('cmn-nombre'), email: val('cmn-email'), telefono: val('cmn-telefono'), direccion: val('cmn-direccion'), sector: val('cmn-sector'), servicio: val('cmn-servicio'), mensaje: val('cmn-mensaje'), portal: val('cmn-portal') };
        const ex = entrada(d, val('cmn-canal') || 'manual', x); const c = con(d, d.exps.find(z => z.id === ex)); if (x.portal && !c.portal) c.portal = x.portal;
        S.cmNuevo = false; put(d); location.hash = '#/cm-exp?id=' + ex; toastT(T('Akte angelegt.', 'Ficha creada.', 'File created.'));
      } else if (k === 'msg') {
        const tipo = (f.querySelector('input[name=cm-tipo]:checked') || {}).value || 'saliente', txt = val('cm-msg-txt'), ex = d.exps.find(z => z.id === idd); if (!txt) return;
        if (tipo === 'llamada') { d.mensajes.push({ id: id('MS'), exp: idd, dir: 'interno', canal: T('Anruf', 'llamada', 'call'), txt, at: ahora() }); ex.outAt = ahora(); ev(d, idd, 'conversacion', T('Anruf notiert', 'Llamada registrada', 'Call logged')); }
        else { d.mensajes.push({ id: id('MS'), exp: idd, dir: tipo, canal: tipo === 'saliente' ? 'email' : 'portal', txt, at: ahora(), por: who(), pendiente: tipo === 'saliente' && !d.conex.n8n }); if (tipo === 'saliente') { ex.outAt = ahora(); if (!d.eventos.some(z => z.exp === idd && z.etapa === 'conversacion')) ev(d, idd, 'conversacion', T('Erste Antwort', 'Primera respuesta', 'First reply')); } }
        S.keepClear = true; guarda(d, tipo === 'saliente' && !d.conex.n8n ? T('Gespeichert. E-Mail-Versand: n8n noch nicht verbunden.', 'Guardado. Envío por email: n8n aún no conectado.', 'Saved. Email: n8n not connected yet.') : T('Gespeichert.', 'Guardado.', 'Saved.'));
        const t = document.getElementById('cm-msg-txt'); if (t) t.value = '';
      } else if (k === 'tarea') { d.tareas.push({ id: id('TA'), exp: idd, txt: val('cm-ta-txt'), vence: val('cm-ta-d'), hecha: false, resp: '' }); guarda(d); const t = document.getElementById('cm-ta-txt'); if (t) t.value = ''; }
      else if (k === 'datos') { const ex = d.exps.find(z => z.id === idd), c = con(d, ex); Object.assign(c, { empresa: val('cmd-empresa'), nombre: val('cmd-nombre'), email: val('cmd-email').toLowerCase(), tel: val('cmd-tel'), dir: val('cmd-dir'), sector: val('cmd-sector') });
        Object.assign(ex, { serv: val('cmd-serv'), resp: val('cmd-resp'), nec: val('cmd-nec'), titulo: val('cmd-empresa') || val('cmd-nombre') || ex.titulo }); guarda(d, T('Gespeichert.', 'Guardado.', 'Saved.')); }
      else if (k === 'proj') { const p = d.proyectos.find(z => z.id === idd); Object.assign(p, { resp: val('pj-resp-' + idd), fin: val('pj-fin-' + idd), repo: val('pj-repo-' + idd), carpeta: val('pj-dir-' + idd) }); guarda(d, T('Gespeichert.', 'Guardado.', 'Saved.')); }
      else if (k === 'cobro') { cobroManual(d, d.facturas.find(z => z.id === idd), +val('cm-cb-imp'), val('cm-cb-mot')); S.cmCobro = null; guarda(d, T('Zahlung gebucht.', 'Cobro registrado.', 'Payment recorded.')); }
      else if (k === 'servicio') { const s = d.servicios.find(z => z.id === idd), cod = val('sv-cod').toUpperCase();
        if (d.servicios.some(z => z !== s && z.cod === cod)) throw T('Kürzel schon vergeben.', 'Ese código ya existe.', 'Code already used.');
        const cuota = +val('sv-cuota') || 0, per = val('sv-per'); if (cuota && !per) throw T('Rhythmus wählen.', 'Elige la periodicidad.', 'Pick an interval.');
        Object.assign(s, { nombre: val('sv-nombre'), cod, cat: val('sv-cat'), tipo: val('sv-tipo'), precio: +val('sv-precio') || 0, alta: +val('sv-alta') || 0, cuota, per: cuota ? per : '', iva: +val('sv-iva') || 0, coste: +val('sv-coste') || 0, wf: val('sv-wf'), activo: val('sv-act') === '1',
          plant: [...f.querySelectorAll('input[name=sv-pl]:checked')].map(x => x.value) }); delete s.nuevo; S.cmSv = null; guarda(d, T('Gespeichert. Neue Angebote nutzen den neuen Preis; gesendete bleiben wie sie sind.', 'Guardado. Los presupuestos nuevos usan el precio nuevo; los enviados no cambian.', 'Saved. New quotes use the new price.')); }
      else if (k === 'plantilla') { const p = d.plantillas.find(z => z.id === idd), cambio = p.cuerpo !== val('pl-c') && p.cuerpo; Object.assign(p, { nombre: val('pl-n'), tipo: val('pl-t'), cuerpo: f.querySelector('#pl-c').value, v: cambio ? p.v + 1 : p.v }); S.cmPl = null; guarda(d, T('Gespeichert.', 'Guardado.', 'Saved.')); }
      else if (k === 'wf') { d.workflows.push({ id: id('WF'), nombre: val('cm-wf-n'), n8n: val('cm-wf-id'), activo: true }); guarda(d); }
      else if (k === 'prov') { d.proveedores.push({ id: id('LF'), nombre: val('cm-pv-n'), serv: val('cm-pv-s'), coste: +val('cm-pv-c') || 0, per: val('cm-pv-p'), renov: val('cm-pv-r'), activo: true }); guarda(d); }
      else if (k === 'gasto') { d.gastos.push({ id: id('GA'), fecha: val('cm-g-f'), txt: val('cm-g-t'), prov: val('cm-g-p'), proj: val('cm-g-j'), neto: +val('cm-g-n') || 0 }); guarda(d); }
      else if (k === 'empresa') { Object.assign(d.empresa, { razon: val('em-razon'), dir: val('em-dir'), stnr: val('em-stnr'), ustid: val('em-ustid'), iva: +val('em-iva') || 0, dias: +val('em-dias') || 14, iban: val('em-iban'), klein: val('em-klein') === '1', fact: val('em-fact'), pie: val('em-pie') });
        if (d.series[0] && val('em-serie')) d.series.forEach(s => { if (s.sig === 1) s.pre = val('em-serie').toUpperCase(); }); guarda(d, T('Gespeichert.', 'Guardado.', 'Saved.')); }
    } catch (err) { toastT(String(err && err.message || err)); }
  });
  addEventListener('hashchange', () => { if (S.view !== 'cm-exp') { S.cmPres = null; S.cmTab = null; S.cmVt = null; } if (S.view !== 'cm-catalogo') S.cmSv = null; });

  // Para pruebas automáticas y para la consola: las mismas reglas sin pantalla.
  window.abwebComercial = { db, put, entrada, recalc, enviar, duplicar, decidir, aprobar, emitirPropia, cobroManual, cuotas, semaforo, brief, K };

  // ------------------------------------------------------------ estilos (solo variables del portal; letra ≥ 12 px; botones ≥ 44 px)
  const st = document.createElement('style');
  st.textContent = `.cm{--cm-g:#2fbf71;--cm-o:#e8a93a;--cm-r:#ff6b6b;--cm-b:#5ea0ff}
.cm .btn{min-height:44px}.cm .btn.small{min-height:36px;font-size:.85rem}.cm .btn.primary{background:#1f6ae6;border-color:#1f6ae6}
.cm-aviso{font-size:.8rem;color:var(--mut);border:1px dashed var(--line);border-radius:10px;padding:8px 12px;margin:0 0 16px}
.cm-head{margin-bottom:18px}.cm-h2{font-size:1rem;margin:24px 0 10px;color:var(--mut);font-weight:600}
.cm .panel{margin-bottom:16px}.cm .panel-h{padding:14px 18px}.cm .panel-h h2{font-size:1.05rem;margin:0}
.cm-pill{display:inline-flex;align-items:center;border-radius:999px;padding:3px 10px;font-size:.78rem;font-weight:600;white-space:nowrap;margin:2px}
.cm-verde{background:var(--good-soft);color:var(--cm-g)}.cm-naranja{background:var(--warn-soft);color:var(--cm-o)}.cm-rojo{background:var(--bad-soft);color:var(--cm-r)}.cm-azul{background:var(--blue-soft);color:var(--cm-b)}.cm-gris{background:var(--neutral-soft);color:var(--mut)}
.cm-dot{display:inline-block;width:12px;height:12px;border-radius:50%;flex:none}.cm-dot.cm-verde{background:var(--cm-g)}.cm-dot.cm-naranja{background:var(--cm-o)}.cm-dot.cm-rojo{background:var(--cm-r);box-shadow:0 0 0 4px var(--bad-soft)}.cm-dot.cm-gris{background:var(--line)}
.cm-list{list-style:none;margin:0;padding:0}.cm-list li{border-top:1px solid var(--line);border-left:4px solid transparent}.cm-list li.cm-rojo{border-left-color:var(--cm-r);background:transparent}.cm-list li.cm-naranja{border-left-color:var(--cm-o);background:transparent}
.cm-list a{display:flex;justify-content:space-between;gap:12px;padding:12px 18px;color:inherit;text-decoration:none;min-height:44px;align-items:center;flex-wrap:wrap}.cm-list a:hover{background:var(--panel)}
.cm-ok{padding:16px 18px;margin:0;color:var(--cm-g);font-weight:600}
.cm-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.cm-kpi{display:grid;gap:4px;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:inherit;text-decoration:none;border-top:3px solid var(--line)}.cm-kpi:hover{border-color:var(--blue)}
.cm-kpi small{color:var(--mut);font-size:.82rem}.cm-kpi b{font-size:1.5rem;font-variant-numeric:tabular-nums}.cm-kpi span{font-size:.8rem;color:var(--mut)}
.cm-k-rojo{border-top-color:var(--cm-r)}.cm-k-verde{border-top-color:var(--cm-g)}
.cm-conex{margin:16px 0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.cm-bar{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:12px}
.cm-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.cm-bar .cm-chips{margin:0}
.cm-chip{display:inline-flex;gap:6px;align-items:center;min-height:36px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;background:transparent;color:inherit;text-decoration:none;font-size:.85rem;cursor:pointer}
.cm-chip[aria-pressed=true]{border-color:#C7F36B;color:#C7F36B}.cm-chip b{font-weight:600;color:var(--mut)}
.cm-in{background:var(--panel);border:1px solid var(--line);border-radius:10px;color:var(--ink);padding:9px 12px;min-height:40px;font:inherit;font-size:.92rem;max-width:100%}
.cm-in.cm-n{width:72px;text-align:right}.cm-in.cm-esp{border-color:var(--cm-o)}.cm-esp-l{display:inline-block;width:12px;height:12px;border:2px solid var(--cm-o);border-radius:3px;vertical-align:middle}
.cm-rows{list-style:none;margin:0;padding:0}.cm-rows li+li{border-top:1px solid var(--line)}
.cm-row{display:flex;align-items:center;gap:14px;padding:12px 18px;color:inherit;text-decoration:none;min-height:56px;flex-wrap:wrap}a.cm-row:hover{background:var(--panel)}
.cm-rt{display:grid;gap:2px;flex:1;min-width:200px}.cm-rm{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cm-empty{padding:16px 18px;margin:0;color:var(--mut)}
.cm-form{padding:0 18px 18px}.cm-form .panel-h{padding-left:0;padding-right:0}.cm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.cm-span{grid-column:1/-1}
.cm-act{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center;margin-top:12px}.cm-act.cm-left{justify-content:flex-start}.cm .panel>.cm-act{padding:0 18px 18px}
.cm-inline{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:0 18px 14px}.cm-inline .cm-in{flex:1;min-width:140px}td .cm-inline{padding:0}
.cm-steps{list-style:none;margin:0 0 14px;padding:0;display:grid;grid-template-columns:repeat(13,minmax(0,1fr));gap:4px}
.cm-steps li{display:grid;gap:4px;justify-items:center;text-align:center;font-size:.72rem;color:var(--mut)}.cm-steps li span{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--line);font-weight:700;font-size:.75rem}
.cm-steps li b{font-weight:500;line-height:1.2}.cm-steps li.ok{color:var(--ink)}.cm-steps li.ok span{background:var(--cm-g);border-color:var(--cm-g);color:#06130b}.cm-steps li.now span{border-color:#C7F36B;color:#C7F36B;box-shadow:0 0 0 4px rgba(199,243,107,.15)}.cm-steps li.now{color:#C7F36B}
.cm-next{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;border:1px solid rgba(199,243,107,.4);background:rgba(199,243,107,.06);border-radius:12px;margin-bottom:16px}
.cm-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);margin-bottom:16px;overflow-x:auto}.cm-tabs>*{background:none;border:0;border-bottom:2px solid transparent;color:var(--mut);padding:10px 14px;min-height:44px;font:inherit;font-weight:600;cursor:pointer;white-space:nowrap;text-decoration:none;display:inline-flex;align-items:center}
.cm-tabs>[aria-selected=true]{color:var(--ink);border-bottom-color:#C7F36B}
.cm-hact{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.cm-2col{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;align-items:start}.cm-builder .cm-2col{padding:0 18px}
.cm-seg{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:8px}.cm-seg label{display:flex;gap:6px;align-items:center;min-height:36px}
.cm-msg textarea{width:100%;background:var(--panel);border:1px solid var(--line);border-radius:10px;color:var(--ink);padding:10px;font:inherit}
.cm-feed{list-style:none;margin:0;padding:0 18px 18px;display:grid;gap:10px}.cm-feed li{border-left:3px solid var(--line);padding:4px 0 4px 12px}.cm-feed time{display:block;font-size:.75rem;color:var(--mut)}
.cm-feed .cm-f-entrante{border-left-color:var(--cm-b)}.cm-feed .cm-f-saliente{border-left-color:var(--cm-g)}.cm-feed .cm-f-interno{border-left-color:var(--cm-o)}.cm-feed p{margin:4px 0 0}
.cm-tasks{list-style:none;margin:0;padding:0 18px 10px}.cm-tasks li{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:44px;border-bottom:1px solid var(--line)}.cm-tasks label{display:flex;gap:8px;align-items:center}
.cm-done{text-decoration:line-through;color:var(--mut)}.cm-rojo-t{color:var(--cm-r);font-weight:600}
.cm-steps-b{display:flex;gap:6px;flex-wrap:wrap;padding:0 18px 12px}.cm-steps-b span{font-size:.78rem;color:var(--mut);border:1px solid var(--line);border-radius:999px;padding:3px 10px}
.cm-lt td{vertical-align:middle}.cm-lt td:first-child .cm-in{width:100%;min-width:150px}.cm .tbl{padding:0 0 4px}.cm td.cm-r,.cm th.cm-r{text-align:right}
.cm-plan{margin:6px 0 12px;padding-left:18px}.cm-plan li{margin:4px 0}
.cm-tot{border:1px solid var(--line);border-radius:12px;padding:14px;background:var(--panel)}.cm-tot dl{display:grid;grid-template-columns:1fr auto;gap:6px 12px;margin:0}.cm-tot dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}
.cm-small{font-size:.8rem}.cm-mono{font-family:ui-monospace,Consolas,monospace;font-size:.82rem}.cm-off{opacity:.55}.cm-back{margin:0 0 6px}.cm-back a{color:var(--mut)}
.cm-brief{margin:0 18px 16px;border:1px solid var(--line);border-radius:12px;padding:10px 14px}.cm-brief summary{cursor:pointer;font-weight:600;min-height:36px;display:flex;gap:8px;align-items:center}.cm-brief textarea{width:100%}
.cm-pre{white-space:pre-wrap;margin:0 18px 18px;padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);font-size:.88rem}
.cm-ck{display:inline-flex;gap:6px;align-items:center;margin-right:14px;min-height:36px}.cm fieldset{border:1px solid var(--line);border-radius:10px;padding:8px 12px}
@media (max-width:900px){.cm-2col{grid-template-columns:1fr}.cm-steps{grid-template-columns:repeat(7,minmax(0,1fr));row-gap:10px}}
@media (max-width:640px){.cm-steps{display:flex;overflow-x:auto;gap:12px;padding-bottom:6px}.cm-steps li{min-width:72px}.cm-kpis{grid-template-columns:1fr 1fr}.cm-kpi b{font-size:1.2rem}.cm-head{align-items:stretch}.cm-head .btn{width:100%}}
@media (prefers-color-scheme: light){.cm-steps li.ok span{color:#fff}}`;
  document.head.appendChild(st);
})();

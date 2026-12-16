/* abWeb Finanz-Check · Demo (08/12). Datos de EJEMPLO, sin localStorage, sin envío. Generado por _build/finanzcheck.py */
(function () {
  var root = document.getElementById('fzdemo'); if (!root) return;
  var L = (document.documentElement.lang || 'de').slice(0, 2); if (!/^(de|en|es)$/.test(L)) L = 'de';
  // Ejemplos mensuales (€). ein = ingresos medios/mes, k = gastos/mes, konto = banco hoy, trend = % últimos 3 meses,
  // ns = citas perdidas [n/mes, € cada una], offen = facturas pendientes €, tage = días medios de cobro, lief = subida proveedor %, abos = suscripciones repetidas €/mes, ausl = ocupación %
  var D = {
    friseur: {
      gut: { ein: 21000, k: { personal: 9800, material: 2100, miete: 1900, werbung: 300, software: 120, versicherung: 180, sonstiges: 900 }, konto: 52000, trend: 6, ns: [6, 45], offen: 0, tage: 0, lief: 3, abos: 0, ausl: 86 },
      normal: { ein: 17500, k: { personal: 9400, material: 2300, miete: 1900, werbung: 250, software: 160, versicherung: 180, sonstiges: 950 }, konto: 26000, trend: -2, ns: [14, 42], offen: 0, tage: 0, lief: 8, abos: 25, ausl: 72 },
      schlecht: { ein: 14200, k: { personal: 9600, material: 2500, miete: 2000, werbung: 150, software: 240, versicherung: 190, sonstiges: 1000 }, konto: 6500, trend: -14, ns: [26, 40], offen: 0, tage: 0, lief: 14, abos: 68, ausl: 58 }
    },
    physio: {
      gut: { ein: 32000, k: { personal: 15500, miete: 3200, material: 600, fortbildung: 400, software: 350, versicherung: 420, sonstiges: 1400 }, konto: 80000, trend: 4, ns: [8, 38], offen: 4200, tage: 18, lief: 2, abos: 0, ausl: 88 },
      normal: { ein: 27500, k: { personal: 16800, miete: 3200, material: 650, fortbildung: 300, software: 420, versicherung: 420, sonstiges: 1500 }, konto: 38000, trend: -1, ns: [20, 36], offen: 7800, tage: 32, lief: 5, abos: 30, ausl: 76 },
      schlecht: { ein: 23000, k: { personal: 17200, miete: 3300, material: 700, fortbildung: 250, software: 520, versicherung: 430, sonstiges: 1600 }, konto: 9000, trend: -9, ns: [38, 35], offen: 12600, tage: 49, lief: 9, abos: 54, ausl: 64 }
    },
    service: {
      gut: { ein: 15000, k: { personal: 5200, material: 2200, fahrzeug: 650, miete: 900, software: 180, versicherung: 210, sonstiges: 420 }, konto: 31800, trend: 8, ns: [0, 0], offen: 2130, tage: 11, lief: 4, abos: 0, ausl: 0 },
      normal: { ein: 10760, k: { personal: 4400, material: 1500, fahrzeug: 820, miete: 1000, software: 260, versicherung: 230, sonstiges: 520 }, konto: 15000, trend: -3, ns: [0, 0], offen: 4800, tage: 24, lief: 12, abos: 29, ausl: 0 },
      schlecht: { ein: 7300, k: { personal: 3600, material: 1500, fahrzeug: 980, miete: 1100, software: 390, versicherung: 260, sonstiges: 580 }, konto: 2350, trend: -21, ns: [0, 0], offen: 11300, tage: 41, lief: 31, abos: 117, ausl: 0 }
    }
  };
  var SEAS = { friseur: [.86, .88, .98, 1.02, 1.04, 1.0, .96, .9, 1.02, 1.04, 1.06, 1.24], physio: [1.04, 1.02, 1.02, .98, .98, .94, .88, .86, 1.0, 1.06, 1.08, 1.14], service: [.7, .7, .82, .92, 1.08, 1.2, 1.3, 1.3, 1.12, .98, .86, 1.02] };
  var T = {
    de: { br: 'Branche', sz: 'Lage', brN: { friseur: 'Friseursalon', physio: 'Physio-Praxis', service: 'Dienstleister' }, szN: { gut: 'Läuft gut', normal: 'Normal', schlecht: 'Schwierig' },
      k: { ein: 'Einnahmen pro Monat', erg: 'Überschuss vor Steuern', reich: 'Geld reicht für', ns: 'Verlust durch ausgefallene Termine', tage: 'Kunden zahlen nach' },
      mon: function (n) { return n.toFixed(1).replace('.', ',') + ' Monate'; }, tg: function (n) { return n + ' Tagen'; }, pm: '/ Monat', marge: function (n) { return n + ' % vom Umsatz'; }, trend: function (n) { return (n > 0 ? '+' : '') + n + ' % in den letzten 3 Monaten'; },
      nsx: function (n) { return n + ' Termine im Monat'; }, offx: function (e) { return e + ' noch offen'; },
      chart: 'Einnahmen und Ausgaben, letzte 12 Monate', e: 'Einnahmen', a: 'Ausgaben', kost: 'Wohin das Geld geht',
      kn: { personal: 'Personal', material: 'Material und Produkte', miete: 'Miete und Nebenkosten', werbung: 'Werbung', software: 'Software und Abos', versicherung: 'Versicherungen', sonstiges: 'Sonstiges', fortbildung: 'Fortbildung', fahrzeug: 'Fahrzeug' },
      id: 'Ideen vom Finanz-Assistenten', einm: 'einmalig', stb: 'Mit deinem Steuerberater besprechen',
      sum: function (n, e) { return n + (n === 1 ? ' Idee · etwa ' : ' Ideen · zusammen etwa ') + e + ' mehr Spielraum im Monat'; }, sumL: 'Du entscheidest, was du umsetzt.',
      I: {
        ns: ['Erinnerung 24 Stunden vor jedem Termin', 'Automatisch per SMS oder WhatsApp, mit Link zum Verschieben. Freie Plätze gehen an die Warteliste.'],
        offen: ['Offene Rechnungen früher einholen', 'Freundliche Erinnerung nach 14 Tagen, zweite nach 28 Tagen. Du siehst jeden Fall im Portal.'],
        abos: ['Doppelte Abos kündigen', 'Zwei Programme für die gleiche Aufgabe: eins reicht.'],
        lief: ['Lieferanten vergleichen', 'Ein Lieferant ist deutlich teurer geworden. Zwei Angebote einholen lohnt sich.'],
        ausl: ['Ruhige Stunden füllen', 'Online-Termine rund um die Uhr und eine kleine Aktion für Stammkunden an schwachen Tagen.'],
        preis: ['Preise leicht anpassen', 'Rund 4 % mehr, vorher Stammkunden informieren. Die meisten bleiben.'],
        dienst: ['Dienstplan an ruhige Zeiten anpassen', 'Weniger Besetzung, wenn wenig los ist. Der Dienstplan zeigt dir, wo.'],
        reserve: ['Rücklage aufbauen', '5 % jeder Einnahme auf ein eigenes Konto, bis drei Monate Kosten gedeckt sind.'],
        steuer: ['Vorauszahlungen prüfen lassen', 'Wenn es schlechter läuft, können die Vorauszahlungen oft angepasst werden.']
      },
      none: 'Gerade gibt es nichts Dringendes. Dein Betrieb steht gut da.',
      note: 'Beispielzahlen. Der Finanz-Check ist keine Bilanz, keine EÜR und keine Steuerberatung. Er zeigt vorläufige Zahlen ohne Steuern. Steuerfragen klärt dein Steuerberater.' },
    en: { br: 'Industry', sz: 'Situation', brN: { friseur: 'Hair salon', physio: 'Physio practice', service: 'Service business' }, szN: { gut: 'Going well', normal: 'Normal', schlecht: 'Difficult' },
      k: { ein: 'Income per month', erg: 'Surplus before tax', reich: 'Cash lasts for', ns: 'Lost through missed appointments', tage: 'Clients pay after' },
      mon: function (n) { return n.toFixed(1) + ' months'; }, tg: function (n) { return n + ' days'; }, pm: '/ month', marge: function (n) { return n + ' % of revenue'; }, trend: function (n) { return (n > 0 ? '+' : '') + n + ' % in the last 3 months'; },
      nsx: function (n) { return n + ' appointments a month'; }, offx: function (e) { return e + ' still open'; },
      chart: 'Income and expenses, last 12 months', e: 'Income', a: 'Expenses', kost: 'Where the money goes',
      kn: { personal: 'Staff', material: 'Materials and products', miete: 'Rent and utilities', werbung: 'Advertising', software: 'Software and subscriptions', versicherung: 'Insurance', sonstiges: 'Other', fortbildung: 'Training', fahrzeug: 'Vehicle' },
      id: 'Ideas from the finance assistant', einm: 'one-off', stb: 'Discuss with your tax advisor',
      sum: function (n, e) { return n + (n === 1 ? ' idea · about ' : ' ideas · together about ') + e + ' more room each month'; }, sumL: 'You decide what to do.',
      I: {
        ns: ['Reminder 24 hours before each appointment', 'Automatically by text or WhatsApp, with a link to reschedule. Free slots go to the waiting list.'],
        offen: ['Collect open invoices sooner', 'A friendly reminder after 14 days and a second one after 28. You see every case in the portal.'],
        abos: ['Cancel duplicate subscriptions', 'Two tools for the same job: one is enough.'],
        lief: ['Compare suppliers', 'One supplier has become much more expensive. Getting two quotes pays off.'],
        ausl: ['Fill quiet hours', 'Online booking around the clock and a small offer for regulars on slow days.'],
        preis: ['Adjust prices slightly', 'About 4 % more; tell your regulars first. Most of them stay.'],
        dienst: ['Match the rota to quiet times', 'Fewer people on shift when it is quiet. The shift planner shows you where.'],
        reserve: ['Build a reserve', 'Put 5 % of every payment in a separate account until three months of costs are covered.'],
        steuer: ['Have your tax prepayments checked', 'When business slows down, prepayments can often be adjusted.']
      },
      none: 'Nothing urgent right now. Your business is in good shape.',
      note: 'Example figures. The finance check is not a balance sheet, not a tax return and not tax advice. It shows provisional figures before tax. Your tax advisor handles tax questions.' },
    es: { br: 'Sector', sz: 'Situación', brN: { friseur: 'Peluquería', physio: 'Fisioterapia', service: 'Servicios' }, szN: { gut: 'Va bien', normal: 'Normal', schlecht: 'Difícil' },
      k: { ein: 'Ingresos al mes', erg: 'Resultado antes de impuestos', reich: 'El dinero alcanza para', ns: 'Pérdida por citas a las que no vienen', tage: 'Los clientes pagan en' },
      mon: function (n) { return n.toFixed(1).replace('.', ',') + ' meses'; }, tg: function (n) { return n + ' días'; }, pm: '/ mes', marge: function (n) { return n + ' % de las ventas'; }, trend: function (n) { return (n > 0 ? '+' : '') + n + ' % en los últimos 3 meses'; },
      nsx: function (n) { return n + ' citas al mes'; }, offx: function (e) { return e + ' pendientes de cobro'; },
      chart: 'Ingresos y gastos, últimos 12 meses', e: 'Ingresos', a: 'Gastos', kost: 'A dónde va el dinero',
      kn: { personal: 'Personal', material: 'Material y productos', miete: 'Alquiler y suministros', werbung: 'Publicidad', software: 'Programas y suscripciones', versicherung: 'Seguros', sonstiges: 'Otros', fortbildung: 'Formación', fahrzeug: 'Vehículo' },
      id: 'Ideas del asistente de finanzas', einm: 'una vez', stb: 'Habla de esto con tu asesor fiscal',
      sum: function (n, e) { return n + (n === 1 ? ' idea · unos ' : ' ideas · juntas, unos ') + e + ' más de margen al mes'; }, sumL: 'Tú decides qué hacer.',
      I: {
        ns: ['Recordatorio 24 horas antes de cada cita', 'Automático por SMS o WhatsApp, con enlace para cambiar la hora. Los huecos libres pasan a la lista de espera.'],
        offen: ['Cobrar antes las facturas pendientes', 'Un recordatorio amable a los 14 días y otro a los 28. Ves cada caso en el portal.'],
        abos: ['Cancelar suscripciones repetidas', 'Dos programas para lo mismo: con uno basta.'],
        lief: ['Comparar proveedores', 'Un proveedor ha subido mucho. Pedir dos presupuestos merece la pena.'],
        ausl: ['Llenar las horas tranquilas', 'Citas por internet a cualquier hora y una pequeña oferta para clientes fijos en los días flojos.'],
        preis: ['Subir un poco los precios', 'Alrededor de un 4 %, avisando antes a los clientes fijos. La mayoría se queda.'],
        dienst: ['Ajustar los turnos a las horas tranquilas', 'Menos personas cuando hay poco trabajo. El cuadrante de turnos te enseña dónde.'],
        reserve: ['Crear un colchón', 'Guarda el 5 % de cada cobro en una cuenta aparte hasta cubrir tres meses de gastos.'],
        steuer: ['Revisar los pagos a cuenta de impuestos', 'Si el negocio va peor, a menudo se pueden ajustar los pagos a cuenta.']
      },
      none: 'Ahora no hay nada urgente. Tu negocio va bien.',
      note: 'Cifras de ejemplo. La revisión financiera no es un balance, ni una declaración, ni asesoría fiscal. Enseña cifras provisionales sin impuestos. Las dudas de impuestos las resuelve tu asesor fiscal.' }
  }[L];
  var LOC = { de: 'de-DE', en: 'en-GB', es: 'es-ES' }[L];
  function eur(n) { return new Intl.NumberFormat(LOC, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(n)); }
  function sum(o) { var s = 0; for (var k in o) s += o[k]; return s; }
  var S = { br: root.getAttribute('data-br') || 'friseur', sz: 'schlecht' };
  function calc() {
    var Z = D[S.br][S.sz], aus = sum(Z.k), erg = Z.ein - aus, marge = Math.round(erg / Z.ein * 100), reich = Z.konto / aus, nsv = Z.ns[0] * Z.ns[1];
    var amp = function (v, g, m, inv) { return inv ? (v <= g ? 'g' : v <= m ? 'm' : 'b') : (v >= g ? 'g' : v >= m ? 'm' : 'b'); };
    var K = [
      [T.k.ein, eur(Z.ein), T.trend(Z.trend), amp(Z.trend, 0, -5)],
      [T.k.erg, eur(erg) + ' ' + T.pm, T.marge(marge), amp(marge, 18, 8)],
      [T.k.reich, T.mon(reich), eur(Z.konto), amp(reich, 3, 1.5)],
      S.br === 'service' ? [T.k.tage, T.tg(Z.tage), T.offx(eur(Z.offen)), amp(Z.tage, 14, 30, true)] : [T.k.ns, eur(nsv) + ' ' + T.pm, T.nsx(Z.ns[0]), amp(nsv, 300, 700, true)]
    ];
    var I = [], add = function (k, v, o) { I.push({ k: k, v: v, o: o }); }, mat = Z.k.material + (Z.k.fahrzeug || 0);
    if (nsv > 250) add('ns', nsv * .6);
    if (Z.tage > 21) add('offen', Z.offen * .7, 1);
    if (Z.ausl && Z.ausl < 75) add('ausl', Z.ein * (.8 - Z.ausl / 100) * .5);
    if (Z.lief >= 8) add('lief', mat * Z.lief / 100 * .5);
    if (Z.abos) add('abos', Z.abos);
    if (marge < 15) add('preis', Z.ein * .04);
    if (marge < 5) add('dienst', Z.k.personal * .05);
    if (reich < 1.5) add('reserve', 0);
    if (S.sz !== 'gut') add('steuer', 0, 0, 1);
    return { Z: Z, aus: aus, K: K, I: I };
  }
  function sel(lab, key, opts, names) {
    return '<div class="fz-sel" role="group" aria-label="' + lab + '"><p>' + lab + '</p>' + opts.map(function (o) { return '<button type="button" data-' + key + '="' + o + '" aria-pressed="' + (S[key] === o) + '">' + names[o] + '</button>'; }).join('') + '</div>';
  }
  function render() {
    var C = calc(), Z = C.Z, se = SEAS[S.br], f = 1 - Z.trend / 100, ein = se.map(function (s, i) { return Z.ein * s * (i < 9 ? f + (1 - f) * i / 9 : 1 + (Z.trend / 100) * (i - 8) / 3); }), mx = Math.max.apply(null, ein.concat([C.aus])) * 1.08;
    var bars = ein.map(function (e) { return '<div><i style="height:' + (e / mx * 100).toFixed(1) + '%"></i><i class="a" style="height:' + (C.aus / mx * 100).toFixed(1) + '%"></i></div>'; }).join('');
    var ks = Object.keys(Z.k).sort(function (a, b) { return Z.k[b] - Z.k[a]; }), kmax = Z.k[ks[0]];
    var cost = ks.map(function (k) { return '<div class="fz-cost"><span>' + T.kn[k] + '</span><b>' + eur(Z.k[k]) + '</b><span class="bc-t"><i style="width:' + Math.round(Z.k[k] / kmax * 100) + '%"></i></span></div>'; }).join('');
    var tot = 0, ideas = C.I.map(function (x) { var t = T.I[x.k]; if (!x.o) tot += x.v; return '<li><b>' + t[0] + '</b><span class="v">' + (x.v ? (x.o ? eur(x.v) + ' ' + T.einm : '+ ' + eur(x.v) + ' ' + T.pm) : '') + '</span><p>' + t[1] + '</p>' + (x.k === 'steuer' ? '<span class="fz-tag">' + T.stb + '</span>' : '') + '</li>'; }).join('');
    root.innerHTML = sel(T.br, 'br', ['friseur', 'physio', 'service'], T.brN) + sel(T.sz, 'sz', ['gut', 'normal', 'schlecht'], T.szN) +
      '<div class="fz-kpis">' + C.K.map(function (k) { return '<div class="fz-kpi"><small><span class="fz-dot ' + k[3] + '" aria-hidden="true"></span>' + k[0] + '</small><b>' + k[1] + '</b><em>' + k[2] + '</em></div>'; }).join('') + '</div>' +
      '<div class="fz-two"><div class="fz-box"><h3>' + T.chart + '</h3><div class="fz-bars" role="img" aria-label="' + T.chart + ': ' + T.e + ' ' + eur(Z.ein) + ', ' + T.a + ' ' + eur(C.aus) + ' ' + T.pm + '">' + bars + '</div><div class="fz-leg"><span>' + T.e + '</span><span class="a">' + T.a + '</span></div></div>' +
      '<div class="fz-box"><h3>' + T.kost + '</h3>' + cost + '</div></div>' +
      '<div class="fz-box"><h3>' + T.id + '</h3>' + (ideas ? '<ul class="fz-ideas">' + ideas + '</ul>' : '<p>' + T.none + '</p>') + '</div>' +
      (C.I.length ? '<div class="fz-sum"><b>' + T.sum(C.I.length, eur(tot)) + '</b><span>' + T.sumL + '</span></div>' : '') +
      '<p class="fz-note">' + T.note + '</p>';
  }
  root.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b) return;
    var k = b.hasAttribute('data-br') ? 'br' : b.hasAttribute('data-sz') ? 'sz' : null; if (!k) return;
    S[k] = b.getAttribute('data-' + k); render();
    var nb = root.querySelector('button[data-' + k + '="' + S[k] + '"]'); if (nb) nb.focus();
  });
  render();
})();

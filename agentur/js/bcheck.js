/* abWeb Business-Check · generado por _build/bcheck.py */
// 07/12 · Check de venta: datos comunes (página pública check.html y Super Admin). En real: tablas check_sector/check_pregunta/check_regla.
// Config editable por Ander en localStorage abweb-prueba-check-cfg-v1 { sectores:{id:true|false}, preguntas:{sector:[ids]} }.
var CHK = (function () {
  const AREAS = {
    vis: { de: 'Sichtbarkeit', en: 'Visibility', es: 'Visibilidad' },
    kontakt: { de: 'Kundenkontakt', en: 'Customer contact', es: 'Contacto con clientes' },
    buero: { de: 'Büro', en: 'Office', es: 'Oficina' },
    team: { de: 'Team', en: 'Team', es: 'Equipo' },
    geld: { de: 'Geld', en: 'Money', es: 'Dinero' }
  };
  const SECTORES = [
    { id: 'gastro', ico: '🍽', de: 'Restaurant & Café', en: 'Restaurant & café', es: 'Restaurante y cafetería' },
    { id: 'service', ico: '💼', de: 'Dienstleistung & Agentur', en: 'Services & agency', es: 'Servicios y agencia' },
    { id: 'handwerk', ico: '🔧', de: 'Handwerk', en: 'Trades', es: 'Oficios (Handwerk)' },
    { id: 'handel', ico: '🛍', de: 'Einzelhandel', en: 'Retail', es: 'Comercio' },
    { id: 'friseur', ico: '✂', de: 'Friseur & Beauty', en: 'Hair & beauty salon', es: 'Peluquería y estética' },
    { id: 'gesundheit', ico: '✚', de: 'Gesundheit (Praxis, Physio, Pflege)', en: 'Health (practice, physio, care)', es: 'Salud (consulta, fisioterapia, cuidados)' },
    { id: 'andere', ico: '◇', de: 'Andere Branche', en: 'Other industry', es: 'Otro sector' }
  ];
  const TAM = [{ id: '1', de: 'Nur ich', en: 'Just me', es: 'Solo yo' }, { id: '2-9', de: '2–9 Personen', en: '2–9 people', es: '2–9 personas' }, { id: '10-49', de: '10–49 Personen', en: '10–49 people', es: '10–49 personas' }, { id: '50+', de: '50+ Personen', en: '50+ people', es: '50 o más personas' }];
  // Cada opción: s = puntuación del área (100 = bien), p = necesidad por producto
  const P = (de, en, es, s, p) => ({ de, en, es, s, p: p || {} });
  const PREG = {
    web: { area: 'vis', de: 'Bringt dir deine Website neue Kunden?', en: 'Does your website bring you new customers?', es: '¿Tu web te trae clientes nuevos?',
      o: [P('Ja, regelmäßig', 'Yes, regularly', 'Sí, a menudo', 100), P('Kaum – sie ist eher alt', 'Rarely – it is quite old', 'Poco, es bastante antigua', 40, { web_anfragen: 2, web_start: 1 }), P('Ich habe keine Website', 'I have no website', 'No tengo web', 0, { web_start: 3, web_anfragen: 1 })] },
    google: { area: 'vis', de: 'Findet man dich bei Google mit guten Bewertungen?', en: 'Can people find you on Google with good reviews?', es: '¿Te encuentran en Google con buenas reseñas?',
      o: [P('Ja, viele gute', 'Yes, many good ones', 'Sí, muchas buenas', 100), P('Wenige Bewertungen', 'Only a few', 'Pocas reseñas', 50, { web_start: 1 }), P('Nein / weiß nicht', 'No / not sure', 'No / no lo sé', 10, { web_start: 2 })] },
    anrufe: { area: 'kontakt', de: 'Wie viele Anrufe verpasst du, weil du gerade arbeitest?', en: 'How many calls do you miss because you are busy?', es: '¿Cuántas llamadas pierdes porque estás trabajando?',
      o: [P('Fast keine', 'Almost none', 'Casi ninguna', 100), P('Einige pro Woche', 'A few per week', 'Algunas a la semana', 50, { telefon: 2, ki247: 1 }), P('Viele, auch abends', 'Many, also in the evening', 'Muchas, también por la noche', 10, { ki247: 3, telefon: 1 })] },
    anfragen: { area: 'kontakt', de: 'Wie schnell antwortest du auf Anfragen per E-Mail oder Formular?', en: 'How fast do you answer email or form inquiries?', es: '¿Qué tan rápido contestas consultas por email o formulario?',
      o: [P('Am selben Tag', 'Same day', 'El mismo día', 100), P('In 2–3 Tagen', 'In 2–3 days', 'En 2–3 días', 45, { web_anfragen: 2 }), P('Manchmal gar nicht', 'Sometimes not at all', 'A veces nunca', 0, { web_anfragen: 3 })] },
    whatsapp: { area: 'kontakt', de: 'Wie viel läuft mit Kunden über WhatsApp?', en: 'How much customer contact runs on WhatsApp?', es: '¿Cuánto hablas con clientes por WhatsApp?',
      o: [P('Wenig', 'Little', 'Poco', 100), P('Täglich ein paar Chats', 'A few chats a day', 'Unos cuantos chats al día', 60, { cc: 1 }), P('Sehr viel, schwer zu überblicken', 'A lot, hard to keep track', 'Muchísimo, cuesta llevarlo', 20, { cc: 3 })] },
    reserv: { area: 'kontakt', de: 'Wie kommen deine Reservierungen rein?', en: 'How do reservations come in?', es: '¿Cómo te llegan las reservas?',
      o: [P('Online, alles automatisch', 'Online, fully automatic', 'Online, todo automático', 100), P('Telefon und Zettel', 'Phone and paper', 'Teléfono y papel', 20, { gastro: 3, ki247: 1 }), P('Über Plattformen mit Provision', 'Platforms with commission', 'Plataformas con comisión', 40, { gastro: 2 })] },
    angebot: { area: 'buero', de: 'Wie lange brauchst du für ein Angebot?', en: 'How long does a quote take you?', es: '¿Cuánto tardas en hacer un presupuesto?',
      o: [P('Unter 15 Minuten', 'Under 15 minutes', 'Menos de 15 minutos', 100), P('Etwa eine Stunde', 'About an hour', 'Más o menos una hora', 50, { web_anfragen: 2 }), P('Abends, wenn ich Zeit finde', 'In the evening, when I find time', 'Por la noche, cuando puedo', 15, { web_anfragen: 3 })] },
    papier: { area: 'buero', de: 'Wie viel Zeit kosten dich Belege und Papierkram pro Woche?', en: 'How much time do receipts and paperwork take per week?', es: '¿Cuánto tiempo te llevan Belege y papeles a la semana?',
      o: [P('Unter 1 Stunde', 'Under 1 hour', 'Menos de 1 hora', 100), P('1–3 Stunden', '1–3 hours', '1–3 horas', 50, { finanz: 1 }), P('Mehr als 3 Stunden', 'More than 3 hours', 'Más de 3 horas', 10, { finanz: 2 })] },
    turnos: { area: 'team', de: 'Wie planst du die Schichten deines Teams?', en: 'How do you plan your team’s shifts?', es: '¿Cómo organizas los turnos de tu equipo?',
      o: [P('Mit einer App', 'With an app', 'Con una app', 100), P('Excel oder Zettel', 'Excel or paper', 'Excel o papel', 30, { dienstplan: 3 }), P('Per WhatsApp, oft chaotisch', 'Via WhatsApp, often chaotic', 'Por WhatsApp, a menudo un caos', 10, { dienstplan: 3, cc: 1 })] },
    lieferant: { area: 'geld', de: 'Weißt du, welcher Lieferant dieses Jahr teurer geworden ist?', en: 'Do you know which supplier got more expensive this year?', es: '¿Sabes qué proveedor te ha subido el precio este año?',
      o: [P('Ja, genau', 'Yes, exactly', 'Sí, exactamente', 100), P('Ungefähr', 'Roughly', 'Más o menos', 50, { finanz: 2 }), P('Nein', 'No', 'No', 10, { finanz: 3 })] },
    termin: { area: 'kontakt', de: 'Wie buchen deine Kunden Termine?', en: 'How do your clients book appointments?', es: '¿Cómo reservan cita tus clientes?',
      o: [P('Online, rund um die Uhr', 'Online, around the clock', 'Online, a cualquier hora', 100), P('Nur per Telefon oder WhatsApp', 'Only by phone or WhatsApp', 'Solo por teléfono o WhatsApp', 25, { ki247: 3, cc: 1 }), P('Über ein Portal mit Gebühren', 'Through a portal with fees', 'Por una plataforma con comisión', 45, { ki247: 2, web_anfragen: 1 })] },
    noshow: { area: 'geld', de: 'Wie oft kommen Kunden nicht zu ihrem Termin?', en: 'How often do clients miss their appointment?', es: '¿Con qué frecuencia no se presentan los clientes a su cita?',
      o: [P('Selten', 'Rarely', 'Pocas veces', 100), P('1–3 Mal pro Woche', '1–3 times a week', '1–3 veces por semana', 50, { ki247: 2, finanz: 1 }), P('Öfter – das kostet richtig Geld', 'More often – it costs real money', 'Más a menudo, y cuesta dinero', 10, { ki247: 3, finanz: 2 })] },
    ausfall: { area: 'team', de: 'Was passiert, wenn jemand im Team krank wird?', en: 'What happens when someone on the team is ill?', es: '¿Qué pasa cuando alguien del equipo se pone enfermo?',
      o: [P('Wir haben einen klaren Plan', 'We have a clear plan', 'Tenemos un plan claro', 100), P('Viele Anrufe und Nachrichten', 'Lots of calls and messages', 'Muchas llamadas y mensajes', 40, { dienstplan: 2 }), P('Termine fallen aus', 'Appointments get cancelled', 'Se pierden citas', 10, { dienstplan: 3, ki247: 1 })] },
    cobros: { area: 'geld', de: 'Hast du offene Rechnungen, die schon lange nicht bezahlt sind?', en: 'Do you have invoices unpaid for a long time?', es: '¿Tienes facturas que llevan mucho tiempo sin cobrar?',
      o: [P('Nein', 'No', 'No', 100), P('Ein paar', 'A few', 'Algunas', 50, { finanz: 2 }), P('Ja, und ich verliere den Überblick', 'Yes, and I lose track', 'Sí, y pierdo la cuenta', 10, { finanz: 3 })] }
  };
  const PREG_SECTOR = {
    gastro: ['reserv', 'anrufe', 'google', 'turnos', 'lieferant', 'papier', 'whatsapp'],
    service: ['web', 'anfragen', 'angebot', 'anrufe', 'cobros', 'papier', 'whatsapp'],
    handwerk: ['anrufe', 'angebot', 'web', 'google', 'cobros', 'papier', 'turnos'],
    handel: ['web', 'google', 'whatsapp', 'lieferant', 'turnos', 'papier'],
    friseur: ['termin', 'noshow', 'google', 'anrufe', 'whatsapp', 'ausfall', 'lieferant'],
    gesundheit: ['termin', 'anrufe', 'noshow', 'google', 'ausfall', 'papier', 'cobros'],
    andere: ['web', 'anfragen', 'anrufe', 'google', 'cobros', 'papier']
  };
  // Precios = los de la web (en real se leen del catálogo). Sin precio → «Preis im Gespräch».
  const PROD = {
    web_start: { de: 'Präsenz', en: 'Presence', es: 'Presencia', precio: { de: 'ab 790 € (+ 50 €/Monat optional)', en: 'from €790 (+ €50/month optional)', es: 'desde 790 € (+ 50 €/mes opcional)' }, txt: { de: 'Moderne Website, bei Google gut auffindbar.', en: 'Modern website that is easy to find on Google.', es: 'Web moderna y fácil de encontrar en Google.' } },
    web_anfragen: { de: 'Website + Anfragen-Autopilot', en: 'Website + Inquiry autopilot', es: 'Web + piloto automático de consultas', precio: { de: '1.190 € + 89 €/Monat', en: '€1,190 + €89/month', es: '1.190 € + 89 €/mes' }, txt: { de: 'Jede Anfrage wird sofort beantwortet und landet sortiert bei dir.', en: 'Every inquiry is answered instantly and lands sorted with you.', es: 'Cada consulta se contesta al momento y te llega ordenada.' } },
    ki247: { de: 'KI 24/7 Assistent', en: 'AI 24/7 Assistant', es: 'Asistente IA 24/7', precio: { de: 'ab 490 € + 149 €/Monat', en: 'from €490 + €149/month', es: 'desde 490 € + 149 €/mes' }, txt: { de: 'Nimmt Anrufe rund um die Uhr an, bucht Termine und fasst alles zusammen.', en: 'Answers calls around the clock, books appointments and sums everything up.', es: 'Atiende llamadas a cualquier hora, reserva citas y te lo resume todo.' } },
    telefon: { de: 'Telefon-Assistent', en: 'Phone Assistant', es: 'Asistente telefónico', precio: { de: '390 € + 89 €/Monat', en: '€390 + €89/month', es: '390 € + 89 €/mes' }, txt: { de: 'Für weniger Anrufe: nimmt ab, wenn du nicht kannst.', en: 'For fewer calls: picks up when you cannot.', es: 'Para pocas llamadas: contesta cuando tú no puedes.' } },
    gastro: { de: 'abWeb Gastro', en: 'abWeb Gastro', es: 'abWeb Gastro', precio: { de: 'ab 49 €/Monat', en: 'from €49/month', es: 'desde 49 €/mes' }, txt: { de: 'Reservierungen online, ohne Provision, mit Tagesübersicht.', en: 'Online reservations without commission, with a daily overview.', es: 'Reservas online sin comisión, con resumen del día.' } },
    dienstplan: { de: 'Dienstplan', en: 'Shift planner', es: 'Cuadrante de turnos', precio: null, txt: { de: 'Schichten mit einem Klick planen, jeder bekommt seinen Plan per E-Mail.', en: 'Plan shifts in one click; everyone gets their plan by email.', es: 'Turnos en un clic; cada persona recibe su cuadrante por email.' } },
    cc: { de: 'Communication Center', en: 'Communication Center', es: 'Centro de comunicación', precio: null, txt: { de: 'WhatsApp mit KI und Team in einem Posteingang – du behältst die Kontrolle.', en: 'WhatsApp with AI and your team in one inbox – you stay in control.', es: 'WhatsApp con IA y tu equipo en una bandeja: tú tienes el control.' } },
    finanz: { de: 'Finanz-Check', en: 'Finance check', es: 'Revisión financiera', precio: null, txt: { de: 'Zeigt Kosten, Lieferanten und offene Rechnungen – ergänzt deinen Steuerberater.', en: 'Shows costs, suppliers and open invoices – complements your tax advisor.', es: 'Muestra gastos, proveedores y facturas pendientes; complementa a tu asesor fiscal.' } }
  };
  const CFGK = 'abweb-prueba-check-cfg-v1', LEADK = 'abweb-prueba-check-v1';
  function cfg() { return { sectores: {}, preguntas: {} }; }
  function saveCfg() {}
  function sectores() { const c = cfg(); return SECTORES.filter(s => c.sectores[s.id] !== false); }
  function preguntas(sec) { const c = cfg(); const L = c.preguntas[sec] || PREG_SECTOR[sec] || PREG_SECTOR.andere; return L.filter(id => PREG[id]); }
  // Resultado: puntuación por área (media de sus preguntas) y top 3 productos con sus motivos
  function evaluar(sec, tam, resp, lang) {
    const areas = {}, need = {}, why = {};
    preguntas(sec).forEach(id => { const q = PREG[id], i = resp[id]; if (i === undefined) return; const o = q.o[i];
      (areas[q.area] = areas[q.area] || []).push(o.s);
      Object.entries(o.p).forEach(([k, v]) => { let w = v; if (k === 'dienstplan' && tam === '1') w = 0; if (k === 'telefon' && (tam === '10-49' || tam === '50+')) w = 0; if (!w) return; need[k] = (need[k] || 0) + w; (why[k] = why[k] || []).push(q[lang] + ' → ' + o[lang]); }); });
    const punt = {}; Object.entries(areas).forEach(([a, L]) => punt[a] = Math.round(L.reduce((x, y) => x + y, 0) / L.length));
    if (need.ki247 && need.telefon) { if (need.ki247 >= need.telefon) delete need.telefon; else delete need.ki247; }
    if (need.web_start && need.web_anfragen) { if (need.web_anfragen >= need.web_start) delete need.web_start; else delete need.web_anfragen; }
    const top = Object.entries(need).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => ({ id: k, motivos: why[k] }));
    const debil = Object.entries(punt).sort((a, b) => a[1] - b[1])[0];
    return { punt, top, debil: debil ? debil[0] : '' };
  }
  function leads() { return []; }
  function saveLeads() {}
  return { AREAS, SECTORES, TAM, PREG, PREG_SECTOR, PROD, cfg, saveCfg, sectores, preguntas, evaluar, leads, saveLeads, CFGK, LEADK };
})();

// Business-Check · app de la web (07/12). Sin cookies ni localStorage: solo se envía si la persona lo confirma.
(function () {
var root = document.getElementById('bcheck'); if (!root) return;
var EP = root.getAttribute('data-endpoint') || ''; // flujo n8n «Check»: vacío hasta que exista → se simula el envío
var BASE = root.getAttribute('data-base') || '../';
var L = (document.documentElement.lang || 'de').slice(0, 2); if (['de', 'en', 'es'].indexOf(L) < 0) L = 'de';
// Nombres y enlaces como en la web (cada idioma 100 % en su idioma)
var NOM = {
  web_start: { de: 'Präsenz', en: 'Presence', es: 'Presencia', url: 'preise/index.html#paket-start' },
  web_anfragen: { de: 'Kunden', en: 'Customers', es: 'Clientes', url: 'preise/index.html#paket-anfragen' },
  ki247: { de: 'KI 24/7 Assistent', en: 'AI 24/7 Assistant', es: 'Asistente IA 24/7', url: 'ki-24-7/index.html' },
  telefon: { de: 'Telefon-Assistent', en: 'Phone assistant', es: 'Asistente telefónico', url: 'telefon-assistent/index.html' },
  gastro: { de: 'abWeb Gastro', en: 'abWeb Gastro', es: 'abWeb Gastro', url: 'gastro/index.html' },
  dienstplan: { de: 'Dienstplan', en: 'Shift planner', es: 'Cuadrante de turnos' },
  cc: { de: 'Kommunikations-Center', en: 'Communication Center', es: 'Centro de comunicación' },
  finanz: { de: 'Finanz-Check', en: 'Finance check', es: 'Revisión financiera', url: '#finanz-check' }
};
Object.keys(NOM).forEach(function (k) { if (CHK.PROD[k]) ['de', 'en', 'es'].forEach(function (l) { CHK.PROD[k][l] = NOM[k][l]; }); });
var T = {
  de: { sec: 'In welcher Branche bist du?', tam: 'Wie groß ist dein Team?', q: 'Frage', of: 'von', back: '← Zurück', res: 'Dein Ergebnis', resL: 'So steht dein Betrieb heute – berechnet aus deinen Antworten.', weak: 'größte Baustelle', recs: 'Unsere 3 Vorschläge für dich', top: 'Passt am besten', why: 'Warum?', more: 'Mehr dazu →', want: 'Interessiert mich', ask: 'Preis im Gespräch', none: 'Dein Betrieb ist gut aufgestellt. Wenn du willst, schauen wir trotzdem gemeinsam drauf.', next: 'Wie möchtest du weitermachen?', tA: 'Angebot anfragen', tB: 'Gespräch mit Ander', aL: 'Du bekommst ein Angebot zu den gewählten Leistungen per E-Mail – unverbindlich.', bL: 'Ander ruft dich an und schaut sich deinen Betrieb mit dir an. 20 Minuten, kostenlos. Den Termin bestätigt er per E-Mail.', slot: 'Wunschtermin', nm: 'Dein Name', fi: 'Firma', em: 'E-Mail', tel: 'Telefon', ci: 'Ort', no: 'Noch etwas? (optional)', cons1: 'Ich bin einverstanden, dass abWeb solutions meine Antworten und Kontaktdaten speichert, um mich zu beraten. Löschung nach 12 Monaten, Widerruf jederzeit. Mehr in der ', cons2: 'Datenschutzerklärung', send: 'Angebot anfragen', sendB: 'Termin anfragen', errC: 'Bitte Name, E-Mail und die Einwilligung ausfüllen.', errS: 'Bitte wähle einen Termin und gib deine Telefonnummer an.', errP: 'Bitte wähle mindestens eine Leistung.', errN: 'Das Senden hat nicht geklappt. Schreib uns bitte an info@abwebsolutions.cloud.', thx: 'Danke!', thxA: 'Deine Anfrage ist angekommen. Ander meldet sich innerhalb von 24 Stunden mit deinem Angebot.', thxB: 'Dein Wunschtermin: ', thxB2: 'Ander bestätigt ihn per E-Mail und ruft dich dann an.', again: 'Check neu starten', disc: 'Der Check gibt allgemeine Hinweise zur Betriebsführung. Er ersetzt keine Steuer-, Rechts- oder Finanzberatung.', nosave: 'Ohne Absenden wird nichts gespeichert.', days: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], sending: 'Wird gesendet …' },
  en: { sec: 'Which industry are you in?', tam: 'How big is your team?', q: 'Question', of: 'of', back: '← Back', res: 'Your result', resL: 'This is where your business stands today – based on your answers.', weak: 'biggest gap', recs: 'Our 3 suggestions for you', top: 'Best fit', why: 'Why?', more: 'Learn more →', want: 'I am interested', ask: 'Price on request', none: 'Your business is in good shape. If you like, we can still look at it together.', next: 'How would you like to continue?', tA: 'Request a quote', tB: 'Call with Ander', aL: 'You will receive a quote for the selected services by email – no obligation.', bL: 'Ander calls you and looks at your business with you. 20 minutes, free. He confirms the time by email.', slot: 'Preferred time', nm: 'Your name', fi: 'Company', em: 'Email', tel: 'Phone', ci: 'City', no: 'Anything else? (optional)', cons1: 'I agree that abWeb solutions stores my answers and contact details to advise me. Deleted after 12 months, revocable at any time. More in the ', cons2: 'privacy policy', send: 'Request a quote', sendB: 'Request a call', errC: 'Please fill in name, email and consent.', errS: 'Please pick a time and enter your phone number.', errP: 'Please choose at least one service.', errN: 'Sending failed. Please write to info@abwebsolutions.cloud.', thx: 'Thank you!', thxA: 'Your request has arrived. Ander will send your quote within 24 hours.', thxB: 'Your preferred time: ', thxB2: 'Ander confirms it by email and then calls you.', again: 'Start again', disc: 'The check gives general business hints. It does not replace tax, legal or financial advice.', nosave: 'Nothing is stored unless you send it.', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], sending: 'Sending …' },
  es: { sec: '¿En qué sector trabajas?', tam: '¿Cuántas personas sois?', q: 'Pregunta', of: 'de', back: '← Atrás', res: 'Tu resultado', resL: 'Así está tu negocio hoy, calculado con tus respuestas.', weak: 'lo que más mejorar', recs: 'Nuestras 3 propuestas para ti', top: 'La que mejor encaja', why: '¿Por qué?', more: 'Ver más →', want: 'Me interesa', ask: 'Precio a consultar', none: 'Tu negocio está bien organizado. Si quieres, lo miramos juntos de todos modos.', next: '¿Cómo quieres seguir?', tA: 'Pedir presupuesto', tB: 'Hablar con Ander', aL: 'Te llegará por correo un presupuesto de lo que elijas, sin compromiso.', bL: 'Ander te llama y revisa tu negocio contigo. 20 minutos, gratis. Te confirma la hora por correo.', slot: 'Hora que prefieres', nm: 'Tu nombre', fi: 'Empresa', em: 'Correo', tel: 'Teléfono', ci: 'Ciudad', no: '¿Algo más? (opcional)', cons1: 'Acepto que abWeb solutions guarde mis respuestas y mis datos de contacto para asesorarme. Se borran a los 12 meses y puedo retirar el permiso cuando quiera. Más en la ', cons2: 'política de privacidad', send: 'Pedir presupuesto', sendB: 'Pedir llamada', errC: 'Rellena el nombre, el correo y el consentimiento.', errS: 'Elige una hora y escribe tu teléfono.', errP: 'Elige al menos un servicio.', errN: 'No se ha podido enviar. Escríbenos a info@abwebsolutions.cloud.', thx: '¡Gracias!', thxA: 'Hemos recibido tu solicitud. Ander te enviará el presupuesto en menos de 24 horas.', thxB: 'Hora que prefieres: ', thxB2: 'Ander te la confirma por correo y luego te llama.', again: 'Empezar de nuevo', disc: 'La revisión da consejos generales de gestión. No sustituye el asesoramiento fiscal, legal ni financiero.', nosave: 'No guardamos nada si no lo envías.', days: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], sending: 'Enviando…' }
}[L];
var S = { paso: 'sec', sec: '', tam: '', resp: {}, qi: 0, abiertos: [], elegidos: [], salida: 'anfrage', slot: '', err: '', t0: Date.now(), enviando: false };
function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function slots() { var out = [], d = new Date(); d.setHours(0, 0, 0, 0); while (out.length < 5) { d.setDate(d.getDate() + 1); if (d.getDay() === 0 || d.getDay() === 6) continue; out.push(new Date(d)); } return out; }
function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function res() { return CHK.evaluar(S.sec, S.tam, S.resp, L); }
function view() {
  if (S.paso === 'sec') return '<div class="bc-bar"><i style="width:6%"></i></div><h2>' + T.sec + '</h2><div class="bc-grid">' + CHK.sectores().map(function (s) { return '<button type="button" class="bc-opt" data-sec="' + s.id + '" aria-pressed="' + (S.sec === s.id) + '"><span class="ic" aria-hidden="true">' + s.ico + '</span>' + e(s[L]) + '</button>'; }).join('') + '</div>';
  if (S.paso === 'tam') return '<div class="bc-bar"><i style="width:12%"></i></div><h2>' + T.tam + '</h2><div class="bc-grid two">' + CHK.TAM.map(function (x) { return '<button type="button" class="bc-opt" data-tam="' + x.id + '" aria-pressed="' + (S.tam === x.id) + '">' + e(x[L]) + '</button>'; }).join('') + '</div><button class="bc-back" type="button" data-go="sec">' + T.back + '</button>';
  if (S.paso === 'q') { var Q = CHK.preguntas(S.sec), id = Q[S.qi], q = CHK.PREG[id], pct = 12 + Math.round(78 * S.qi / Q.length);
    return '<div class="bc-bar"><i style="width:' + pct + '%"></i></div><p class="bc-step">' + T.q + ' ' + (S.qi + 1) + ' ' + T.of + ' ' + Q.length + ' · ' + e(CHK.AREAS[q.area][L]) + '</p><h2>' + e(q[L]) + '</h2><div class="bc-list">' + q.o.map(function (o, i) { return '<button type="button" class="bc-opt" data-ans="' + i + '" aria-pressed="' + (S.resp[id] === i) + '">' + e(o[L]) + '</button>'; }).join('') + '</div><button class="bc-back" type="button" data-prev="1">' + T.back + '</button>'; }
  if (S.paso === 'res') { var r = res();
    var sc = Object.keys(CHK.AREAS).filter(function (a) { return r.punt[a] !== undefined; }).map(function (a) { return '<div class="bc-sc"><span>' + e(CHK.AREAS[a][L]) + (a === r.debil ? '<br><span class="bc-weak">' + T.weak + '</span>' : '') + '</span><span class="bc-t" role="img" aria-label="' + r.punt[a] + ' / 100"><i class="' + (r.punt[a] < 40 ? 'lo' : '') + '" style="width:' + Math.max(4, r.punt[a]) + '%"></i></span><b>' + r.punt[a] + '</b></div>'; }).join('');
    var pr = r.top.map(function (p, i) { var P = CHK.PROD[p.id], u = NOM[p.id].url; return '<article class="bc-prod' + (i === 0 ? ' top' : '') + '"><span class="n">' + (i === 0 ? '★ ' + T.top : (i + 1)) + '</span><h3>' + e(P[L]) + '</h3><span style="color:var(--mut);font-size:15px">' + e(P.txt[L]) + '</span><span class="pz">' + e(P.precio ? P.precio[L] : T.ask) + '</span>' + (u ? '<a class="more" href="' + (u.charAt(0) === '#' ? u : BASE + u) + '">' + T.more + '</a>' : '') + '<details data-open="' + p.id + '"' + (S.abiertos.indexOf(p.id) >= 0 ? ' open' : '') + '><summary>' + T.why + '</summary><ul>' + p.motivos.map(function (m) { return '<li>' + e(m) + '</li>'; }).join('') + '</ul></details><label><input type="checkbox" data-want="' + p.id + '"' + (S.elegidos.indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + T.want + '</label></article>'; }).join('');
    var sl = S.salida === 'beratung' ? '<div class="bc-f"><label>' + T.slot + ' *</label><div class="bc-slots">' + slots().map(function (d) { return '<div><div class="d">' + T.days[d.getDay()] + ' ' + d.getDate() + '.' + (d.getMonth() + 1) + '.</div>' + ['10:00', '14:00', '17:00'].map(function (h) { var v = iso(d) + ' ' + h; return '<button type="button" class="bc-slot" data-slot="' + v + '" aria-pressed="' + (S.slot === v) + '">' + h + '</button>'; }).join('') + '</div>'; }).join('') + '</div></div>' : '';
    return '<span class="eyebrow">' + T.res + '</span><h2>' + e((CHK.SECTORES.filter(function (s) { return s.id === S.sec; })[0] || {})[L]) + '</h2><p class="lead" style="margin:4px 0 0">' + T.resL + '</p><div class="bc-scores">' + sc + '</div><h2>' + T.recs + '</h2>' + (r.top.length ? '<div class="bc-prods">' + pr + '</div>' : '<p>' + T.none + '</p>') +
      '<h2 style="margin-top:30px">' + T.next + '</h2><div class="bc-tabs" role="group"><button type="button" data-sal="anfrage" aria-pressed="' + (S.salida === 'anfrage') + '">' + T.tA + '</button><button type="button" data-sal="beratung" aria-pressed="' + (S.salida === 'beratung') + '">' + T.tB + '</button></div><p style="color:var(--mut);margin:8px 0 0">' + (S.salida === 'anfrage' ? T.aL : T.bL) + '</p>' + sl +
      '<div class="bc-form"><div class="bc-f"><label for="bcN">' + T.nm + ' *</label><input id="bcN" autocomplete="name"></div><div class="bc-f"><label for="bcF">' + T.fi + '</label><input id="bcF" autocomplete="organization"></div><div class="bc-f"><label for="bcE">' + T.em + ' *</label><input id="bcE" type="email" autocomplete="email"></div><div class="bc-f"><label for="bcT">' + T.tel + (S.salida === 'beratung' ? ' *' : '') + '</label><input id="bcT" type="tel" autocomplete="tel"></div><div class="bc-f"><label for="bcC">' + T.ci + '</label><input id="bcC" autocomplete="address-level2"></div><div class="bc-f"><label for="bcX">' + T.no + '</label><input id="bcX"></div>' +
      '<div class="bc-hp" aria-hidden="true"><label>Website<input id="bcW" tabindex="-1" autocomplete="off"></label></div><label class="bc-ok"><input type="checkbox" id="bcOk"><span>' + T.cons1 + '<a href="' + BASE + 'datenschutz.html">' + T.cons2 + '</a>.</span></label></div>' +
      (S.err ? '<p class="bc-err" role="alert">' + e(S.err) + '</p>' : '') + '<div class="bc-ctas" style="align-items:center"><button class="btn pri glow" type="button" data-send="1"' + (S.enviando ? ' disabled' : '') + '>' + (S.enviando ? T.sending : (S.salida === 'anfrage' ? T.send : T.sendB) + ' <span class="ar" aria-hidden="true">→</span>') + '</button><span style="color:var(--mut);font-size:14px">' + T.nosave + '</span></div><p class="bc-disc">' + T.disc + '</p>'; }
  if (S.paso === 'ok') return '<div class="bc-done"><div class="ok" aria-hidden="true">✓</div><h2>' + T.thx + '</h2><p class="lead">' + (S.salida === 'anfrage' ? T.thxA : T.thxB + e(S.slot) + '. ' + T.thxB2) + '</p><button class="btn sec" type="button" data-new="1">' + T.again + '</button></div>';
  return '';
}
function draw(keep, foco) { var ids = ['bcN', 'bcF', 'bcE', 'bcT', 'bcC', 'bcX'], vals = {}, ok = document.getElementById('bcOk'), okv = ok && ok.checked;
  if (keep) ids.forEach(function (id) { var el = document.getElementById(id); if (el) vals[id] = el.value; });
  root.innerHTML = view(); ids.forEach(function (id) { var el = document.getElementById(id); if (el && vals[id] != null) el.value = vals[id]; }); if (okv && document.getElementById('bcOk')) document.getElementById('bcOk').checked = true;
  if (foco) { var h = root.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } var top = root.getBoundingClientRect().top + window.pageYOffset - 90; if (Math.abs(window.pageYOffset - top) > 200) window.scrollTo({ top: top, behavior: 'smooth' }); } }
function v(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
function enviar() {
  if (v('bcW')) { S.paso = 'ok'; return draw(false, true); }
  if (!v('bcN') || !/^\S+@\S+\.\S+$/.test(v('bcE')) || !document.getElementById('bcOk').checked) { S.err = T.errC; return draw(true); }
  if (S.salida === 'beratung' && (!S.slot || !v('bcT'))) { S.err = T.errS; return draw(true); }
  var r = res(); if (S.salida === 'anfrage' && r.top.length && !S.elegidos.length) { S.err = T.errP; return draw(true); }
  var datos = { lang: L, sector: S.sec, tam: S.tam, resp: S.resp, punt: r.punt, debil: r.debil, top: r.top.map(function (p) { return p.id; }), abiertos: S.abiertos, elegidos: S.elegidos, salida: S.salida, slot: S.slot, nombre: v('bcN'), firma: v('bcF'), email: v('bcE'), tel: v('bcT'), ciudad: v('bcC'), nota: v('bcX'), consentimiento: new Date().toISOString(), segundos: Math.round((Date.now() - S.t0) / 1000), pagina: location.pathname };
  S.err = ''; S.enviando = true; draw(true);
  var fin = function (ok) { S.enviando = false; if (ok) { S.paso = 'ok'; draw(false, true); } else { S.err = T.errN; draw(true); } };
  if (!EP) { setTimeout(function () { fin(true); }, 500); return; } // aún sin flujo: se simula
  fetch(EP, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) }).then(function (x) { fin(x.ok); }).catch(function () { fin(false); });
}
root.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; var d = b.dataset;
  if (d.go) { S.paso = d.go; draw(false, true); }
  else if (d.sec) { S.sec = d.sec; S.resp = {}; S.qi = 0; S.paso = 'tam'; draw(false, true); }
  else if (d.tam) { S.tam = d.tam; S.qi = 0; S.paso = 'q'; draw(false, true); }
  else if (d.ans !== undefined) { var Q = CHK.preguntas(S.sec); S.resp[Q[S.qi]] = +d.ans; if (S.qi < Q.length - 1) S.qi++; else { S.paso = 'res'; S.elegidos = res().top.slice(0, 1).map(function (p) { return p.id; }); } draw(false, true); }
  else if (d.prev) { if (S.qi > 0) S.qi--; else S.paso = 'tam'; draw(false, true); }
  else if (d.sal) { S.salida = d.sal; S.err = ''; draw(true); }
  else if (d.slot) { S.slot = d.slot; S.err = ''; draw(true); }
  else if (d.send) enviar();
  else if (d['new']) { S = { paso: 'sec', sec: '', tam: '', resp: {}, qi: 0, abiertos: [], elegidos: [], salida: 'anfrage', slot: '', err: '', t0: Date.now(), enviando: false }; draw(false, true); }
});
root.addEventListener('change', function (ev) { var w = ev.target.getAttribute('data-want'); if (!w) return; if (ev.target.checked) { if (S.elegidos.indexOf(w) < 0) S.elegidos.push(w); } else S.elegidos = S.elegidos.filter(function (x) { return x !== w; }); });
root.addEventListener('toggle', function (ev) { var o = ev.target.getAttribute && ev.target.getAttribute('data-open'); if (o && ev.target.open && S.abiertos.indexOf(o) < 0) S.abiertos.push(o); }, true);
draw();
})();

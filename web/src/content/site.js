// ============================================================
// abWeb Gastro · ALLE Inhalte der Website an einem Ort.
// Texte, Preise, Kontaktdaten, Module, FAQ: hier ändern,
// die Seiten passen sich automatisch an. Keine Änderung im Code nötig.
// ============================================================

export const company = {
  brand: 'abWeb solutions',
  product: 'abWeb Gastro',
  owner: 'Ander Bautista Martinez',
  street: 'Neuwiesenstraße 59',
  zip: '74078',
  city: 'Heilbronn',
  region: 'Baden-Württemberg',
  email: 'info@abwebsolutions.cloud',
  phone: '+49 178 4784965',
  phoneHref: '+491784784965',
  whatsapp: 'https://wa.me/491784784965',
  // Domains kommen aus dominios.json (Wurzel des Repos), eingesetzt beim Bauen
  mainSite: __DOMAINS__.agentur + '/',
  impressum: __DOMAINS__.agentur + '/impressum.html',
  datenschutz: __DOMAINS__.agentur + '/datenschutz.html',
  // Login für Restaurants: Team-App (Service, Küche, Verwaltung) auf der App-Domain
  portalLogin: __DOMAINS__.app + '/app',
  taxNote: 'Kleinunternehmer gemäß § 19 UStG: keine Umsatzsteuer.',
}

// Formular: Ziel-Adresse für Pilot-Anfragen.
// Erwartet einen POST mit JSON (z. B. n8n-Webhook oder Supabase-Funktion).
// Leer lassen = Formular zeigt Telefon und E-Mail als Alternative.
export const form = {
  endpoint: import.meta.env.VITE_FORM_ENDPOINT || '',
}

export const site = {
  url: __DOMAINS__.web,
  nav: [
    { to: '/', label: 'Start' },
    { to: '/funktionen', label: 'Funktionen' },
    { to: '/preise', label: 'Preise' },
    { to: '/demo', label: 'Live-Demo' },
    { to: '/portal', label: 'Chef-Portal (Vorschau)' },
  ],
  cta: { to: '/kontakt', label: 'Pilotmonat anfragen' },
}

// SEO pro Seite: Titel und Beschreibung (Stadt + Leistung)
export const seo = {
  '/': {
    title: 'Digitale QR-Speisekarte und Bestellung vom Tisch in Heilbronn | abWeb Gastro',
    description: 'QR-Speisekarte in 6 Sprachen mit Fotos und Allergenen. Mit Pro bestellen Gäste vom Tisch, schreiben dem Service und fordern die Rechnung an. Für Restaurants in Heilbronn.',
  },
  '/funktionen': {
    title: 'Funktionen: QR-Speisekarte, Bestellung vom Tisch, Kellner-App | abWeb Gastro Heilbronn',
    description: 'Was abWeb Gastro heute kann: QR-Speisekarte in 6 Sprachen, Bestellung vom Tisch, Chat mit Übersetzung, Rechnung anfordern, Kellner- und Küchen-App. Und was demnächst kommt.',
  },
  '/preise': {
    title: 'Preise für QR-Speisekarte und Bestellung vom Tisch | abWeb Gastro Heilbronn',
    description: 'Basic 50 € und Pro 120 € im Monat, im ersten Jahr 30 % günstiger. Pilotmonat für 150 €, Geld zurück, wenn es dir nicht gefällt.',
  },
  '/kontakt': {
    title: 'Pilotmonat anfragen | abWeb Gastro Heilbronn',
    description: 'Teste abWeb Gastro einen Monat in deinem Restaurant in Heilbronn. Schreib uns oder ruf an, wir melden uns innerhalb von 24 Stunden.',
  },
  '/demo': {
    title: 'Live-Demo: Bestellen per QR, Kellner-App und Küche | abWeb Gastro',
    description: 'Probiere abWeb Gastro selbst aus: Gast bestellt per QR, die Kellnerin nimmt an, die Küche bereitet zu. Interaktive Demo mit dem Beispielrestaurant Casa Lucía.',
  },
  '/portal': {
    title: 'Chef-Portal: Vorschau mit Beispieldaten | abWeb Gastro',
    description: 'Vorschau mit Beispieldaten: So soll das Chef-Portal aussehen. Es ist noch in Entwicklung und nicht in Basic oder Pro enthalten.',
  },
}

export const hero = {
  eyebrow: 'Für Restaurants in Heilbronn und Umgebung',
  title: 'Deine Speisekarte.',
  highlight: 'In der Sprache deiner Gäste.',
  lead: 'Gäste scannen den QR-Code am Tisch und sehen deine Karte in 6 Sprachen, mit Fotos und Allergenen. Mit Pro bestellen sie direkt vom Tisch, und Service und Küche sehen jede Bestellung sofort. Deine Kasse bleibt, wie sie ist.',
  primary: { to: '/kontakt', label: 'Pilotmonat anfragen' },
  secondary: { to: '/demo', label: 'Live-Demo ausprobieren' },
  trust: ['DSGVO-konform', 'Server in Frankfurt', 'Monatlich kündbar', 'Deine Kasse bleibt'],
  image: { src: 'img/paella.webp', alt: 'Paella mit Meeresfrüchten in einer hellblauen Schale, wie sie auf der digitalen Speisekarte erscheint' },
  cards: [
    { title: 'Tisch 7 · neue Bestellung', text: '2× Paella, 1× Rioja', value: '48,50 €' },
    { title: 'Tisch 3 · Nachricht', text: '¿Hay opciones sin gluten?', value: 'übersetzt: Gibt es glutenfreie Gerichte?' },
  ],
}

export const problems = {
  eyebrow: 'Kommt dir das bekannt vor?',
  title: 'Volle Abende,',
  highlight: 'zu wenig Hände.',
  items: [
    { icon: 'calendar', title: 'Die Karte ist nie aktuell', text: 'Ein Gericht ist aus, ein Preis hat sich geändert: Bis die Papierkarte neu gedruckt ist, vergehen Wochen.' },
    { icon: 'globe', title: 'Gäste verstehen die Karte nicht', text: 'Touristen und Geschäftsleute fragen nach jedem Gericht. Das kostet Zeit am Tisch.' },
    { icon: 'clock', title: 'Gäste warten auf den Kellner', text: 'Bestellen, nachbestellen, zahlen: jedes Mal muss erst jemand kommen.' },
  ],
}

// Module: jedes funktioniert allein. Alle laufen im selben System und Portal.
export const modules = [
  { id: 'karte', icon: 'qr', tag: 'Basic', title: 'QR-Speisekarte', text: 'Gäste scannen den Code am Tisch, wählen ihre Sprache und sehen jedes Gericht mit Foto und Allergenen.', points: ['6 Sprachen: DE, EN, ES, IT, FR, TR', 'Allergene nach deutscher Kennzeichnung', 'Fotos zu jedem Gericht'] },
  { id: 'verwaltung', icon: 'grid', tag: 'Basic', title: 'Karte selbst pflegen', text: 'Gerichte, Preise, Fotos und Allergene änderst du selbst, vom Handy oder Computer. Die Änderung ist sofort für alle Gäste sichtbar.', points: ['Gerichte mit einem Klick ausverkauft schalten', 'Farben und Logo deines Restaurants', 'QR-Codes für jeden Tisch zum Ausdrucken'] },
  { id: 'bestellung', icon: 'bag', tag: 'Pro', title: 'Bestellung vom Tisch', text: 'Gäste bestellen und bestellen nach, ohne auf den Kellner zu warten. Wer lieber mit der Papierkarte bestellt, bestellt wie immer beim Service.', points: ['Bestellung landet sofort in Service und Küche', 'Rechnung per Knopf anfordern, am Tisch oder an der Kasse zahlen', 'Bezahlt wird an deiner Kasse wie gewohnt'] },
  { id: 'chat', icon: 'globe', tag: 'Pro', title: 'Chat mit Übersetzung', text: 'Gäste schreiben dem Service in ihrer Sprache. Dein Team liest die Nachricht auf Deutsch und antwortet auf Deutsch.', points: ['Automatische Übersetzung in beide Richtungen', 'Schnelle Knöpfe wie „Noch Wasser, bitte“', 'Nach dem Bezahlen wird der Chat gelöscht'] },
  { id: 'team', icon: 'chef', tag: 'Pro', title: 'Kellner- & Küchen-App', text: 'Auf Tablet oder Handy, auf Deutsch, Englisch oder Spanisch. Der Service sieht seine Tische, die Küche ihre Bons.', points: ['Eigene Anmeldung für jede Person', 'Status: neu, kocht, fertig', 'Funktioniert im Browser, ohne Installation'] },
]

// Demnächst: in Entwicklung, NICHT in Basic oder Pro enthalten und ohne Preis.
export const comingSoon = {
  eyebrow: 'Demnächst',
  title: 'Daran arbeiten wir gerade.',
  highlight: 'Noch nicht in den Paketen.',
  lead: 'Diese Bausteine sind in Entwicklung. Sie sind nicht in Basic oder Pro enthalten und haben noch keinen Preis. Wenn du Interesse hast, sag es uns: Pilotkunden erfahren es zuerst.',
  items: [
    { id: 'reservierung', icon: 'calendar', tag: 'Demnächst', title: 'Tischreservierung 24/7', text: 'Gäste reservieren online zu jeder Uhrzeit. Später soll auch ein Sprachassistent ans Telefon gehen, wenn niemand abnimmt.', points: [] },
    { id: 'kasse', icon: 'receipt', tag: 'Demnächst', title: 'Anbindung an deine Kasse', text: 'Die Rechnung jedes Tisches soll direkt in deine Kasse gehen. Heute siehst du die Rechnung in der Kellner-App und tippst sie in deine Kasse.', points: [] },
    { id: 'portal', icon: 'grid', tag: 'Demnächst', title: 'Chef-Portal mit Umsatz und Personal', text: 'Umsatz nach Stunde, Bestseller und Dienstplan auf einem Bildschirm. Die Vorschau zeigt nur Beispieldaten.', points: [], link: { to: '/portal', label: 'Vorschau mit Beispieldaten ansehen' } },
  ],
}

export const modulesIntro = {
  eyebrow: 'Was abWeb Gastro heute kann',
  title: 'Fang mit der Karte an.',
  highlight: 'Bestellen kommt mit Pro dazu.',
  lead: 'Basic ist die digitale Speisekarte. Pro bringt die Bestellung vom Tisch, den Chat und die App für Service und Küche dazu. Du kannst jederzeit von Basic auf Pro wechseln.',
}

export const pricing = {
  eyebrow: 'Preise',
  title: 'Zwei Pakete.',
  highlight: 'Klare Monatspreise.',
  lead: 'Im ersten Jahr zahlst du 30 % weniger. Monatlich kündbar.',
  firstYearDiscount: 0.3,
  plans: [
    { id: 'basic', name: 'Basic', price: 50, for: 'Die digitale Speisekarte. Bestellt wird weiter beim Service.', features: ['QR-Speisekarte in 6 Sprachen', 'Allergene und Fotos zu jedem Gericht', 'Karte selbst pflegen, QR-Codes für jeden Tisch', '2 Stunden Service im Monat inklusive', 'Jede weitere Stunde 40 €'], cta: 'Basic anfragen' },
    { id: 'pro', name: 'Pro', price: 120, recommended: true, for: 'Gäste bestellen selbst, Service und Küche sehen alles sofort.', features: ['Alles aus Basic', 'Bestellung vom Tisch', 'Chat mit Übersetzung', 'Rechnung anfordern per Knopf', 'Kellner- und Küchen-App'], cta: 'Pro anfragen' },
  ],
  pilot: {
    title: 'Pilotmonat',
    price: 150,
    text: 'Ein Monat mit allem aus Pro, einmalig 150 €. Gefällt es dir nicht, bekommst du die 150 € zurück. Das halten wir vorher in einer schriftlichen Vereinbarung fest.',
    cta: 'Pilotmonat anfragen',
  },
  note: 'Alle Preise pro Restaurant und Monat. Kleinunternehmer gemäß § 19 UStG: Es wird keine Umsatzsteuer berechnet. Reservierung, Kassen-Anbindung und Chef-Portal sind noch nicht enthalten (siehe „Demnächst“).',
}

export const faq = [
  { q: 'Muss ich meine Kasse wechseln?', a: 'Nein. Du behältst deine Kasse mit TSE. abWeb Gastro kassiert nicht und druckt keine Belege. Mit Pro siehst du die Rechnung jedes Tisches in der Kellner-App und tippst sie in deine Kasse. Bezahlung und Beleg laufen dort wie gewohnt. Eine direkte Kassen-Anbindung ist in Entwicklung.' },
  { q: 'Was brauchen meine Gäste?', a: 'Nur ihr Handy mit Kamera. Keine App, keine Anmeldung. Wer lieber mit der Papierkarte bestellt, bestellt wie immer beim Kellner.' },
  { q: 'Was passiert mit den Daten meiner Gäste?', a: 'Gäste stimmen beim Öffnen der Karte zu. Nach dem Bezahlen werden Name und Chat gelöscht. Nur wer freiwillig seine E-Mail-Adresse hinterlässt, bleibt als Stammgast gespeichert. Die Daten liegen auf Servern in Frankfurt.' },
  { q: 'Wie lange dauert die Einrichtung?', a: 'Wir übernehmen Speisekarte, Fotos und QR-Codes für deine Tische. Meist läuft alles innerhalb einer Woche.' },
  { q: 'Was ist der Unterschied zwischen Basic und Pro?', a: 'Mit Basic sehen deine Gäste die Speisekarte auf dem Handy, bestellen aber weiter beim Service. Mit Pro bestellen sie selbst vom Tisch, schreiben dem Service im Chat und fordern die Rechnung an. Dazu kommt die App für Service und Küche.' },
  { q: 'Gibt es auch eine Tischreservierung?', a: 'Noch nicht. Reservierung, Kassen-Anbindung und das Chef-Portal mit Umsatz sind in Entwicklung und nicht in den Paketen enthalten. Pilotkunden erfahren als Erste, wenn es so weit ist.' },
]

export const contact = {
  eyebrow: 'Pilotmonat',
  title: 'Teste abWeb Gastro',
  highlight: 'einen Monat in deinem Restaurant.',
  lead: 'Schreib uns kurz, wer du bist. Ander meldet sich innerhalb von 24 Stunden und kommt gern vorbei, um alles zu zeigen.',
  success: 'Danke, {name}! Deine Anfrage ist angekommen. Ander meldet sich innerhalb von 24 Stunden bei dir.',
  error: 'Das hat leider nicht geklappt. Ruf uns an oder schreib eine E-Mail, dann melden wir uns sofort.',
  noEndpoint: 'Das Formular ist noch nicht verbunden. Ruf uns bitte an oder schreib eine E-Mail.',
}

export const finalCta = {
  title: 'Lass uns 30 Minuten sprechen.',
  text: 'Kostenlos und unverbindlich, gern bei dir im Restaurant.',
}

// Live-Demo (geführte Demo mit Gast, Kellnerin und Küche). Die Datei liegt in public/demo-live/
export const demo = {
  src: 'demo-live/index.html',
  eyebrow: 'Live-Demo',
  title: 'Probier es selbst aus:',
  highlight: 'vom QR-Code bis zur Küche.',
  lead: 'Du bist Gast, Kellnerin und Küche zugleich. Folge den Schritten links und sieh zu, wie eine Bestellung von Handy zu Handy wandert. Mit dem Beispielrestaurant Casa Lucía aus Heilbronn.',
  full: 'Demo im Vollbild öffnen',
  note: 'Alles ist simuliert, es wird nichts gespeichert oder bezahlt. Am Handy wechselst du oben zwischen Gast, Kellnerin und Küche.',
  roles: [
    { icon: 'qr', title: 'Gast', text: 'Scannt den QR-Code, bestellt in seiner Sprache, schreibt der Kellnerin und fordert die Rechnung an.' },
    { icon: 'users', title: 'Kellnerin', text: 'Bekommt jede Bestellung aufs Handy, nimmt auch Bestellungen mit Papierkarte auf und gibt Tische frei.' },
    { icon: 'chef', title: 'Küche', text: 'Sieht jeden Bon sofort auf dem Bildschirm, Getränke separat, und meldet, wenn ein Gericht fertig ist.' },
  ],
}

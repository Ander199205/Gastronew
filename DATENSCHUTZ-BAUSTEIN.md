# Baustein für die Datenschutzerklärung von abwebsolutions.cloud: abWeb Gastro

**Para ander (en español):** este texto se añade a la Datenschutzerklärung que ya tienes en abwebsolutions.cloud (no la sustituye). Los puntos marcados con **[PRÜFEN: …]** los tiene que revisar tu asesor o abogado antes de publicarlo. No es asesoramiento legal. Lo que está entre [corchetes] lo tienes que rellenar tú.

Importante para entenderlo:
- En la **web de venta** y el **formulario**, abWeb es el responsable (Verantwortlicher).
- En la **carta por QR** que usan los clientes del restaurante, el responsable es **el restaurante**; abWeb trata esos datos por encargo (Auftragsverarbeitung, con AVV firmado con cada restaurante). Por eso aquí solo se informa de forma general; cada restaurante necesita su propio texto para sus clientes.
- Para las **cuentas del personal y de los dueños**, abWeb trata los datos para cumplir el contrato con el restaurante.

---

## abWeb Gastro

Unter dem Namen „abWeb Gastro“ bieten wir Restaurants eine digitale Speisekarte per QR-Code, die Bestellung vom Tisch und eine App für Service und Küche an. Dazu gehören die Website **gastro.abwebsolutions.cloud** und die Anwendung **portal.abwebsolutions.cloud**.

### 1. Website gastro.abwebsolutions.cloud

**Hosting.** Die Website liegt bei Hostinger International Ltd., 61 Lordou Vironos Street, 6023 Larnaca, Zypern. Beim Aufruf verarbeitet der Server technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser) in Server-Logfiles. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (sicherer und stabiler Betrieb). **[PRÜFEN: Serverstandort des Hostinger-Pakets (EU?), Speicherdauer der Logfiles und ob ein AV-Vertrag mit Hostinger abgeschlossen ist.]**

**Keine Cookies, kein Tracking.** Die Website setzt keine Cookies, verwendet keine Analyse- oder Werbedienste und lädt keine Inhalte von Dritten. Schriftarten liegen auf unserem eigenen Server.

**Kontaktformular.** Wenn du das Formular „Pilotmonat anfragen“ ausfüllst, verarbeiten wir Name, Restaurant, E-Mail-Adresse, optional Telefonnummer, gewähltes Paket und deine Nachricht. Wir nutzen die Daten, um deine Anfrage zu beantworten und dir eine Eingangsbestätigung per E-Mail zu schicken. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Anbahnung eines Vertrags) und deine Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO, die du jederzeit widerrufen kannst.
Die Formulardaten werden über unser Automatisierungswerkzeug n8n verarbeitet, das wir selbst auf einem Server von Hostinger betreiben, und von dort per E-Mail an info@abwebsolutions.cloud und an dich gesendet. n8n speichert erfolgreiche Vorgänge nicht dauerhaft. Wir löschen deine Anfrage, wenn sie erledigt ist und keine gesetzlichen Aufbewahrungspflichten bestehen; kommt kein Vertrag zustande, spätestens nach [6] Monaten. **[PRÜFEN: Standort des Hostinger-VPS, Löschfrist, ob Einwilligung zusätzlich zu lit. b nötig ist.]**

### 2. Anwendung portal.abwebsolutions.cloud

**Supabase (Datenbank und Anmeldung).** Speisekarten, Tische, Bestellungen, Chat-Nachrichten und die Zugänge des Restaurantteams speichern wir bei Supabase Inc., 970 Toerge St #3, San Francisco, CA 94107, USA. Die Datenbank liegt in der Region **Frankfurt am Main (EU)**. Mit Supabase besteht ein Vertrag zur Auftragsverarbeitung. Ein Zugriff aus den USA (z. B. für Support) ist nicht ausgeschlossen; er ist durch Standardvertragsklauseln der EU-Kommission abgesichert. **[PRÜFEN: aktuelles DPA von Supabase, ob Supabase unter dem EU-US Data Privacy Framework zertifiziert ist.]**

**Zugänge für Restaurantteams.** Für Inhaber und Mitarbeitende des Restaurants speichern wir Name, E-Mail-Adresse, Rolle und ein verschlüsseltes Passwort. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Vertrag mit dem Restaurant) bzw. Art. 6 Abs. 1 lit. f DSGVO für die Mitarbeitenden (sichere, persönliche Anmeldung). Wird ein Zugang gesperrt oder endet der Vertrag, löschen wir die Daten. **[PRÜFEN: Frist nach Vertragsende.]**

**Gäste des Restaurants.** Wenn Gäste die Speisekarte per QR-Code öffnen, bestellen oder dem Service schreiben, ist das jeweilige **Restaurant verantwortlich**. Wir verarbeiten diese Daten nur in seinem Auftrag (Art. 28 DSGVO). Dabei gilt:
- Gäste brauchen kein Konto. Sie stimmen beim Öffnen der Karte den Bedingungen zu.
- Der freiwillig angegebene Vorname und der Chat werden nach dem Bezahlen gelöscht, spätestens nach 12 Stunden. Bestellungen bleiben ohne Namen gespeichert.
- Nur wer freiwillig seine E-Mail-Adresse angibt und sie über einen Link bestätigt (Double-Opt-in), wird beim nächsten Besuch als Stammgast erkannt. Nicht bestätigte Adressen löschen wir nach 48 Stunden. Gäste können sich jederzeit selbst löschen.
- Im Browser der Gäste speichern wir nur, was die Karte zum Funktionieren braucht (Sprache, Vorname, Sitzungsschlüssel des Tisches und, falls bestätigt, den Stammgast-Schlüssel) im lokalen Speicher, keine Cookies. Rechtsgrundlage dafür ist § 25 Abs. 2 Nr. 2 TDDDG (unbedingt erforderlich). **[PRÜFEN: Formulierung zum lokalen Speicher und TDDDG.]**

**E-Mails an Stammgäste (Resend).** Die Bestätigungs-E-Mail für Stammgäste versenden wir über Resend (Plus Five Five, Inc., 2261 Market Street #5039, San Francisco, CA 94114, USA). Dabei werden E-Mail-Adresse, Vorname und Name des Restaurants übermittelt. Grundlage ist ein Vertrag zur Auftragsverarbeitung mit Standardvertragsklauseln. **[PRÜFEN: Firmenname und Adresse von Resend, DPA, Serverregion (EU-Region wählbar?), DPF-Zertifizierung.]**

**Übersetzung des Chats (Anthropic).** Schreibt ein Gast dem Service in einer anderen Sprache, wird nur der Text der Nachricht zur automatischen Übersetzung an Anthropic, PBC, 548 Market St, PMB 90375, San Francisco, CA 94104, USA, übermittelt (über die Programmierschnittstelle, ohne Namen oder Tischnummer). Anthropic verwendet diese Daten laut Vertrag nicht zum Training seiner Modelle. Grundlage ist ein Vertrag zur Auftragsverarbeitung mit Standardvertragsklauseln. Gäste werden gebeten, im Chat keine sensiblen Daten zu schreiben. **[PRÜFEN: Anthropic DPA und Aufbewahrungsfrist der API-Daten, Drittlandübermittlung (Art. 44 ff. DSGVO), Hinweis in der Gästeinformation des Restaurants.]**

**Zugriff von abWeb.** Nach der Übergabe an das Restaurant haben wir in der Anwendung keinen Zugriff mehr auf die Daten des Restaurants. Nur wenn das Restaurant uns für Support freischaltet (höchstens 72 Stunden), sehen wir Speisekarte, Design, Tische und Tipps, nie Bestellungen, Chat, Team oder Gäste. Jeder Zugriff wird protokolliert. **[PRÜFEN: Hinweis, dass der Projektinhaber technisch über die Verwaltungsoberfläche von Supabase Zugriff hat; Regelung im AVV.]**

### 3. Deine Rechte

Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie das Recht, eine erteilte Einwilligung jederzeit zu widerrufen. Du kannst dich bei einer Datenschutzaufsichtsbehörde beschweren, zum Beispiel beim Landesbeauftragten für den Datenschutz und die Informationsfreiheit Baden-Württemberg. Gäste eines Restaurants wenden sich für ihre Rechte bitte zuerst an das Restaurant; wir unterstützen es dabei.

Kontakt: abWeb solutions, Ander Bautista Martinez, [Anschrift wie im Impressum], info@abwebsolutions.cloud

---

**Para ander, además:** cada restaurante necesita un texto corto para sus clientes (lo que sale en «Impressum / Datenschutz» al pie de la carta y su propia Datenschutzerklärung) que nombre a abWeb como encargado y mencione la traducción del chat. Si quieres, preparo ese modelo después de que tu asesor revise este.

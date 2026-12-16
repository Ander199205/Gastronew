// Demo abWeb Gastro: alemán → español / inglés. [alemán, español, inglés]. Texto exacto de cada nodo.
const GI_T = [
['Zum Inhalt springen','Saltar al contenido','Skip to content'],
['Funktionen','Funciones','Features'],['Reservierung 24/7','Reservas 24/7','Bookings 24/7'],['Preise','Precios','Pricing'],['Live-Demo','Demostración en vivo','Live demo'],['Chef-Portal','Panel del jefe','Owner portal'],['Login','Acceso','Log in'],['Pilotmonat anfragen','Pedir el mes piloto','Request a pilot month'],
['Probier es selbst aus:','Pruébalo tú mismo:','Try it yourself:'],['vom QR-Code bis zur Küche.','del código QR a la cocina.','from QR code to kitchen.'],
['Du bist Gast, Kellnerin und Küche zugleich. Folge den Schritten links und sieh zu, wie eine Bestellung von Handy zu Handy wandert. Mit dem Beispielrestaurant Casa Lucía aus Heilbronn.','Eres cliente, camarera y cocina a la vez. Sigue los pasos de la izquierda y mira cómo un pedido pasa de un móvil a otro. Con el restaurante de ejemplo Casa Lucía, de Heilbronn.','You are guest, waitress and kitchen at once. Follow the steps on the left and watch an order travel from phone to phone. With the sample restaurant Casa Lucía in Heilbronn.'],
['Demo im Vollbild öffnen','Abrir la demostración a pantalla completa','Open the demo full screen'],
['Alles ist simuliert, es wird nichts gespeichert oder bezahlt. Am Handy wechselst du oben zwischen Gast, Kellnerin und Küche.','Todo es simulado: no se guarda ni se paga nada. En el móvil cambias arriba entre cliente, camarera y cocina.','Everything is simulated: nothing is saved or paid. On a phone, switch between guest, waitress and kitchen at the top.'],
['Gast','Cliente','Guest'],['Kellnerin','Camarera','Waitress'],['Küche','Cocina','Kitchen'],
['Scannt den QR-Code, bestellt in seiner Sprache, schreibt der Kellnerin und fordert die Rechnung an.','Escanea el código QR, pide en su idioma, escribe a la camarera y pide la cuenta.','Scans the QR code, orders in their language, messages the waitress and asks for the bill.'],
['Bekommt jede Bestellung aufs Handy, nimmt auch Bestellungen mit Papierkarte auf und gibt Tische frei.','Recibe cada pedido en el móvil, también toma pedidos con la carta de papel y libera las mesas.','Gets every order on her phone, also takes orders from the paper menu and frees up tables.'],
['Sieht jeden Bon sofort auf dem Bildschirm, Getränke separat, und meldet, wenn ein Gericht fertig ist.','Ve cada comanda al momento en la pantalla, las bebidas aparte, y avisa cuando un plato está listo.','Sees every ticket on screen right away, drinks separately, and reports when a dish is ready.'],
['Lass uns 30 Minuten sprechen.','Hablemos 30 minutos.','Let’s talk for 30 minutes.'],['Kostenlos und unverbindlich, gern bei dir im Restaurant.','Gratis y sin compromiso, si quieres en tu restaurante.','Free and without obligation, at your restaurant if you like.'],
['Digitale Speisekarte, Bestellung vom Tisch und Reservierung 24/7. Ein Bereich von','Carta digital, pedidos desde la mesa y reservas 24/7. Un área de','Digital menu, ordering from the table and bookings 24/7. A service of'],
[', persönlich betreut aus',', con atención personal desde',', with personal support from'],
['Seiten','Páginas','Pages'],['Start','Inicio','Home'],['Kontakt','Contacto','Contact'],['Rechtliches','Legal','Legal'],['Impressum','Aviso legal','Legal notice'],['Datenschutz','Privacidad','Privacy'],
['Kleinunternehmer gemäß § 19 UStG: keine Umsatzsteuer.','Pequeña empresa según el § 19 de la ley alemana del IVA: sin IVA.','Small business under § 19 of the German VAT Act: no VAT charged.'],
['abWeb Gastro Startseite','Inicio de abWeb Gastro','abWeb Gastro home'],['Hauptmenü','Menú principal','Main menu'],['Login für Kunden','Acceso para clientes','Customer login'],['Menü öffnen','Abrir menú','Open menu'],['Menü schließen','Cerrar menú','Close menu'],
['Interaktive Demo von abWeb Gastro mit Gast, Kellnerin und Küche','Demostración interactiva de abWeb Gastro con cliente, camarera y cocina','Interactive demo of abWeb Gastro with guest, waitress and kitchen'],
['Interaktive Demo · Beispielrestaurant: Casa Lucía, Heilbronn','Demostración interactiva · Restaurante de ejemplo: Casa Lucía, Heilbronn','Interactive demo · Sample restaurant: Casa Lucía, Heilbronn'],
['So wird mit abWeb Gastro bestellt','Así se pide con abWeb Gastro','How ordering works with abWeb Gastro'],
['Wähle, wie der Gast bestellt, und folge den Schritten. Du bist Gast, Kellnerin und Küche zugleich und siehst, wie die Bestellung von einem Handy zum nächsten wandert.','Elige cómo pide el cliente y sigue los pasos. Eres cliente, camarera y cocina a la vez y ves cómo el pedido pasa de un móvil al siguiente.','Choose how the guest orders and follow the steps. You are guest, waitress and kitchen at once and see the order travel from one phone to the next.'],
['Mit dem Handy (QR)','Con el móvil (QR)','By phone (QR)'],['Mit der Papierkarte','Con la carta de papel','With the paper menu'],
['So einfach geht das','Así de fácil','That’s how easy it is'],
['Ob per QR oder mit der Karte: Alles läuft über dasselbe System. Keine Zettel, keine Fehler beim Aufschreiben, und die Küche ist immer auf dem Laufenden. Probier oben auch die andere Art zu bestellen.','Con QR o con la carta: todo pasa por el mismo sistema. Sin papelitos, sin errores al apuntar, y la cocina siempre al día. Prueba arriba también la otra forma de pedir.','By QR or with the menu: everything runs through the same system. No notepads, no mistakes writing things down, and the kitchen is always up to date. Try the other way of ordering above too.'],
['Diesen Schritt für mich machen','Hacer este paso por mí','Do this step for me'],['Neu starten','Empezar de nuevo','Start over'],
['Die Gerichtsfotos stammen von Unsplash. Jedes Restaurant bekommt seine eigene Karte, Fotos, Logo und Farben. Bestellungen und Zahlungen in dieser Demo sind nur simuliert.','Las fotos de los platos son de Unsplash. Cada restaurante tiene su propia carta, fotos, logo y colores. Los pedidos y pagos de esta demostración son simulados.','The dish photos are from Unsplash. Every restaurant gets its own menu, photos, logo and colours. Orders and payments in this demo are only simulated.'],
['Das Handy des Gastes','El móvil del cliente','The guest’s phone'],['Jetzt hier','Ahora aquí','Now here'],['Das Handy der Kellnerin','El móvil de la camarera','The waitress’s phone'],['Der Küchenbildschirm','La pantalla de cocina','The kitchen screen'],
['Wie der Gast bestellt','Cómo pide el cliente','How the guest orders'],['Speisekarte des Gastes, Tisch 7','Carta del cliente, mesa 7','Guest menu, table 7'],['App der Kellnerin','App de la camarera','Waitress app'],['Küchenbildschirm','Pantalla de cocina','Kitchen screen'],
['Mediterrane Küche · Heilbronn','Cocina mediterránea · Heilbronn','Mediterranean cuisine · Heilbronn'],
['Service · Carmen','Sala · Carmen','Service · Carmen'],['Ton aus','Sonido desactivado','Sound off'],['Ton an','Sonido activado','Sound on'],
['frei','libre','free'],['besetzt','ocupada','occupied'],['neue Bestellung','pedido nuevo','new order'],['abholbereit','listo para recoger','ready to collect'],['will zahlen','quiere pagar','wants to pay'],
['Tippen Sie auf einen Tisch, um Bestellungen zu sehen, aufzunehmen oder zu kassieren.','Toca una mesa para ver pedidos, tomar uno o cobrar.','Tap a table to see orders, take one or take payment.'],
['Neu beim Kellner','Nuevo en sala','New with the waiter'],['Keine Bons.','Sin comandas.','No tickets.'],['In Arbeit','En preparación','In progress'],['Abholbereit','Listo para recoger','Ready to collect'],
['⚠ Paella bitte ohne Muscheln','⚠ Paella sin mejillones, por favor','⚠ Paella without mussels, please'],
['Bestellung aufnehmen','Tomar pedido','Take order'],['An Küche senden','Enviar a cocina','Send to kitchen'],['Annehmen · an Küche','Aceptar · a cocina','Accept · to kitchen'],['Fertig · abholen','Listo · recoger','Ready · collect'],['Serviert','Servido','Served'],['Bezahlt · Tisch freigeben','Pagado · liberar mesa','Paid · free table'],
['Bestellungen','Pedidos','Orders'],['Tische','Mesas','Tables'],['Chat','Chat','Chat'],['Rechnung','Cuenta','Bill'],['Karte','Carta','Menu'],
['Vorspeisen','Entrantes','Starters'],['Suppe, Reis & Pasta','Sopa, arroz y pasta','Soup, rice & pasta'],['Fisch & Fleisch','Pescado y carne','Fish & meat'],['Desserts','Postres','Desserts'],['Getränke','Bebidas','Drinks'],
['Hummus mit Pita','Hummus con pan de pita','Hummus with pita'],['Kürbiscremesuppe','Crema de calabaza','Cream of pumpkin soup'],['Fisch vom Grill','Pescado a la parrilla','Grilled fish'],['Lachsfilet vom Grill','Filete de salmón a la parrilla','Grilled salmon fillet'],['Lammkoteletts','Chuletas de cordero','Lamb chops'],['Halbes Brathähnchen','Medio pollo asado','Half roast chicken'],['Käsekuchen','Tarta de queso','Cheesecake'],['Schokoladentorte','Tarta de chocolate','Chocolate cake'],
['Geröstetes Landbrot, Tomaten, frische Kräuter, Olivenöl','Pan de payés tostado, tomate, hierbas frescas, aceite de oliva','Toasted country bread, tomatoes, fresh herbs, olive oil'],
['Kichererbsen, Tahini, Zitrone, Paprika, warmes Fladenbrot','Garbanzos, tahini, limón, pimentón, pan plano caliente','Chickpeas, tahini, lemon, paprika, warm flatbread'],
['Tomaten, Mozzarella, Basilikum, Balsamico','Tomate, mozzarella, albahaca, balsámico','Tomatoes, mozzarella, basil, balsamic'],
['Vier hausgemachte Kroketten mit Serranoschinken, Aioli','Cuatro croquetas caseras de jamón serrano, alioli','Four homemade croquettes with Serrano ham, aioli'],
['Hokkaido-Kürbis, Kürbiskerne, Kürbiskernöl','Calabaza hokkaido, pipas de calabaza, aceite de pipas de calabaza','Hokkaido pumpkin, pumpkin seeds, pumpkin seed oil'],
['Carnaroli-Reis, Parmigiano Reggiano, Butter, Kräuter','Arroz carnaroli, parmigiano reggiano, mantequilla, hierbas','Carnaroli rice, Parmigiano Reggiano, butter, herbs'],
['Basilikum-Pesto mit Pinienkernen und Pecorino','Pesto de albahaca con piñones y pecorino','Basil pesto with pine nuts and pecorino'],
['Bomba-Reis, Garnelen, Miesmuscheln, Venusmuscheln, Safran. Pro Person, ab 2 Personen','Arroz bomba, gambas, mejillones, almejas, azafrán. Por persona, mínimo 2 personas','Bomba rice, prawns, mussels, clams, saffron. Per person, from 2 people'],
['Fang des Tages, Kräuterbutter, Blattsalat','Pesca del día, mantequilla de hierbas, ensalada verde','Catch of the day, herb butter, green salad'],
['Mit Gemüsenudeln und Limette','Con tallarines de verdura y lima','With vegetable noodles and lime'],
['Gegrillter Oktopus, Kartoffeln, Paprika de la Vera','Pulpo a la parrilla, patatas, pimentón de la Vera','Grilled octopus, potatoes, Paprika de la Vera'],
['Vom Grill, mit Pommes frites und Kräutern','A la parrilla, con patatas fritas y hierbas','Grilled, with fries and herbs'],
['Rosmarin, Knoblauch, Ofenkartoffeln','Romero, ajo, patatas al horno','Rosemary, garlic, roast potatoes'],
['Mit Zitrone und Thymian, dazu Salat','Con limón y tomillo, con ensalada','With lemon and thyme, served with salad'],
['Mascarpone, Löffelbiskuits, Espresso','Mascarpone, bizcochos de soletilla, espresso','Mascarpone, ladyfingers, espresso'],
['Mit karamellisierter Zuckerkruste','Con costra de azúcar caramelizado','With a caramelised sugar crust'],
['Cremig gebacken, nach Art des Hauses','Cremosa, receta de la casa','Creamy and baked, house style'],
['Mit marinierten Erdbeeren','Con fresas marinadas','With marinated strawberries'],
['Dunkle Schokolade, Kirschen','Chocolate negro, cerezas','Dark chocolate, cherries'],
['Aperol, Prosecco, Soda, Orange','Aperol, prosecco, soda, naranja','Aperol, prosecco, soda, orange'],
['Mineralwasser mit Kohlensäure','Agua mineral con gas','Sparkling mineral water'],
['Familie Weber','Familia Weber','Weber family'],['‹ Alle Chats','‹ Todos los chats','‹ All chats'],
['Komme sofort!','¡Voy enseguida!','Coming right away!'],['Ist unterwegs.','Ya va de camino.','On its way.'],['Gern, bringe ich.','Claro, ahora lo traigo.','Sure, I’ll bring it.'],['Ja, glutenfrei möglich.','Sí, se puede sin gluten.','Yes, gluten-free is possible.'],
['Senden','Enviar','Send'],['Antwort','Respuesta','Reply'],['Weniger','Menos','Less'],['Mehr','Más','More'],
['Demo mit Beispieldaten. Nichts wird gespeichert.','Demostración con datos de ejemplo. No se guarda nada.','Demo with sample data. Nothing is saved.'],
['Zurück zur Website','Volver a la web','Back to the website'],['Portal','Panel','Portal'],['Übersicht','Resumen','Overview'],['Reservierungen','Reservas','Bookings'],['Anrufe','Llamadas','Calls'],['Kassen-Anbindung','Conexión con la caja','Till connection'],['Speisekarte','Carta','Menu'],['Personal','Personal','Staff'],['Bausteine','Módulos','Modules'],
['Guten Abend, Lucía','Buenas noches, Lucía','Good evening, Lucía'],['Umsatz heute','Ventas de hoy','Sales today'],['+12 % zur Vorwoche','+12 % frente a la semana pasada','+12 % on last week'],['Tische belegt','Mesas ocupadas','Tables occupied'],['1 per Sprachassistent','1 por el asistente de voz','1 via voice assistant'],['Offene Bestellungen','Pedidos abiertos','Open orders'],['1 Kellner-Ruf','1 llamada al camarero','1 waiter call'],['Tischplan','Plano de mesas','Table plan'],['Carmen · Jonas im Dienst','Carmen · Jonas de turno','Carmen · Jonas on shift'],
['Neu','Nuevo','New'],['Weiter','Siguiente','Next'],['Kocht','Cocinando','Cooking'],['Fertig','Listo','Ready'],['Kellner gerufen','Camarero llamado','Waiter called'],['Ruf','Llamada','Call'],['Erledigt','Hecho','Done'],
['Reservierungen heute','Reservas de hoy','Bookings today'],['Pers.','pers.','ppl'],['KI','IA','AI'],['Online','En línea','Online'],['Telefon','Teléfono','Phone'],
['an deine Kasse','a tu caja','to your till'],['Flasche Rioja','Botella de Rioja','Bottle of Rioja'],['Summe inkl. MwSt.','Total con IVA','Total incl. VAT'],['An Kasse senden','Enviar a caja','Send to till'],['Teilen','Compartir','Share'],
['Verbunden mit deiner Kasse · Bezahlung und Beleg laufen dort','Conectado con tu caja · el cobro y el tique se hacen allí','Connected to your till · payment and receipt happen there'],
['Umsatz nach Stunde','Ventas por hora','Sales by hour'],['heute','hoy','today'],['Bestseller heute','Lo más vendido hoy','Best seller today'],['Bestell.','Pedidos','Orders'],['Reserv.','Reservas','Bookings'],
['Paella mit Meeresfrüchten, Bestseller des Tages','Paella de marisco, lo más vendido del día','Seafood paella, best seller of the day'],
['Meine Bausteine','Mis módulos','My modules'],['Jeder Baustein funktioniert allein. Schalte hier frei, was du brauchst (Demo).','Cada módulo funciona por sí solo. Activa aquí lo que necesites (demostración).','Each module works on its own. Switch on what you need here (demo).'],
['QR-Speisekarte','Carta con QR','QR menu'],['Gäste scannen den Code am Tisch, wählen ihre Sprache und sehen jedes Gericht mit Foto und Allergenen.','Los clientes escanean el código en la mesa, eligen su idioma y ven cada plato con foto y alérgenos.','Guests scan the code at the table, choose their language and see every dish with photo and allergens.'],
['Aktiv','Activo','Active'],['Inaktiv','Inactivo','Inactive'],['Freischalten','Activar','Switch on'],['Bestellung vom Tisch','Pedidos desde la mesa','Ordering from the table'],
['Gäste bestellen und bestellen nach, ohne auf den Kellner zu warten. Auch mit Papierkarte geht es wie gewohnt.','Los clientes piden y repiten sin esperar al camarero. Con la carta de papel funciona como siempre.','Guests order and reorder without waiting for the waiter. The paper menu works as usual too.'],
['Kellner- & Küchen-App','App de sala y cocina','Waiter & kitchen app'],['Auf Tablet oder Handy, auf Deutsch. Jeder sieht seine Tische und die Küche ihre Bons.','En tableta o móvil. Cada uno ve sus mesas y la cocina sus comandas.','On tablet or phone. Everyone sees their tables and the kitchen its tickets.'],
['Tischreservierung 24/7','Reservas de mesa 24/7','Table bookings 24/7'],['Gäste buchen online zu jeder Uhrzeit. Geht niemand ans Telefon, nimmt der Sprachassistent die Reservierung an.','Los clientes reservan en línea a cualquier hora. Si nadie coge el teléfono, el asistente de voz toma la reserva.','Guests book online at any time. If nobody answers the phone, the voice assistant takes the booking.'],
['Tische, Bestellungen, Reservierungen, Anrufe, Umsatz und Personal auf einem Bildschirm.','Mesas, pedidos, reservas, llamadas, ventas y personal en una sola pantalla.','Tables, orders, bookings, calls, sales and staff on one screen.'],
['Anbindung an deine Kasse','Conexión con tu caja','Connection to your till'],['Du behältst deine Kasse mit TSE. Das Portal schickt die Rechnung jedes Tisches dorthin. Bezahlt wird wie immer.','Mantienes tu caja con TSE. El panel le envía la cuenta de cada mesa. Se cobra como siempre.','You keep your till with TSE. The portal sends each table’s bill there. Payment works as always.'],
['Online-Buchung auf deiner Website','Reserva en línea en tu web','Online booking on your website'],['Sprachassistent auf Deutsch und Englisch','Asistente de voz en alemán e inglés','Voice assistant in German and English'],['Bestätigung per E-Mail an den Gast','Confirmación por email al cliente','Confirmation email to the guest'],
['Eigene Anmeldung für jede Person','Acceso propio para cada persona','Own login for each person'],['Status: neu, kocht, fertig','Estado: nuevo, cocinando, listo','Status: new, cooking, ready'],['Funktioniert im Browser, ohne Installation','Funciona en el navegador, sin instalar nada','Works in the browser, no installation'],
['Bestellung landet sofort in der Küche','El pedido llega al momento a la cocina','The order reaches the kitchen instantly'],['Kellner rufen per Knopf','Llamar al camarero con un botón','Call the waiter with a button'],['Chat mit dem Kellner, automatisch übersetzt','Chat con el camarero, traducido automáticamente','Chat with the waiter, translated automatically'],
['6 Sprachen: DE, EN, ES, IT, FR, TR','6 idiomas: DE, EN, ES, IT, FR, TR','6 languages: DE, EN, ES, IT, FR, TR'],['Allergene nach deutscher Kennzeichnung','Alérgenos según la normativa alemana','Allergens labelled to German rules'],['Gerichte ausverkauft schalten mit einem Klick','Marcar platos como agotados con un clic','Mark dishes as sold out with one click'],
['Paella mit Meeresfrüchten in einer hellblauen Schale, wie sie auf der digitalen Speisekarte erscheint','Paella de marisco en un plato azul claro, tal como aparece en la carta digital','Seafood paella in a light blue dish, as it appears on the digital menu'],
['Gericht','Plato','Dish'],['Gerichte','Platos','Dishes'],['Menge','Cantidad','Quantity'],['Notiz','Nota','Note'],['Notiz für die Küche','Nota para la cocina','Note for the kitchen'],['Abbrechen','Cancelar','Cancel'],['Schließen','Cerrar','Close'],['Zurück','Atrás','Back'],['Speichern','Guardar','Save'],['Bezahlt','Pagado','Paid'],['Summe','Total','Total'],['Trinkgeld','Propina','Tip'],
['Kellnerin gerufen','Camarera llamada','Waitress called'],['Rechnung angefordert','Cuenta pedida','Bill requested'],['Gast möchte zahlen','El cliente quiere pagar','Guest wants to pay'],['Bestellung angenommen','Pedido aceptado','Order accepted'],['Neue Bestellung','Pedido nuevo','New order'],['Neue Nachricht','Mensaje nuevo','New message'],
['Keine Bestellungen.','Sin pedidos.','No orders.'],['Keine offenen Bestellungen.','Sin pedidos abiertos.','No open orders.'],['Keine Nachrichten.','Sin mensajes.','No messages.'],['Noch keine Bestellung.','Todavía no hay pedido.','No order yet.'],
['Tisch','Mesa','Table'],['Personen','Personas','People'],['Getränke separat','Bebidas aparte','Drinks separately'],['Bar','Barra','Bar'],
['In der Küche','En cocina','In the kitchen'],['‹ Alle Tische','‹ Todas las mesas','‹ All tables'],['Noch keine Bestellung an diesem Tisch.','Todavía no hay pedidos en esta mesa.','No orders at this table yet.'],['Hinweis: Paella bitte ohne Muscheln','Nota: paella sin mejillones, por favor','Note: paella without mussels, please'],
];
const GI_R = [
['Tisch (\\d+) möchte zahlen','La mesa $1 quiere pagar','Table $1 wants to pay'],['Tisch (\\d+) ist frei','La mesa $1 está libre','Table $1 is free'],['Tisch (\\d+) hat die Rechnung angefordert','La mesa $1 ha pedido la cuenta','Table $1 asked for the bill'],
['Tisch (\\d+): „Kennen Sie „(.+)“\\? Lohnt sich das“','Mesa $1: «¿Conoce «$2»? ¿Merece la pena?»','Table $1: “Do you know “$2”? Is it worth it?”'],['Tisch (\\d+): (.+)','Mesa $1: $2','Table $1: $2'],
['(\\d+) Personen · seit (.+)','$1 personas · desde las $2','$1 people · since $2'],['(\\d+) Person · seit (.+)','$1 persona · desde las $2','$1 person · since $2'],['Hinweis: (.+)','Nota: $1','Note: $1'],
['Tisch (\\d+)','Mesa $1','Table $1'],['Tisch (\\d+) · #(\\d+)','Mesa $1 · #$2','Table $1 · #$2'],['Tisch (\\d+) ·','Mesa $1 ·','Table $1 ·'],
['Rechnung · Tisch (\\d+)','Cuenta · mesa $1','Bill · table $1'],['Antwort an Tisch (\\d+)','Respuesta a la mesa $1','Reply to table $1'],
['(\\d+) Pers\\. · (\\d+) min','$1 pers. · $2 min','$1 ppl · $2 min'],['(\\d+) P\\. · Familie (.+)','$1 pers. · familia $2','$1 ppl · $2 family'],['(\\d+) P\\. · (.+)','$1 pers. · $2','$1 ppl · $2'],['(.+) · (\\d+) Pers\\. · (.+)','$1 · $2 pers. · $3','$1 · $2 ppl · $3'],
['frei · (\\d+) Pl\\.','libre · $1 plazas','free · $1 seats'],['(\\d+) wollen zahlen','$1 quieren pagar','$1 want to pay'],['(\\d+) will zahlen','$1 quiere pagar','$1 wants to pay'],
['(\\d+) Uhr: (.+)','$1:00 h: $2','$1:00: $2'],['Umsatz nach Stunde, höchster Wert (.+) um (\\d+) Uhr','Ventas por hora, máximo $1 a las $2:00 h','Sales by hour, highest $1 at $2:00'],
['(\\d+) Min\\.','$1 min','$1 min'],['vor (\\d+) Min\\.','hace $1 min','$1 min ago'],['Live · Fr (.+)','En directo · vie $1','Live · Fri $1'],
['(.+) hinzufügen','Añadir $1','Add $1'],['(.+) entfernen','Quitar $1','Remove $1'],
['Familie Weber hat an Tisch (\\d+) eingecheckt(.*)','La familia Weber se ha sentado en la mesa $1$2','The Weber family checked in at table $1$2'],
['(.+) hat an Tisch (\\d+) eingecheckt(.*)','$1 se ha sentado en la mesa $2$3','$1 checked in at table $2$3'],
['Gast an Tisch (\\d+) hat eingecheckt(.*)','Un cliente se ha sentado en la mesa $1$2','A guest checked in at table $1$2'],
['Bar: (.+)','Barra: $1','Bar: $1'],['Flasche (.+)','Botella de $1','Bottle of $1'],
];

const GI_GUIDE = {
es: { who: { guest: 'Móvil del cliente', waiter: 'Móvil de la camarera', kitchen: 'Pantalla de cocina' },
 mi: { qr: 'El cliente pide con el móvil cuando quiere, escribe a la camarera por chat y ve su cuenta y planes cerca.', carta: 'Para quien prefiere la carta de papel: la camarera toma el pedido en el móvil y la cocina lo recibe al momento.' },
 qr: [
  { t: 'El cliente se sienta en la mesa 7', more: 'Escanea el código QR de la mesa y se abre la carta. No hace falta ninguna app, y arriba elige su idioma: alemán, inglés, español, italiano, francés o turco.', act: 'Si quieres, cambia el idioma con el globo. Luego toca <b>Hacer check-in en la mesa</b>' },
  { t: 'Pide de la carta', more: 'Ve cada plato con foto, precio y alérgenos, elige y lo envía cuando quiere.', act: 'Toca <b>+</b> en algunos platos, luego la barra roja y <b>Enviar pedido</b>' },
  { t: 'La camarera recibe el pedido', more: 'Su móvil avisa. Revisa el pedido y lo manda a cocina con un toque.', act: 'En <b>Pedidos</b>, toca <b>Aceptar · a cocina</b>' },
  { t: 'La cocina lo prepara', more: 'La comanda aparece en la pantalla de cocina, las bebidas aparte. Cuando el plato está listo, se marca.', act: 'Toca <b>Listo · recoger</b>' },
  { t: 'La camarera lo lleva a la mesa', more: 'Recibe el aviso de que está listo. El cliente ve en su móvil cómo va su pedido.', act: 'Toca <b>Servido</b>' },
  { t: 'El cliente quiere pagar', more: 'Ve la cuenta con el IVA desglosado y elige la propina. No hace falta hacer señas.', act: 'Abre <b>Cuenta</b> y toca <b>Pedir la cuenta</b>' },
  { t: 'Mientras espera, ve planes cerca y escribe a la camarera', more: 'Ve bares, conciertos y eventos de la zona, con ofertas de socios del restaurante. Si necesita algo, escribe a Carmen por chat.', act: 'En un plan, toca <b>Preguntar a Carmen</b> o escríbele en <b>Chat</b>' },
  { t: 'La camarera lee el mensaje y cobra', more: 'El mensaje le llega al móvil en <b>Chat</b>. Cobra con su terminal de siempre y la mesa queda libre para los siguientes.', act: 'En <b>Mesas</b>, toca la mesa <b>7</b> y luego <b>Pagado · liberar mesa</b>' }],
 carta: [
  { t: 'El cliente pide con la carta, como siempre', more: 'Algunos clientes prefieren no usar el móvil. La camarera toma el pedido en la mesa con su app y va directo a cocina. Sin papelitos ni viajes a la barra.', act: 'En <b>Mesas</b>, toca la mesa <b>5</b>, luego <b>Tomar pedido</b>, añade platos y toca <b>Enviar a cocina</b>' },
  { t: 'La cocina lo recibe al momento', more: 'La comanda aparece en la pantalla de cocina igual que los pedidos por QR, las bebidas aparte.', act: 'En la comanda de la mesa 5, toca <b>Listo · recoger</b>' },
  { t: 'La camarera sirve', more: 'Recibe el aviso de que el plato está listo para recoger.', act: 'En <b>Pedidos</b>, toca <b>Servido</b>' },
  { t: 'Cobra y libera la mesa', more: 'La cuenta ya incluye todo lo que se pidió. Se cobra con el terminal de siempre.', act: 'En <b>Mesas</b>, toca la mesa <b>5</b> y luego <b>Pagado · liberar mesa</b>' }] },
en: { who: { guest: 'Guest’s phone', waiter: 'Waitress’s phone', kitchen: 'Kitchen screen' },
 mi: { qr: 'The guest orders by phone whenever they like, messages the waitress in the chat and sees the bill and tips nearby.', carta: 'For anyone who prefers the paper menu: the waitress takes the order on her phone and the kitchen gets it instantly.' },
 qr: [
  { t: 'The guest sits down at table 7', more: 'They scan the QR code on the table and the menu opens. No app needed, and at the top they choose their language: German, English, Spanish, Italian, French or Turkish.', act: 'If you like, change the language with the globe. Then tap <b>Check in at the table</b>' },
  { t: 'They order from the menu', more: 'They see every dish with photo, price and allergens, choose and send it whenever they want.', act: 'Tap <b>+</b> on a few dishes, then the red bar and <b>Send order</b>' },
  { t: 'The waitress gets the order', more: 'Her phone alerts her. She checks the order and sends it to the kitchen with one tap.', act: 'Under <b>Orders</b>, tap <b>Accept · to kitchen</b>' },
  { t: 'The kitchen prepares it', more: 'The ticket appears on the kitchen screen, drinks separately. When the dish is ready, it is marked.', act: 'Tap <b>Ready · collect</b>' },
  { t: 'The waitress brings it to the table', more: 'She is notified that it is ready. The guest sees on their phone how far along the order is.', act: 'Tap <b>Served</b>' },
  { t: 'The guest wants to pay', more: 'They see the bill with VAT shown and choose the tip. No need to wave.', act: 'Open <b>Bill</b> and tap <b>Ask for the bill</b>' },
  { t: 'While waiting, they see tips nearby and message the waitress', more: 'They see bars, concerts and events in the area, with offers from the restaurant’s partners. If they need something, they message Carmen in the chat.', act: 'On a tip, tap <b>Ask Carmen</b> or write to her under <b>Chat</b>' },
  { t: 'The waitress reads the message and takes payment', more: 'The message arrives on her phone under <b>Chat</b>. She takes payment with her usual terminal and the table is free for the next guests.', act: 'Under <b>Tables</b>, tap table <b>7</b> and then <b>Paid · free table</b>' }],
 carta: [
  { t: 'The guest orders from the menu as usual', more: 'Some guests prefer not to use a phone. The waitress takes the order at the table in her app and it goes straight to the kitchen. No notepads, no walking to the counter.', act: 'Under <b>Tables</b>, tap table <b>5</b>, then <b>Take order</b>, add dishes and tap <b>Send to kitchen</b>' },
  { t: 'The kitchen gets it instantly', more: 'The ticket appears on the kitchen screen just like QR orders, drinks separately.', act: 'On the ticket for table 5, tap <b>Ready · collect</b>' },
  { t: 'The waitress serves', more: 'She is notified that the dish is ready to collect.', act: 'Under <b>Orders</b>, tap <b>Served</b>' },
  { t: 'She takes payment and frees the table', more: 'The bill already includes everything that was ordered. Payment is taken with the usual terminal.', act: 'Under <b>Tables</b>, tap table <b>5</b> and then <b>Paid · free table</b>' }] } };

function GI_RUN(T, R, L) {
  const k = { es: 1, en: 2 }[L]; if (!k) return;
  const M = {}; T.forEach(r => { M[r[0]] = r[k]; });
  const RX = R.map(r => [new RegExp('^' + r[0] + '$'), r[k]]);
  const tr = s => { const x = s.replace(/\s+/g, ' ').trim(); if (!x) return null; let v = M[x];
    if (v == null) for (const [re, b] of RX) if (re.test(x)) { v = x.replace(re, b); break; }
    if (v == null || v === x) return null; const a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0]; return a + v + z; };
  const AT = ['placeholder', 'aria-label', 'title', 'alt'];
  const at = el => { for (const a of AT) { const x = el.getAttribute && el.getAttribute(a); if (x) { const v = tr(x); if (v != null) el.setAttribute(a, v); } } };
  const walk = n => { if (n.nodeType === 3) { if (n.parentElement && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName)) return; const v = tr(n.nodeValue); if (v != null) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.tagName)) return; at(n); for (const c of n.childNodes) walk(c); };
  const go = () => { try { document.documentElement.lang = L; } catch (e) {} walk(document.body); const t = tr(document.title); if (t) document.title = t;
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else if (m.type === 'attributes') at(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT }); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
}
(function () { let L = null; try { L = new URLSearchParams(location.search).get('lang'); } catch (e) {}
  if (!L) try { L = parent !== window && parent.__GL; } catch (e) {}
  if (L === 'es' || L === 'en') { window.__GL = L; GI_RUN(GI_T, GI_R, L); } })();

function GI_PRE(d) { const L = window.__GL; if (!L) return ''; return '<script>window.__GL=' + JSON.stringify(L) + ';' + (d === 'guest' ? '' : '(' + GI_RUN + ')(' + JSON.stringify(GI_T) + ',' + JSON.stringify(GI_R) + ',' + JSON.stringify(L) + ')') + '<\/script>'; }

"""Prepara la demo guiada para la web: textos de la guía en alemán (du), fuentes locales, sin enlaces a claude.ai.
Uso: python3 scripts/demo-de.py /mnt/project-files/abweb-gastro/abweb-gastro-guiada.html public/demo-live/index.html"""
import re, sys
src, out = sys.argv[1], sys.argv[2]
s = open(src).read()
s = s.replace('<link rel="preconnect" href="https://fonts.googleapis.com">\n', '')
s = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/css2[^"]*">', '<link rel="stylesheet" href="fonts.css">', s)
s = re.sub(r'\\u003clink rel=\\"preconnect\\" href=\\"https://fonts\.googleapis\.com\\">(\\n)?', '', s)
s = re.sub(r'https://fonts\.googleapis\.com/css2[^"\\]*', 'fonts.css', s)
s = s.replace("const BASE='https://claude.ai/artifact/HzCofnvt2mBS49eayovrhr'", "const BASE=''")

# separar la app incrustada (JSON) del marco de la guía: solo se traduce el marco
a = s.index('const APP="'); i = a + len('const APP="')
while True:
    j = s.index('"', i); k = j - 1; n = 0
    while s[k] == '\\': n += 1; k -= 1
    if n % 2 == 0: break
    i = j + 1
head, app, tail = s[:a], s[a:j], s[j:]

DE = [
 ('Demo interactiva · restaurante de ejemplo: Casa Lucía, Heilbronn', 'Interaktive Demo · Beispielrestaurant: Casa Lucía, Heilbronn'),
 ('Así se pide con abWeb Gastro', 'So wird mit abWeb Gastro bestellt'),
 ('Elige cómo pide el cliente y sigue los pasos. Tú haces de cliente, de camarera y de cocina, y ves cómo el pedido pasa de un móvil a otro.', 'Wähle, wie der Gast bestellt, und folge den Schritten. Du bist Gast, Kellnerin und Küche zugleich und siehst, wie die Bestellung von einem Handy zum nächsten wandert.'),
 ('Cómo pide el cliente', 'Wie der Gast bestellt'),
 ('Con el móvil (QR)', 'Mit dem Handy (QR)'),
 ('Con la carta de papel', 'Mit der Papierkarte'),
 ('Así de fácil', 'So einfach geht das'),
 ('Pida por QR o con la carta, todo pasa por el mismo sistema: sin papelitos, sin errores al apuntar y con la cocina al día. Prueba también la otra forma de pedir arriba.', 'Ob per QR oder mit der Karte: Alles läuft über dasselbe System. Keine Zettel, keine Fehler beim Aufschreiben, und die Küche ist immer auf dem Laufenden. Probier oben auch die andere Art zu bestellen.'),
 ('Hacer este paso por mí', 'Diesen Schritt für mich machen'),
 ('Reiniciar', 'Neu starten'),
 ('Las apps salen en alemán porque el restaurante de ejemplo está en Heilbronn. Las fotos de los platos son de Unsplash. Cada restaurante pone su carta, sus fotos, su logo y sus colores. Los pedidos y pagos de esta demo son simulados.', 'Die Gerichtsfotos stammen von Unsplash. Jedes Restaurant bekommt seine eigene Karte, Fotos, Logo und Farben. Bestellungen und Zahlungen in dieser Demo sind nur simuliert.'),
 ('El móvil del cliente', 'Das Handy des Gastes'), ('El móvil de la camarera', 'Das Handy der Kellnerin'), ('La pantalla de cocina', 'Der Küchenbildschirm'),
 ('Ahora aquí', 'Jetzt hier'),
 ('Carta del cliente, mesa 7', 'Speisekarte des Gastes, Tisch 7'), ('App de la camarera', 'App der Kellnerin'), ('Pantalla de cocina', 'Küchenbildschirm'),
 ('>Cliente<', '>Gast<'), ('>Camarera<', '>Kellnerin<'), ('>Cocina<', '>Küche<'),
 # pasos
 ("El cliente se sienta en la mesa 7", "Der Gast setzt sich an Tisch 7"),
 ("Escanea el código QR de la mesa con su móvil y se abre la carta del restaurante. No tiene que descargar ninguna app y elige su idioma arriba: alemán, inglés, español, italiano, francés o turco.", "Er scannt den QR-Code am Tisch und die Speisekarte öffnet sich. Keine App nötig, und oben wählt er seine Sprache: Deutsch, Englisch, Spanisch, Italienisch, Französisch oder Türkisch."),
 ("Si quieres, cambia el idioma con el botón del globo. Luego toca <b>Am Tisch einchecken</b>", "Wenn du magst, wechsle die Sprache über den Globus. Dann tippe auf <b>Am Tisch einchecken</b>"),
 ("Pide desde la carta", "Er bestellt aus der Karte"),
 ("Ve cada plato con foto, precio y alérgenos. Elige y lo envía cuando quiere.", "Er sieht jedes Gericht mit Foto, Preis und Allergenen, wählt aus und schickt ab, wann er will."),
 ("Toca <b>+</b> en un par de platos, luego la barra roja y <b>Bestellung senden</b>", "Tippe bei ein paar Gerichten auf <b>+</b>, dann auf die rote Leiste und <b>Bestellung senden</b>"),
 ("A la camarera le llega el pedido", "Die Kellnerin bekommt die Bestellung"),
 ("Le suena un aviso en el móvil. Lo revisa y lo pasa a cocina con un toque.", "Ihr Handy meldet sich. Sie prüft die Bestellung und schickt sie mit einem Tipp in die Küche."),
 ("En <b>Bestellungen</b>, toca <b>Annehmen · an Küche</b>", "Tippe unter <b>Bestellungen</b> auf <b>Annehmen · an Küche</b>"),
 ("La cocina lo prepara", "Die Küche bereitet zu"),
 ("El ticket sale en la pantalla de cocina, con las bebidas aparte. Cuando el plato está listo, se marca.", "Der Bon erscheint auf dem Küchenbildschirm, Getränke separat. Ist das Gericht fertig, wird es markiert."),
 ("Toca <b>Fertig · abholen</b> en el ticket de la mesa 5", "Tippe beim Bon von Tisch 5 auf <b>Fertig · abholen</b>"),
 ("Toca <b>Fertig · abholen</b>", "Tippe auf <b>Fertig · abholen</b>"),
 ("La camarera lo lleva a la mesa", "Die Kellnerin bringt es an den Tisch"),
 ("Le avisa de que está listo. El cliente ve en su móvil en qué punto va su pedido.", "Sie wird benachrichtigt, dass es fertig ist. Der Gast sieht auf seinem Handy, wie weit seine Bestellung ist."),
 ("Toca <b>Serviert</b>", "Tippe auf <b>Serviert</b>"),
 ("El cliente pide la cuenta", "Der Gast möchte zahlen"),
 ("Ve la cuenta con el IVA desglosado y elige la propina. No tiene que levantar la mano.", "Er sieht die Rechnung mit ausgewiesener MwSt. und wählt das Trinkgeld. Winken ist nicht nötig."),
 ("Abre <b>Rechnung</b> y toca <b>Rechnung anfordern</b>", "Öffne <b>Rechnung</b> und tippe auf <b>Rechnung anfordern</b>"),
 ("Mientras espera, ve planes cerca y habla con la camarera", "Beim Warten sieht er Tipps in der Nähe und schreibt der Kellnerin"),
 ("Le salen bares, conciertos y eventos de la zona, con ofertas de negocios amigos del restaurante. Si necesita algo, se lo escribe a Carmen por el chat.", "Er sieht Bars, Konzerte und Events in der Umgebung, mit Angeboten von Partnern des Restaurants. Braucht er etwas, schreibt er Carmen im Chat."),
 ("Toca <b>Carmen fragen</b> en uno de los planes, o escríbele desde <b>Chat</b>", "Tippe bei einem Tipp auf <b>Carmen fragen</b> oder schreib ihr unter <b>Chat</b>"),
 ("La camarera lee el mensaje y cobra", "Die Kellnerin liest die Nachricht und kassiert"),
 ("El mensaje le llega al móvil, en <b>Chat</b>. Cobra con su terminal de siempre y la mesa queda libre para los siguientes.", "Die Nachricht kommt auf ihrem Handy unter <b>Chat</b> an. Sie kassiert mit ihrem gewohnten Terminal und der Tisch ist frei für die Nächsten."),
 ("En <b>Tische</b>, toca la mesa <b>7</b> y luego <b>Bezahlt · Tisch freigeben</b>", "Tippe unter <b>Tische</b> auf Tisch <b>7</b> und dann auf <b>Bezahlt · Tisch freigeben</b>"),
 ("El cliente pide como siempre, con la carta", "Der Gast bestellt wie immer mit der Karte"),
 ("Hay clientes que prefieren no usar el móvil. La camarera apunta el pedido en su app, en la mesa, y le llega directo a la cocina. Sin papelitos ni carreras a la barra.", "Manche Gäste wollen lieber kein Handy nutzen. Die Kellnerin nimmt die Bestellung am Tisch in ihrer App auf, und sie geht direkt in die Küche. Keine Zettel, kein Laufen zur Theke."),
 ("En <b>Tische</b>, toca la mesa <b>5</b>, luego <b>Bestellung aufnehmen</b>, añade platos y toca <b>An Küche senden</b>", "Tippe unter <b>Tische</b> auf Tisch <b>5</b>, dann auf <b>Bestellung aufnehmen</b>, füge Gerichte hinzu und tippe auf <b>An Küche senden</b>"),
 ("La cocina lo recibe al momento", "Die Küche bekommt sie sofort"),
 ("El ticket sale en la pantalla de cocina igual que los pedidos por QR, con las bebidas aparte.", "Der Bon erscheint auf dem Küchenbildschirm genau wie bei QR-Bestellungen, Getränke separat."),
 ("La camarera lo sirve", "Die Kellnerin serviert"),
 ("Le avisa de que el plato está listo para llevar a la mesa.", "Sie wird benachrichtigt, dass das Gericht abholbereit ist."),
 ("En <b>Bestellungen</b>, toca <b>Serviert</b>", "Tippe unter <b>Bestellungen</b> auf <b>Serviert</b>"),
 ("Cobra y libera la mesa", "Sie kassiert und gibt den Tisch frei"),
 ("La cuenta ya está hecha con todo lo que se apuntó. Cobra con su terminal de siempre.", "Die Rechnung enthält schon alles, was aufgenommen wurde. Kassiert wird mit dem gewohnten Terminal."),
 ("En <b>Tische</b>, toca la mesa <b>5</b> y luego <b>Bezahlt · Tisch freigeben</b>", "Tippe unter <b>Tische</b> auf Tisch <b>5</b> und dann auf <b>Bezahlt · Tisch freigeben</b>"),
 ("El cliente pide desde su móvil cuando quiere, habla con la camarera por chat, ve su cuenta y planes cerca.", "Der Gast bestellt per Handy, wann er will, schreibt der Kellnerin im Chat und sieht seine Rechnung und Tipps in der Nähe."),
 ("Para quien prefiere la carta de papel: la camarera apunta el pedido en su móvil y la cocina lo recibe al momento.", "Für alle, die lieber die Papierkarte nehmen: Die Kellnerin nimmt die Bestellung am Handy auf und die Küche bekommt sie sofort."),
 ("Móvil del cliente", "Handy des Gastes"), ("Móvil de la camarera", "Handy der Kellnerin"), ("'Pantalla de cocina'", "'Küchenbildschirm'"),
]
frame = head + '\x00' + tail
for es, de in DE:
    frame = frame.replace(es, de)
head, tail = frame.split('\x00')
s = head + app + tail
s = '<!doctype html>\n<html lang="de">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta name="robots" content="noindex">\n' + s
assert 'googleapis' not in s and 'https://claude.ai' not in s
left = [m for m in re.findall(r"[^<>'\"]*[áéíóúñ¿¡][^<>'\"]*", re.sub(r'<style>.*?</style>', '', head, flags=re.S) + tail) if 'Lucía' not in m]
if left: print('SIN TRADUCIR:', left)
open(out, 'w').write(s)

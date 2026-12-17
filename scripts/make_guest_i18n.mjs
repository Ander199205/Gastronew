// Genera src/i18n/guest.ts a partir de las frases de la demo guiada (6 idiomas),
// con textos neutros (sin "camarera") y sin datos de ejemplo.
import fs from 'node:fs';
import { EXTRA } from './guest_i18n_extra.mjs';
import { REEL } from './guest_i18n_reel.mjs';
import { FEEDBACK } from './guest_i18n_feedback.mjs';
import { DESIGN } from './guest_i18n_design.mjs';
const src = JSON.parse(fs.readFileSync('src/i18n/guest-demo.json', 'utf8'));
const O = {
  de: { nearRest: 'Ganz in der Nähe von {r}.', checkinTxt: 'Checken Sie an Tisch {n} ein. Dann bestellen Sie direkt vom Handy und schreiben dem Service im Chat.', waiterRole: 'Service · antwortet meist in 1 Minute', allergTail: 'Fragen Sie unser Team nach der gedruckten Allergenkarte.', noWaiter: 'unser Service-Team', badTable: 'Dieser QR-Code ist ungültig. Bitte scannen Sie den Code auf Ihrem Tisch erneut oder fragen Sie unser Team.', noOrdering: 'Bestellungen über das Handy sind hier nicht aktiv. Unser Team nimmt Ihre Bestellung gern am Tisch auf.', error: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es noch einmal.', soldoutErr: 'Ein Gericht ist gerade ausverkauft und wurde entfernt.', st_cancelled: 'wurde storniert', closedB: 'Bezahlt. Danke für Ihren Besuch!', offline: 'Keine Verbindung. Wir versuchen es weiter…', unknownR: 'Restaurant nicht gefunden.', menuOnly: 'Speisekarte' },
  en: { nearRest: 'Close to {r}.', checkinTxt: 'Check in at table {n}. Then order straight from your phone and chat with our team.', waiterRole: 'Our team · usually replies within 1 minute', allergTail: 'Ask our team for the printed allergen list.', noWaiter: 'our team', badTable: 'This QR code is not valid. Please scan the code on your table again or ask our team.', noOrdering: 'Ordering by phone is not active here. Our team will happily take your order at the table.', error: 'Something went wrong. Please try again.', soldoutErr: 'A dish just sold out and was removed.', st_cancelled: 'was cancelled', closedB: 'Paid. Thank you for your visit!', offline: 'No connection. Retrying…', unknownR: 'Restaurant not found.', menuOnly: 'Menu' },
  es: { nearRest: 'Muy cerca de {r}.', checkinTxt: 'Haz el check-in en la mesa {n}. Después pide desde el móvil y habla con nuestro equipo por chat.', waiterRole: 'Te atiende hoy · suele responder en 1 minuto', allergTail: 'Pide a nuestro equipo la lista de alérgenos impresa.', noWaiter: 'nuestro equipo', badTable: 'Este código QR no es válido. Escanea de nuevo el código de tu mesa o pregunta a nuestro equipo.', noOrdering: 'Aquí no se puede pedir desde el móvil. Nuestro equipo toma tu pedido en la mesa.', error: 'Algo ha fallado. Inténtalo de nuevo.', soldoutErr: 'Un plato se acaba de agotar y se ha quitado.', st_cancelled: 'se ha anulado', closedB: 'Pagado. ¡Gracias por tu visita!', offline: 'Sin conexión. Reintentando…', unknownR: 'Restaurante no encontrado.', menuOnly: 'Carta' },
  it: { nearRest: 'Vicinissimo a {r}.', checkinTxt: 'Fai il check-in al tavolo {n}. Poi ordina dal telefono e scrivi al nostro staff in chat.', waiterRole: 'Ti serve oggi · di solito risponde entro 1 minuto', allergTail: 'Chiedi al nostro staff la lista allergeni stampata.', noWaiter: 'il nostro staff', badTable: 'Questo codice QR non è valido. Scansiona di nuovo il codice sul tavolo o chiedi al nostro staff.', noOrdering: 'Qui non si ordina dal telefono. Il nostro staff prende volentieri l’ordine al tavolo.', error: 'Qualcosa è andato storto. Riprova.', soldoutErr: 'Un piatto è appena finito ed è stato tolto.', st_cancelled: 'è stato annullato', closedB: 'Pagato. Grazie della visita!', offline: 'Nessuna connessione. Riprovo…', unknownR: 'Ristorante non trovato.', menuOnly: 'Menù' },
  fr: { nearRest: 'Tout près de {r}.', checkinTxt: 'Enregistrez-vous à la table {n}. Commandez ensuite depuis votre téléphone et écrivez à notre équipe par chat.', waiterRole: 'Votre service · répond en général en 1 minute', allergTail: 'Demandez la liste imprimée des allergènes à notre équipe.', noWaiter: 'notre équipe', badTable: 'Ce code QR n’est pas valide. Scannez à nouveau le code de votre table ou demandez à notre équipe.', noOrdering: 'La commande par téléphone n’est pas active ici. Notre équipe prend votre commande à table.', error: 'Une erreur est survenue. Veuillez réessayer.', soldoutErr: 'Un plat vient d’être épuisé et a été retiré.', st_cancelled: 'a été annulée', closedB: 'Payé. Merci de votre visite !', offline: 'Pas de connexion. Nouvel essai…', unknownR: 'Restaurant introuvable.', menuOnly: 'Carte' },
  tr: { nearRest: '{r} yakınında.', checkinTxt: 'Masa {n} için giriş yapın. Sonra doğrudan telefonunuzdan sipariş verin ve ekibimizle sohbet edin.', waiterRole: 'Servis · genellikle 1 dakikada yanıt verir', allergTail: 'Basılı alerjen listesini ekibimizden isteyin.', noWaiter: 'ekibimiz', badTable: 'Bu QR kodu geçersiz. Lütfen masanızdaki kodu tekrar okutun veya ekibimize sorun.', noOrdering: 'Burada telefonla sipariş verilemiyor. Ekibimiz siparişinizi masada memnuniyetle alır.', error: 'Bir şeyler ters gitti. Lütfen tekrar deneyin.', soldoutErr: 'Bir yemek az önce tükendi ve çıkarıldı.', st_cancelled: 'iptal edildi', closedB: 'Ödendi. Ziyaretiniz için teşekkürler!', offline: 'Bağlantı yok. Tekrar deneniyor…', unknownR: 'Restoran bulunamadı.', menuOnly: 'Menü' },
};
const DROP = ['ev', 'cats', 'guest', 'sys_checkin', 'sys_bill', 'w_welcome', 'f_bars', 'f_kultur', 'f_morgen', 'paperT', 'paperB', 'review', 'q_evask'];
const out = {};
for (const [l, d] of Object.entries(src)) {
  const o = { ...d };
  for (const k of DROP) delete o[k];
  const ov = O[l];
  o.nearRest = ov.nearRest; o.checkinTxt = ov.checkinTxt; o.waiterRole = ov.waiterRole;
  o.allerg = d.allerg.split('. ').slice(0, -1).join('. ') + '. ' + ov.allergTail;
  o.privacy = d.privacy.replace(/\{r\},? Musterstra.*$/, '{imp}.');
  o.evFoot = d.evFoot.split(' · ')[0];
  o.paperB = d.paperB;
  o.subtotal = { de: 'Zwischensumme', en: 'Subtotal', es: 'Subtotal', it: 'Subtotale', fr: 'Sous-total', tr: 'Ara toplam' }[l];
  if (l === 'en') o.comingB = '{w} is coming with the card terminal.';
  o.paperT = d.paperT.replace('{w}', '{w}');
  for (const k of ['noWaiter', 'badTable', 'noOrdering', 'error', 'soldoutErr', 'st_cancelled', 'closedB', 'offline', 'unknownR', 'menuOnly']) o[k] = ov[k];
  Object.assign(o, EXTRA[l], REEL[l], FEEDBACK[l], DESIGN[l]);
  out[l] = o;
}
const ts = `// Generado con scripts/make_guest_i18n.mjs: no editar a mano.\n// Textos de la carta del cliente en 6 idiomas. El personal siempre ve alemán.\nexport const GUEST_LANGS = ${JSON.stringify([['de','Deutsch'],['en','English'],['es','Español'],['it','Italiano'],['fr','Français'],['tr','Türkçe']])} as const;\nexport type Lang = (typeof GUEST_LANGS)[number][0];\nexport const GUEST_I18N: Record<Lang, Record<string, string>> = ${JSON.stringify(out, null, 1)};\n`;
fs.writeFileSync('src/i18n/guest.ts', ts);
console.log(Object.keys(out.de).length, 'keys');

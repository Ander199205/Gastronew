# Portal abweb · 50 Mail & Dokument (Marke)

Flujo nuevo para que cada empresa envíe sus emails con su propia marca. El portal **no envía nada**: llama a
`00 Entrada` con la acción `marca.enviar` y este flujo monta el email, lo envía y lo apunta.

## Instalar (lo hace ander, el conector de n8n solo lee)
1. n8n › Workflows › Import from file › `portal-50-mail-marke.json`.
2. Nodo «Enviar (SMTP de abWeb)»: elegir la credencial SMTP que ya usan los otros flujos del portal.
3. Nodo «Apuntar en Historial»: elegir la hoja «Portal abweb» y la pestaña «Historial».
4. En `00 Entrada`, tabla ACCIONES, añadir:
   `'marca.enviar': { flujo: '<id de este flujo>', rango: 'jefe' }`
   y comprobar en «Validar sesión» que `datos.empresa_id` es la empresa de la sesión (nunca otra; el Super Admin no envía por sus clientes).
5. Activar.

## Qué recibe (desde el portal, `marca.js › enviar`)
```
{ empresa_id, plantilla: 'angebot'|'angenommen'|'rechnung'|'erinnerung'|'termin'|'willkommen',
  para: 'kunde@…', datos: { vorname, nummer, betrag, faellig, datum, uhrzeit, link },
  marca: { firma, logo, logo_url, col, acc, font, gruss, sig, f: { razon, addr, tel, mail, web, … }, mail: { betreff, anrede, text, button }, doc } }
```

## Qué falta para que sea del todo real
- **Logo en el email:** muchos programas de correo bloquean imágenes `data:`. Al guardar la marca, el portal debe subir el logo a la carpeta de Drive del cliente y guardar el enlace público en `logo_url`. Mientras no exista, el email sale con el nombre de la empresa en el color de la marca.
- **PDF del presupuesto o la factura:** n8n no convierte HTML en PDF por sí solo. Opciones: Gotenberg (un contenedor Docker en el mismo servidor de Hostinger) o crear un Google Doc desde el HTML y exportarlo a PDF con el nodo de Drive. Recomendado: Gotenberg.
- **Remitente:** sale desde `mail@portal.abwebsolutions.cloud` con el nombre de la empresa y «Responder a» su email. Para usar el dominio propio de cada cliente hacen falta sus registros SPF, DKIM y DMARC.
- **Facturas con Lexware:** la factura legal la emite Lexware con su propio diseño; este flujo envía el email que la acompaña.
- **Presupuestos (flujo 01 Angebot):** el portal ya manda `datos.marca` en `angebote.crear` y `angebote.enviar`. En el nodo que monta el HTML del presupuesto hay que leer `marca.col`, `marca.logo_url`, `marca.f` y `marca.doc.txt.angebot` en lugar de los valores fijos.

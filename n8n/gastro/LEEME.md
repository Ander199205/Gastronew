# Formulario de la web → n8n

El formulario de `gastro.abwebsolutions.cloud/kontakt` envía las solicitudes a:

```
https://n8n.srv1235017.hstgr.cloud/webhook/gastro-anfrage
```

(está en `web/.env.example` como `VITE_FORM_ENDPOINT`; la web lo lleva dentro al construirla).

## Qué envía la web

Un `POST` con `Content-Type: application/json`:

```json
{
  "name": "Lucía García",
  "restaurant": "Casa Lucía",
  "email": "lucia@example.de",
  "phone": "+49 7131 000000",
  "paket": "pilot",
  "message": "60 Plätze, viele Gäste aus dem Ausland",
  "consent": "on",
  "website": "",
  "quelle": "gastro.abwebsolutions.cloud",
  "zeit": "2026-12-03T14:00:00.000Z"
}
```

| Campo | Obligatorio | Qué es |
|---|---|---|
| `name` | sí | Nombre de la persona |
| `restaurant` | sí | Nombre del restaurante |
| `email` | sí | E-mail (la web ya comprueba el formato) |
| `phone` | no | Teléfono |
| `paket` | no | `pilot`, `basic`, `pro` o `demnaechst` |
| `message` | no | Texto libre |
| `consent` | sí | `"on"` si marcó la casilla de Datenschutz |
| `website` | — | Trampa para robots: una persona lo deja vacío. Si viene lleno, no se envía nada |
| `quelle` | — | Dominio de la web (sale de `dominios.json`) |
| `zeit` | — | Fecha y hora del envío (ISO) |

La web espera una respuesta 2xx. Si no llega, muestra al cliente el teléfono y el e-mail.

## Workflow `gastro-anfrage.json`

Webhook → «Prüfen und vorbereiten» (comprueba campos y trampa, limpia el HTML) → «Gültig?» →
e-mail a info@abwebsolutions.cloud (con «Responder a» = cliente) → confirmación al cliente en alemán («du») → respuesta `{"ok": true}`.
Si algo falla la comprobación, responde 400 y no envía ningún e-mail.

Para usarlo:
1. En n8n: *Workflows → Import from File* → `n8n/gastro/gastro-anfrage.json`.
2. En los dos nodos de e-mail, cambia la credencial «SMTP … (BITTE AUSWÄHLEN)» por tu cuenta SMTP de info@abwebsolutions.cloud (Hostinger: `smtp.hostinger.com`, puerto 465, SSL).
3. En el nodo «Webhook Formular», *Allowed Origins* ya está en `https://gastro.abwebsolutions.cloud`. Si cambias el dominio en `dominios.json`, cámbialo aquí también.
4. Activa el workflow (interruptor *Active*). La URL de producción es la de arriba.
5. Prueba: rellena el formulario en la web y mira que llegan los dos e-mails.

n8n solo guarda las ejecuciones con error (`saveDataSuccessExecution: none`), para no acumular datos de clientes.

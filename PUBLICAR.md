# Publicar abWeb Gastro en Hostinger

Guía paso a paso. Hazla en este orden. Tarda más o menos una hora la primera vez.

| Qué | Dominio | Carpeta / ZIP |
|---|---|---|
| App (carta por QR, app del personal, abWeb Portal) | https://portal.abwebsolutions.cloud | `hostinger/portal/` → `portal.zip` |
| Web de venta | https://gastro.abwebsolutions.cloud | `hostinger/gastro/` → `gastro.zip` |

Los dominios están en **un solo sitio**: `dominios.json` (raíz del repositorio). Si algún día cambian, se cambian ahí y se vuelven a crear los ZIP (`bash scripts/hostinger.sh`). El dominio `abwebportal.cloud` no se usa.

---

## 0. Antes de empezar

1. Fusiona primero el **PR 8** (abWeb Portal y traspaso) y después este PR. Este PR está construido encima del 8.
2. Los ZIP de este PR ya están hechos. Si después cambias código, vuelve a crearlos con `bash scripts/hostinger.sh` (necesita Node 20+ y `zip`), o pídemelo.

## 1. Supabase (base de datos)

Abre el editor SQL: https://supabase.com/dashboard/project/krwpycovvjwljgqocszu/sql/new

1. **Migración 7** (del PR 8), si aún no la has pegado: copia todo `supabase/migrations/20261202000007_handover_support.sql`, pégalo y pulsa **Run**. Justo después hay que volver a desplegar la función `staff-admin` (el hilo «Construir la plataforma abWeb Gastro» se encarga; si no, pídemelo). Si lo haces al revés, las altas fallan.
2. **Migración 8** (este PR): copia todo `supabase/migrations/20261203000008_plan_basic_guard.sql`, pégalo y pulsa **Run**. Debe decir «Success. No rows returned».
   - Qué hace: nadie puede llamar directamente a la función `_guard_staff_change` (era un aviso de seguridad), y el plan **Basic** ya no deja crear pedidos ni abrir mesas, ni al cliente ni al camarero.
   - Se puede pegar antes o después de la 7; no depende de ella. Pegarla dos veces no rompe nada.
   - Comprobación: en *Advisors → Security* ya no debe salir `_guard_staff_change`.
3. **Authentication → URL Configuration**
   - *Site URL*: `https://portal.abwebsolutions.cloud`
   - *Redirect URLs*: añade `https://portal.abwebsolutions.cloud/**`
   (sin esto, «Passwort vergessen?» manda a un dominio equivocado).
4. **Edge Functions → Secrets** (Project Settings → Edge Functions):
   - `PUBLIC_APP_URL` = `https://portal.abwebsolutions.cloud` (enlace del e-mail de confirmación de clientes habituales; antes ponía gastro.).
   - Comprueba que existen `RESEND_API_KEY`, `MAIL_FROM` y `ANTHROPIC_API_KEY`. Sin ellas no salen los e-mails de habituales ni se traduce el chat.

## 2. Hostinger: los dos subdominios

En hPanel → **Domains → Subdomains** (de abwebsolutions.cloud):

1. Crea `portal` y `gastro`. Hostinger crea una carpeta para cada uno (algo como `public_html/portal` y `public_html/gastro`; apunta la ruta exacta que te enseña).
2. **Security → SSL**: activa el certificado gratis para `portal.abwebsolutions.cloud` y `gastro.abwebsolutions.cloud`. Espera a que diga «Active» (a veces 10 a 30 minutos).

## 3. Subir los archivos

Para cada subdominio, en hPanel → **File Manager**:

1. Entra en la carpeta del subdominio. Si hay un `default.php` o `index.php` de Hostinger, bórralo.
2. Sube el ZIP (`portal.zip` a la carpeta de portal, `gastro.zip` a la de gastro).
3. Clic derecho en el ZIP → **Extract** → en la misma carpeta. Después borra el ZIP.
4. Comprueba que está el archivo **`.htaccess`** (en el File Manager: Settings → «Show hidden files»). Es el que hace que los enlaces de las mesas no den error 404 y activa HTTPS y las cabeceras de seguridad.

Dentro de la carpeta tiene que quedar `index.html`, `.htaccess`, `assets/` y lo demás, **no** una subcarpeta `portal/` o `gastro/` dentro.

## 4. Formulario de la web (n8n)

1. En tu n8n (https://n8n.srv1235017.hstgr.cloud): *Workflows → Import from File* → `n8n/gastro-anfrage.json`.
2. En los dos nodos de e-mail elige tu credencial SMTP de info@abwebsolutions.cloud (sustituye «BITTE AUSWÄHLEN»).
3. Activa el workflow.
4. Detalles y el JSON que manda la web: `n8n/README.md`.

## 5. Probar

### La web (en el ordenador y en el móvil)
- https://gastro.abwebsolutions.cloud abre con candado (HTTPS).
- Recarga en https://gastro.abwebsolutions.cloud/preise : no debe dar 404.
- «Login» arriba a la derecha lleva a https://portal.abwebsolutions.cloud/app
- Envía el formulario de **Kontakt** con tu propio e-mail: te llegan el aviso a info@ y la confirmación en alemán.
- https://gastro.abwebsolutions.cloud/robots.txt y /sitemap.xml muestran el dominio gastro.

### La app con Casa Lucía en el móvil
1. En el ordenador entra en https://portal.abwebsolutions.cloud/app con la cuenta de dueña de Casa Lucía (lucia@…, la que ya tienes).
2. Ve a **QR-Codes**. Pulsa «Link öffnen» en la mesa 7 o escanea su QR con el móvil.
3. En el móvil: acepta las condiciones, haz check-in, pide un plato y escribe en el chat en español.
4. En otro móvil o pestaña entra con la cuenta de Carmen (servicio): debe sonar y salir el pedido; la nota del chat sale traducida al alemán. Acepta el pedido.
5. Con la cuenta de cocina: el plato aparece en **Küche**; márcalo como fertig.
6. En el móvil del cliente: pide la cuenta. Carmen ve «Rechnung!». Cierra la mesa: el nombre y el chat del cliente se borran.
7. **Prueba del plan Basic**: en https://portal.abwebsolutions.cloud/portal (cuenta de abWeb) cambia Casa Lucía a *Basic*. En el móvil, el QR de la mesa enseña la carta con el aviso de que no se pide por el móvil, sin botones de añadir. En la app del personal solo quedan Karte, QR-Codes y Verwaltung. Vuelve a ponerla en *Pro* al terminar.

Si algo falla, mándame una captura y la dirección (URL) que tenías abierta.

## 6. Después

- Imprime los QR reales desde **QR-Codes** solo cuando la app ya esté en portal.abwebsolutions.cloud: el QR lleva el dominio dentro.
- Actualiza la Datenschutzerklärung de abwebsolutions.cloud con `DATENSCHUTZ-BAUSTEIN.md` (después de que la revise tu asesor).

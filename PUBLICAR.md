# Publicar abWeb en Hostinger (web, portal y Gastro)

Guía paso a paso. Hazla en este orden. Tarda más o menos una hora la primera vez.

| Qué | Dominio | Carpeta / ZIP |
|---|---|---|
| App (carta por QR, app del personal, abWeb Portal) | https://portal.abwebsolutions.cloud | `hostinger/portal/` → `portal.zip` |
| Web de la agencia, con la sección Gastro (/gastro) y la demo (/demo#restaurant) | https://abwebsolutions.cloud | `hostinger/agentur/` → `agentur.zip` |
| Redirección: el antiguo subdominio de Gastro manda a la web principal (301) | https://gastro.abwebsolutions.cloud | `hostinger/gastro-301/` → `gastro-301.zip` |

Los dominios están en **un solo sitio**: `dominios.json` (raíz del repositorio). Si algún día cambian, se cambian ahí y se vuelven a crear los ZIP (`bash scripts/hostinger.sh`). El dominio `abwebportal.cloud` no se usa.

---

## 0. Antes de empezar

1. Fusiona en orden: PR 11 (que ya trae el 8, 9 y 10), después el 12 (estilo común y Gastro dentro de la web).
2. Los ZIP de este PR ya están hechos. Si después cambias código, vuelve a crearlos con `bash scripts/hostinger.sh` (necesita Node 20+ y `zip`), o pídemelo.

## 1. Supabase (base de datos)

Abre el editor SQL: https://supabase.com/dashboard/project/krwpycovvjwljgqocszu/sql/new

1. **Migración 7** (del PR 8), si aún no la has pegado: copia todo `supabase/migrations/20261202000007_handover_support.sql`, pégalo y pulsa **Run**. Justo después hay que volver a desplegar la función `staff-admin` (el hilo «Construir la plataforma abWeb Gastro» se encarga; si no, pídemelo). Si lo haces al revés, las altas fallan.
2. **Migración 8** (este PR): copia todo `supabase/migrations/20261203000008_plan_basic_guard.sql`, pégalo y pulsa **Run**. Debe decir «Success. No rows returned».
   - Qué hace: nadie puede llamar directamente a la función `_guard_staff_change` (era un aviso de seguridad), y el plan **Basic** ya no deja crear pedidos ni abrir mesas, ni al cliente ni al camarero.
   - Se puede pegar antes o después de la 7; no depende de ella. Pegarla dos veces no rompe nada.
   - Comprobación: en *Advisors → Security* ya no debe salir `_guard_staff_change`.
3. **Migración 10** (PR 12, portal con un solo login): copia todo `supabase/migrations/20261216000010_portal_clientes.sql`, pégalo y pulsa **Run**. Crea las tablas de clientes y módulos y la función que decide adónde va cada persona al entrar. No toca nada de lo que ya existe y pegarla dos veces no rompe nada.
   - Después, en *Table Editor → client_members*, añade a cada cliente su cuenta (user_id de *Authentication → Users*) para que vea su portal.
4. **Authentication → URL Configuration**
   - *Site URL*: `https://portal.abwebsolutions.cloud`
   - *Redirect URLs*: añade `https://portal.abwebsolutions.cloud/**`
   (sin esto, «Passwort vergessen?» manda a un dominio equivocado).
5. **Edge Functions → Secrets** (Project Settings → Edge Functions):
   - `PUBLIC_APP_URL` = `https://portal.abwebsolutions.cloud` (enlace del e-mail de confirmación de clientes habituales; antes ponía gastro.).
   - Comprueba que existen `RESEND_API_KEY`, `MAIL_FROM` y `ANTHROPIC_API_KEY`. Sin ellas no salen los e-mails de habituales ni se traduce el chat.

## 2. Hostinger: dominio y subdominios

En hPanel → **Domains → Subdomains** (de abwebsolutions.cloud):

1. Crea `portal` y `gastro` si aún no existen. Hostinger crea una carpeta para cada uno (algo como `public_html/portal` y `public_html/gastro`; apunta la ruta exacta).
2. **Security → SSL**: el certificado gratis tiene que estar «Active» para `abwebsolutions.cloud`, `portal.abwebsolutions.cloud` y `gastro.abwebsolutions.cloud` (a veces tarda 10 a 30 minutos).

## 3. Subir los archivos

En hPanel → **File Manager** (activa «Show hidden files» en Settings para ver los `.htaccess`):

1. **Web principal** (`public_html`): haz antes una copia de lo que hay (clic derecho → Compress). Sube `agentur.zip`, **Extract** en la misma carpeta y borra el ZIP. Así se actualizan la web, `/gastro` y `/demo`.
2. **portal** (`public_html/portal`): borra `default.php`/`index.php` de Hostinger si los hay, sube `portal.zip`, **Extract**, borra el ZIP.
3. **gastro** (`public_html/gastro`): **borra todo lo que haya** (era la antigua web de venta), sube `gastro-301.zip`, **Extract**. Solo debe quedar el archivo `.htaccess`.

Dentro de cada carpeta tiene que quedar `index.html`, `.htaccess`, etc., **no** una subcarpeta `agentur/` o `portal/` dentro.

## 4. Formularios (n8n)

La web principal ya manda sus formularios a tus workflows `abweb-contacto` y `abweb-check`; no hay que cambiar nada.
El workflow `n8n/gastro/gastro-anfrage.json` era el de la antigua web de venta: ya no hace falta. Si lo tienes activo, déjalo (acepta los dos dominios) o desactívalo.

## 5. Probar

### La web (en el ordenador y en el móvil)
- https://abwebsolutions.cloud/gastro/ abre con candado (HTTPS), también en /en/gastro/ y /es/gastro/.
- https://abwebsolutions.cloud/demo/#restaurant baja a la demo del restaurante y la demo se puede usar.
- https://gastro.abwebsolutions.cloud lleva a https://abwebsolutions.cloud/gastro/ (y /preise a la sección de precios, /demo a la demo).
- http://www.abwebsolutions.cloud lleva a https://abwebsolutions.cloud
- El botón «Portal» lleva a https://portal.abwebsolutions.cloud/
- Envía el formulario de **Kontakt** con tu propio e-mail: te llega el aviso.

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

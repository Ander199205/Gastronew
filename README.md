# abWeb Gastro

Plataforma multi-restaurante de **abWeb solutions**: carta digital por QR, pedidos desde la mesa, chat con el camarero, app de servicio y pantalla de cocina. Un solo código y una sola base de datos para todos los restaurantes.

## Partes (secciones separadas)

Cada sección tiene su propia dirección, su propia carpeta y su propio paquete (se carga por separado). Lo común (inicio de sesión, idioma, datos en tiempo real) está en `src/staff/shared/`.

| # | Sección | Ruta | Carpeta | Para quién | Idioma |
|---|---|---|---|---|---|
| 1 | **Speisekarte** | `/r/<restaurante>/mesa/<n>?k=<clave>` y `/r/<restaurante>` | `src/sections/speisekarte/` | Cliente (QR de la mesa): check-in, carta con fotos y alérgenos (filtro), "Passt dazu", pedido, chat, cuenta (dividida), planes cerca. Cada restaurante elige colores, letra, logo y **Kartenstil** (fotos pequeñas, grandes o lista compacta) | DE, EN, ES, IT, FR, TR |
| 2 | **Kellner-App** | `/kellner` | `src/sections/kellner/` | Camarero (móvil): mesas, pedidos, chat, platos agotados, tomar pedido de carta de papel, cobrar | DE, EN, ES, IT, FR, TR |
| 3 | **Küche** | `/kueche` | `src/sections/kueche/` | Cocina (tablet/pantalla): tres columnas (nuevo, en preparación, listo), sonido, agotados | DE, EN, ES, IT, FR, TR |
| 4 | **Chef-Portal** | `/chef` | `src/sections/chef/` | Dueño o encargado: resumen, carta, diseño, mesas, QR, equipo, habituales, Umsatz, acceso de abWeb | DE, EN, ES, IT, FR, TR |
| 5 | **abWeb Portal** | `/portal` | `src/portal/` | abWeb (portal.abwebsolutions.cloud): restaurantes, altas, montaje y traspaso | DE, EN, ES, IT, FR, TR |

`/app` es la entrada común del personal: el camarero va a `/kellner`, la cocina a `/kueche` y el dueño elige. Las direcciones antiguas (`/app/tische`, `/app/verwaltung/…`) redirigen a las nuevas.

### Traspaso y acceso de soporte

- Un restaurante nuevo está **en montaje**: abWeb lo prepara todo desde el portal.
- Al pulsar **Übergeben**, abWeb pierde el acceso (RLS en Supabase, no solo en pantalla) a carta, mesas, diseño, equipo, pedidos, chat y clientes. Solo ve nombre, plan, activo y fecha de alta. No se puede deshacer desde abWeb.
- **Acceso de soporte:** el dueño o la Leitung pulsa en `Chef-Portal → Zugriff von abWeb` «abWeb 24 Stunden Zugriff geben». abWeb ve entonces solo carta, diseño, mesas y planes cercanos, nunca pedidos, chat, equipo ni clientes. Se puede quitar en cualquier momento y todo queda en el protocolo.
- Como dueño del proyecto de Supabase, desde el panel de Supabase se sigue pudiendo ver todo; eso se cubre con el contrato AVV con cada restaurante.

Pendiente (siguientes fases): alta de personal desde el panel, panel admin de abWeb para dar de alta restaurantes, reservas, valoraciones por email.

## Cómo está hecho

- **Front:** Vite + React + TypeScript, una SPA estática. Se puede alojar en Vercel, Netlify, Cloudflare Pages o un servidor propio (Hetzner) sin servidor de aplicación.
- **Back:** Supabase (Postgres en Frankfurt, Auth y Realtime). Toda la lógica sensible está en funciones SQL (`supabase/migrations/`):
  - Los clientes no tienen cuenta: `guest_open` abre una visita con la **clave secreta del QR** de la mesa y devuelve un token. Con ese token llaman a `guest_state`, `guest_place_order`, `guest_send_message`, `guest_request_bill` y `guest_rate`. Los precios siempre se toman de la carta en el servidor.
  - El personal inicia sesión y solo ve su restaurante (RLS). Cambia estados con `staff_*` y recibe los cambios en tiempo real.
- **Sin pagos ni TSE en el piloto:** la app no cobra ni emite tickets; la cuenta es una vista previa y se cobra en la caja del restaurante.
- **DSGVO:** tipografías alojadas en la propia app (nada de Google Fonts), sin cookies ni seguimiento en la carta del cliente.

## Desarrollo

```bash
cp .env.example .env     # URL y clave publicable de Supabase
npm install
npm run dev              # http://localhost:5173
npm run build
npm run test:e2e         # prueba de la interfaz con un Supabase simulado (necesita `npm run preview` en marcha)
```

- Restaurante de ejemplo: **Casa Lucía** (`supabase/seed.sql`, generado con `scripts/make_seed.py`; fotos en `public/seed/casalucia/`, licencia Unsplash).
- Textos del cliente: `src/i18n/guest.ts`, generado con `npm run i18n`.

## Planes

- **Basic** (`plan = 'carta'`): solo la carta. La base de datos no deja abrir mesas ni crear pedidos (`guest_open`, `staff_open_visit` y `_insert_order`), y la app del personal solo enseña Karte, QR-Codes y Verwaltung.
- **Pro** (`plan = 'mesa'`): además pedido desde la mesa, chat con traducción, pedir la cuenta y app de servicio y cocina.

## Dominios y publicación

- Dominios en un solo sitio: `dominios.json` (web = abwebsolutions.cloud/gastro, app = portal.abwebsolutions.cloud; gastro.abwebsolutions.cloud solo redirige).
- Publicación en Hostinger: **`PUBLICAR.md`**. Las carpetas finales se crean con `bash scripts/hostinger.sh`.
- Material para el cliente: `cliente/`. Texto para la Datenschutzerklärung: `DATENSCHUTZ-BAUSTEIN.md`.

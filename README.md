# abWeb Gastro

Plataforma multi-restaurante de **abWeb solutions**: carta digital por QR, pedidos desde la mesa, chat con el camarero, app de servicio y pantalla de cocina. Un solo código y una sola base de datos para todos los restaurantes.

## Partes

| Ruta | Para quién | Idioma |
|---|---|---|
| `/r/<restaurante>/mesa/<n>?k=<clave>` | Cliente (QR de la mesa): check-in, carta con fotos y alérgenos (con filtro "Was vertragen Sie nicht?"), pedido con sugerencias "Passt dazu", chat, cuenta (con cuenta dividida), planes cerca | DE, EN, ES, IT, FR, TR |
| `/r/<restaurante>` | Carta sin pedir (enlace web y plan Basic) | igual |
| `/app` | Personal: mesas, pedidos, cocina, agotados, QR de las mesas (PWA) | Alemán |
| `/app/verwaltung` | Dueño o encargado: carta (platos, precios, IVA, fotos, alérgenos, idiomas), restaurante y diseño, mesas, planes cercanos, Umsatz (ventas y CSV para el Steuerberater), acceso de abWeb | Alemán |
| `/portal` | **abWeb Portal** (portal.abwebsolutions.cloud): el único acceso de abWeb. Restaurantes, altas, montaje y traspaso | DE, EN, ES |

### Traspaso y acceso de soporte

- Un restaurante nuevo está **en montaje**: abWeb lo prepara todo desde el portal.
- Al pulsar **Übergeben**, abWeb pierde el acceso (RLS en Supabase, no solo en pantalla) a carta, mesas, diseño, equipo, pedidos, chat y clientes. Solo ve nombre, plan, activo y fecha de alta. No se puede deshacer desde abWeb.
- **Acceso de soporte:** el dueño o la Leitung pulsa en `Verwaltung → Zugriff von abWeb` «abWeb 24 Stunden Zugriff geben». abWeb ve entonces solo carta, diseño, mesas y planes cercanos, nunca pedidos, chat, equipo ni clientes. Se puede quitar en cualquier momento y todo queda en el protocolo.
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

- Dominios en un solo sitio: `dominios.json` (web = gastro.abwebsolutions.cloud, app = portal.abwebsolutions.cloud).
- Publicación en Hostinger: **`PUBLICAR.md`**. Las carpetas finales se crean con `bash scripts/hostinger.sh`.
- Material para el cliente: `cliente/`. Texto para la Datenschutzerklärung: `DATENSCHUTZ-BAUSTEIN.md`.

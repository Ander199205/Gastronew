# abWeb: un solo proyecto (web + portal + Gastro)

Desde el 16-12-2026 todo abWeb vive en este repositorio.

| Carpeta | Qué es | Dónde se publica |
|---|---|---|
| `agentur/` | Web de la agencia (HTML estático, DE/EN/ES). Copia de la versión del 16-12 hecha en Claude. | https://abwebsolutions.cloud |
| `src/` | App React: carta por QR `/r/<slug>`, Kellner `/kellner`, Küche `/kueche`, Chef-Portal `/chef`, abWeb Portal `/portal` | https://portal.abwebsolutions.cloud |
| `agentur/gastro/` | Sección Gastro de la web (DE/EN/ES), con la demo en `agentur/gastro/app/` y `/demo#restaurant`. | https://abwebsolutions.cloud/gastro/ |
| `web/` | Antigua web de venta de Gastro (React). **Archivada** desde la fase 2: ya no se publica. | — |
| `redirecciones/gastro-subdominio/` | `.htaccess` que manda gastro.abwebsolutions.cloud a la web principal (301). | gastro.abwebsolutions.cloud |
| `portal-prueba/` | Prototipo del portal (Super Admin, clientes, restaurante). **Solo referencia**: sus pantallas se pasan a `src/` en la fase 3. No se publica. | — |
| `diseno/` | **Estilo común**: colores, fuentes Inter Tight + Inter (locales), radios, sombras. | lo usan `agentur/` y `src/` |
| `supabase/` | Base de datos y funciones (Frankfurt). | Supabase |

## Estilo común (`diseno/`)
- `diseno/abweb-tokens.css`: la única lista de colores, fuentes, radios y espacios (`--ab-…`). Oscuro por defecto; claro con `data-theme="light"` o la clase `ab-light`.
- `diseno/abweb-fonts.css` + `diseno/fonts/`: Inter e Inter Tight en archivos propios (sin Google Fonts, DSGVO).
- La app lo importa en `src/main.tsx`.
- La web estática no puede leer fuera de su carpeta en Hostinger: tiene una copia en `agentur/css/abweb-tokens.css`. Tras cambiar los tokens, ejecuta `bash scripts/diseno-sync.sh`.
- La carta del comensal **no** usa estos colores: usa el tema de cada restaurante (Chef-Portal › Restaurant & Design).

## Fases
1. Estilo común en web y app (PR 12).
2. Gastro como sección `/gastro` de abwebsolutions.cloud, demo en `/demo#restaurant`, 301 desde gastro.abwebsolutions.cloud (PR 12).
3. Un portal con un solo login y roles; Gastro como módulo.
4. Precios únicos, Impressum/Datenschutz únicos y revisión final.

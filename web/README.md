> **Archivada (16-12-2026).** La web de Gastro ahora es la sección `/gastro` de abwebsolutions.cloud (`agentur/gastro/`). Esta carpeta ya no se publica; se guarda como referencia.

# abWeb Gastro · web de venta y Chef-Portal (React)

Web pública de abWeb Gastro (sección de abwebsolutions.cloud) y demo del portal del jefe.
Diseño «Marca abWeb»: mismos colores, letras y logo que abwebsolutions.cloud.

## Cómo adaptarlo (sin tocar código)
| Quiero cambiar… | Archivo |
|---|---|
| Textos, precios, módulos, FAQ, contacto, SEO por página | `src/content/site.js` |
| Datos de ejemplo del portal y qué módulos tiene activos | `src/content/portal-demo.js` |
| Colores, letras y esquinas | `tailwind.config.js` (colores, fuentes, radios) y estilos de cristal en `src/index.css` |
| Fotos | `public/img/` (webp, menos de 200 KB) |

Cada módulo funciona solo y aparece en el mismo portal. En `portal-demo.js`, `activeModules` decide qué ve el restaurante; lo que está en `false` sale como «Aktivieren».

## Comandos
```
npm install
npm run dev            # desarrollo
npm run build          # web final en dist/ (subir a Hostinger, incluye .htaccess)
npm run build:preview  # versión con #rutas para vista previa
npm run qa             # comprobación automática (necesita npm run preview en marcha)
```

## Formulario
`VITE_FORM_ENDPOINT` (archivo `.env`, copia de `.env.example`) apunta al webhook de n8n `https://n8n.srv1235017.hstgr.cloud/webhook/gastro-anfrage`. El JSON que envía y el workflow importable están en `../n8n/` (`README.md` y `gastro-anfrage.json`). Sin endpoint, el formulario muestra teléfono y email.

## Dominios
Vienen de `../dominios.json` (un solo sitio para la web y la app). `vite.config.js` los pone en `index.html` (canonical, og), en `site.js` (`__DOMAINS__`) y crea `robots.txt` y `sitemap.xml` al construir.

## Qué se promete
Cada plan promete solo lo que la app hace hoy (ver `src/content/site.js`): Basic = carta por QR; Pro = además pedido desde la mesa, chat con traducción, pedir la cuenta y app de camarero y cocina. Reservas, conexión con la caja y Chef-Portal están en `comingSoon` («Demnächst»), sin precio. La página `/portal` es una **Vorschau mit Beispieldaten**. No muevas nada de `comingSoon` a los planes hasta que exista en la app.

## Publicar
Ver `../PUBLICAR.md`.

## Live-Demo (/demo)

La página `/demo` muestra la demo guiada (cliente, camarera y cocina) dentro de la web. El archivo está en `public/demo-live/index.html`, con fuentes locales en `public/demo-live/fonts/` (sin Google Fonts).
Si cambias la demo guiada, vuelve a generarla con los textos de la guía en alemán:

```
python3 scripts/demo-de.py /mnt/project-files/abweb-gastro/abweb-gastro-guiada.html public/demo-live/index.html
```

Si aparece «SIN TRADUCIR», añade esa frase a la lista `DE` del script.

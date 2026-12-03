import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// Dominios: un solo sitio (dominios.json en la raíz del repositorio)
const dominios = JSON.parse(readFileSync(new URL('../dominios.json', import.meta.url), 'utf8'))
const WEB = dominios.web.replace(/\/$/, '')

// Páginas que salen en el sitemap (las demás, como /portal, no se indexan)
const SITEMAP = ['/', '/funktionen', '/preise', '/demo', '/kontakt']

/** Pone los dominios en index.html y crea robots.txt y sitemap.xml al construir. */
function dominiosPlugin() {
  return {
    name: 'abg-dominios',
    transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%WEB_URL%', WEB) },
    generateBundle() {
      const hoy = new Date().toISOString().slice(0, 10)
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\nDisallow: /portal\nSitemap: ${WEB}/sitemap.xml\n` })
      this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + SITEMAP.map((p) => `  <url><loc>${WEB}${p === '/' ? '/' : p}</loc><lastmod>${hoy}</lastmod></url>`).join('\n')
          + '\n</urlset>\n',
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), dominiosPlugin()],
  define: { __DOMAINS__: JSON.stringify({ web: WEB, app: dominios.app.replace(/\/$/, ''), agentur: dominios.agentur.replace(/\/$/, '') }) },
})

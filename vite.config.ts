import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// Dominios: un solo sitio (dominios.json en la raíz del repositorio)
const dominios = JSON.parse(readFileSync(new URL('./dominios.json', import.meta.url), 'utf8')) as { web: string; app: string; agentur: string }

/** Abre la conexión con Supabase mientras el móvil aún descarga el código (ahorra un viaje de ida y vuelta en 3G). */
function preconnectSupabase(url?: string): Plugin {
  return {
    name: 'abg-preconnect',
    transformIndexHtml(html) {
      if (!url || !/^https:\/\/[a-z0-9.-]+$/i.test(url.replace(/\/$/, ''))) return html
      const origin = url.replace(/\/$/, '')
      return html.replace('</head>', `    <link rel="preconnect" href="${origin}" crossorigin />\n  </head>`)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), env.VITE_DEMO === '1' ? null : preconnectSupabase(env.VITE_SUPABASE_URL)],
    define: { __DOMAINS__: JSON.stringify({ web: dominios.web, app: dominios.app, agentur: dominios.agentur }) },
  }
})

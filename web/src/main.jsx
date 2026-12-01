import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router-dom'
import { LazyMotion } from 'framer-motion'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter-tight/600.css'
import '@fontsource/inter-tight/700.css'
import './index.css'
import Layout from './components/Layout.jsx'
import { Demo, Funktionen, Home, Kontakt, NotFound, Preise, Reservierung } from './pages/pages.jsx'
// el portal de demostración (el más pesado) solo se descarga al abrirlo
const Portal = lazy(() => import('./portal/Portal.jsx'))
const webFeatures = () => import('./components/motion-features.js').then((r) => r.default)
const portalFeatures = () => import('./portal/motion-features.js').then((r) => r.default)

// Vorschau (Artifact) nutzt Hash-URLs, die echte Website saubere URLs
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* animaciones ligeras: solo las funciones que usa la web (el portal carga las suyas) */}
    <LazyMotion features={webFeatures}>
    <Router basename={import.meta.env.VITE_HASH_ROUTER ? undefined : import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/funktionen" element={<Funktionen />} />
          <Route path="/reservierung" element={<Reservierung />} />
          <Route path="/preise" element={<Preise />} />
          <Route path="/kontakt" element={<Kontakt />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/portal" element={<Suspense fallback={<div className="min-h-screen bg-bg" />}><LazyMotion features={portalFeatures}><Portal /></LazyMotion></Suspense>} />
      </Routes>
    </Router>
    </LazyMotion>
  </React.StrictMode>,
)

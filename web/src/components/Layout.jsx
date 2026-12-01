import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { company, site } from '../content/site.js'
import { Aurora, Btn, Icon, Logo, useSeo } from './ui.jsx'

function Header() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  const link = ({ isActive }) => 'whitespace-nowrap rounded-xl px-3 py-2 text-[15px] font-medium transition-colors ' + (isActive ? 'bg-blue/15 text-white' : 'text-silver hover:bg-white/5 hover:text-white')
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-bg/70 backdrop-blur-xl" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <div className="container-x flex min-h-[72px] items-center gap-3">
        <Link to="/" aria-label="abWeb Gastro Startseite" className="mr-auto"><Logo /></Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Hauptmenü">
          {site.nav.slice(1).map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}
        </nav>
        <a href={company.portalLogin} rel="noopener" title="Login für Kunden" aria-label="Login für Kunden" className="inline-flex h-11 items-center gap-2 rounded-full border border-blue-2/35 px-3 text-sm font-semibold text-[#cfe0ff] hover:bg-blue/10">
          <Icon name="lock" size={16} /><span className="hidden sm:inline">Login</span>
        </a>
        <Btn to={site.cta.to} className="hidden md:inline-flex lg:hidden xl:inline-flex">{site.cta.label}</Btn>
        <button type="button" className="grid h-12 w-12 place-items-center rounded-2xl border border-line2 bg-white/5 lg:hidden"
          aria-label={open ? 'Menü schließen' : 'Menü öffnen'} aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} size={24} />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div id="mnav" key="mnav" className="fixed inset-x-0 bottom-0 top-[73px] z-40 overflow-y-auto bg-bg/95 backdrop-blur-2xl lg:hidden"
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.22 }}>
            <nav className="container-x grid py-4" aria-label="Mobiles Menü">
              {[...site.nav, { to: '/kontakt', label: 'Kontakt' }].map((n, i) => (
                <motion.div key={n.to} initial={{ x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.04 * i }}>
                  <NavLink to={n.to} end className={({ isActive }) => 'block border-b border-line py-4 font-head text-2xl font-bold ' + (isActive ? 'text-blue-2' : 'text-ink')}>{n.label}</NavLink>
                </motion.div>
              ))}
              <Btn to={site.cta.to} arrow className="mt-6 w-full">{site.cta.label}</Btn>
              <p className="mt-4 text-sm text-mut">{company.email} · {company.phone}</p>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

function Footer() {
  const h = 'mb-3 text-xs font-semibold uppercase tracking-[.08em] text-mut font-body'
  const a = 'text-silver hover:text-white'
  return (
    <footer className="mt-12 border-t border-line" style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))' }}>
      <div className="container-x grid gap-8 pt-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[36ch] text-[15px] text-mut">Digitale Speisekarte, Bestellung vom Tisch und Reservierung 24/7. Ein Bereich von <a className="text-blue-2" href={company.mainSite}>{company.brand}</a>, persönlich betreut aus {company.city}.</p>
        </div>
        <div><h4 className={h}>Seiten</h4><ul className="grid gap-2 text-[15px]">{site.nav.map((n) => <li key={n.to}><Link className={a} to={n.to}>{n.label}</Link></li>)}<li><Link className={a} to="/kontakt">Kontakt</Link></li></ul></div>
        <div><h4 className={h}>Rechtliches</h4><ul className="grid gap-2 text-[15px]"><li><a className={a} href={company.impressum}>Impressum</a></li><li><a className={a} href={company.datenschutz}>Datenschutz</a></li></ul></div>
        <div><h4 className={h}>Kontakt</h4><ul className="grid gap-2 text-[15px]">
          <li><a className={a} href={'mailto:' + company.email}>{company.email}</a></li>
          <li><a className={a} href={'tel:' + company.phoneHref}>{company.phone}</a></li>
          <li><a className={a} href={company.whatsapp} rel="noopener">WhatsApp</a></li>
          <li className="text-silver">{company.street}, {company.zip} {company.city}</li>
        </ul></div>
      </div>
      <div className="container-x mt-10 flex flex-wrap justify-between gap-2 border-t border-line pt-5 text-[13.5px] text-mut">
        <span>© {new Date().getFullYear()} {company.brand} · {company.owner} · {company.city}</span><span>{company.taxNote}</span>
      </div>
    </footer>
  )
}

export default function Layout() {
  useSeo()
  return (
    <>
      <Aurora />
      <a className="absolute -left-[999px] top-2 z-50 rounded-lg bg-blue px-4 py-2 text-white focus:left-3" href="#main">Zum Inhalt springen</a>
      <Header />
      <main id="main"><Outlet /></main>
      <Footer />
    </>
  )
}

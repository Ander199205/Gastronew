import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { m, useInView, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, Bell, CalendarDays, ChartColumn, Check, ChefHat, Clock, Globe, LayoutGrid, Lock, Mail, Menu,
  Mic, Phone, QrCode, Receipt, Search, ShoppingBag, Users, UtensilsCrossed, X,
} from 'lucide-react'
import { seo, site } from '../content/site.js'

// Nombres de iconos usados en los archivos de contenido -> iconos Lucide (un solo estilo de línea)
const ICONS = {
  phone: Phone, globe: Globe, clock: Clock, qr: QrCode, bag: ShoppingBag, chef: ChefHat, calendar: CalendarDays,
  grid: LayoutGrid, receipt: Receipt, check: Check, arrow: ArrowRight, lock: Lock, mail: Mail, menu: Menu,
  close: X, mic: Mic, users: Users, chart: ChartColumn, bell: Bell, search: Search, food: UtensilsCrossed,
}
export function Icon({ name, size = 22, className = '' }) {
  const C = ICONS[name] || LayoutGrid
  return <C size={size} strokeWidth={1.8} className={className} aria-hidden="true" />
}

export function Logo({ tag = 'Gastro', compact }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="38" height="30" viewBox="0 0 38 30" aria-hidden="true" className="shrink-0">
        <defs>
          <linearGradient id="lgS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eef2f7" /><stop offset="1" stopColor="#8d97a8" /></linearGradient>
          <linearGradient id="lgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6fb0ff" /><stop offset="1" stopColor="#1d5fe0" /></linearGradient>
        </defs>
        <circle cx="11" cy="17" r="8" fill="none" stroke="url(#lgS)" strokeWidth="5" />
        <rect x="16.5" y="9" width="5" height="16" rx="2.5" fill="url(#lgS)" />
        <rect x="21" y="2" width="5" height="23" rx="2.5" fill="url(#lgB)" />
        <circle cx="29" cy="17" r="6" fill="none" stroke="url(#lgB)" strokeWidth="5" />
      </svg>
      {!compact && (
        <>
          <span className="leading-none">
            <b className="block font-head text-xl font-bold text-silver">ab<span className="text-blue">Web</span></b>
            <small className="block text-[9.5px] tracking-[.3em] text-mut">SOLUTIONS</small>
          </span>
          {tag && <span className="rounded-full border border-blue px-2.5 text-xs font-semibold text-blue-2">{tag}</span>}
        </>
      )}
    </span>
  )
}

export function Aurora() {
  return <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
}

// Aparece subiendo un poco al entrar en pantalla (siempre visible en reposo)
export function Reveal({ children, delay = 0, className = '', as = 'div' }) {
  const reduce = useReducedMotion()
  const M = m[as]
  return (
    <M className={className} initial={reduce ? false : { y: 18 }} whileInView={{ y: 0 }}
      viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </M>
  )
}

// Número que sube al aparecer
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('de-DE'), className = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [v, setV] = useState(value)
  useEffect(() => {
    if (!inView || reduce) return
    // cuenta con requestAnimationFrame (sin cargar el motor de animación completo)
    let raf = 0
    const t0 = performance.now()
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1100)
      setV(value * (1 - (1 - p) ** 3))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [inView, value, reduce])
  return <span ref={ref} className={className}>{format(v)}</span>
}

export function Heading({ eyebrow, title, highlight, lead, as: H = 'h2', className = '' }) {
  return (
    <div className={'mb-8 grid max-w-3xl gap-3 ' + className}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <H className={H === 'h1' ? 'text-[clamp(38px,6vw,68px)] font-extrabold' : 'text-[clamp(28px,3.6vw,44px)] font-bold'}>
        {title} {highlight && <span className="hl">{highlight}</span>}
      </H>
      {lead && <p className="max-w-[60ch] text-[clamp(16.5px,1.5vw,19px)] text-silver">{lead}</p>}
    </div>
  )
}

export function Btn({ to, href, children, variant = 'pri', arrow, className = '', ...rest }) {
  const cls = `btn-${variant} group ${className}`
  const inner = <>{children}{arrow && <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}</>
  if (href) return <a className={cls} href={href} {...rest}>{inner}</a>
  return <Link className={cls} to={to} {...rest}>{inner}</Link>
}

export function Checks({ items, className = '' }) {
  return (
    <ul className={'grid gap-2.5 ' + className}>
      {items.map((t) => (
        <li key={t} className="flex items-start gap-2.5"><Check size={18} className="mt-1 shrink-0 text-blue-2" aria-hidden="true" /><span>{t}</span></li>
      ))}
    </ul>
  )
}

export function Section({ children, className = '', id }) {
  return <section id={id} className={'container-x py-6 sm:py-8 ' + className}>{children}</section>
}

// Título, descripción, canonical y OG por página
export function useSeo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const s = seo[pathname] || seo['/']
    document.title = s.title
    const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val) }
    set('meta[name="description"]', 'content', s.description)
    set('meta[property="og:title"]', 'content', s.title)
    set('meta[property="og:description"]', 'content', s.description)
    set('link[rel="canonical"]', 'href', site.url + (pathname === '/' ? '/' : pathname))
    set('meta[property="og:url"]', 'content', site.url + pathname)
    window.scrollTo(0, 0)
  }, [pathname])
}

export const eur = (n) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n)
export const eur0 = (n) => eur(n).replace(',00', '')

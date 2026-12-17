import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { GUEST_I18N, GUEST_LANGS, type Lang } from '../../i18n/guest';
import type { BlockKind, Category, GuestState, MenuItem, NearbyPlace, OrderStatus, Restaurant, ThemeBlock } from '../../lib/types';
import { errKey, eur, fill, themeVars, timeHM, tx } from '../../lib/util';
import '../../styles/guest.css';

const BLOCK_KINDS: BlockKind[] = ['cover', 'highlights', 'avoid', 'cats', 'menu', 'hours', 'social', 'info'];
/** La barra de categorías se pega justo debajo de la cabecera, mida lo que mida. */
function headRef(el: HTMLElement | null) {
  if (!el || (el as HTMLElement & { _ro?: boolean })._ro) return;
  (el as HTMLElement & { _ro?: boolean })._ro = true;
  const set = () => document.documentElement.style.setProperty('--g-head-h', el.offsetHeight + 'px');
  set(); if ('ResizeObserver' in window) new ResizeObserver(set).observe(el);
}
const LOCKED: BlockKind[] = ['avoid', 'menu', 'info'];
/** Piezas de la carta en el orden del diseño. Las obligatorias (alérgenos, carta, aviso legal) siempre están. */
function guestBlocks(raw?: ThemeBlock[]): ThemeBlock[] {
  const seen = new Set<BlockKind>();
  const list = (raw || []).filter((b) => b && BLOCK_KINDS.includes(b.k) && !seen.has(b.k) && seen.add(b.k)).filter((b) => LOCKED.includes(b.k) || b.on !== false);
  const base: BlockKind[] = ['avoid', 'cats', 'menu', 'info'];
  for (const k of base) if (!seen.has(k) && (LOCKED.includes(k) || !raw)) list.push({ k });
  if (raw) { const order = (k: BlockKind) => list.findIndex((b) => b.k === k); if (order('info') !== list.length - 1) { const i = order('info'); list.push(list.splice(i, 1)[0]); } }
  return list;
}

type Screen = 'menu' | 'chat' | 'bill';
const POLL_MS = 4000;          // sin tiempo real (respaldo rápido)
const POLL_LIVE_MS = 20000;    // con tiempo real: el aviso llega al momento, esto es solo respaldo

/** Nombre del canal de avisos de una visita: 'g-' + sha256(token) (igual que en la base de datos). */
async function pingTopic(token: string): Promise<string | null> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return 'g-' + Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}
const STATUS_KEY: Record<OrderStatus, string> = {
  new: 'st_neu', accepted: 'st_kueche', ready: 'st_fertig', served: 'st_serviert', cancelled: 'st_cancelled',
};
const GUEST_QUICK = ['q_water', 'q_come', 'q_gluten', 'q_pay', 'q_split', 'q_card'];

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* privado */ } },
};

function pickLang(r: Restaurant | null): Lang {
  const saved = store.get('abg:lang') as Lang | null;
  const ok = (l: string | null): l is Lang => !!l && GUEST_LANGS.some(([c]) => c === l) && (!r || r.languages.includes(l));
  if (ok(saved)) return saved;
  const nav = (navigator.language || 'de').slice(0, 2);
  if (ok(nav)) return nav;
  return (r?.default_language as Lang) || 'de';
}

export default function GuestApp() {
  const { slug = '', table: tableParam } = useParams();
  const [sp] = useSearchParams();
  const table = tableParam ? parseInt(tableParam, 10) : null;
  const qrKey = sp.get('k') || '';
  const tokenKey = `abg:${slug}:${table}`;

  // la última carta vista se guarda en el móvil: se muestra al instante y se actualiza por detrás
  const menuKey = `abg:menu:${slug.toLowerCase()}`;
  const cached = useMemo(() => {
    try { return JSON.parse(store.get(menuKey) || 'null') as { r: Restaurant; c: Category[]; i: MenuItem[]; n: NearbyPlace[] } | null; } catch { return null; }
  }, [menuKey]);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(() => cached?.r ?? null);
  const [cats, setCats] = useState<Category[]>(() => cached?.c ?? []);
  const [items, setItems] = useState<MenuItem[]>(() => cached?.i ?? []);
  const [nearby, setNearby] = useState<NearbyPlace[]>(() => cached?.n ?? []);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>(() => pickLang(null));
  const [token, setToken] = useState<string | null>(() => store.get(tokenKey));
  const [state, setState] = useState<GuestState | null>(null);
  const [stateLoaded, setStateLoaded] = useState(false);
  const [screen, setScreen] = useState<Screen>('menu');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [name, setName] = useState(() => store.get('abg:name') || '');
  const [people, setPeople] = useState(2);
  const [tip, setTip] = useState(0);
  const [msg, setMsg] = useState('');
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [saved, setSaved] = useState<string[]>(() => (store.get('abg:saved') || '').split(',').filter(Boolean));
  const [offline, setOffline] = useState(false);
  const prevStatus = useRef<Record<string, OrderStatus>>({});
  const seenMsgs = useRef<Set<string> | null>(null);
  const [unread, setUnread] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [payAt, setPayAt] = useState<'table' | 'counter'>('table');
  const pkKey = `abg:pk:${slug}`;
  const [profileKey, setProfileKey] = useState<string | null>(() => store.get(pkKey));
  const [fbStars, setFbStars] = useState(0);
  const [fbText, setFbText] = useState('');
  const [fbProfile, setFbProfile] = useState(true);
  const [fbSent, setFbSent] = useState(false);
  useEffect(() => { setFbSent(!!token && store.get(`abg:fb:${token}`) === '1'); setFbText(''); setFbStars(0); }, [token]);
  const [stayEmail, setStayEmail] = useState('');
  const [stayOk, setStayOk] = useState(false);
  // alérgenos que el cliente evita (se guardan solo en su móvil)
  const [avoid, setAvoid] = useState<string[]>(() => (store.get('abg:avoid') || '').split(',').filter((x) => /^[A-N]$/.test(x)));
  const [avoidHide, setAvoidHide] = useState(() => store.get('abg:avoidHide') === '1');
  const [avoidOpen, setAvoidOpen] = useState(false);
  // cuenta dividida: solo se calcula en el móvil; se cobra en la caja o el terminal del restaurante
  const [splitMode, setSplitMode] = useState<'none' | 'equal' | 'mine'>('none');
  const [splitN, setSplitN] = useState(2);
  const [mine, setMine] = useState<Record<string, number>>({});
  const [splitSent, setSplitSent] = useState(false);

  const T = GUEST_I18N[lang];
  const g = useCallback((k: string, a?: Record<string, unknown>) => fill(GUEST_I18N[lang][k] ?? GUEST_I18N.de[k] ?? k, a), [lang]);
  const flash = (s: string) => { setToast(s); window.setTimeout(() => setToast(null), 3200); };

  // ------------------------------------------------------------ carta
  const loadMenu = useCallback(async () => {
    const { data: r, error } = await supabase.from('restaurants')
      .select('id,slug,name,tagline,address,city,imprint,languages,default_language,theme,plan')
      .eq('slug', slug.toLowerCase()).maybeSingle();
    if (error) { if (!cached) setLoadErr('error'); return; }
    if (!r) { store.set(menuKey, null); setLoadErr('unknownR'); return; }
    const [c, i, n] = await Promise.all([
      supabase.from('menu_categories').select('id,name,position').eq('restaurant_id', r.id).eq('active', true).order('position'),
      supabase.from('menu_items').select('id,category_id,name,description,price_cents,vat_rate,allergens,vegetarian,vegan,station,photo_url,sold_out,position')
        .eq('restaurant_id', r.id).eq('active', true).order('position'),
      supabase.from('nearby_places').select('id,kind,name,description,distance_m,offer,url').eq('restaurant_id', r.id).eq('active', true).order('position'),
    ]);
    // Los clientes ven la carta publicada (theme_live); ?entwurf=1 es la vista previa del editor del portal.
    const entwurf = new URLSearchParams(window.location.search).get('entwurf') === '1';
    const live = (r as { theme_live?: Restaurant['theme'] }).theme_live;
    const rr = (!entwurf && live ? { ...r, theme: live } : r) as Restaurant;
    setRestaurant(rr);
    setCats((c.data || []) as Category[]);
    setItems((i.data || []) as MenuItem[]);
    setNearby((n.data || []) as NearbyPlace[]);
    if (!c.error && !i.error && !entwurf) {
      try { store.set(menuKey, JSON.stringify({ r: rr, c: c.data || [], i: i.data || [], n: n.data || [] })); } catch { /* lleno */ }
    }
    setLang((l) => (store.get('abg:lang') ? l : pickLang(r as Restaurant)));
  }, [slug, menuKey, cached]);

  useEffect(() => { loadMenu(); const id = window.setInterval(loadMenu, 60000); return () => window.clearInterval(id); }, [loadMenu]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (restaurant) document.title = restaurant.name; }, [restaurant]);

  // ------------------------------------------------------------ estado de la visita
  const refresh = useCallback(async (): Promise<GuestState | null> => {
    if (!token) { setStateLoaded(true); return null; }
    const { data, error } = await supabase.rpc('guest_state', { p_token: token });
    if (error) { setOffline(true); return null; }
    setOffline(false);
    setStateLoaded(true);
    if (!data) { store.set(tokenKey, null); setToken(null); setState(null); return null; }
    const s = data as GuestState;
    // avisos cuando cambia el estado de un pedido
    for (const o of s.orders) {
      const before = prevStatus.current[o.id];
      if (before && before !== o.status) flash(`${g('order')} #${o.number} ${g(STATUS_KEY[o.status], { w: s.visit.waiter || g('noWaiter') })}`);
      prevStatus.current[o.id] = o.status;
    }
    const staffMsgs = s.messages.filter((m) => m.sender === 'staff');
    if (seenMsgs.current === null) seenMsgs.current = new Set(staffMsgs.map((m) => m.id));
    else {
      const fresh = staffMsgs.filter((m) => !seenMsgs.current!.has(m.id));
      fresh.forEach((m) => seenMsgs.current!.add(m.id));
      if (fresh.length) setUnread((u) => u + fresh.length);
    }
    setState(s);
    return s;
  }, [token, tokenKey, g]);

  const [live, setLive] = useState(false);
  useEffect(() => {
    refresh();
    if (!token) return;
    let gone = false;
    let ch: ReturnType<typeof supabase.channel> | null = null;
    // aviso en tiempo real: la base de datos avisa cuando cambia algo de esta visita
    pingTopic(token).then((topic) => {
      if (gone || !topic) return;
      ch = supabase.channel(topic).on('broadcast', { event: 'ping' }, () => refresh())
        .subscribe((st: string) => setLive(st === 'SUBSCRIBED'));
    });
    return () => { gone = true; setLive(false); if (ch) supabase.removeChannel(ch); };
  }, [refresh, token]);

  useEffect(() => {
    if (!token) return;
    const tick = () => { if (document.visibilityState === 'visible') refresh(); };
    const id = window.setInterval(tick, live ? POLL_LIVE_MS : POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [refresh, token, live]);

  useEffect(() => { if (screen === 'chat') setUnread(0); }, [screen, state]);

  // ------------------------------------------------------------ acciones
  const errText = (e: unknown) => {
    const k = errKey(e);
    if (k === 'invalid_table') return g('badTable');
    if (k === 'ordering_disabled') return g('noOrdering');
    if (k === 'sold_out') return g('soldoutErr');
    if (k === 'terms_required' || k === 'consent_required') return g('acceptReq');
    if (k === 'bad_email') return g('badEmail');
    if (k === 'slow_down' || k === 'too_many') return g('slowDown');
    return g('error');
  };

  async function checkIn() {
    if (!table) return;
    if (!accepted) { flash(g('acceptReq')); return; }
    setBusy(true);
    store.set('abg:name', name.trim());
    const { data, error } = await supabase.rpc('guest_open', {
      p_slug: slug, p_table: table, p_key: qrKey, p_name: name.trim() || null, p_guests: people, p_lang: lang,
      p_accept: true, p_profile_key: profileKey,
    });
    setBusy(false);
    if (error) { flash(errText(error)); return; }
    const res = data as { token: string; regular_name?: string | null };
    const tok = res.token;
    if (res.regular_name) flash(g('welcomeBack', { name: res.regular_name }));
    store.set(tokenKey, tok);
    prevStatus.current = {}; seenMsgs.current = null;
    setToken(tok);
    // la clave de la mesa ya no hace falta: fuera de la barra de direcciones (no se comparte ni se filtra)
    try { window.history.replaceState(window.history.state, '', window.location.pathname); } catch { /* nada */ }
  }

  async function sendOrder() {
    if (!token) return;
    const lines = Object.entries(cart).filter(([, q]) => q > 0).map(([item_id, qty]) => ({ item_id, qty }));
    if (!lines.length) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('guest_place_order', { p_token: token, p_items: lines, p_note: note.trim() || null });
    setBusy(false);
    if (error) {
      flash(errText(error));
      if (errKey(error) === 'sold_out') {
        const id = (error.message.split(':')[1] || '').trim();
        setCart((c) => { const n = { ...c }; delete n[id]; return n; });
        loadMenu();
      }
      return;
    }
    setCart({}); setNote(''); setCartOpen(false);
    const s = await refresh();
    flash(g('t_sent', { no: s?.orders.find((o) => o.id === data)?.number ?? '' }));
  }

  async function sendMessage(phrase?: string) {
    if (!token) return;
    const body = phrase ? null : msg.trim();
    if (!phrase && !body) return;
    const { error } = await supabase.rpc('guest_send_message', { p_token: token, p_body: body, p_phrase_key: phrase || null });
    if (error) { flash(errText(error)); return; }
    if (!phrase) setMsg('');
    refresh();
  }

  async function requestBill() {
    if (!token) return;
    setBusy(true);
    const { error } = await supabase.rpc('guest_request_bill', { p_token: token, p_tip_percent: tip, p_pay_at: payAt });
    setBusy(false);
    if (error) { flash(errText(error)); return; }
    refresh();
  }

  async function saveProfile() {
    if (!token) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(stayEmail.trim())) { flash(g('badEmail')); return; }
    if (!stayOk) { flash(g('acceptReq')); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc('guest_save_profile', { p_token: token, p_email: stayEmail.trim(), p_name: name.trim() || null, p_consent: true });
    setBusy(false);
    if (error) { flash(errText(error)); return; }
    store.set(pkKey, data as string); setProfileKey(data as string);
    flash(g('staySaved'));
    refresh();
  }

  async function forgetMe() {
    if (!profileKey) return;
    await supabase.rpc('guest_forget', { p_profile_key: profileKey });
    store.set(pkKey, null); setProfileKey(null);
    flash(g('forgotten'));
  }

  async function rate(stars: number) {
    if (!token) return;
    setFbStars(stars);
    await supabase.rpc('guest_rate', { p_token: token, p_stars: stars });
    refresh();
  }

  // Kommentar am Ende: geht an Inhaber/Leitung (bei wenigen Sternen als Hinweis im Chef-Portal)
  async function sendFeedback() {
    const stars = fbStars || state?.visit.rating || 0;
    if (!token) return;
    if (!stars) { flash(g('fbPick')); return; }
    setBusy(true);
    const { error } = await supabase.rpc('guest_feedback', { p_token: token, p_stars: stars, p_comment: fbText.trim() || null, p_with_profile: !!state?.visit.regular && fbProfile });
    setBusy(false);
    if (error) { flash(errText(error)); return; }
    store.set(`abg:fb:${token}`, '1'); setFbSent(true);
    refresh();
  }

  function newVisit() {
    store.set(tokenKey, null); setToken(null); setState(null); setScreen('menu');
  }

  function changeLang(l: Lang) { store.set('abg:lang', l); setLang(l); }

  function toggleAvoid(k: string) {
    setAvoid((a) => { const n = a.includes(k) ? a.filter((x) => x !== k) : [...a, k].sort(); store.set('abg:avoid', n.join(',') || null); return n; });
  }
  function setHide(v: boolean) { setAvoidHide(v); store.set('abg:avoidHide', v ? '1' : null); }

  function toggleSave(id: string) {
    setSaved((s) => { const n = s.includes(id) ? s.filter((x) => x !== id) : [...s, id]; store.set('abg:saved', n.join(',')); return n; });
  }

  // ------------------------------------------------------------ cálculos
  const itemById = useMemo(() => Object.fromEntries(items.map((i) => [i.id, i])), [items]);
  const cartLines = Object.entries(cart).filter(([id, q]) => q > 0 && itemById[id]);
  const cartCount = cartLines.reduce((a, [, q]) => a + q, 0);
  const cartSum = cartLines.reduce((a, [id, q]) => a + itemById[id].price_cents * q, 0);
  const hits = (i: MenuItem) => i.allergens.filter((a) => avoid.includes(a));
  const fits = (i: MenuItem) => hits(i).length === 0;
  const shown = (i: MenuItem) => !(avoidHide && avoid.length && !fits(i));
  // "Passt dazu": bebidas si aún no hay ninguna; luego la siguiente categoría que falta (p. ej. postre tras el principal)
  const suggestions = useMemo(() => {
    const inCart = Object.entries(cart).filter(([id, q]) => q > 0 && itemById[id]).map(([id]) => itemById[id]);
    if (!inCart.length) return [] as MenuItem[];
    const ok = (i: MenuItem) => !i.sold_out && !cart[i.id] && !i.allergens.some((a) => avoid.includes(a));
    const catPos = Object.fromEntries(cats.map((c) => [c.id, c.position]));
    const usedCats = new Set(inCart.map((i) => i.category_id));
    const out: MenuItem[] = [];
    if (!inCart.some((i) => i.station === 'bar')) out.push(...items.filter((i) => i.station === 'bar' && ok(i)).slice(0, 2));
    const maxPos = Math.max(...inCart.map((i) => catPos[i.category_id] ?? 0));
    const next = cats.filter((c) => !usedCats.has(c.id) && c.position > maxPos)
      .map((c) => items.find((i) => i.category_id === c.id && i.station === 'kitchen' && ok(i))).find(Boolean);
    if (next) out.push(next);
    return out.slice(0, 3);
  }, [cart, items, cats, avoid, itemById]);
  const bill = useMemo(() => {
    const lines: Record<string, { key: string; name: string; qty: number; cents: number; vat: number; id: string | null }> = {};
    for (const o of state?.orders || []) {
      if (o.status === 'cancelled') continue;
      for (const l of o.items || []) {
        const k = (l.item_id || l.name) + ':' + l.unit_price_cents;
        lines[k] ??= { key: k, name: l.name, qty: 0, cents: 0, vat: l.vat_rate, id: l.item_id };
        lines[k].qty += l.qty; lines[k].cents += l.qty * l.unit_price_cents;
      }
    }
    const arr = Object.values(lines);
    const sum = arr.reduce((a, l) => a + l.cents, 0);
    const vat = (rate: number) => Math.round(arr.filter((l) => Number(l.vat) === rate).reduce((a, l) => a + l.cents, 0) * rate / (100 + rate));
    return { lines: arr, sum, vat7: vat(7), vat19: vat(19) };
  }, [state]);

  async function sendSplit(body: string) {
    if (!token) return;
    setBusy(true);
    const { error } = await supabase.rpc('guest_send_message', { p_token: token, p_body: body.slice(0, 500), p_phrase_key: null });
    setBusy(false);
    if (error) { flash(errText(error)); return; }
    setSplitSent(true); flash(g('splitSentT')); refresh();
  }

  // ------------------------------------------------------------ pantalla
  if (loadErr) return <div className="g-root g-center"><p>{g(loadErr)}</p></div>;
  if (!restaurant) return <div className="g-root g-center"><p className="g-muted">{T.loading}</p></div>;

  const r = restaurant;
  const waiter = state?.visit.waiter || g('noWaiter');
  const canOrder = r.plan === 'mesa' && !!table;
  const checkedIn = !!state && state.visit.status !== 'closed';
  const closed = state?.visit.status === 'closed';
  const billRequested = state?.visit.status === 'bill_requested';
  const itemName = (i: MenuItem) => tx(i.name, lang);
  const dishName = (id: string | null, fallback: string) => (id && itemById[id] ? itemName(itemById[id]) : fallback);

  const header = (
    <header className="g-head" ref={headRef}>
      <div className="g-col g-head-row">
        <div className="g-brand">
          {r.theme.logo_url ? <img className="g-logo-img" src={r.theme.logo_url} alt="" /> : <span className="g-mark">{r.theme.logo_letter || r.name[0]}</span>}
          <div><h1>{r.name}</h1><small>{tx(r.tagline, lang)}</small></div>
        </div>
        <div className="g-head-right">
          <label className="g-lang" title={g('lang')}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" /></svg>
            <b>{lang.toUpperCase()}</b>
            <select value={lang} aria-label={g('lang')} onChange={(e) => changeLang(e.target.value as Lang)}>
              {GUEST_LANGS.filter(([c]) => r.languages.includes(c)).map(([c, l]) => <option key={c} value={c}>{c.toUpperCase()} · {l}</option>)}
            </select>
          </label>
          {table && <div className="g-table"><span>{T.tisch}</span><b>{table}</b></div>}
        </div>
      </div>
    </header>
  );

  const toastEl = toast && <div className="g-toast" role="status">{toast}</div>;
  const offlineEl = offline && <div className="g-offline">{g('offline')}</div>;

  const nearbyEl = (title: string, sub: string) => {
    if (!nearby.length) return null;
    const kinds = Array.from(new Set(nearby.map((n) => n.kind)));
    const list = nearby.filter((n) => kindFilter === 'all' || n.kind === kindFilter);
    return (
      <section className="g-near">
        <h3>{title}</h3><p className="g-muted">{sub}</p>
        {kinds.length > 1 && (
          <div className="g-chips">
            <button className={kindFilter === 'all' ? 'on' : ''} onClick={() => setKindFilter('all')}>{g('f_alle')}</button>
            {kinds.map((k) => <button key={k} className={kindFilter === k ? 'on' : ''} onClick={() => setKindFilter(k)}>{KIND_ICON[k] || '•'}</button>)}
          </div>
        )}
        {list.map((n) => (
          <article key={n.id} className="g-place">
            <span className="g-place-ico" aria-hidden="true">{KIND_ICON[n.kind] || '•'}</span>
            <div>
              <b>{n.name}</b>
              <p>{tx(n.description, lang)}{n.distance_m ? ` · ${n.distance_m} m` : ''}</p>
              {n.offer && <p className="g-offer">{tx(n.offer, lang)}</p>}
            </div>
            <button className="g-save" onClick={() => toggleSave(n.id)}>{saved.includes(n.id) ? g('saved') : g('save')}</button>
          </article>
        ))}
        <p className="g-foot">{g('evFoot')}</p>
      </section>
    );
  };

  // --- "¿te recordamos?" (solo si aún no es cliente habitual)
  const stayEl = state && !state.visit.regular && !profileKey && (
    <section className="g-stay">
      <h3>{g('stayT')}</h3>
      <p className="g-muted">{g('stayS')}</p>
      <label className="g-field">{g('name')}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="given-name" placeholder={g('namePh')} /></label>
      <label className="g-field">E-Mail<input type="email" value={stayEmail} onChange={(e) => setStayEmail(e.target.value)} autoComplete="email" placeholder={g('emailPh')} /></label>
      <label className="g-check"><input type="checkbox" checked={stayOk} onChange={(e) => setStayOk(e.target.checked)} /><span>{g('stayConsent', { r: r.name })}</span></label>
      <button className="g-btn ghost" disabled={busy} onClick={saveProfile}>{g('stayBtn')}</button>
    </section>
  );
  const termsEl = termsOpen && (
    <div className="g-sheet-bg" onClick={() => setTermsOpen(false)}>
      <div className="g-sheet" role="dialog" aria-label={g('termsT')} onClick={(e) => e.stopPropagation()}>
        <h2 className="g-h sm">{g('termsT')}</h2>
        <p className="g-muted">{g('termsTxt', { imp: r.imprint || r.name })}</p>
        {profileKey && <button className="g-link" onClick={() => { forgetMe(); setTermsOpen(false); }}>{g('forgetMe')}</button>}
        <button className="g-btn" onClick={() => setTermsOpen(false)}>{g('close')}</button>
      </div>
    </div>
  );

  // --- gracias (visita cerrada)
  if (closed && state) {
    return (
      <div className="g-root" style={themeVars(r.theme)}>
        {header}
        <main className="g-col g-pad g-thanks">
          <p className="g-eb">{g('checkedout', { n: table })}</p>
          <h2 className="g-h">{g('thanks')}</h2>
          <p className="g-muted">{g('thanksTxt', { name: state.visit.guest_name ? ', ' + state.visit.guest_name : '' })}</p>
          <h3 className="g-fbq">{g('fbQ')}</h3>
          <div className="g-stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} aria-label={g('stars', { n })} className={(fbStars || state.visit.rating || 0) >= n ? 'on' : ''} onClick={() => rate(n)}>
                <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8 5.7 21.4l1.5-7.1L1.8 9.4 9 8.6z" /></svg>
              </button>
            ))}
          </div>
          {fbSent ? <p className="g-fb-ok" role="status">{g('fbSent')}</p> : (
            <div className="g-fb">
              <label htmlFor="g-fb-text">{g('fbImprove')}</label>
              <textarea id="g-fb-text" rows={3} maxLength={600} placeholder={g('fbPh')} value={fbText} onChange={(e) => setFbText(e.target.value)} />
              {state.visit.regular
                ? <label className="g-check"><input type="checkbox" checked={fbProfile} onChange={(e) => setFbProfile(e.target.checked)} /> {g('fbProfile')}</label>
                : <p className="g-muted g-small">{g('fbAnon')}</p>}
              <button className="g-btn" disabled={busy} onClick={sendFeedback}>{g('fbSend')}</button>
              {state.visit.rating && !fbText && <p className="g-muted">{g('rated')}</p>}
            </div>
          )}
          {stayEl}
          <button className="g-btn ghost" onClick={newVisit}>{g('newvisit')}</button>
          {nearbyEl(g('whereNow'), g('nearRest', { r: r.name }))}
        </main>
        {termsEl}
        {toastEl}
      </div>
    );
  }

  // --- check-in (solo si se llega con el QR de una mesa)
  const showCheckin = canOrder && stateLoaded && !checkedIn && screen === 'menu' && !!qrKey;

  // --- chat
  const chatEl = state && (
    <main className="g-col g-pad g-chat-wrap">
      <div className="g-chatwho"><span className="g-av">{waiter[0]?.toUpperCase()}</span><div><b>{waiter}</b><span>{g('waiterRole')}</span></div></div>
      <div className="g-chat">
        {state.messages.filter((m) => m.sender !== 'system').map((m) => (
          <div key={m.id} className={`g-bub ${m.sender === 'guest' ? 'me' : 'them'}`}>
            <p>{m.phrase_key ? g(m.phrase_key, m.phrase_args || {}) : (m.sender === 'staff' && m.translation?.[lang]) || m.body}</p>
            {!m.phrase_key && m.sender === 'staff' && m.translation?.[lang] && <small className="g-orig">{m.body}</small>}
            <time>{timeHM(m.created_at)}</time>
          </div>
        ))}
        {!state.messages.some((m) => m.sender !== 'system') && <p className="g-muted g-center-t">{g('chatEmpty', { w: waiter })}</p>}
      </div>
      <div className="g-compose">
        <div className="g-chips">{GUEST_QUICK.map((k) => <button key={k} onClick={() => sendMessage(k)}>{g(k)}</button>)}</div>
        <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }}>
          <input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} placeholder={g('msgPh', { w: waiter })} aria-label={g('msg')} />
          <button className="g-btn sm" disabled={!msg.trim()}>{g('send')}</button>
        </form>
      </div>
    </main>
  );

  // --- cuenta
  const tipPct = billRequested ? (state?.visit.tip_percent ?? 0) : tip;
  const withTip = (c: number) => c + Math.round(c * tipPct / 100);
  const mineLines = bill.lines.filter((l) => (mine[l.key] || 0) > 0).map((l) => ({ l, q: Math.min(mine[l.key], l.qty) }));
  const mineSum = mineLines.reduce((a, { l, q }) => a + Math.round(l.cents / l.qty) * q, 0);
  const perHead = Math.ceil(withTip(bill.sum) / Math.max(1, splitN));
  const splitEl = state && bill.lines.length > 0 && (
    <section className="g-split">
      <div className="g-tip"><span>{g('splitT')}</span>
        <div className="g-seg">{(['none', 'equal', 'mine'] as const).map((m) => (
          <button key={m} className={splitMode === m ? 'on' : ''} onClick={() => { setSplitMode(m); setSplitSent(false); if (m === 'equal') setSplitN((n) => (n === 2 && state.visit.guests > 1 ? state.visit.guests : n)); }}>{g(m === 'none' ? 'splitNone' : m === 'equal' ? 'splitEqual' : 'splitMine')}</button>
        ))}</div>
      </div>
      {splitMode === 'equal' && (
        <div className="g-split-box">
          <div className="g-row">{g('splitPeople')}
            <div className="g-step">
              <button onClick={() => setSplitN((n) => Math.max(2, n - 1))} aria-label={g('less')}>−</button><b>{splitN}</b>
              <button className="p" onClick={() => setSplitN((n) => Math.min(20, n + 1))} aria-label={g('more')}>+</button>
            </div>
          </div>
          <div className="g-line total"><span /><span>{g('splitEach')}</span><span className="pr">{eur(perHead)}</span></div>
          <button className="g-btn ghost" disabled={busy || splitSent} onClick={() => sendSplit(g('splitMsgEqual', { n: splitN, e: eur(perHead), t: eur(withTip(bill.sum)) }))}>{splitSent ? g('splitSentT') : g('splitSend')}</button>
        </div>
      )}
      {splitMode === 'mine' && (
        <div className="g-split-box">
          <p className="g-muted">{g('splitMineS')}</p>
          {bill.lines.map((l) => {
            const q = Math.min(mine[l.key] || 0, l.qty);
            return (
              <div className="g-line" key={l.key}>
                <span className="q">{q}/{l.qty}</span><span>{dishName(l.id, l.name)}</span>
                <div className="g-step sm">
                  <button onClick={() => { setSplitSent(false); setMine((m) => ({ ...m, [l.key]: Math.max(0, q - 1) })); }} aria-label={g('less')}>−</button>
                  <button className="p" onClick={() => { setSplitSent(false); setMine((m) => ({ ...m, [l.key]: Math.min(l.qty, q + 1) })); }} aria-label={g('more')}>+</button>
                </div>
                <span className="pr">{eur(Math.round(l.cents / l.qty) * q)}</span>
              </div>
            );
          })}
          <div className="g-line total"><span /><span>{g('splitMyShare')}</span><span className="pr">{eur(withTip(mineSum))}</span></div>
          {mineSum > 0 && <p className="g-muted">{g('splitRest', { e: eur(withTip(bill.sum - mineSum)) })}</p>}
          <button className="g-btn ghost" disabled={busy || splitSent || !mineSum} onClick={() => sendSplit(g('splitMsgMine', {
            l: mineLines.map(({ l, q }) => `${q}× ${dishName(l.id, l.name)}`).join(', '), e: eur(withTip(mineSum)),
          }))}>{splitSent ? g('splitSentT') : g('splitSend')}</button>
        </div>
      )}
      {splitMode !== 'none' && <p className="g-legal">{g('splitLegal')}</p>}
    </section>
  );
  const billEl = state && (
    <main className="g-col g-pad">
      <p className="g-eb">{g('checkout', { n: table })}</p>
      <h2 className="g-h">{g('bill')}</h2>
      {bill.lines.length ? bill.lines.map((l, i) => (
        <div className="g-line" key={i}><span className="q">{l.qty}×</span><span>{dishName(l.id, l.name)}</span><span className="pr">{eur(l.cents)}</span></div>
      )) : <p className="g-muted">{g('nothing')}</p>}
      {bill.lines.length > 0 && <>
        <div className="g-line sub"><span /><span>{g('subtotal')}</span><span className="pr">{eur(bill.sum)}</span></div>
        {bill.vat7 > 0 && <div className="g-line vat"><span /><span>{g('vat7')}</span><span className="pr">{eur(bill.vat7)}</span></div>}
        {bill.vat19 > 0 && <div className="g-line vat"><span /><span>{g('vat19')}</span><span className="pr">{eur(bill.vat19)}</span></div>}
        {!billRequested && (
          <div className="g-tip"><span>{g('tip')}</span>
            <div className="g-seg">{[0, 5, 10, 15].map((p) => <button key={p} className={tip === p ? 'on' : ''} onClick={() => setTip(p)}>{p ? `${p} %` : '–'}</button>)}</div>
          </div>
        )}
        <div className="g-line total"><span /><span>{g('total')}</span><span className="pr">{eur(bill.sum + Math.round(bill.sum * (billRequested ? state.visit.tip_percent : tip) / 100))}</span></div>
        <p className="g-legal">{g('preview')}</p>
        {splitEl}
        {!billRequested && (
          <div className="g-tip"><span>{g('payWhere')}</span>
            <div className="g-seg">{(['table', 'counter'] as const).map((p) => <button key={p} className={payAt === p ? 'on' : ''} onClick={() => setPayAt(p)}>{g(p === 'table' ? 'payTable' : 'payCounter')}</button>)}</div>
          </div>
        )}
        {billRequested ? (
          <>
            {state.visit.pay_at === 'counter'
              ? <div className="g-info"><b>{g('counterB')}</b>{g('counterT')}</div>
              : <div className="g-info"><b>{g('comingB', { w: waiter })}</b>{g('comingT')}</div>}
            {stayEl}
            {nearbyEl(g('eveningT'), g('eveningS'))}
            <button className="g-card-btn" onClick={() => setScreen('chat')}><b>{g('askB', { w: waiter })}</b><span>{g('askS')}</span></button>
          </>
        ) : (
          <button className="g-btn" disabled={busy} onClick={requestBill}>{g('billreq')}</button>
        )}
      </>}
    </main>
  );

  // --- carta
  const visibleCats = cats.filter((c) => items.some((i) => i.category_id === c.id && shown(i)));
  const menuAllergens = [...new Set(items.flatMap((i) => i.allergens))].filter((k) => /^[A-N]$/.test(k)).sort();
  const alName = (k: string) => g(`al_${k}`);
  const blocks = guestBlocks(r.theme.blocks);
  const secLayout = (id: string) => (r.theme.cat_layout && r.theme.cat_layout[id]) || r.theme.layout || 'fotos';
  const menuEl = (
    <main className={`g-col g-d-${r.theme.density || 'normal'}`}>
      {showCheckin && (
        <section className="g-pad g-checkin">
          <p className="g-eb">{g('scanned')}</p>
          <h2 className="g-h">{g('welcome', { r: r.name })}</h2>
          <p className="g-muted">{g('checkinTxt', { n: table })}</p>
          <label className="g-field">{g('name')}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoComplete="given-name" placeholder={g('namePh')} /></label>
          <div className="g-row">{g('people')}
            <div className="g-step">
              <button onClick={() => setPeople((p) => Math.max(1, p - 1))} aria-label={g('less')}>−</button><b>{people}</b>
              <button className="p" onClick={() => setPeople((p) => Math.min(20, p + 1))} aria-label={g('more')}>+</button>
            </div>
          </div>
          <label className="g-check"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
            <span>{g('accept')} <button type="button" className="g-link" onClick={() => setTermsOpen(true)}>{g('acceptLink')}</button></span></label>
          <button className="g-btn" disabled={busy || !accepted} onClick={checkIn}>{g('checkin')}</button>
          <p className="g-legal"><b>{g('paperB')}</b> {g('paperT', { w: g('noWaiter') })}</p>
        </section>
      )}
      {canOrder && !qrKey && !checkedIn && stateLoaded && <div className="g-info g-pad-x">{g('badTable')}</div>}
      {!canOrder && table && r.plan !== 'mesa' && <div className="g-info g-pad-x">{g('noOrdering')}</div>}
      {checkedIn && state && state.orders.length > 0 && (
        <section className="g-pad-x g-status">
          {state.orders.filter((o) => o.status !== 'served' && o.status !== 'cancelled').map((o) => (
            <div key={o.id} className={`g-st s-${o.status}`}><b>{g('order')} #{o.number}</b> {g(STATUS_KEY[o.status], { w: waiter })}</div>
          ))}
        </section>
      )}
      {blocks.map((b) => {
        switch (b.k) {
          case 'avoid': return <Fragment key="avoid">
      {menuAllergens.length > 0 && (
        <div className="g-avoid-bar g-pad-x">
          <button className={`g-avoid-btn ${avoid.length ? 'on' : ''}`} onClick={() => setAvoidOpen(true)} aria-haspopup="dialog">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8z" /></svg>
            {g('avoidBtn')}{avoid.length > 0 && <i>{avoid.length}</i>}
          </button>
          {avoid.length > 0 && <span className="g-muted">{g('avoidOk', { n: items.filter(fits).length, t: items.length })}</span>}
        </div>
      )}
          </Fragment>;
          case 'cats': return <Fragment key="cats">
      <nav className="g-cats" aria-label="Kategorien">
        {visibleCats.map((c) => (
          <a key={c.id} href={`#c-${c.id}`} className={activeCat === c.id ? 'on' : ''} onClick={() => setActiveCat(c.id)}>{tx(c.name, lang)}</a>
        ))}
      </nav>
          </Fragment>;
          case 'menu': return <Fragment key="menu">
      {visibleCats.map((c) => (
        <section key={c.id} id={`c-${c.id}`} className={`g-sec g-style-${secLayout(c.id)}`}>
          <h2>{tx(c.name, lang)}</h2>
          {items.filter((i) => i.category_id === c.id && shown(i)).map((i) => {
            const q = cart[i.id] || 0;
            const bad = hits(i);
            return (
              <article key={i.id} className={`g-item ${i.sold_out ? 'out' : ''} ${bad.length ? 'avoid' : ''}`}>
                {i.photo_url && !['kompakt', 'text'].includes(secLayout(c.id)) && <img className="g-ph" src={i.photo_url} alt="" width={104} height={104} loading="lazy" decoding="async" />}
                <div className="g-item-body">
                  <h3>{itemName(i)}</h3>
                  <p>{tx(i.description, lang)}</p>
                  <div className="g-tags">
                    {i.vegetarian && <span className="veg" title="vegetarisch">{i.vegan ? 'vegan' : 'veg'}</span>}
                    {bad.length > 0 && <span className="warn">⚠ {g('avoidHas', { a: bad.map(alName).join(', ') })}</span>}
                    {i.allergens.length > 0 && <span className="al" title={i.allergens.map(alName).join(', ')}>{i.allergens.join(', ')}</span>}
                  </div>
                  <div className="g-item-foot">
                    <b>{eur(i.price_cents)}</b>
                    {i.sold_out ? <span className="g-out">{g('soldout')}</span> : checkedIn && !billRequested && (
                      q ? (
                        <div className="g-step">
                          <button onClick={() => setCart((c) => ({ ...c, [i.id]: q - 1 }))} aria-label={g('less')}>−</button><b>{q}</b>
                          <button className="p" onClick={() => setCart((c) => ({ ...c, [i.id]: q + 1 }))} aria-label={g('more')}>+</button>
                        </div>
                      ) : <button className="g-add" aria-label={g('add', { n: itemName(i) })} onClick={() => setCart((c) => ({ ...c, [i.id]: 1 }))}>+</button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ))}
          </Fragment>;
          case 'info': return <Fragment key="info">
      <p className="g-legal g-pad-x">{g('allerg')}</p>
      <p className="g-legal g-pad-x">{g('privacy', { imp: r.imprint || r.name })} <button type="button" className="g-link" onClick={() => setTermsOpen(true)}>{g('termsT')}</button></p>
      <p className="g-sig">{g('sig')} <b>abWeb</b> solutions</p>
          </Fragment>;
          case 'cover': return (
            <section key="cover" className="g-cover">
              {b.img && <img src={b.img} alt="" className="g-cover-img" />}
              {(tx(b.title, lang) || tx(b.text, lang)) && <div className="g-pad-x g-cover-txt">{tx(b.title, lang) && <h2 className="g-h">{tx(b.title, lang)}</h2>}{tx(b.text, lang) && <p className="g-muted">{tx(b.text, lang)}</p>}</div>}
            </section>
          );
          case 'highlights': {
            const hl = (b.items || []).map((id) => itemById[id]).filter((i): i is MenuItem => !!i && shown(i));
            if (!hl.length) return null;
            return (
              <section key="highlights" className="g-hl">
                <h2 className="g-pad-x">{tx(b.title, lang) || g('hlTitle')}</h2>
                <div className="g-hl-row">{hl.map((i) => (
                  <a key={i.id} href={`#c-${i.category_id}`} className="g-hl-card">
                    {i.photo_url && <img src={i.photo_url} alt="" loading="lazy" decoding="async" />}
                    <b>{itemName(i)}</b><span>{eur(i.price_cents)}</span>
                  </a>
                ))}</div>
              </section>
            );
          }
          case 'hours': return tx(b.text, lang) ? (
            <section key="hours" className="g-pad-x g-hours"><h2>{tx(b.title, lang) || g('hoursTitle')}</h2><p>{tx(b.text, lang)}</p></section>
          ) : null;
          case 'social': {
            const L = b.links || {};
            const ls = ([['instagram', 'Instagram'], ['facebook', 'Facebook'], ['web', 'Website']] as const).filter(([k]) => /^https:\/\//.test(L[k] || ''));
            return ls.length ? (
              <section key="social" className="g-pad-x g-social">{ls.map(([k, l]) => <a key={k} href={L[k]} target="_blank" rel="noopener noreferrer">{l}</a>)}</section>
            ) : null;
          }
          default: return null;
        }
      })}
    </main>
  );

  return (
    <div className={`g-root ${checkedIn ? 'has-nav' : ''}`} style={themeVars(r.theme)}>
      {header}
      {offlineEl}
      {screen === 'menu' && menuEl}
      {screen === 'chat' && chatEl}
      {screen === 'bill' && billEl}

      {screen === 'menu' && cartCount > 0 && !cartOpen && (
        <button className="g-cartbar" onClick={() => setCartOpen(true)}>
          <span className="n">{cartCount}</span><span>{g('viewOrder')}</span><b>{eur(cartSum)}</b>
        </button>
      )}
      {cartOpen && (
        <div className="g-sheet-bg" onClick={() => setCartOpen(false)}>
          <div className="g-sheet" role="dialog" aria-label={g('yourOrder')} onClick={(e) => e.stopPropagation()}>
            <h2 className="g-h sm">{g('yourOrder')}</h2>
            <p className="g-muted">{g('goesTo', { n: table, w: waiter })}</p>
            {cartLines.length ? cartLines.map(([id, q]) => (
              <div className="g-line" key={id}>
                <span className="q">{q}×</span><span>{itemName(itemById[id])}</span>
                <div className="g-step sm">
                  <button onClick={() => setCart((c) => ({ ...c, [id]: q - 1 }))} aria-label={g('less')}>−</button>
                  <button className="p" onClick={() => setCart((c) => ({ ...c, [id]: q + 1 }))} aria-label={g('more')}>+</button>
                </div>
                <span className="pr">{eur(itemById[id].price_cents * q)}</span>
              </div>
            )) : <p className="g-muted">{g('noneSel')}</p>}
            {suggestions.length > 0 && (
              <div className="g-fits">
                <p className="g-eb">{g('fitsT')}</p>
                <div className="g-fits-row">
                  {suggestions.map((i) => (
                    <button key={i.id} className="g-fit" onClick={() => setCart((c) => ({ ...c, [i.id]: 1 }))} aria-label={g('add', { n: itemName(i) })}>
                      {i.photo_url && <img src={i.photo_url} alt="" width={44} height={44} loading="lazy" />}
                      <span><b>{itemName(i)}</b><small>{eur(i.price_cents)}</small></span><em aria-hidden="true">+</em>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label className="g-field">{g('noteL')}<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} placeholder={g('notePh')} /></label>
            <div className="g-line total"><span /><span>{g('sum')}</span><span className="pr">{eur(cartSum)}</span></div>
            <button className="g-btn" disabled={busy || !cartLines.length} onClick={sendOrder}>{g('sendOrder')}</button>
          </div>
        </div>
      )}

      {avoidOpen && (
        <div className="g-sheet-bg" onClick={() => setAvoidOpen(false)}>
          <div className="g-sheet" role="dialog" aria-label={g('avoidT')} onClick={(e) => e.stopPropagation()}>
            <h2 className="g-h sm">{g('avoidT')}</h2>
            <p className="g-muted">{g('avoidS')}</p>
            <div className="g-avoid-chips">
              {menuAllergens.map((k) => (
                <button key={k} className={avoid.includes(k) ? 'on' : ''} aria-pressed={avoid.includes(k)} onClick={() => toggleAvoid(k)}>
                  <b>{k}</b> {alName(k)}
                </button>
              ))}
            </div>
            <label className="g-check"><input type="checkbox" checked={avoidHide} onChange={(e) => setHide(e.target.checked)} /><span>{g('avoidHide')}</span></label>
            {avoid.length > 0 && <p className="g-muted">{g('avoidOk', { n: items.filter(fits).length, t: items.length })}</p>}
            <div className="g-row">
              <button className="g-link" disabled={!avoid.length} onClick={() => { setAvoid([]); store.set('abg:avoid', null); }}>{g('avoidClear')}</button>
              <button className="g-btn sm" onClick={() => setAvoidOpen(false)}>{g('avoidDone')}</button>
            </div>
          </div>
        </div>
      )}
      {termsEl}
      {checkedIn && (
        <nav className="g-nav" aria-label="Navigation">
          {(['menu', 'chat', 'bill'] as Screen[]).map((s) => (
            <button key={s} className={screen === s ? 'on' : ''} onClick={() => setScreen(s)}>
              <span aria-hidden="true">{s === 'menu' ? '☰' : s === 'chat' ? '💬' : '🧾'}</span>
              {g(`nav_${s}`)}
              {s === 'chat' && unread > 0 && screen !== 'chat' && <i className="dot">{unread}</i>}
            </button>
          ))}
        </nav>
      )}
      {toastEl}
    </div>
  );
}

const KIND_ICON: Record<string, string> = { bar: '🍸', music: '🎷', culture: '🎭', market: '🧺', cinema: '🎬', other: '📍' };

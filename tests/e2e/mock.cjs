// Backend falso de Supabase para probar la interfaz (el contenedor no llega a supabase.co)
const fx = require('./fixtures.json');
const db = {
  restaurants: [{ ...fx.restaurant, active: true }], menu_categories: fx.cats.map(c => ({ ...c, restaurant_id: 'r1', active: true })),
  menu_items: fx.items.map(i => ({ ...i, restaurant_id: 'r1' })), nearby_places: fx.nearby.map(n => ({ ...n, restaurant_id: 'r1', active: true })),
  tables: fx.tables, staff: fx.staff, platform_admins: [{ user_id: 'u9' }], visits: [], orders: [], order_items: [], messages: [], guest_profiles: [], guest_profile_keys: [], visit_feedback: [],
  restaurant_access: [{ restaurant_id: 'r1', handed_over_at: null, support_until: null }], access_log: [],
};
let seq = 1; const id = p => `${p}${seq++}`; const now = () => new Date().toISOString();
function filt(rows, params) {
  for (const [k, v] of params) {
    if (['select', 'order', 'limit', 'offset'].includes(k)) continue;
    const [op, ...rest] = v.split('.'); const val = rest.join('.');
    rows = rows.filter(r => {
      const x = r[k] === null || r[k] === undefined ? 'null' : String(r[k]);
      if (op === 'eq') return x === val;
      if (op === 'neq') return x !== val;
      if (op === 'gte') return x >= val;
      if (op === 'lt') return x < val;
      if (op === 'in') return val.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/"/g, '')).includes(x);
      return true;
    });
  }
  const o = params.get('order');
  if (o) { const [f, dir] = o.split('.'); rows = [...rows].sort((a, b) => (a[f] > b[f] ? 1 : a[f] < b[f] ? -1 : 0) * (dir === 'desc' ? -1 : 1)); }
  return rows;
}
function visitByToken(t) { return db.visits.find(v => v.guest_token === t); }
function insertOrder(v, items, note, source, staff) {
  if (db.restaurants[0].plan !== 'mesa') throw new Error('ordering_disabled');
  const num = db.orders.length + 1;
  const o = { id: id('o'), restaurant_id: 'r1', visit_id: v.id, table_id: v.table_id, number: num, source, created_by: staff, status: source === 'waiter' ? 'accepted' : 'new', note, created_at: now(), accepted_at: source === 'waiter' ? now() : null, ready_at: null, served_at: null };
  for (const l of items) {
    const it = db.menu_items.find(i => i.id === l.item_id);
    if (it.sold_out) throw new Error('sold_out:' + it.id);
    db.order_items.push({ id: id('oi'), order_id: o.id, restaurant_id: 'r1', menu_item_id: it.id, name: it.name.de, unit_price_cents: it.price_cents, vat_rate: it.vat_rate, qty: l.qty, station: it.station, note: null });
  }
  db.orders.push(o);
  if (v.status === 'bill_requested') v.status = 'open';
  return o.id;
}
const rpc = {
  guest_open(a) {
    if (!a.p_accept) throw new Error('terms_required');
    if (db.restaurants[0].plan !== 'mesa') throw new Error('ordering_disabled');
    const t = db.tables.find(t => t.number === a.p_table && t.qr_key === a.p_key);
    if (!t) throw new Error('invalid_table');
    let v = db.visits.find(v => v.table_id === t.id && v.status !== 'closed');
    if (v) return { token: v.guest_token, joined: true };
    const k = db.guest_profile_keys.find(x => x.key === a.p_profile_key && x.active); const pr = k && db.guest_profiles.find(x => x.id === k.profile_id && x.confirmed_at);
    if (pr) pr.visits++;
    v = { id: id('v'), restaurant_id: 'r1', table_id: t.id, waiter_id: 's1', guest_token: id('tok'), guest_name: a.p_name || (pr && pr.name) || null, guests: a.p_guests, language: a.p_lang, opened_by: 'guest', status: 'open', tip_percent: 0, rating: null, created_at: now(), bill_requested_at: null, closed_at: null, guest_profile_id: pr ? pr.id : null, pay_at: null };
    v._regular = pr ? pr.name : null;
    db.visits.push(v);
    db.messages.push({ id: id('m'), restaurant_id: 'r1', visit_id: v.id, sender: 'system', staff_id: null, phrase_key: 'sys_checkin', phrase_args: { name: a.p_name || '', guests: a.p_guests }, body: null, read_by_staff: false, created_at: now() });
    return { token: v.guest_token, joined: false, regular_name: v._regular };
  },
  guest_state(a) {
    const v = visitByToken(a.p_token); if (!v) return null;
    const t = db.tables.find(t => t.id === v.table_id);
    return { visit: { status: v.status, guest_name: v.guest_name, guests: v.guests, table: t.number, waiter: 'Carmen', tip_percent: v.tip_percent, rating: v.rating, pay_at: v.pay_at || null, regular: !!v.guest_profile_id, created_at: v.created_at },
      orders: db.orders.filter(o => o.visit_id === v.id).map(o => ({ id: o.id, number: o.number, status: o.status, source: o.source, created_at: o.created_at, items: db.order_items.filter(i => i.order_id === o.id).map(i => ({ item_id: i.menu_item_id, name: i.name, qty: i.qty, unit_price_cents: i.unit_price_cents, vat_rate: i.vat_rate })) })),
      messages: db.messages.filter(m => m.visit_id === v.id).map(m => ({ ...m, staff: m.staff_id ? 'Carmen' : null })) };
  },
  guest_place_order(a) { return insertOrder(visitByToken(a.p_token), a.p_items, a.p_note, 'guest', null); },
  guest_send_message(a) { const v = visitByToken(a.p_token); db.messages.push({ id: id('m'), restaurant_id: 'r1', visit_id: v.id, sender: 'guest', staff_id: null, phrase_key: a.p_phrase_key, phrase_args: null, body: a.p_body, read_by_staff: false, created_at: now() }); return null; },
  // igual que la base de datos (migración 6): la llave queda pendiente hasta pulsar el enlace del correo
  guest_save_profile(a) {
    const v = visitByToken(a.p_token); if (!a.p_consent) throw new Error('consent_required');
    if ((v.email_requests || 0) >= 3) throw new Error('too_many'); v.email_requests = (v.email_requests || 0) + 1;
    let pr = db.guest_profiles.find(x => x.email === a.p_email.toLowerCase());
    if (!pr) { pr = { id: 'gp' + Math.random().toString(36).slice(2, 7), restaurant_id: 'r1', email: a.p_email.toLowerCase(), name: a.p_name, visits: 1, last_visit_at: now(), consent_at: now(), created_at: now(), note: null, confirmed_at: null }; db.guest_profiles.push(pr); }
    const key = 'pk' + Math.random().toString(36).slice(2, 9);
    db.guest_profile_keys.push({ key, profile_id: pr.id, visit_id: v.id, active: false, confirm_token: '11111111-2222-3333-4444-' + (555555555555 + db.guest_profile_keys.length) });
    return key;
  },
  guest_confirm(a) {
    const k = db.guest_profile_keys.find(x => x.confirm_token === a.p_token); if (!k) return null;
    k.active = true; const p = db.guest_profiles.find(x => x.id === k.profile_id); p.confirmed_at = p.confirmed_at || now();
    const v = db.visits.find(x => x.id === k.visit_id); if (v && !v.guest_profile_id && v.status !== 'closed') v.guest_profile_id = p.id;
    return { restaurant: 'Casa Lucía', slug: 'casalucia', name: p.name, language: 'es', key: k.key };
  },
  guest_forget(a) {
    const k = db.guest_profile_keys.find(x => x.key === a.p_profile_key); if (!k) return null;
    if (!k.active) { db.guest_profile_keys = db.guest_profile_keys.filter(x => x !== k); return null; }
    db.guest_profiles = db.guest_profiles.filter(x => x.id !== k.profile_id); return null;
  },
  staff_regular(a) { const v = db.visits.find(x => x.id === a.p_visit); const pr = v && db.guest_profiles.find(x => x.id === v.guest_profile_id && x.confirmed_at); return pr ? { id: pr.id, name: pr.name, visits: pr.visits, since: pr.created_at, note: pr.note, favorites: ['Paella de Marisco'] } : null; },
  guest_request_bill(a) { const v = visitByToken(a.p_token); v.status = 'bill_requested'; v.pay_at = a.p_pay_at || 'table'; v.tip_percent = a.p_tip_percent; db.messages.push({ id: id('m'), restaurant_id: 'r1', visit_id: v.id, sender: 'system', phrase_key: 'sys_bill', phrase_args: { tip: a.p_tip_percent }, body: null, read_by_staff: false, created_at: now() }); return null; },
  guest_rate(a) { return rpc.guest_feedback({ p_token: a.p_token, p_stars: a.p_stars }); },
  guest_feedback(a) {
    const v = visitByToken(a.p_token); const stars = Math.max(1, Math.min(5, a.p_stars | 0)); v.rating = stars;
    const pr = a.p_with_profile && db.guest_profiles.find(x => x.id === v.guest_profile_id && x.confirmed_at);
    let f = db.visit_feedback.find(x => x.visit_id === v.id);
    if (!f) { f = { id: id('fb'), restaurant_id: 'r1', visit_id: v.id, profile_id: null, comment: null, language: v.language, created_at: now(), status: 'neu', note: null, note_by: null, note_at: null }; db.visit_feedback.push(f); }
    f.rating = stars; if (a.p_comment) f.comment = String(a.p_comment).slice(0, 600); if (pr) f.profile_id = pr.id; if (stars <= 3) f.status = 'neu';
    return null;
  },
  staff_feedback_list() {
    return db.visit_feedback.slice().reverse().map(f => {
      const v = db.visits.find(x => x.id === f.visit_id); const p = db.guest_profiles.find(x => x.id === f.profile_id);
      return { ...f, note_by: f.note_by ? 'Lucía' : null, profile: p ? { name: p.name, visits: p.visits || 1 } : null,
        visit: { table: (db.tables.find(t => t.id === v.table_id) || {}).number, waiter: 'Carmen', guests: v.guests, created_at: v.created_at, bill_requested_at: v.bill_requested_at, closed_at: v.closed_at, tip_percent: v.tip_percent },
        orders: db.orders.filter(o => o.visit_id === v.id).map(o => ({ ...o, items: db.order_items.filter(i => i.order_id === o.id).map(i => ({ name: i.name, qty: i.qty })) })),
        day_avg_ready: 18 };
    });
  },
  staff_feedback_save(a) { const f = db.visit_feedback.find(x => x.id === a.p_id); f.note = a.p_note || null; f.status = a.p_done ? 'erledigt' : 'neu'; f.note_at = now(); f.note_by = 's2'; return null; },
  staff_set_order_status(a) { const o = db.orders.find(o => o.id === a.p_order); o.status = a.p_status; if (a.p_status === 'accepted') o.accepted_at = now(); return null; },
  staff_send_message(a) { db.messages.push({ id: id('m'), restaurant_id: 'r1', visit_id: a.p_visit, sender: 'staff', staff_id: 's1', phrase_key: a.p_phrase_key, phrase_args: null, body: a.p_body, read_by_staff: true, created_at: now() }); return null; },
  staff_mark_read(a) { db.messages.filter(m => m.visit_id === a.p_visit).forEach(m => m.read_by_staff = true); return null; },
  staff_close_visit(a) { const v = db.visits.find(v => v.id === a.p_visit); v.status = 'closed'; v.closed_at = now(); db.messages = db.messages.filter(m => m.visit_id !== v.id); v.guest_name = null; return null; },
  staff_open_visit(a) { let v = db.visits.find(v => v.table_id === a.p_table && v.status !== 'closed'); if (!v) { v = { id: id('v'), restaurant_id: 'r1', table_id: a.p_table, waiter_id: 's1', guest_token: id('tok'), guest_name: null, guests: a.p_guests, language: 'de', opened_by: 'waiter', status: 'open', tip_percent: 0, created_at: now() }; db.visits.push(v); } return v.id; },
  staff_place_order(a) { return insertOrder(db.visits.find(v => v.id === a.p_visit), a.p_items, a.p_note, 'waiter', 's1'); },
  admin_overview() {
    return db.restaurants.map(r => {
      const a = db.restaurant_access.find(x => x.restaurant_id === r.id) || {}; const setup = !a.handed_over_at;
      return { ...r, handed_over_at: a.handed_over_at || null, support_until: a.support_until && a.support_until > now() ? a.support_until : null, created_at: r.created_at || now(),
        staff: setup ? db.staff.filter(x => x.restaurant_id === r.id && x.active !== false).length : null,
        tables: setup ? db.tables.filter(x => (x.restaurant_id || 'r1') === r.id).length : null,
        items: setup ? db.menu_items.filter(x => x.restaurant_id === r.id).length : null };
    });
  },
  admin_hand_over(a) { const x = db.restaurant_access.find(r => r.restaurant_id === a.p_restaurant); if (x.handed_over_at) throw new Error('already_handed_over'); x.handed_over_at = now(); x.support_until = null; db.access_log.push({ id: seq++, restaurant_id: a.p_restaurant, at: now(), action: 'handed_over', detail: null }); return x.handed_over_at; },
  admin_set_restaurant(a) { const r = db.restaurants.find(r => r.id === a.p_restaurant); if (a.p_plan) r.plan = a.p_plan; if (a.p_active !== null && a.p_active !== undefined) r.active = a.p_active; return null; },
  owner_grant_support(a) { const x = db.restaurant_access.find(r => r.restaurant_id === a.p_restaurant); if (!x.handed_over_at) throw new Error('not_handed_over'); x.support_until = new Date(Date.now() + (a.p_hours || 24) * 3600e3).toISOString(); db.access_log.push({ id: seq++, restaurant_id: a.p_restaurant, at: now(), action: 'support_granted', detail: x.support_until.slice(0, 16).replace('T', ' ') }); return x.support_until; },
  owner_revoke_support(a) { db.restaurant_access.find(r => r.restaurant_id === a.p_restaurant).support_until = null; db.access_log.push({ id: seq++, restaurant_id: a.p_restaurant, at: now(), action: 'support_revoked', detail: null }); return null; },
  // Como la migración 10: admin de plataforma → admin; personal → su rol; si no, nadie.
  portal_whoami() {
    if (db.platform_admins.some(x => x.user_id === current.id)) return { kind: 'admin' };
    const st = db.staff.find(x => x.user_id === current.id && x.active !== false);
    if (st) return { kind: st.role === 'owner' ? 'owner' : st.role, restaurant_id: st.restaurant_id };
    return { kind: 'none' };
  },
  staff_set_sold_out(a) { db.menu_items.find(i => i.id === a.p_item).sold_out = a.p_sold_out; return null; },
};
function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
const exp = Math.floor(Date.now() / 1000) + 3600;
const users = { 'carmen@test': 'u1', 'lucia@test': 'u2', 'kueche@test': 'u3', 'admin@test': 'u9', 'neu@test': 'u10' };
const meta = { u10: { must_change_password: true } };
const mkUser = (email) => ({ id: users[email] || 'u1', aud: 'authenticated', role: 'authenticated', email, app_metadata: {}, user_metadata: meta[users[email]] || {}, created_at: now() });
const calls = [];
const fn = {
  'staff-admin'(b) {
    calls.push(b);
    if (b.action === 'create_staff') { const sid = 'sx' + Math.random().toString(36).slice(2, 7); db.staff.push({ id: sid, restaurant_id: b.restaurant_id, user_id: id('u'), display_name: b.display_name, role: b.role, email: b.email, active: true }); return { staff_id: sid, email: b.email, password: 'abcd-efgh-jkmn', existing: false }; }
    if (b.action === 'reset_password') return { email: 'carmen@test', password: 'pqrs-tuvw-xyz2' };
    if (b.action === 'create_restaurant') {
      if (db.restaurants.some(r => r.slug === b.slug)) { const e = new Error('slug_taken'); e.status = 409; throw e; }
      const rid = id('r'); db.restaurants.push({ ...db.restaurants[0], id: rid, slug: b.slug, name: b.name, plan: b.plan, city: b.city, active: true });
      for (let i = 1; i <= b.tables; i++) db.tables.push({ id: id('t'), restaurant_id: rid, number: i, seats: 4, qr_key: 'k' + i });
      db.staff.push({ id: id('s'), restaurant_id: rid, user_id: id('u'), display_name: b.owner_name, role: 'owner', email: b.owner_email, active: true });
      db.restaurant_access.push({ restaurant_id: rid, handed_over_at: null, support_until: null });
      return { restaurant_id: rid, slug: b.slug, email: b.owner_email, password: 'owne-rpas-swd2', existing: false };
    }
  },
};
const mkJwt = (u) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, role: 'authenticated', exp, aud: 'authenticated', email: u.email })}.sig`;
let current = mkUser('carmen@test');
async function install(context) {
  // tiempo real: se acepta la conexión y no se contesta (la app sigue con su consulta de respaldo)
  if (context.routeWebSocket) await context.routeWebSocket(/supabase\.co\/realtime/, () => {});
  await context.route(/supabase\.co\/(rest|auth|realtime|storage|functions)\//, async (route) => {
    const req = route.request(); const u = new URL(req.url());
    const send = (status, body) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (u.pathname.startsWith('/auth/v1/token')) { current = mkUser(JSON.parse(req.postData() || '{}').email || 'carmen@test'); return send(200, { access_token: mkJwt(current), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user: current }); }
    if (u.pathname.startsWith('/auth/v1/user')) {
      if (req.method() === 'PUT') { const b = JSON.parse(req.postData() || '{}'); current = { ...current, user_metadata: { ...current.user_metadata, ...(b.data || {}) } }; meta[current.id] = current.user_metadata; }
      return send(200, current);
    }
    const f = u.pathname.match(/^\/functions\/v1\/([\w-]+)/);
    if (f) { try { return send(200, fn[f[1]](JSON.parse(req.postData() || '{}'))); } catch (e) { return send(e.status || 400, { error: e.message }); } }
    if (u.pathname.startsWith('/storage/v1/object/')) return send(200, { Key: u.pathname.replace('/storage/v1/object/', ''), Id: 'x' });
    if (u.pathname.startsWith('/auth/v1/logout')) return send(204, {});
    const m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)/);
    if (m) {
      try { return send(200, rpc[m[1]](JSON.parse(req.postData() || '{}'))); }
      catch (e) { return send(400, { code: 'P0001', message: e.message, details: null, hint: null }); }
    }
    const t = u.pathname.match(/^\/rest\/v1\/(\w+)/);
    if (t) {
      const method = req.method();
      if (method === 'POST') {
        const body = JSON.parse(req.postData() || '[]'); const arr = Array.isArray(body) ? body : [body];
        const ins = arr.map(r => ({ id: id(t[1].slice(0, 2)), active: true, sold_out: false, ...r })); (db[t[1]] ||= []).push(...ins); return send(201, ins);
      }
      if (method === 'PATCH') { const patch = JSON.parse(req.postData() || '{}'); const rows = filt(db[t[1]] || [], u.searchParams); rows.forEach(r => Object.assign(r, patch)); return send(200, rows); }
      if (method === 'DELETE') { const rows = filt(db[t[1]] || [], u.searchParams); db[t[1]] = db[t[1]].filter(r => !rows.includes(r)); return send(200, rows); }
      const rows = filt(db[t[1]] || [], u.searchParams);
      if ((req.headers()['accept'] || '').includes('vnd.pgrst.object')) {
        if (!rows.length) return send(406, { code: 'PGRST116', message: 'no rows', details: 'The result contains 0 rows' });
        return send(200, rows[0]);
      }
      return send(200, rows);
    }
    return route.abort();
  });
}
module.exports = { install, db, calls, rpc };

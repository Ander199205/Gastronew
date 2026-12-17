/* Prueba de rangos del portal de prueba: entra con cada rango y comprueba que solo ve lo suyo.
   Uso: en portal-prueba/ arrancar `python3 -m http.server 8765` y, en otra terminal, `node pruebas/rangos.cjs`.
   Necesita Playwright con Chromium. Sale con código 1 si algo falla. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765/';
const res = []; const ok = (rango, que, bien, extra = '') => res.push({ rango, que, bien: !!bien, extra });
async function entrar(ctx, file, email) {
  const p = await ctx.newPage(); await p.goto(BASE + file); await p.waitForTimeout(1000);
  await p.fill('input[type=email]', email); await p.fill('input[type=password]', 'x'); await p.click('button[type=submit], form button'); await p.waitForTimeout(1000);
  const c = await p.$('input[autocomplete="one-time-code"], input[inputmode="numeric"]'); if (c) { await c.fill('123456'); await p.keyboard.press('Enter'); await p.waitForTimeout(1300); }
  return p;
}
const ir = async (p, h, ms = 500) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(ms); return p.evaluate(() => S.view); };
const JEFE = ['#/gastro', '#/team', '#/links', '#/finanzen', '#/sicherheit', '#/personal', '#/kunden', '#/cc', '#/home'];
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  // 1. Super Admin: no entra en un servicio entregado sin permiso; en montaje solo lo de montar
  let a = await entrar(ctx, 'admin.html', 'info@abwebsolutions.cloud');
  await a.evaluate(() => localStorage.setItem('abweb-soporte', '{}'));
  await ir(a, '#/restaurantes', 1200);
  await a.click('main [data-gogastro][data-as="pizzeria"]'); await a.waitForTimeout(1800);
  ok('Super Admin', 'No ve un restaurante entregado sin permiso', !(await a.evaluate(() => S.como)) && await a.isVisible('.rg-block'));
  await a.click('[data-rg="ok"]').catch(() => {}); await ir(a, '#/restaurantes', 1000);
  await a.click('main [data-gogastro][data-as="trattoria"]'); await a.waitForTimeout(1800);
  const tabs = await a.$$eval('main [data-gat]', x => x.map(y => y.dataset.gat).sort().join(','));
  ok('Super Admin', 'En montaje solo ve Carta, Diseño, Mesas y Puesta en marcha', tabs === 'design,karte,setup,tische', tabs);
  ok('Super Admin', 'En montaje no abre Comunicación del cliente', (await ir(a, '#/cc', 700)) === 'gastro');
  await a.evaluate(() => verComo(S.perfil.usuario.cliente_id)); await a.waitForTimeout(1200); await a.close();
  // 2. Soporte concedido por el cliente: entra, con aviso; al quitarlo, fuera
  let c = await entrar(ctx, 'gastro.html', 'marco@example.com'); await ir(c, '#/sicherheit', 900);
  ok('Cliente', 'Tiene «Zugriff von abWeb» en Sicherheit', await c.isVisible('.rg-zug'));
  ok('Cliente', 'Tiene «Links & Zugänge»', (await ir(c, '#/links', 700)) === 'links');
  await c.close();
  a = await entrar(ctx, 'admin.html', 'info@abwebsolutions.cloud');
  await a.evaluate(() => localStorage.setItem('abweb-soporte', JSON.stringify({ pizzeria: { until: Date.now() + 3600e3, log: [] } })));
  await ir(a, '#/restaurantes', 1200); await a.click('main [data-gogastro][data-as="pizzeria"]'); await a.waitForTimeout(1800);
  ok('Super Admin', 'Con permiso de soporte entra y lo ve avisado', (await a.evaluate(() => S.rgModo)) === 'soporte' && await a.isVisible('.rg-modo'));
  await a.evaluate(() => localStorage.setItem('abweb-soporte', '{}')); await ir(a, '#/home', 1500);
  ok('Super Admin', 'Al quitar el permiso, sale solo', !(await a.evaluate(() => S.como)));
  await a.close();
  // 3. Empleados: solo lo suyo
  for (const [file, em, esperado] of [['cliente.html', 'sabine@ellicare-beispiel.de', null], ['gastro.html', 'luca@trattoria-beispiel.de', 'meineapp'], ['gastro.html', 'paolo@trattoria-beispiel.de', 'meineapp']]) {
    const p = await entrar(ctx, file, em); const inicio = await p.evaluate(() => S.view); const vistos = [];
    for (const h of JEFE) { const v = await ir(p, h); if (v === h.slice(2) && h !== '#/' + inicio) vistos.push(h); }
    ok('Mitarbeiter ' + em.split('@')[0], 'No abre páginas del jefe (' + JEFE.length + ' direcciones)', !vistos.length && (!esperado || inicio === esperado), vistos.join(' '));
    ok('Mitarbeiter ' + em.split('@')[0], 'No ve «Dateien & Lieferungen», «Links» ni «Zugriff»', !(await p.$('aside.rail a[href="#/docs"], aside.rail a[href="#/links"]')) && !(await p.$('.rg-zug')));
    await p.evaluate(() => typeof salir === 'function' && salir()); await p.close();
  }
  // 4. Servicio no contratado
  const j = await entrar(ctx, 'cliente.html', 'chefin@ellicare-beispiel.de'); await ir(j, '#/cc', 700);
  ok('Cliente', 'Un servicio no contratado sale «No incluido en tu plan»', await j.isVisible('.rg-nope')); await j.close();
  await b.close();
  const w = Math.max(...res.map(r => r.rango.length));
  res.forEach(r => console.log((r.bien ? '✓' : '✗') + ' ' + r.rango.padEnd(w) + '  ' + r.que + (r.bien || !r.extra ? '' : '  → ' + r.extra)));
  const mal = res.filter(r => !r.bien).length; console.log(`\n${res.length - mal} de ${res.length} bien`); process.exit(mal ? 1 : 0);
})();

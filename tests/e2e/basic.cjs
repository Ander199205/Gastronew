// Paket Basic ('carta'): nur Speisekarte. Gäste und Personal können nicht bestellen.
const { chromium } = require('playwright');
const { install, db } = require('./mock.cjs');
require('fs').mkdirSync(__dirname + '/shots', { recursive: true });
const B = 'http://localhost:4173';
const seen = (l) => l.first().waitFor({ timeout: 6000 }).then(() => true, () => false);
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FAIL: ') + m); if (!c) process.exitCode = 1; };
(async () => {
  db.restaurants[0].plan = 'carta';
  const browser = await chromium.launch();
  const errors = [];

  // Gast: sieht die Karte, aber keinen Check-in und keinen Warenkorb
  const gCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE' });
  await install(gCtx);
  const g = await gCtx.newPage();
  g.on('pageerror', (e) => errors.push('guest: ' + e.message));
  await g.goto(`${B}/r/casalucia/mesa/7?k=key7`);
  ok(await seen(g.getByText('Bestellungen über das Handy sind hier nicht aktiv')), 'Basic: el cliente ve el aviso de que no se pide por el móvil');
  ok(await seen(g.getByText('Bruschetta')), 'Basic: el cliente ve la carta');
  ok((await g.locator('.g-add').count()) === 0, 'Basic: sin botones para añadir platos');
  await g.screenshot({ path: `${__dirname}/shots/60-basic-gast.png` });

  // Personal: nur Karte, QR-Codes und Verwaltung
  const sCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await install(sCtx);
  const s = await sCtx.newPage();
  s.on('pageerror', (e) => errors.push('staff: ' + e.message));
  await s.goto(`${B}/app`);
  await s.fill('input[type=email]', 'lucia@test'); await s.fill('input[type=password]', 'x');
  await s.click('button.s-btn.primary');
  await s.locator('.s-basic-note').waitFor({ timeout: 8000 }).catch(() => {});
  const tabs = (await s.locator('.s-tabs').innerText()).replace(/\s+/g, ' ');
  ok(!/Tische|Bestellungen|Küche/.test(tabs) && /Karte/.test(tabs), 'Basic: pestañas del personal sin mesas, pedidos ni cocina: ' + tabs);
  ok(await seen(s.locator('.s-basic-note')), 'Basic: aviso del plan en la app del personal');
  await s.goto(`${B}/app/bestellungen`);
  await s.waitForTimeout(600);
  ok(/\/app\/karte$/.test(s.url()), 'Basic: /app/bestellungen lleva a la carta');
  await s.screenshot({ path: `${__dirname}/shots/61-basic-personal.png` });

  ok(db.orders.length === 0 && db.visits.length === 0, 'Basic: no se ha creado ninguna mesa ni pedido');
  ok(errors.length === 0, 'sin errores de página ' + errors.join(' | '));
  db.restaurants[0].plan = 'mesa';
  await browser.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });

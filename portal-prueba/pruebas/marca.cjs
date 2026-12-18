const {chromium,devices}=require('playwright');
const ok=(c,m)=>{ if(!c) throw new Error('FALLO: '+m); console.log('ok -',m); };
(async()=>{const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({viewport:{width:1366,height:900}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto(''+require('path').resolve(__dirname,'..').replace(/^/,'file://')+'/cliente.html');await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.reload();await p.waitForTimeout(800);
await p.fill('input[type=email]','info@bekeen-beispiel.de');await p.fill('input[type=password]','x');await p.keyboard.press('Enter');await p.waitForTimeout(900);
const c=await p.$('input[inputmode=numeric], input[autocomplete=one-time-code], input[name=codigo]');if(c){await c.fill('123456');await p.keyboard.press('Enter');await p.waitForTimeout(1500);}
await p.evaluate(()=>location.hash='#/adresse');await p.waitForTimeout(700);
ok(await p.$('[data-mk-tab=marke]'),'pestaña Marke en Eigener Auftritt');
await p.click('[data-mk-tab=marke]');await p.waitForTimeout(500);
ok(await p.$('.mk-todo'),'vista «así se ve en todas partes»');
await p.screenshot({path:'/tmp/claude-0/e2e/ux/mk-marke.png',fullPage:true});
// creador de logo
await p.click('[data-mk-crea] summary');await p.fill('#mk-lg-txt','BK');await p.click('[data-mk-simb=blatt]');await p.waitForTimeout(300);
await p.click('[data-mk-shape=rund]');await p.waitForTimeout(300);
await p.click('[data-mk=lg-usar]');await p.waitForTimeout(800);
const logo=await p.evaluate(()=>window.abwebMarca.marca().logo);ok(logo.startsWith('data:image/png')||logo.startsWith('data:image/svg'),'logo creado y aplicado ('+logo.slice(0,22)+')');
// color
await p.$eval('#mk-col',e=>{e.value='#0f766e';e.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(400);
ok(await p.evaluate(()=>window.abwebMarca.marca().col)==='#0f766e','color guardado');
// la invitación y la página de acceso leen la misma marca
ok(await p.evaluate(()=>ecBrand(ecDB(),ecCid()).col==='#0f766e' && !!ecBrand(ecDB(),ecCid()).logo),'acceso e invitación usan el mismo logo y color');
// datos fiscales con IBAN mal
await p.fill('#mk-f-razon','Be-keen Services GmbH');await p.fill('#mk-f-addr','Musterstraße 1\n74072 Heilbronn');await p.fill('#mk-f-iban','XX');await p.click('[data-mk-form=firma] button.primary');await p.waitForTimeout(300);
ok(!(await p.evaluate(()=>window.abwebMarca.marca().f.iban)),'IBAN incorrecta no se guarda');
await p.fill('#mk-f-iban','DE89 3704 0044 0532 0130 00');await p.click('[data-mk-form=firma] button.primary');await p.waitForTimeout(400);
ok((await p.evaluate(()=>window.abwebMarca.marca().f.iban)).startsWith('DE89'),'datos de empresa guardados');
// documentos: falta Steuernummer
await p.click('[data-mk-tab=doks]');await p.waitForTimeout(400);await p.click('[data-mk-doc=rechnung]');await p.waitForTimeout(400);
ok(await p.isVisible('.mk-falta'),'factura sin Steuernummer avisa de lo que falta');
await p.click('[data-mk-kopf=band]');await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/claude-0/e2e/ux/mk-doks.png'});
// emails
await p.click('[data-mk-tab=mails]');await p.waitForTimeout(400);await p.click('[data-mk-mail=rechnung]');await p.waitForTimeout(300);
await p.fill('#mk-m-betreff','Deine Rechnung {nummer}');await p.click('[data-mk-form=mail] button.primary');await p.waitForTimeout(300);
ok(await p.evaluate(()=>window.abwebMarca.marca().mails.rechnung.betreff)==='Deine Rechnung {nummer}','plantilla de email guardada');
await p.click('[data-mk=test]');await p.waitForTimeout(800);
ok(await p.isVisible('.mk-st-prueba'),'«Test an mich» queda en el registro como prueba');
await p.click('[data-mk-dev=mobil]');await p.waitForTimeout(300);
await p.screenshot({path:'/tmp/claude-0/e2e/ux/mk-mails.png'});
// volver a pestañas existentes
await p.click('[data-ect=mail]');await p.waitForTimeout(400);ok(await p.isVisible('#ec-prev'),'la pestaña de invitación sigue funcionando');
// presupuesto con la marca
await p.evaluate(()=>location.hash='#/angebote');await p.waitForTimeout(900);
const r=await p.evaluate(async()=>{const j=await portal('angebote.crear',{nombre:'Lena Sonne',email:'lena@example.com',gueltig_tage:30,posiciones:[{bezeichnung:'Test',preis:100,menge:1}]});return j&&j.ok?j.datos.vista.includes('mk-a4'):JSON.stringify(j).slice(0,200)});
ok(r===true,'presupuesto nuevo sale con la marca: '+r);
// versiones
ok(await p.evaluate(()=>window.abwebMarca.marca().versiones.length)>0,'versiones para volver atrás');
ok(!errs.length,'sin errores JS '+errs.join(' | '));
// móvil
const m=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const q=await m.newPage();q.on('pageerror',e=>errs.push(e.message));
await q.goto(''+require('path').resolve(__dirname,'..').replace(/^/,'file://')+'/cliente.html');await q.waitForTimeout(800);
const c2=await q.$('input[type=email]');if(c2){await q.fill('input[type=email]','info@bekeen-beispiel.de');await q.fill('input[type=password]','x');await q.keyboard.press('Enter');await q.waitForTimeout(900);const cc=await q.$('input[inputmode=numeric], input[autocomplete=one-time-code], input[name=codigo]');if(cc){await cc.fill('123456');await q.keyboard.press('Enter');await q.waitForTimeout(1500);}}
await q.evaluate(()=>{location.hash='#/adresse'});await q.waitForTimeout(600);await q.click('[data-mk-tab=marke]');await q.waitForTimeout(600);
ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'móvil sin desbordar');
await q.screenshot({path:'/tmp/claude-0/e2e/ux/mk-mob.png'});
console.log('MARCA: todo ok');await b.close();})().catch(e=>{console.log(e.message);process.exit(1)});

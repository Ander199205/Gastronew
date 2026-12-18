const {chromium}=require('playwright');
const ok=(c,m)=>{ if(!c) throw new Error('FALLO: '+m); console.log('ok -',m); };
(async()=>{const b=await chromium.launch();const errs=[];
for (const vp of [{width:1366,height:900},{width:390,height:844}]) {
const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto('file://'+require('path').resolve(__dirname,'..')+'/admin.html');await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.reload();await p.waitForTimeout(900);
await p.fill('input[type=email]','info@abwebsolutions.cloud');await p.fill('input[type=password]','x');await p.keyboard.press('Enter');await p.waitForTimeout(900);
const c=await p.$('input[inputmode=numeric], input[autocomplete=one-time-code], input[name=codigo]');if(c){await c.fill('123456');await p.keyboard.press('Enter');await p.waitForTimeout(1500);}
ok(await p.$('a[href="#/svc-cfg"]'),'menú «Configurar servicios» '+vp.width);
await p.evaluate(()=>location.hash='#/svc-cfg');await p.waitForTimeout(1500);
const clis=await p.$$eval('[data-sv-cli]',x=>x.map(b=>b.dataset.svCli));ok(clis.length>0,'clientes: '+clis.join(','));
if(clis.includes('bekeen')){await p.click('[data-sv-cli=bekeen]');await p.waitForTimeout(400);}
// KI WhatsApp ligado a Comunicación
const wa=await p.$('[data-sv-ki=whatsapp][data-sv-m=auto]');
if(wa){await wa.click();await p.waitForTimeout(400);ok(await p.evaluate(()=>ccDB().emp.bekeen.modo)==='AI_ACTIVE','WhatsApp: modo cambiado también en Comunicación');}
// teléfono
await p.check('[data-sv-ki-on=telefon]');await p.waitForTimeout(400);await p.fill('#sv-telefon-n','Lea Telefon');await p.click('[data-sv-kiform=telefon] button.primary');await p.waitForTimeout(400);
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('abweb-prueba-svc-v1'))[S.svCli].ki.telefon.nombre)==='Lea Telefon','asistente de teléfono guardado');
// Büro
await p.click('[data-sv-tab=buero]');await p.waitForTimeout(400);await p.click('[data-sv-paso=mahnung][data-sv-m=yo]');await p.waitForTimeout(300);
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('abweb-prueba-svc-v1'))[S.svCli].pasos.mahnung.modo)==='yo','paso del Büro-Autopilot a «lo hago yo»');
await p.click('[data-sv-pre=auto]');await p.waitForTimeout(400);
ok(await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('abweb-prueba-svc-v1'))[S.svCli].pasos).every(x=>x.modo==='auto')),'ajuste rápido: todo automático');
// SEO
await p.click('[data-sv-tab=seo]');await p.waitForTimeout(400);await p.fill('#sv-kw','DJ Heilbronn');await p.click('[data-sv-kwadd] button');await p.waitForTimeout(400);
await p.fill('[data-sv-kwpos="0"]','7');await p.dispatchEvent('[data-sv-kwpos="0"]','change');await p.waitForTimeout(400);
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('abweb-prueba-svc-v1'))[S.svCli].seo.kw[0].pos)==='7','palabra clave con posición');
// GEO
await p.click('[data-sv-tab=geo]');await p.waitForTimeout(400);await p.fill('#sv-geo-q','Wer ist der beste DJ in Heilbronn?');await p.click('[data-sv-geoadd] button');await p.waitForTimeout(400);
ok(await p.$('a[href^="https://www.perplexity.ai/search?q=Wer"]'),'enlace para preguntar en Perplexity');
await p.selectOption('[data-sv-geo="0"][data-ia=chatgpt]','si');await p.waitForTimeout(400);
ok((await p.textContent('.sv-geo-n')).trim()==='1/4','GEO apuntado 1/4');
const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);ok(!over,'sin desbordar');
await p.screenshot({path:'/tmp/claude-0/e2e/ux/sv-'+vp.width+'.png',fullPage:vp.width<500});
await p.click('[data-sv-tab=buero]');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/claude-0/e2e/ux/sv-buero-'+vp.width+'.png'});
await ctx.close();}
ok(!errs.length,'sin errores JS '+errs.join(' | '));await b.close();})().catch(e=>{console.error(e.message);process.exit(1)});

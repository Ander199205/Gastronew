const {chromium}=require('playwright');
const ok=(c,m)=>{ if(!c) throw new Error('FALLO: '+m); console.log('ok -',m); };
(async()=>{const b=await chromium.launch();const errs=[];
for (const vp of [{width:1366,height:900},{width:390,height:844}]) {
const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.goto('file://'+require('path').resolve(__dirname,'..')+'/admin.html');await p.evaluate(()=>{localStorage.clear();sessionStorage.clear()});await p.reload();await p.waitForTimeout(900);
await p.fill('input[type=email]','info@abwebsolutions.cloud');await p.fill('input[type=password]','x');await p.keyboard.press('Enter');await p.waitForTimeout(900);
const c=await p.$('input[inputmode=numeric], input[autocomplete=one-time-code], input[name=codigo]');if(c){await c.fill('123456');await p.keyboard.press('Enter');await p.waitForTimeout(1500);}
ok(await p.$('a[href="#/marke"]'),'enlace «Meine Marke» en el menú del Super Admin '+vp.width);
await p.evaluate(()=>location.hash='#/marke');await p.waitForTimeout(700);
ok(await p.$('.mk [data-mk-form=firma]'),'página de marca abierta');
ok(await p.evaluate(()=>window.abwebMarca.marca().f.razon)==='abWeb solutions','datos de abWeb ya rellenados');
await p.$eval('#mk-col',e=>{e.value='#0b3d91';e.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(400);
ok(await p.evaluate(()=>(ecDB().brand||{}).abweb.col)==='#0b3d91','color guardado en la marca de abWeb (no en un cliente)');
await p.click('[data-mk-tab=doks]');await p.waitForTimeout(400);ok(await p.$('.mk [data-mk-doc]'),'Dokumente');
await p.click('[data-mk-tab=mails]');await p.waitForTimeout(400);ok(await p.$('.mk [data-mk-mail]'),'E-Mails');
const over=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);ok(!over,'sin desbordar');
await p.screenshot({path:'/tmp/claude-0/e2e/ux/mk-admin-'+vp.width+'.png'});
await ctx.close();}
ok(!errs.length,'sin errores JS '+errs.join(' | '));await b.close();})().catch(e=>{console.error(e.message);process.exit(1)});

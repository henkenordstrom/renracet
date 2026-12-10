// Casta från mobilen: storbilden på en liggande mobil, knapparna bakom ⚙, stoppa kräver två tryck, sidan som döljs under loppet.
const pw = require('./pw');
(async()=>{const b=await pw.chromium.launch({executablePath:pw.exe});const errs=[];const ok=(n,v)=>{console.log(n,v);if(!v)errs.push('FEL: '+n)};
const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const tv=await c.newPage();tv.on('pageerror',e=>errs.push(String(e)));
await tv.goto('http://localhost:8080/index.html');await tv.waitForTimeout(500);
await tv.click('#set-btn');await tv.click('#mode-tour');await tv.fill('#hc','2');await tv.fill('#tmin','40');await tv.fill('#tmax','45');await tv.click('.tabs [data-tab=mob]');await tv.fill('#db','localhost:9000');await tv.click('#db-go');await tv.waitForTimeout(600);await tv.click('#set-close');
const url=await tv.$eval('#qr-img',e=>e.dataset.u);
await tv.click('#tv');await tv.waitForTimeout(600);
ok('inget att skrolla', await tv.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1));
ok('knapparna gömda', !(await tv.isVisible('#draw2')) && await tv.isVisible('#castb'));
const ps=[];for(const n of ['Anna','Bosse','Cissi','Dag','Eva','Fia']){const cc=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});const p=await cc.newPage();p.on('pageerror',e=>errs.push(n+e));await p.goto(url);await p.waitForTimeout(200);await p.fill('#nm',n);await p.click('#jf button');ps.push(p);}
await tv.waitForTimeout(2000);
await tv.click('#castb');ok('⚙ visar knapparna', await tv.isVisible('#draw2'));
await tv.click('#draw2');await tv.waitForTimeout(800);ok('knapparna gömdes efter tryck', !(await tv.isVisible('#go')));
await tv.click('#castb');await tv.click('#go');let go=true;ps.forEach(p=>(async()=>{while(go){try{await p.dispatchEvent('#tap','pointerdown',{},{timeout:200})}catch(e){};await p.waitForTimeout(150).catch(()=>{})}})());
await tv.waitForTimeout(5000);
await tv.click('#castb');await tv.click('#stop');await tv.waitForTimeout(200);ok('stoppa frågar först och panelen är kvar', await tv.isVisible('#stop') && (await tv.textContent('#stop')).includes('igen'));
await tv.evaluate(()=>castUi(false));
await tv.evaluate(()=>{const v=s=>Object.defineProperty(document,'visibilityState',{value:s,configurable:true});v('hidden');document.dispatchEvent(new Event('visibilitychange'));v('visible');document.dispatchEvent(new Event('visibilitychange'));});
ok('notis när sidan varit dold', (await tv.textContent('#diag')).includes('dold'));
await tv.waitForSelector('#ov:not([hidden])',{timeout:60000});go=false;await tv.waitForTimeout(2500);
ok('vidare-knappen gömd i resultatet', !(await tv.isVisible('#res-next')));
await tv.click('#castb');await tv.waitForTimeout(200);await tv.screenshot({path:pw.shots+'/casta-resultat.png'});
await tv.click('#res-next');await tv.waitForTimeout(500);ok('vidare till heat 1', await tv.$eval('#ov',e=>e.hidden) && (await tv.textContent('#now-t')).includes('Heat 1'));
await tv.screenshot({path:pw.shots+'/casta-heat.png'});
console.log(errs);await b.close();process.exit(errs.length?1:0);})();

const { chromium } = require('./pw');
(async()=>{const b=await chromium.launch({executablePath:require('./pw').exe});
const errs=[];const watch=(pg,n)=>{pg.on('pageerror',e=>errs.push(n+': '+e));pg.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&errs.push(n+': '+m.text()))};
const tv=await b.newPage({viewport:{width:1920,height:1080}});watch(tv,'tv');
await tv.goto('http://localhost:8080/index.html');await tv.waitForTimeout(500);
await tv.click('#set-btn');await tv.click('#mode-tour');await tv.fill('#hc','2');await tv.fill('#tmin','30');await tv.fill('#tmax','40');

await tv.click('.tabs [data-tab=mob]');await tv.fill('#db','localhost:9000');await tv.click('#db-go');await tv.waitForTimeout(800);await tv.click('#set-close');
const url=await tv.$eval('#qr-img',e=>e.dataset.u);
const phones=[];for(const n of ['Anna','Bosse','Cissi','Dan','Eva']){const c=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});const p=await c.newPage();watch(p,n);await p.goto(url);await p.waitForTimeout(400);await p.fill('#nm',n);await p.click('#jf button');phones.push(p);}
await tv.waitForTimeout(1500);await tv.screenshot({path:require('./pw').shots+'/r-reg.png',fullPage:true});
await phones[0].screenshot({path:require('./pw').shots+'/r-ph-reg.png'});
await tv.click('#draw2');await tv.waitForTimeout(800);
console.log(await tv.$eval('#heats',e=>e.innerText.replace(/\n/g,' | ')));
await tv.click('#tv');await tv.waitForTimeout(600);await tv.mouse.click(5,500);
await tv.keyboard.press('Space');await tv.waitForTimeout(3300);
let go=true;const tapper=async(pg,ms)=>{while(go){try{await pg.dispatchEvent('#tap','pointerdown',{},{timeout:200});}catch(e){} await pg.waitForTimeout(ms).catch(()=>{});}};
phones.forEach((p,i)=>tapper(p,60+i*40));
await tv.waitForTimeout(2500);await tv.screenshot({path:require('./pw').shots+'/r-race.png'});
await tv.waitForSelector('#ov:not([hidden])',{timeout:40000});go=false;
await tv.waitForTimeout(800);await tv.screenshot({path:require('./pw').shots+'/r-done.png'});
for(let i=0;i<5;i++){console.log(i, (await phones[i].$eval('main',e=>e.innerText)).replace(/\n/g,' | '));}
// late joiner
const c=await b.newContext({viewport:{width:390,height:800}});const late=await c.newPage();await late.goto(url);await late.waitForTimeout(400);await late.fill('#nm','Sen');await late.click('#jf button');await late.waitForTimeout(800);
console.log('late', (await late.$eval('main',e=>e.innerText)).replace(/\n/g,' | '));

await tv.click('#res-next').catch(()=>{});await tv.keyboard.press('Escape');await tv.click('#tv').catch(()=>{});await tv.waitForTimeout(500);
console.log('open-reg visible', await tv.isVisible('#open-reg'), 'draw in settings hidden', await tv.$eval('#draw',e=>e.hidden));
await tv.click('#open-reg');await tv.waitForTimeout(200);console.log('btn', await tv.textContent('#open-reg'));
await tv.click('#open-reg');await tv.waitForTimeout(3500);
console.log('tv', await tv.textContent('#now-t'), '| late', (await late.$eval('main',e=>e.innerText)).replace(/\n/g,' | '));
console.log('chips', await tv.$eval('#chips',e=>e.innerText.replace(/\n/g,' ')));
await tv.click('#draw2');await tv.waitForTimeout(800);console.log('after close', await tv.textContent('#now-t'), await tv.isVisible('#open-reg'));
await tv.screenshot({path:require('./pw').shots+'/r-open.png'});
console.log(errs);await b.close();})();

const { chromium } = require('./pw');
(async()=>{const b=await chromium.launch({executablePath:require('./pw').exe});
const errs=[];const tv=await b.newPage({viewport:{width:1600,height:900}});tv.on('pageerror',e=>errs.push(String(e)));
await tv.goto('http://localhost:8080/index.html');await tv.waitForTimeout(500);
await tv.click('#set-btn');await tv.click('#mode-single');await tv.fill('#tmin','20');await tv.fill('#tmax','30');
await tv.click('.tabs [data-tab=mob]');await tv.fill('#db','localhost:9000');await tv.click('#db-go');await tv.waitForTimeout(500);await tv.click('#set-close');
const url=await tv.$eval('#qr-img',e=>e.dataset.u);
const c=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>errs.push('ph '+e));
await p.goto(url);await p.waitForTimeout(400);await p.fill('#nm','Henrik');await p.click('#jf button');
await tv.waitForTimeout(1200);await tv.click('#draw2');await tv.waitForTimeout(400);
for(let r=0;r<2;r++){
await tv.click('#go');await tv.waitForTimeout(3500+5000);
await tv.screenshot({path:require('./pw').shots+'/f-idle'+r+'.png'});
const done=await tv.$eval('#ov',e=>!e.hidden);console.log('run',r,'finished without taps?',done);
let go=true;(async()=>{while(go){try{await p.dispatchEvent('#tap','pointerdown',{},{timeout:200})}catch(e){};await p.waitForTimeout(60).catch(()=>{})}})();
await tv.waitForSelector('#ov:not([hidden])',{timeout:30000});go=false;console.log('finished after taps', await tv.$eval('#res',e=>e.innerText.split('\n').slice(0,4).join(' ')));
await tv.waitForTimeout(500);await tv.click('#res-redo'); await tv.click('#res-redo');await tv.waitForTimeout(500);}
console.log(errs);await b.close();})();

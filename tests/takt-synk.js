const { chromium } = require('./pw');
(async()=>{const b=await chromium.launch({executablePath:require('./pw').exe,args:['--autoplay-policy=no-user-gesture-required']});
const errs=[];const tv=await b.newPage({viewport:{width:1600,height:900}});tv.on('pageerror',e=>errs.push(String(e)));
await tv.goto('http://localhost:8080/index.html');await tv.waitForTimeout(500);
await tv.click('#set-btn');await tv.click('#mode-single');await tv.click('.tabs [data-tab=ctrl]');await tv.click('[data-g=h][data-c=beat]');await tv.click('.tabs [data-tab=fmt]');
await tv.fill('#tmin','40');await tv.fill('#tmax','45');
await tv.click('.tabs [data-tab=mob]');await tv.fill('#db','localhost:9000');await tv.click('#db-go');await tv.waitForTimeout(500);
console.log('adelay visible', await tv.$eval('#adelay-w',e=>!e.hidden));
await tv.click('#set-close');
const url=await tv.$eval('#qr-img',e=>e.dataset.u), room=new URL(url).searchParams.get('r');
const c=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>errs.push('ph '+e));
await p.goto(url);await p.waitForTimeout(400);await p.fill('#nm','Henrik');await p.click('#jf button');
await tv.waitForTimeout(1500);await tv.click('#draw2');await tv.waitForTimeout(300);
await tv.click('#go');await tv.waitForTimeout(1500);
const st=await (await fetch(`http://localhost:9000/rooms/${room}/state.json`)).json();console.log('status',st.status,'beatAt in',st.beatAt-Date.now());
await tv.screenshot({path:require('./pw').shots+'/tv-count.png'});
await p.screenshot({path:require('./pw').shots+'/ph-count.png'});
const fbs={};let done=false;tv.waitForSelector('#ov:not([hidden])',{timeout:60000}).then(()=>done=true);
while(!done){const now=Date.now();let nb=st.beatAt+Math.ceil((now-st.beatAt)/500)*500;if(nb<st.beatAt)nb=st.beatAt;await new Promise(r=>setTimeout(r,Math.max(0,nb-Date.now()-3)));
 try{await p.dispatchEvent('#tap','pointerdown',{},{timeout:100});const f=await p.$('#fb');const t=f&&await f.textContent();fbs[t]=(fbs[t]||0)+1;}catch(e){}
 if(nb-st.beatAt===2000){await tv.screenshot({path:require('./pw').shots+'/tv-beat.png'});}if(nb-st.beatAt===3000){await p.waitForTimeout(380);await p.screenshot({path:require('./pw').shots+'/ph-ring.png'});await p.waitForTimeout(80);await p.screenshot({path:require('./pw').shots+'/ph-win.png'});}}
console.log('race finished', JSON.stringify(fbs));
console.log(errs);await b.close();})();

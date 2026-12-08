// Nödläget Slump: renarna springer själva, ingen trycker, loppet går ändå i mål och mobilerna visar placeringen.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [];
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-single'); await tv.click('.tabs [data-tab=fmt]');
  await tv.fill('#tmin', '15'); await tv.fill('#tmax', '20');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(500);
  await tv.click('.tabs [data-tab=ctrl]'); await tv.check('#autoall');
  const pressed = await tv.$$eval('#ctrl-rows [aria-pressed=true]', e => e.map(x => x.dataset.c));
  await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u);
  const ps = [];
  for (const n of ['Henrik', 'Anna']) { const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push('ph ' + e)); await p.goto(url); await p.waitForTimeout(400); await p.fill('#nm', n); await p.click('#jf button'); ps.push(p); }
  await tv.waitForTimeout(1000); await tv.click('#draw2'); await tv.waitForTimeout(500);
  const warmHidden = await tv.$eval('#warm', e => e.hidden);
  await tv.click('#go'); await tv.waitForTimeout(5000);
  const ph = await ps[0].textContent('main'), tapBtn = await ps[0].$('#tap');
  await ps[0].screenshot({ path: pw.shots + '/ph-slump.png' });
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 });
  await ps[0].waitForTimeout(1500); const after = await ps[0].textContent('main');
  const ok = pressed.every(x => x === 'auto') && warmHidden && /Heja på din ren/.test(ph) && !tapBtn && /:a|:e|I mål/.test(after);
  console.log('knappar', pressed, 'uppvärmning dold', warmHidden, 'mobil:', ph.replace(/\s+/g, ' ').slice(0, 120), '| efter:', after.replace(/\s+/g, ' ').slice(0, 60));
  if (!ok) { console.log('FEL'); process.exit(1); }
  console.log(errs); await b.close();
})();

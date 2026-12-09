// En mobil som laddas om mitt i loppet fortsätter från de steg TV:n redan har, och en ren vars mobil dör kommer ändå i mål.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-single'); await tv.fill('#tmin', '30'); await tv.fill('#tmax', '30');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(500); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), ps = [];
  for (const n of ['Henrik', 'Anna']) { const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(url); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); ps.push(p); }
  await tv.waitForTimeout(1500); await tv.click('#draw2'); await tv.waitForTimeout(400); await tv.click('#go'); await tv.waitForTimeout(4500);
  const tap = async (p, n) => { for (let i = 0; i < n; i++) { await p.dispatchEvent('#tap', 'pointerdown'); await p.waitForTimeout(40); } };
  await tap(ps[0], 12); await tap(ps[1], 5); await ps[0].waitForTimeout(800);
  // Henrik's phone reloads, Anna's phone dies
  await ps[0].reload(); await ps[1].close(); await ps[0].waitForTimeout(2500);
  const c = await ps[0].evaluate(() => count); console.log('steg efter omladdning:', c, '|', (await ps[0].$eval('#info', e => e.innerText)).replace(/\n/g, ' '));
  if (c < 12) fail('mobilen började om från noll');
  await tap(ps[0], 20);
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 40000 });
  const res = await tv.$$eval('#res li .n', e => e.map(x => x.textContent)); console.log('resultat:', res.join(', '));
  if (res.join() !== 'Henrik,Anna') fail('fel resultat');
  console.log(errs); await b.close();
})();

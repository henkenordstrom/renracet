// Snö och effekter syns även när datorn har minskad rörelse påslagen (bara Färre effekter stänger av dem),
// en bjällra ringer på TV:n för varje ren i mål, och knappen till slutresultatet ger ingen fanfar eller konfetti.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await (await b.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: process.env.RM || 'reduce' })).newPage(); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-single'); await tv.click('.tabs [data-tab=fmt]'); await tv.fill('#tmin', '15'); await tv.fill('#tmax', '20');
  await tv.click('.tabs [data-tab=ppl]'); await tv.fill('#names', 'Anna\nBosse\nCissi\nDan\nEva'); await tv.click('#draw'); await tv.waitForTimeout(300);
  if (!(await tv.$eval('#set', e => e.hidden))) await tv.click('#set-close');
  const arcs = fx => tv.evaluate(fx => { S.lowfx = fx; let n = 0; const c = document.querySelector('canvas').getContext('2d'), a = c.arc; c.arc = function () { n++; return a.apply(this, arguments); }; paint(0); c.arc = a; S.lowfx = false; return n; }, fx);
  const on = await arcs(false), off = await arcs(true), fl = await tv.evaluate(() => flakes.length);
  console.log('cirklar med effekter', on, 'utan', off, 'snöflingor', fl);
  if (on - off < fl) fail('snön ritas inte när datorn har minskad rörelse');
  await tv.evaluate(() => { window.bells = []; window.fans = 0; window.confs = 0; const fb = finBell, ff = fanfare, fc = confetti; window.finBell = p => { bells.push(p); fb(p); }; window.fanfare = x => { fans++; ff(x); }; window.confetti = x => { confs++; fc(x); }; });
  await tv.click('#go'); await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 });
  const r1 = await tv.evaluate(() => [bells.slice(), fans, confs]); console.log('bjällror', r1[0].join(','), 'fanfar', r1[1], 'konfetti', r1[2]);
  if (r1[0].join() !== '1,2,3,4,5' || r1[1] !== 1 || r1[2] !== 1) fail('fel ljud vid målgång');
  await tv.click('#res-next'); await tv.waitForTimeout(500);
  const r2 = await tv.evaluate(() => [fans, confs, document.getElementById('res').classList.contains('final')]); console.log('efter Visa slutresultatet: fanfar', r2[0], 'konfetti', r2[1], 'slutskärm', r2[2]);
  if (r2[0] !== 1 || r2[1] !== 1 || !r2[2]) fail('slutresultatet ska inte ha fanfar eller konfetti');
  console.log(errs); await b.close();
})();

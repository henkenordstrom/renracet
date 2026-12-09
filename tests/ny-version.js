// Ny version: TV:n märker själv när en nyare version ligger ute och erbjuder omladdning. Hemlig lottar aldrig samma styrsätt två lopp i rad.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  let bump = false;
  await tv.route('**/index.html?check=*', async r => { const res = await r.fetch(); let t = await res.text(); if (bump) t = t.replace(/const VERSION = \d+/, 'const VERSION = 999'); r.fulfill({ response: res, body: t }); });
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(6000);
  if (!(await tv.$eval('#newver', e => e.hidden))) fail('knappen syns fast ingen ny version finns');
  bump = true; await tv.evaluate(() => verCheck()); await tv.waitForTimeout(800);
  const txt = await tv.$eval('#newver', e => e.hidden ? '' : e.textContent); console.log('knapp:', txt);
  if (!/999/.test(txt)) fail('ingen knapp för ny version');
  await tv.click('#newver'); await tv.waitForTimeout(1000); console.log('adress efter klick:', tv.url());
  if (!/v=999/.test(tv.url())) fail('laddade inte om');
  // no repeats: with two steerings ticked, Hemlig must alternate
  const seq = await tv.evaluate(() => { S.randSet = ['math', 'color']; const out = []; for (let i = 0; i < 40; i++) { const p = randDraw(); out.push(p); S.lastCtrl = p; } return out; });
  const rep = seq.some((x, i) => i && x === seq[i - 1]); console.log('40 lottningar i rad, någon upprepning:', rep);
  if (rep) fail('samma styrsätt lottades två gånger i rad');
  console.log(errs); await b.close();
})();

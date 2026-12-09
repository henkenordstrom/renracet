// Hemlig lottar aldrig samma styrsätt två lopp i rad.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  // no repeats: with two steerings ticked, Hemlig must alternate
  const seq = await tv.evaluate(() => { S.randSet = ['math', 'color']; const out = []; for (let i = 0; i < 40; i++) { const p = randDraw(); out.push(p); S.lastCtrl = p; } return out; });
  const rep = seq.some((x, i) => i && x === seq[i - 1]); console.log('40 lottningar i rad, någon upprepning:', rep);
  if (rep) fail('samma styrsätt lottades två gånger i rad');
  console.log(errs); await b.close();
})();

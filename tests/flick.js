// Styrsättet Flick: ett riktigt svep med fingret kastar bollen, ett för svagt kast ger inget,
// mitt-i-kast ger 6 steg, hålen ger 8, och mobilen kommer i mål.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-single'); await tv.fill('#tmin', '30'); await tv.fill('#tmax', '30');
  await tv.click('.tabs [data-tab=ctrl]'); await tv.click('[data-g=h][data-c=flick]');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(500); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u);
  const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push('ph ' + e));
  await p.goto(url); await p.waitForTimeout(400); await p.fill('#nm', 'Henrik'); await p.click('#jf button');
  await tv.waitForTimeout(1200); await tv.click('#draw2'); await tv.waitForTimeout(400); await tv.click('#go'); await tv.waitForTimeout(4500);
  const info = async () => (await p.$eval('#info', e => e.innerText)).replace(/\n/g, ' ');
  const idle = async () => { for (let i = 0; i < 60 && await p.evaluate(() => renTest.flickBusy()); i++) await p.waitForTimeout(100); await p.waitForTimeout(700); };
  // a real swipe with the finger (mouse): quick, upwards from the ball
  const r = await p.$eval('#fcv', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  const sy = await p.evaluate(() => scrollY);
  const cx = r[0] + r[2] / 2, by = r[1] + r[3] * .88;
  await p.mouse.move(cx, by); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(cx, by - i * 30); await p.waitForTimeout(16); } await p.mouse.up();
  await idle(); console.log('riktigt svep:', await p.textContent('#fb'), '|', await info());
  if (!(await p.textContent('#fb'))) fail('svepet kastade ingen boll');
  await p.evaluate(() => renTest.flick(0, -1.2)); await idle(); console.log('för svagt:', await p.textContent('#fb'));
  if (!/svagt|Miss/.test(await p.textContent('#fb'))) fail('ett svagt kast ska inte ge steg');
  await p.screenshot({ path: pw.shots + '/mobil-flick.png' });
  const before = await p.evaluate(() => count); await p.evaluate(() => renTest.flick(0, renTest.flickCenter())); await idle();
  const after = await p.evaluate(() => count); console.log('mitt i:', await p.textContent('#fb'), after - before, 'steg');
  if (after - before !== 6) fail('mitt i ska ge 6 steg');
  // the left corner pocket: aim straight at it with a speed that arrives slowly
  const c0 = await p.evaluate(() => count); await p.evaluate(() => { const dx = .11 - .5, dy = .1 - 1.42, d = Math.hypot(dx, dy), v = Math.sqrt(2 * 2.4 * d + 1.5 * 1.5); renTest.flick(dx / d * v, dy / d * v); }); await idle();
  console.log('hörnhålet:', await p.textContent('#fb'), (await p.evaluate(() => count)) - c0, 'steg');
  if ((await p.evaluate(() => count)) - c0 !== 8) fail('hålet ska ge 8 steg');
  for (let i = 0; i < 10; i++) { if (await p.evaluate(() => !state || state.status !== 'running' || count >= state.need)) break; await p.evaluate(() => renTest.flick(0, renTest.flickCenter())); await idle(); }
  const fin = await p.evaluate(() => [count, document.body.innerText.includes('I MÅL') || (state && state.status === 'done')]); console.log('steg', fin[0], '| i mål på mobilen', fin[1], '| sidan scrollade', (await p.evaluate(() => scrollY)) !== sy);
  if (!fin[1]) fail('kom inte i mål');
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 40000 }); console.log('loppet klart på tv:n');
  console.log(errs); await b.close();
})();

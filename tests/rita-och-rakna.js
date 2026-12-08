// Styrsätten Rita mönster och Räkna rätt: ett slarvigt streck räknas inte, rätt ritat och rätt svar ger steg tills man är i mål.
const pw = require('./pw'), mode = process.argv[2] || 'draw';
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [];
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-single'); await tv.fill('#tmin', '20'); await tv.fill('#tmax', '20');
  await tv.click('.tabs [data-tab=ctrl]'); await tv.click(`[data-g=h][data-c=${mode}]`);
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(500); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u);
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push('ph ' + e));
  await p.goto(url); await p.waitForTimeout(400); await p.fill('#nm', 'Henrik'); await p.click('#jf button');
  await tv.waitForTimeout(1200); await tv.click('#draw2'); await tv.waitForTimeout(400); await tv.click('#go'); await tv.waitForTimeout(4500);
  const info = async () => (await p.$eval('#info', e => e.innerText)).replace(/\n/g, ' ');
  if (mode === 'draw') {
    const stroke = async pts => { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (let i = 1; i < pts.length; i++) { const [a, b2] = pts[i - 1], [x, y] = pts[i]; for (let t = 1; t <= 6; t++) await p.mouse.move(a + (x - a) * t / 6, b2 + (y - b2) * t / 6); } await p.mouse.up(); await p.waitForTimeout(150); };
    const r = await p.$eval('#dcv', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    await stroke([[r[0] + 20, r[1] + 20], [r[0] + 60, r[1] + 30], [r[0] + 40, r[1] + 70]]);
    console.log('slarvigt:', await p.textContent('#fb'), '|', await info());
    await p.waitForTimeout(500);
    await p.screenshot({ path: pw.shots + '/mobil-rita.png' });
    for (let i = 0; i < 8; i++) { if (await p.$('.goal')) break; await stroke(await p.evaluate(() => renTest.drawPath())); console.log('ritat:', await p.textContent('#fb'), '|', await info()); await p.waitForTimeout(300); }
  } else {
    await p.screenshot({ path: pw.shots + '/mobil-' + mode + '.png' });
    const ans = await p.evaluate(() => renTest.mathAnswer()), wrong = await p.$$eval('#mans button', (bs, a) => bs.find(x => x.dataset.v !== a).dataset.v, ans);
    await p.dispatchEvent(`#mans button[data-v="${wrong}"]`, 'pointerdown'); console.log('fel svar:', await p.textContent('#fb'), '|', await info()); await p.waitForTimeout(1300);
    for (let i = 0; i < 8; i++) { if (await p.$('.goal')) break; const a = await p.evaluate(() => renTest.mathAnswer()); await p.dispatchEvent(`#mans button[data-v="${a}"]`, 'pointerdown'); await p.waitForTimeout(250); console.log('svar:', await p.textContent('#fb'), '|', await info()); }
  }
  console.log('i mål på mobilen', !!(await p.$('.goal')));
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 40000 }); console.log('loppet klart på tv:n');
  await p.screenshot({ path: pw.shots + `/mobil-${mode}-mal.png` });
  console.log(errs); await b.close();
})();

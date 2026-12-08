// Uppvärmning: TV:n startar en övning, mobilerna övar nästa styrsätt på riktigt, inget skickas och övningen börjar om efter mål.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [];
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '2');
  await tv.click('.tabs [data-tab=ctrl]'); await tv.click('[data-g=q][data-c=math]');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(500); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r');
  const ph = [];
  for (const n of ['Anna', 'Bosse']) { const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(url); await p.waitForTimeout(400); await p.fill('#nm', n); await p.click('#jf button'); ph.push(p); }
  await tv.waitForTimeout(1000);
  console.log('knapp syns', await tv.isVisible('#warm')); await tv.click('#warm'); await tv.waitForTimeout(1500);
  console.log('tv:', await tv.textContent('#now-t'), '|', await tv.textContent('#now-s'), '|', await tv.textContent('#warm'));
  const p = ph[0]; console.log('mobil:', (await p.$eval('main', e => e.innerText)).replace(/\n/g, ' ').slice(0, 80));
  await p.screenshot({ path: pw.shots + '/mobil-uppvarmning.png' });
  for (let i = 0; i < 3; i++) { const a = await p.evaluate(() => renTest.mathAnswer()); await p.dispatchEvent(`#mans button[data-v="${a}"]`, 'pointerdown'); await p.waitForTimeout(200); }
  console.log('efter 3 rätt:', (await p.$eval('#info', e => e.innerText)).replace(/\n/g, ' '));
  await p.click('#again'); await p.waitForTimeout(500); console.log('öva igen:', (await p.$eval('#info', e => e.innerText)).replace(/\n/g, ' '));
  const taps = await (await fetch(`http://localhost:9000/rooms/${room}/taps.json`)).json(); console.log('inga tryck skickade', taps === null);
  await tv.click('#warm'); await tv.waitForTimeout(1500);
  console.log('efter avslut:', (await p.$eval('main', e => e.innerText)).replace(/\n/g, ' '), '| tv:', await tv.textContent('#now-t'));
  console.log(errs); await b.close();
})();

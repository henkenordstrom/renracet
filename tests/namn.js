// Namn: högst 10 tecken, inga kontrolltecken eller < >, och de visas alltid som text.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(500); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r');
  const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push('ph ' + e));
  await p.goto(url); await p.waitForTimeout(300);
  const ml = await p.$eval('#nm', e => e.maxLength);
  // typed past the limit with a script, the way someone fiddling with the page would
  await p.$eval('#nm', e => { e.removeAttribute('maxlength'); e.value = '  <img src=x onerror=alert(1)>\u0007Henrik   Långnamnsson  '; }); await p.click('#jf button');
  // and one written straight into the database, past the phone
  await fetch(`http://localhost:9000/rooms/${room}/players/evil000001.json`, { method: 'PUT', body: JSON.stringify({ name: '<b>x</b>\u202eABCDEFGHIJ', j: 1, t: Date.now() }) });
  // the database rule turns away names longer than 20
  const long = await fetch(`http://localhost:9000/rooms/${room}/players/evil000002.json`, { method: 'PUT', body: JSON.stringify({ name: 'A'.repeat(25), j: 2, t: Date.now() }) }).then(r => r.status);
  console.log('25 tecken direkt i databasen:', long); if (long === 200) fail('regeln släppte igenom ett långt namn');
  await tv.waitForTimeout(4000);
  const chips = await tv.$$eval('#chips li span', e => e.map(x => x.textContent)), imgs = await tv.$$eval('#chips img, #chips script', e => e.length);
  console.log('maxlength på mobilen', ml, '| på tv:n:', JSON.stringify(chips), '| html-element', imgs);
  if (ml !== 10 || chips.length !== 2 || chips.some(c => Array.from(c).length > 10 || /[<>\u0007‮]/.test(c)) || imgs) fail('namnen rensades inte');
  console.log(errs); await b.close();
})();

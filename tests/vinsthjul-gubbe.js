// Vinsthjulet i Gubbe-läget: den som står på tur får kraftmätaren på sin mobil, ingen annan kan dra, admin kan alltid dra.
const { chromium } = require('./pw');
const shots = require('./pw').shots;
(async () => {
  const b = await chromium.launch({ executablePath: require('./pw').exe });
  const errs = [], fail = m => { errs.push(m); console.log('FEL:', m); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/hjul/index.html'); await tv.waitForTimeout(800);
  await tv.click('#settings-btn'); await tv.click('#mode-puller'); await tv.click('#tab-mob'); await tv.fill('#mob-db', 'localhost:9000'); await tv.click('#mob-go');
  await tv.waitForTimeout(1200); await tv.click('#settings-close');
  const url = await tv.$eval('#join-qr', e => e.dataset.u);
  const adm = await tv.evaluate(() => JSON.parse(localStorage.getItem('vinsthjulet.mobil')).adm);
  const mk = async (n, u) => {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(u); await p.waitForTimeout(500);
    await p.fill('#nm', n); await p.click('#jb'); return p;
  };
  const ph = { Anna: await mk('Anna', url), Bosse: await mk('Bosse', url), Cissi: await mk('Cissi', url) };
  const admin = await mk('Henrik', url + '#a=' + adm);
  await tv.waitForTimeout(3000);
  const holds = async () => { const o = {}; for (const n in ph) o[n] = await ph[n].isVisible('#hold'); return o; };
  let h = await holds(); console.log('first pull, meters:', JSON.stringify(h));
  if (!h.Anna || !h.Bosse || !h.Cissi) fail('alla ska kunna ta första draget');
  const pull = async (p, ms) => { const bb = await p.$('#hold'); const r = await bb.boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); };
  await ph.Bosse.waitForTimeout(100);
  // charge until the meter is near the top: half a cycle is 650 ms
  await pull(ph.Bosse, 600); await tv.waitForTimeout(1200);
  let info = await tv.evaluate(() => VH.info());
  console.log('bosse pulled -> tv spinning', info.spin, '| tv power:', await tv.textContent('#power-out'), '| bosse:', await ph.Bosse.textContent('#me'));
  if (!info.spin) fail('Bosses drag snurrade inte hjulet');
  await ph.Bosse.screenshot({ path: shots + '/hjul-gubbe-skickat.png' });
  await tv.waitForFunction(() => !VH.info().spin && VH.info().win, null, { timeout: 60000 });
  await tv.waitForTimeout(2500);
  info = await tv.evaluate(() => VH.info()); const w = info.win.name; console.log('winner', w, 'turn', info.turn);
  h = await holds(); console.log('meters now', JSON.stringify(h));
  if (w !== 'Henrik') { if (!h[w]) fail('vinnaren ska få mätaren'); if (Object.keys(h).some(n => n !== w && h[n])) fail('bara vinnaren ska ha mätaren'); }
  // a phone that is not next tries to pull anyway
  const other = Object.keys(ph).find(n => n !== w);
  await ph[other].evaluate(() => fetch('http://localhost:9000/rooms/' + new URLSearchParams(location.search).get('r') + '/pull.json', { method: 'PUT', body: JSON.stringify({ id: localStorage.getItem('vh-id-' + new URLSearchParams(location.search).get('r')), p: 90, n: 'fusk' + Date.now(), at: Date.now() }) }));
  await tv.waitForTimeout(1500);
  if (await tv.evaluate(() => VH.info().spin)) fail('fel person fick snurra');
  else console.log(other, 'out of turn: refused');
  if (w !== 'Henrik') {
    await ph[w].screenshot({ path: shots + '/hjul-gubbe-din-tur.png' });
    await pull(ph[w], 250); await tv.waitForTimeout(1200);
    if (!(await tv.evaluate(() => VH.info().spin))) fail('vinnarens drag snurrade inte'); else console.log(w, 'pulled on their turn');
    await tv.waitForFunction(() => !VH.info().spin, null, { timeout: 60000 }); await tv.waitForTimeout(6000);
  }
  // the admin can always pull instead, in Gubbe mode too
  await admin.click('[data-p="20"]'); await admin.click('#go'); await tv.waitForTimeout(1500);
  if (!(await tv.evaluate(() => VH.info().spin))) fail('admin kunde inte dra'); else console.log('admin pulled as backup:', await admin.textContent('#admmsg'));
  console.log(errs.length ? 'NÅGOT FEL' : 'ALLT OK');
  console.log(errs); await b.close();
})();

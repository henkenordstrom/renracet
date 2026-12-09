// Hela kvällen: 25 deltagare (3 riktiga mobilsidor och 22 simulerade mobiler direkt mot databasen), uppvärmning, kval, 5 heat,
// C-, B- och A-final och slutresultat. Mäter bilder per sekund på TV:n med 25 renar och sparar bilder från kvällen.
const pw = require('./pw'), DB = 'http://localhost:9000', N = +process.argv[2] || 25; // tests/hela-kvallen.js 15 kör med färre deltagare
const j = (m, p, v) => fetch(`${DB}/${p}.json?bot=1`, { method: m, body: v === undefined ? undefined : JSON.stringify(v) }).then(r => r.json());
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], shot = n => tv.screenshot({ path: `${pw.shots}/kvall${N === 25 ? '' : N}-${n}.png` });
  const tv = await b.newPage({ viewport: { width: 1920, height: 1080 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '5'); await tv.fill('#tmin', '20'); await tv.fill('#tmax', '25');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#set-close');
  await fetch(`${DB}/__reset`); const t0 = Date.now();
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r');
  const names = ['Anna', 'Bosse', 'Cissi', 'Dan', 'Eva', 'Fredrik', 'Gunilla', 'Hasse', 'Ingrid', 'Jonas', 'Karin', 'Lars', 'Maja', 'Nils', 'Olle', 'Pia', 'Rut', 'Sven', 'Tove', 'Ulf', 'Vera', 'William', 'Ylva', 'Åke', 'Örjan'];
  const real = [];
  for (const n of names.slice(0, 3)) { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(url); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); real.push(p); }
  // simulated phones: heartbeat, and taps at their own speed while they are in a running race
  const bots = names.slice(3, N).map((name, i) => ({ name, key: 'bot' + String(i).padStart(4, '0') + 'x', j: Date.now() + i, rate: 4 + Math.random() * 4, n: 0, run: '' }));
  let alive = true;
  const beat = () => Promise.all(bots.map(x => j('PUT', `rooms/${room}/players/${x.key}`, { name: x.name, j: x.j, t: { '.sv': 'timestamp' } }).catch(() => {})));
  await beat(); const hb = setInterval(beat, 4000);
  (async () => {
    while (alive) {
      const st = await j('GET', `rooms/${room}/state`).catch(() => null);
      if (st && st.status === 'running' && !st.warm) {
        const keys = st.keys || [], runners = (st.runners || []).map(Number), rk = st.stage + '-' + st.run;
        await Promise.all(bots.map(x => { const id = keys.indexOf(x.key); if (id < 0 || !runners.includes(id)) return; if (x.run !== rk) { x.run = rk; x.n = 0; } if (x.n >= st.need) return; x.n = Math.min(st.need, x.n + Math.max(1, Math.round(x.rate * .3 + Math.random()))); return j('PUT', `rooms/${room}/taps/${rk}/${id}`, x.n).catch(() => {}); }));
      }
      await new Promise(r => setTimeout(r, 300));
    }
  })();
  let tapping = false; const tapLoop = () => real.forEach((p, i) => (async () => { while (alive) { if (tapping) { try { await p.dispatchEvent('#tap', 'pointerdown', {}, { timeout: 150 }); } catch (e) {} } await p.waitForTimeout(140 + i * 20).catch(() => {}); } })()); tapLoop();
  await tv.click('#tv'); await tv.waitForTimeout(2500); await shot('1-anmalan');
  console.log('anmälda på TV:n:', (await tv.textContent('#now-s')).split('.')[0]);
  await tv.click('#warm'); await tv.waitForTimeout(1500); await real[0].screenshot({ path: `${pw.shots}/kvall-mobil-uppvarmning.png` }); await tv.click('#warm');
  await tv.click('#draw2'); await tv.waitForTimeout(1000);
  // fewer than 25: take the suggested number of heats
  if (!(await tv.$eval('#hc-tip', e => e.hidden))) { console.log('förslag:', await tv.textContent('#hc-tip-t')); await tv.click('#hc-use'); await tv.waitForTimeout(300); }
  const fps = [], races = [];
  for (let i = 0; i < 12; i++) {
    const go = await tv.$('#go'); if (!go || await go.isDisabled() || !(await go.isVisible())) break;
    const label = await tv.textContent('#now-t');
    await tv.keyboard.press('Space'); tapping = true; await tv.waitForTimeout(6500);
    if (i === 0) { await shot('2-kvalet-25-renar'); await real[0].screenshot({ path: `${pw.shots}/kvall-mobil-lopp.png` }); }
    await tv.waitForSelector('#ov:not([hidden])', { timeout: 120000 }); tapping = false;
    const f = await tv.evaluate(() => window.renFps); fps.push(f); races.push(label);
    await tv.waitForTimeout(1500); if (i === 0) await shot('3-kvalresultat');
    if (label === 'A-finalen') await shot('4-a-finalen');
    const nx = await tv.textContent('#res-next'); await tv.keyboard.press('Space'); await tv.waitForTimeout(1200);
    if (/slutresultat/i.test(nx)) { await tv.waitForTimeout(1500); await shot('5-slutresultat'); break; }
  }
  console.log('lopp:', races.join(', '));
  console.log('bilder per sekund per lopp:', fps.join(', '));
  console.log('slutresultat:', (await tv.$eval('#res', e => e.innerText)).split('\n').slice(0, 3).join(' | '), '| rader', await tv.$$eval('#res tbody tr', e => e.length));
  alive = false; clearInterval(hb);
  const rows = await tv.$$eval('#res tbody tr', e => e.length); if (rows !== N) { console.log('FEL: slutresultatet har', rows, 'rader, inte', N); process.exit(1); }
  // data: the tv and the 3 real phone pages, counted by the test database; the simulated phones are left out
  const stats = await fetch(`${DB}/__stats`).then(r => r.json()), sum = w => Object.entries(stats).filter(([k]) => k.startsWith(w + ' ')).reduce((a, [, v]) => a + v.b, 0);
  const tvB = sum('tv'), phB = sum('phone') / 3, min = (Date.now() - t0) / 60000;
  require('fs').writeFileSync(pw.shots + '/data.json', JSON.stringify({ min, tvB, phB, stats }, null, 1));
  console.log(`data på ${min.toFixed(1)} min: tv ${(tvB / 1024).toFixed(0)} kB, per mobil ${(phB / 1024).toFixed(0)} kB, uppskattat för tv + 25 mobiler ${((tvB + phB * 25) / 1048576).toFixed(1)} MB`);
  console.log(errs); await b.close();
})();

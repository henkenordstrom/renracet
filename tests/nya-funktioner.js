// Flikar, styrning per del, stoppa/kör om, anmälda på storbild, slutresultat, musikfil och mobilens placering överst.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [];
  const tv = await b.newPage({ viewport: { width: 1920, height: 1080 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  const st = async room => (await (await fetch(`http://localhost:9000/rooms/${room}/state.json`)).json());
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '2'); await tv.fill('#tmin', '6'); await tv.fill('#tmax', '6');
  console.log('flikar: bara upplägg syns', await tv.isVisible('#hc'), await tv.isVisible('#db'));
  await tv.click('.tabs [data-tab=ctrl]');
  console.log('styrningsrader', await tv.$$eval('#ctrl-rows .lbl', e => e.map(x => x.textContent).join(',')));
  await tv.click('[data-g=q][data-c=tap]'); await tv.click('[data-g=h][data-c=zone]'); await tv.click('[data-g=f][data-c=beat]');
  console.log('ljudfördröjning syns (takt i finalerna)', await tv.isVisible('#adelay'));
  await tv.click('.tabs [data-tab=snd]');
  await tv.setInputFiles('#mus-file', { name: 'jul.mp3', mimeType: 'audio/mpeg', buffer: require('fs').readFileSync('/tmp/fake.mp3') });
  await tv.waitForTimeout(500); console.log('musik:', await tv.textContent('#mus-note'), '| src satt', await tv.$eval('#bgm', e => !!e.src));
  console.log('priser borta', await tv.$('#pz1') === null);
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r');
  const ph = [];
  for (const n of ['Anna', 'Bosse', 'Cissi', 'Dan']) { const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(url); await p.waitForTimeout(400); await p.fill('#nm', n); await p.click('#jf button'); ph.push(p); }
  await tv.click('#tv'); await tv.waitForTimeout(1800); await tv.screenshot({ path: pw.shots + '/anmalda-storbild.png' });
  console.log('prispall dold', await tv.$eval('#sec-pod', e => e.hidden));
  await tv.keyboard.press('Escape'); await tv.click('#tv').catch(() => {}); await tv.waitForTimeout(300);
  if (await tv.$eval('body', e => e.classList.contains('tv'))) await tv.click('#tv');
  await tv.click('#draw2'); await tv.waitForTimeout(800);
  // stoppa kvalet mitt i
  await tv.click('#go'); await tv.waitForTimeout(4200);
  console.log('stopp syns', await tv.isVisible('#stop'), '| mobil överst:', await ph[0].$eval('main > *', e => e.id || e.className));
  await ph[0].screenshot({ path: pw.shots + '/mobil-placering-overst.png' });
  await tv.click('#stop'); await tv.click('#stop'); await tv.waitForTimeout(1500);
  console.log('efter stopp tv:', await tv.textContent('#now-t'), '| state', (await st(room)).status, '| mobil:', (await ph[0].$eval('main', e => e.innerText)).replace(/\n/g, ' '));
  const runRace = async () => {
    await tv.click('#go'); await tv.waitForTimeout(4200);
    let go = true; ph.forEach((p, i) => (async () => { while (go) { try { await p.dispatchEvent('#tap', 'pointerdown', {}, { timeout: 200 }); } catch (e) {} await p.waitForTimeout(70 + i * 30).catch(() => {}); } })());
    await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 }); go = false; await tv.waitForTimeout(600);
  };
  const ctrls = [];
  // kvalet, kör om det en gång, sedan resten
  await runRace(); await tv.click('#res-redo'); await tv.click('#res-redo'); await tv.waitForTimeout(500); console.log('kör om: tillbaka till', await tv.textContent('#now-t'));
  for (let i = 0; i < 12; i++) {
    if (!(await tv.isVisible('#go')) || await tv.$eval('#go', e => e.disabled)) break;
    const p = runRace(); await tv.waitForTimeout(1200); ctrls.push((await tv.textContent('#now-t')) + '=' + (await st(room)).ctrl); await p;
    const nx = await tv.textContent('#res-next'); await tv.click('#res-next'); await tv.waitForTimeout(800);
    if (/slutresultat/i.test(nx)) break;
  }
  console.log('styrning per lopp', ctrls.join(', '));
  await tv.waitForTimeout(1500); await tv.screenshot({ path: pw.shots + '/slutresultat.png' });
  console.log('slutresultat:', (await tv.$eval('#res', e => e.innerText)).split('\n').slice(0, 3).join(' | '), '| rader', await tv.$$eval('#res tbody tr', e => e.length));
  await tv.click('#res-close'); console.log('prispall syns nu', !(await tv.$eval('#sec-pod', e => e.hidden)), '| slutresultat-knapp', await tv.isVisible('#final-btn'));
  await tv.reload(); await tv.waitForTimeout(1200); console.log('musik kvar efter omladdning', await tv.$eval('#bgm', e => !!e.src));
  console.log(errs); await b.close();
})();

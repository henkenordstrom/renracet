// Lotta: när Hemlig är vald kan styrningen lottas i förväg (spelautomat på TV:n), visas för alla, värmas upp och användas vid start.
const pw = require('./pw'), DB = 'http://localhost:9000';
const get = p => fetch(`${DB}/${p}.json`).then(r => r.json());
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '2'); await tv.click('.tabs [data-tab=fmt]'); await tv.fill('#tmin', '10'); await tv.fill('#tmax', '12');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#adm-show');
  await tv.click('.tabs [data-tab=ctrl]'); for (const c of ['tap', 'beat', 'zone', 'draw', 'word', 'flick']) await tv.uncheck(`#rand-set [data-r=${c}]`); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r'), adm = await tv.evaluate(() => S.adm);
  const mk = async (n, u) => { const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(u); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); return p; };
  const admin = await mk('Henrik', url + '#a=' + adm), ps = []; for (const n of ['Anna', 'Bosse', 'Cissi']) ps.push(await mk(n, url));
  await tv.waitForTimeout(2500); await tv.click('#draw2'); await tv.waitForTimeout(400);
  if (!(await tv.$eval('#lotta', e => e.hidden))) fail('Lotta ska bara synas med Hemlig');
  await tv.selectOption('#ctrl-now', 'rand'); await tv.waitForTimeout(300);
  if (await tv.$eval('#lotta', e => e.hidden)) fail('Lotta syns inte');
  await tv.click('#lotta'); await tv.waitForTimeout(700); const rolling = await tv.textContent('#slot'); await tv.screenshot({ path: pw.shots + '/lotta-rullar.png' });
  await tv.waitForTimeout(3500); const landed = await tv.textContent('#slot'), drawn = await tv.evaluate(() => S.drawn.q); await tv.screenshot({ path: pw.shots + '/lotta-klar.png' });
  console.log('rullar:', rolling, '| stannade på:', landed, '=', drawn);
  if (!['math', 'color'].includes(drawn)) fail('lottade ett sätt som inte var ikryssat');
  await tv.waitForTimeout(2500);
  const st = await get(`rooms/${room}/state`), lh = await tv.$eval('#lotta', e => e.hidden), wh = await tv.$eval('#warm', e => e.hidden);
  console.log('mobilerna ser:', st.ctrl, '| Lotta dold', lh, '| uppvärmning syns', !wh);
  if (st.ctrl !== drawn || !lh || wh) fail('det lottade syns inte för alla');
  await tv.click('#warm'); await tv.waitForTimeout(2500); const wc = await ps[0].evaluate(() => state && state.ctrl); await tv.click('#warm'); console.log('uppvärmning med:', wc);
  if (wc !== drawn) fail('uppvärmningen använde fel styrning');
  await tv.click('#go'); await tv.waitForTimeout(800); const pick = await tv.evaluate(() => [race.pick, !!race.reveal]); console.log('start med:', pick.join(','));
  if (pick[0] !== drawn || pick[1]) fail('starten lottade om');
  await tv.click('#stop'); await tv.click('#stop'); await tv.waitForTimeout(500);
  // from the admin phone in heat 1... first get through the qualifier by itself
  await tv.selectOption('#ctrl-now', 'auto'); await tv.click('#go'); await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 }); await tv.click('#res-next'); await tv.waitForTimeout(300);
  await tv.selectOption('#ctrl-now', 'rand'); await tv.waitForTimeout(2500);
  await admin.click('.adm button[data-c=lotta]'); await tv.waitForTimeout(6000);
  const d2 = await tv.evaluate(() => S.drawn.h0); console.log('admin lottade heat 1:', d2);
  if (!['math', 'color'].includes(d2)) fail('admin-mobilen kunde inte lotta');
  console.log(errs); await b.close();
})();

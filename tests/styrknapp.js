// Styrningsknappen bredvid startknappen: egen styrning för ett enskilt lopp och Slumpa (hemlig) som lottas vid start.
const pw = require('./pw'), DB = 'http://localhost:9000';
const get = p => fetch(`${DB}/${p}.json`).then(r => r.json());
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '2'); await tv.click('.tabs [data-tab=fmt]'); await tv.fill('#tmin', '15'); await tv.fill('#tmax', '20');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r'), ps = [];
  for (const n of ['Henrik', 'Anna', 'Bosse', 'Cissi']) { const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push('ph ' + e)); await p.goto(url); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); ps.push(p); }
  await tv.waitForTimeout(2500); await tv.click('#draw2'); await tv.waitForTimeout(500);
  if (await tv.$eval('#ctrl-now', e => e.hidden)) fail('knappen syns inte');
  const opts = await tv.$$eval('#ctrl-now option', e => e.map(x => x.value)); console.log('val:', opts.join(','));
  // Hemlig may only land on what is ticked: leave only Räkna rätt and Flick
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=ctrl]');
  for (const c of ['tap', 'beat', 'zone', 'draw', 'color', 'word']) await tv.uncheck(`#rand-set [data-r=${c}]`);
  console.log('lottas mellan:', await tv.textContent('#rand-note')); await tv.click('#set-close');
  await tv.selectOption('#ctrl-now', 'rand'); await tv.waitForTimeout(2500);
  const wHidden = await tv.$eval('#warm', e => e.hidden), sub = await tv.textContent('#now-s'), ph = await ps[0].textContent('main');
  console.log('uppvärmning dold', wHidden, '|', sub.slice(-40), '|', ph.replace(/\s+/g, ' ').slice(0, 90));
  if (!wHidden || !/hemlig/.test(ph)) fail('hemlig styrning syns inte rätt');
  await tv.click('#go'); await tv.waitForTimeout(700);
  const pick = await tv.evaluate(() => race && race.pick), st = await get(`rooms/${room}/state`);
  console.log('lottad:', pick, 'mobilerna fick:', st.ctrl, st.status);
  if (!pick || pick === 'rand' || st.ctrl !== pick) fail('lottningen nådde inte mobilerna');
  if (!['math', 'flick'].includes(pick)) fail('lottningen tog ett sätt som inte var ikryssat');
  await tv.waitForTimeout(1500); await tv.screenshot({ path: pw.shots + '/styr-hemlig.png' });
  await tv.click('#stop'); await tv.click('#stop'); await tv.waitForTimeout(500);
  await tv.selectOption('#ctrl-now', 'auto'); await tv.click('#go');
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 }); await tv.click('#res-next'); await tv.waitForTimeout(400);
  const k = await tv.evaluate(() => current()), own = await tv.$eval('#ctrl-now', e => e.value); console.log('nästa:', k, 'eget val:', JSON.stringify(own));
  if (k !== 'h0' || own !== '') fail('heat 1 ska följa inställningarna');
  await tv.selectOption('#ctrl-now', 'math'); await tv.click('#go'); await tv.waitForTimeout(700);
  const st2 = await get(`rooms/${room}/state`); console.log('heat 1:', st2.ctrl);
  if (st2.ctrl !== 'math') fail('heat 1 fick inte räkna rätt');
  await tv.click('#stop'); await tv.click('#stop'); await tv.waitForTimeout(300);
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=ctrl]');
  const pressed = await tv.$$eval('#ctrl-rows [aria-pressed=true]', e => e.map(x => x.dataset.c)); console.log('inställningarna:', pressed.join(','));
  if (pressed.join() !== 'tap,tap,tap') fail('inställningarna ändrades');
  console.log(errs); await b.close();
})();

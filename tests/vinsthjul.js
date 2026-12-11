// Vinsthjulet: spelare går med via QR-länken, adminmobilen snurrar med vald kraft, slumpläge och nödläge (namn för hand).
const { chromium } = require('./pw');
const shots = require('./pw').shots;
(async () => {
  const b = await chromium.launch({ executablePath: require('./pw').exe });
  const errs = [];
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push('tv ' + e));
  await tv.goto('http://localhost:8080/hjul/index.html'); await tv.waitForTimeout(800);
  await tv.click('#settings-btn'); await tv.click('#tab-mob'); await tv.fill('#mob-db', 'localhost:9000'); await tv.click('#mob-go');
  await tv.waitForTimeout(1200);
  console.log('note:', await tv.textContent('#mob-note'));
  await tv.click('#adm-show'); await tv.waitForTimeout(200);
  await tv.screenshot({ path: shots + '/hjul-mobiler.png' });
  await tv.click('#settings-close');
  console.log('join card visible', await tv.isVisible('#sec-join'));
  const url = await tv.$eval('#join-qr', e => e.dataset.u);
  const adm = await tv.evaluate(() => JSON.parse(localStorage.getItem('vinsthjulet.mobil')).adm);
  const mk = async (n, u) => {
    const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(u); await p.waitForTimeout(500);
    if (n) { await p.fill('#nm', n); await p.click('#jb'); }
    return p;
  };
  const anna = await mk('Anna', url), bosse = await mk('Bosse', url), admin = await mk('Henrik', url + '#a=' + adm);
  await tv.waitForTimeout(2500);
  let info = await tv.evaluate(() => VH.info());
  console.log('names on wheel', JSON.stringify(info.names), 'example', info.ex);
  const ok1 = ['Anna', 'Bosse', 'Henrik'].every(n => info.names.includes(n)) && !info.ex;
  // nödläge: a name typed by hand on the tv
  await tv.fill('#name-input', 'Cissi'); await tv.press('#name-input', 'Enter'); await tv.waitForTimeout(400);
  info = await tv.evaluate(() => VH.info());
  const ok2 = info.names.includes('Cissi') && info.names.length === 4;
  console.log('after manual add', JSON.stringify(info.names));
  await anna.waitForTimeout(1500);
  console.log('anna sees', await anna.textContent('#me .status'));
  await tv.screenshot({ path: shots + '/hjul-tv-qr.png' });
  await anna.screenshot({ path: shots + '/hjul-mobil-spelare.png' });
  // a phone with the wrong admin code is refused
  const fake = await mk('', url + '#a=fel0kod0fel0kod0fel0kod0fel0kod0');
  await fake.click('[data-p="100"]'); await fake.click('#go'); await fake.waitForTimeout(1500);
  const fakeSpin = await tv.evaluate(() => VH.info().spin);
  console.log('fake admin made it spin', fakeSpin, '| fake msg:', await fake.textContent('#admmsg'));
  // admin spins with a chosen power
  await admin.click('[data-p="20"]'); await admin.screenshot({ path: shots + '/hjul-mobil-admin.png' });
  await admin.click('#go'); await tv.waitForTimeout(1500);
  const spun = await tv.evaluate(() => VH.info().spin);
  console.log('admin spin -> tv spinning', spun, '| power out:', await tv.textContent('#power-out'), '| admin msg:', await admin.textContent('#admmsg'));
  await tv.waitForFunction(() => !VH.info().spin && VH.info().win, null, { timeout: 30000 });
  info = await tv.evaluate(() => VH.info());
  console.log('winner', info.win.name, 'left', info.left);
  await tv.waitForTimeout(1500);
  console.log('anna sees after spin', await anna.textContent('#me .status'));
  // random mode: the admin turns it on and starts the spin
  await admin.click('#rnd'); await tv.waitForTimeout(1500);
  const rnd = await tv.evaluate(() => VH.info().rnd);
  console.log('rnd on', rnd, 'admin button', await admin.textContent('#go'));
  await admin.screenshot({ path: shots + '/hjul-mobil-admin-slump.png' });
  await tv.waitForTimeout(5000);
  await admin.click('#go'); await tv.waitForTimeout(1200);
  const spun2 = await tv.evaluate(() => VH.info().spin);
  console.log('random spin started', spun2);
  // closing the sign-up from the admin phone hides the QR, and a new phone does not get in
  await tv.waitForFunction(() => !VH.info().spin, null, { timeout: 40000 }); await tv.waitForTimeout(6000);
  await admin.click('#reg'); await tv.waitForTimeout(1500);
  const late = await mk('Sen', url); await tv.waitForTimeout(2000);
  info = await tv.evaluate(() => VH.info());
  console.log('join card after close', await tv.isVisible('#sec-join'), 'late got in', info.names.includes('Sen'), '| late sees', await late.textContent('#me .status'));
  const pass = ok1 && ok2 && !fakeSpin && spun && rnd && spun2 && !info.names.includes('Sen') && !(await tv.isVisible('#sec-join'));
  console.log(pass ? 'ALLT OK' : 'NÅGOT FEL');
  if (!pass) errs.push('kontrollerna misslyckades');
  console.log(errs); await b.close();
})();

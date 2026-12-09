// Adminmobilen: välja styrning för nästa lopp och visa slutresultatet på TV:n när allt är klart.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-single'); await tv.click('.tabs [data-tab=fmt]'); await tv.fill('#tmin', '10'); await tv.fill('#tmax', '12');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#adm-show'); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), adm = await tv.evaluate(() => S.adm);
  const mk = async (n, u) => { const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(u); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); return p; };
  const admin = await mk('Henrik', url + '#a=' + adm); await mk('Anna', url);
  await tv.waitForTimeout(2500); await tv.click('#draw2'); await tv.waitForTimeout(2500);
  const opts = await admin.$$eval('#adm-ctrl option', e => e.map(x => x.value)); console.log('val på mobilen:', opts.join(','));
  if (opts.length !== 10) fail('fel antal styrsätt på adminmobilen');
  await admin.selectOption('#adm-ctrl', 'math'); await tv.waitForTimeout(2500);
  const k1 = await tv.evaluate(() => [S.ctrlK.h0, $('ctrl-now').value]); console.log('TV efter val:', k1.join(','));
  if (k1[0] !== 'math' || k1[1] !== 'math') fail('TV:n fick inte styrningen');
  // during the race the panel is folded away, and Stop needs two taps
  await admin.click('.adm button[data-c=start]'); await tv.waitForTimeout(5000);
  const folded = !!(await admin.$('#admt')) && !(await admin.$('.adm button[data-c=stop]'));
  await admin.click('#admt'); await admin.click('.adm button[data-c=stop]'); await tv.waitForTimeout(2000);
  const after1 = await tv.evaluate(() => !!race); await admin.screenshot({ path: pw.shots + '/admin-stopp.png' });
  await admin.click('.adm button[data-c=stop]'); await tv.waitForTimeout(2500);
  const after2 = await tv.evaluate(() => !!race); console.log('ihopfälld', folded, '| kör efter ett tryck', after1, '| kör efter två', after2);
  if (!folded || !after1 || after2) fail('stoppknappen beter sig fel');
  await admin.selectOption('#adm-ctrl', 'auto'); await tv.waitForTimeout(2500);
  await admin.click('.adm button[data-c=start]'); await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 }); await tv.waitForTimeout(2500);
  const lbl = await admin.textContent('.adm button[data-c=final]').catch(() => ''); console.log('knapp:', lbl);
  if (!/Visa slutresultatet/.test(lbl)) fail('ingen slutresultatknapp');
  await admin.click('.adm button[data-c=final]'); await tv.waitForTimeout(2500);
  if (!(await tv.$eval('#res', e => e.classList.contains('final')))) fail('slutresultatet visades inte');
  const lbl2 = await admin.textContent('.adm button[data-c=final]'); console.log('knapp nu:', lbl2);
  await admin.click('.adm button[data-c=final]'); await tv.waitForTimeout(2500);
  if (!(await tv.$eval('#ov', e => e.hidden))) fail('slutresultatet stängdes inte');
  await admin.screenshot({ path: pw.shots + '/admin-styrning.png' });
  console.log(errs); await b.close();
})();

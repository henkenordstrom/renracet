// Visa programmet: efter kvalet och mellan heaten visar TV:n hela turneringen i storbild, från knappen och från admin-mobilen.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1920, height: 1080 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '3'); await tv.click('.tabs [data-tab=fmt]'); await tv.fill('#tmin', '10'); await tv.fill('#tmax', '12');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#adm-show');
  await tv.click('.tabs [data-tab=ctrl]'); await tv.check('#autoall'); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), adm = await tv.evaluate(() => S.adm);
  const mk = async (n, u) => { const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e)); await p.goto(u); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); return p; };
  const admin = await mk('Henrik', url + '#a=' + adm);
  for (const n of ['Anna', 'Bosse', 'Cissi', 'Dan', 'Eva', 'Frida', 'Gustav', 'Hanna']) await mk(n, url);
  await tv.waitForTimeout(2500); await tv.click('#draw2'); await tv.waitForTimeout(400);
  if (!(await tv.$eval('#prog-btn', e => e.hidden))) fail('knappen ska inte synas före kvalet');
  await tv.click('#go'); await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 }); await tv.click('#res-next'); await tv.waitForTimeout(300);
  if (await tv.$eval('#prog-btn', e => e.hidden)) fail('knappen syns inte efter kvalet');
  await tv.click('#tv'); await tv.waitForTimeout(600); await tv.click('#prog-btn'); await tv.waitForTimeout(500);
  const cards = await tv.$$eval('#res.prog .heat', e => e.map(x => x.querySelector('h3').textContent));
  console.log('i storbild:', cards.join(' | '));
  if (cards.length !== 6) fail('fel antal heat och finaler');
  await tv.screenshot({ path: pw.shots + '/programmet.png' });
  await tv.click('#res-close'); await tv.waitForTimeout(300);
  // from the admin phone, between heats
  await tv.click('#go'); await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 }); await tv.click('#res-next'); await tv.waitForTimeout(1500);
  await admin.click('.adm button[data-c=prog]'); await tv.waitForTimeout(2500);
  const open = await tv.$eval('#res', e => e.classList.contains('prog') && !document.getElementById('ov').hidden), lbl = await admin.textContent('.adm button[data-c=prog]');
  console.log('admin visade programmet', open, '| knappen heter nu:', lbl);
  if (!open || !/Stäng/.test(lbl)) fail('admin-mobilen kunde inte visa programmet');
  await admin.click('.adm button[data-c=prog]'); await tv.waitForTimeout(2500);
  if (!(await tv.$eval('#ov', e => e.hidden))) fail('admin-mobilen kunde inte stänga programmet');
  console.log(errs); await b.close();
})();

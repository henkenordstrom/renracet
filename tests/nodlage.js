// Nödläget: med kryssrutan på kan man lägga till och ta bort renar under Deltagare, även när nätet ligger nere.
// Två mobiler anmäler sig, en tas bort, två läggs till för hand (en medan nätet är nere), kvalet körs av sig självt,
// en ren tas bort mitt i racet och listan når databasen när nätet kommer tillbaka.
const pw = require('./pw'), DB = 'http://localhost:9000';
const get = p => fetch(`${DB}/${p}.json`).then(r => r.json());
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('#mode-tour'); await tv.fill('#hc', '2'); await tv.click('.tabs [data-tab=fmt]'); await tv.fill('#tmin', '15'); await tv.fill('#tmax', '20');
  await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(600); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r');
  for (const n of ['Anna', 'Bosse']) { const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errs.push('ph ' + e)); await p.goto(url); await p.waitForTimeout(300); await p.fill('#nm', n); await p.click('#jf button'); }
  await tv.waitForTimeout(3500);
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=ppl]');
  if (!(await tv.$eval('#ppl-emg', e => e.hidden))) fail('listan syns utan nödläge');
  await tv.click('.tabs [data-tab=ctrl]'); await tv.check('#autoall'); await tv.click('.tabs [data-tab=ppl]');
  const list = () => tv.$$eval('#emg-list li span', e => e.map(x => x.textContent));
  await tv.fill('#emg-name', 'Cissi'); await tv.click('#emg-add');
  await tv.click('#emg-list button[aria-label="Ta bort Anna"]');
  // the network goes down
  await tv.route('**/localhost:9000/**', r => r.abort());
  await tv.fill('#emg-name', 'Dan'); await tv.press('#emg-name', 'Enter');
  await tv.fill('#emg-name', 'Eva'); await tv.press('#emg-name', 'Enter');
  await tv.waitForTimeout(3500); // a players poll must not bring Anna back
  await (await tv.$('#set .box, #set > div')).screenshot({ path: pw.shots + '/nodlage-lista.png' }).catch(() => tv.screenshot({ path: pw.shots + '/nodlage-lista.png' }));
  const l1 = await list(); console.log('anmälan:', l1.join(', '));
  if (l1.join() !== 'Bosse,Cissi,Dan,Eva') fail('fel lista under anmälan');
  await tv.click('#set-close'); await tv.click('#draw2'); await tv.waitForTimeout(400);
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=ppl]');
  const l2 = await list(); console.log('efter stängd anmälan:', l2.join(', '));
  if (l2.length !== 4 || l2.includes('Anna')) fail('fel deltagare efter stängd anmälan');
  await tv.fill('#emg-name', 'Frida'); await tv.click('#emg-add');
  await tv.click('#set-close'); await tv.click('#go');
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 });
  const q = await tv.$$eval('#res li', e => e.length); console.log('i kvalet:', q);
  if (q !== 5) fail('kvalet skulle ha 5 renar');
  await tv.click('#res-next'); await tv.waitForTimeout(300);
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=ppl]');
  if (!(await tv.$eval('#emg-add', e => e.disabled))) fail('lägg till ska vara låst efter kvalet');
  await tv.click('#emg-list button[aria-label="Ta bort Dan"]');
  const heats = await tv.$$eval('#heats .heat', e => e.map(x => x.textContent));
  console.log('heat:', heats.slice(1).map(h => h.replace(/\s+/g, ' ').slice(0, 60)).join(' | '));
  if (heats.slice(1).some(h => h.includes('Dan'))) fail('Dan finns kvar i ett heat');
  await tv.click('#set-close');
  // the network is back: the names reach the phones
  await tv.unroute('**/localhost:9000/**'); await tv.waitForTimeout(3000);
  await tv.click('#go'); await tv.waitForTimeout(2500);
  const meta = await get(`rooms/${room}/meta`); console.log('i databasen:', (meta.names || []).join(', '));
  if (!['Cissi', 'Dan', 'Eva', 'Frida'].every(n => (meta.names || []).includes(n))) fail('namnen nådde inte databasen');
  await tv.waitForSelector('#ov:not([hidden])', { timeout: 60000 });
  console.log(errs); await b.close();
})();

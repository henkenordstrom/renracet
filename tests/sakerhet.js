// Skydd mot utomstående: rumsnyckeln i QR-koden är lång och hemlig, roten och rooms går inte att läsa,
// korta rumskoder stängs och admin-QR:n har en egen lång nyckel som aldrig skickas till databasen.
const pw = require('./pw'), DB = 'http://localhost:9000';
const code = p => fetch(`${DB}/${p}.json`).then(r => r.status);
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  // an old saved setup with a short room code and a short admin key gets new long ones
  await tv.goto('http://localhost:8080/index.html'); await tv.evaluate(() => { const s = JSON.parse(localStorage.getItem('renracet-v1')); s.room = 'ABCD'; s.adm = 'kort'; localStorage.setItem('renracet-v1', JSON.stringify(s)); });
  await tv.reload(); await tv.waitForTimeout(500);
  await tv.click('#set-btn'); await tv.click('.tabs [data-tab=mob]'); await tv.fill('#db', 'localhost:9000'); await tv.click('#db-go'); await tv.waitForTimeout(800); await tv.click('#set-close');
  const url = await tv.$eval('#qr-img', e => e.dataset.u), room = new URL(url).searchParams.get('r');
  const adm = await tv.evaluate(() => S.adm), shown = await tv.textContent('#qr-code');
  console.log('rumsnyckel', room.length, 'tecken, visas som', shown, '| adminnyckel', adm.length, 'tecken');
  if (room.length < 32 || !/^[A-Z0-9]+$/.test(room) || adm.length < 32 || shown.length !== 4) fail('nycklarna är inte långa');
  const p = await (await b.newContext({ viewport: { width: 390, height: 800 } })).newPage(); p.on('pageerror', e => errs.push('ph ' + e));
  await p.goto(url); await p.waitForTimeout(300); await p.fill('#nm', 'Henrik'); await p.click('#jf button'); await tv.waitForTimeout(2500);
  const r = { root: await code(''), rooms: await code('rooms'), kort: await code('rooms/ABCD/state'), spel: await code(`rooms/${room}/players`) };
  console.log('svar från databasen:', JSON.stringify(r));
  if (r.root !== 401 || r.rooms !== 401 || r.kort !== 401 || r.spel !== 200) fail('reglerna släpper igenom fel saker');
  const db = await fetch(`${DB}/rooms/${room}.json`).then(x => x.text());
  if (db.includes(adm)) fail('adminnyckeln finns i databasen');
  if (!(await tv.$$eval('#chips li span', e => e.map(x => x.textContent))).includes('Henrik')) fail('mobilen kom inte med');
  console.log(errs); await b.close();
})();

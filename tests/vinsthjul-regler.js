// Vinsthjulet: sista enheten måste låsas in med en extra snurr (på sig själv = dödskalle), och bomben tar vinsterna men statistiken minns vem som lottades och fick dödskalle.
const { chromium } = require('./pw');
const shots = require('./pw').shots;
const setup = (draws, extra, bombs) => ({ state: { people: [{ id: 'pa', name: 'Anna', photo: null }], roster: [{ id: 'pa', name: 'Anna', photo: null }], example: false,
  settings: { fields: 1, dur: 5, speed: 0.5, sv: 2, back: true, bombs, mode: 'button', game: 'wheel' },
  session: { id: 's1', start: Date.now(), extra, draws, booms: [], last: draws.length ? 'draw' : null, test: false } }, archive: [] });
(async () => {
  const b = await chromium.launch({ executablePath: require('./pw').exe });
  const errs = [], fail = m => { errs.push(m); console.log('FEL:', m); };
  const open = async (data) => {
    const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://localhost:8080/hjul/index.html');
    await p.evaluate(d => { localStorage.setItem('vinsthjulet.v2', JSON.stringify(d)); localStorage.setItem('vinsthjulet.lugn', '1'); localStorage.setItem('vinsthjulet.ljud', '0'); }, data);
    await p.reload(); await p.waitForTimeout(600);
    if (await p.isVisible('#wiz-continue')) await p.click('#wiz-continue');
    return p;
  };
  const spinOnce = async p => { const r = await p.evaluate(() => VH.spin(0.05)); if (r !== 'ok') return r; await p.waitForFunction(() => !VH.info().spin, null, { timeout: 30000 }); await p.waitForTimeout(300); return r; };
  const d0 = [{ pid: 'pa', name: 'Anna', ts: Date.now() - 60000, back: false }];
  // two units left: Anna wins twice in a row and gets the skull, as before
  let p = await open(setup(d0, 2, 0));
  console.log('two left, spin:', await spinOnce(p)); let i = await p.evaluate(() => VH.info());
  console.log('  win back', i.win.back, 'left', i.left); if (!i.win.back) fail('dödskallen ska finnas kvar när fler enheter är kvar');
  await p.close();
  // one unit left: Anna wins it, but must spin again to lock it in; the wheel lands on herself, so it is the skull
  p = await open(setup([{ pid: 'pb', name: 'Bosse', ts: Date.now() - 60000, back: false }], 1, 0));
  console.log('one left, spin:', await spinOnce(p)); i = await p.evaluate(() => VH.info());
  console.log('  win back', i.win.back, 'left', i.left, 'lock', i.lock, '| button', await p.textContent('#spin'));
  if (i.win.back || i.left !== 0 || !i.lock) fail('sista enheten ska behöva låsas in');
  await p.waitForTimeout(4500);
  console.log('lock spin:', await spinOnce(p)); i = await p.evaluate(() => VH.info());
  console.log('  win back', i.win.back, 'left', i.left, 'lock', i.lock);
  if (!i.win.back || i.left !== 1 || i.lock) fail('inlåsningen på sig själv ska ge dödskalle och lämna tillbaka');
  await p.close();
  // the lock-in spin lands on someone else: the last unit is locked in and the round is over
  p = await open(setup([{ pid: 'pa', name: 'Anna', ts: Date.now() - 60000, back: false }], 0, 0));
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('vinsthjulet.v2')); d.state.people = [{ id: 'pb', name: 'Bosse', photo: null }]; d.state.roster.push({ id: 'pb', name: 'Bosse', photo: null }); localStorage.setItem('vinsthjulet.v2', JSON.stringify(d)); });
  await p.reload(); await p.waitForTimeout(600); if (await p.isVisible('#wiz-continue')) await p.click('#wiz-continue');
  i = await p.evaluate(() => VH.info()); console.log('pot empty, lock needed', i.lock, 'left', i.left);
  console.log('lock spin:', await spinOnce(p)); await p.waitForTimeout(400); i = await p.evaluate(() => VH.info());
  const card = await p.textContent('#result');
  console.log('  lock', i.lock, 'left', i.left, '| card:', card.replace(/\s+/g, ' ').trim());
  if (i.lock || i.left !== 0 || !card.includes('Inlåst')) fail('inlåsningen på någon annan ska låsa in enheten');
  await p.screenshot({ path: shots + '/hjul-inlast.png' });
  await p.waitForSelector('.finale:not([hidden])', { timeout: 15000 }).then(() => console.log('  finale opened')).catch(() => fail('slutstatistiken öppnades inte'));
  await p.close();
  // a bomb empties the round, but the statistics keep the draws and the skull
  const d1 = [{ pid: 'pa', name: 'Anna', ts: Date.now() - 90000, back: false }, { pid: 'pa', name: 'Anna', ts: Date.now() - 60000, back: true }, { pid: 'pa', name: 'Anna', ts: Date.now() - 30000, back: false }];
  p = await open(setup(d1, 4, 4));
  let boomed = false;
  for (let k = 0; k < 20 && !boomed; k++) { await spinOnce(p); await p.waitForTimeout(4200); boomed = (await p.textContent('#history')).includes('Bomben small'); }
  if (!boomed) fail('bomben small aldrig');
  const board = await p.textContent('#board'), stats = await p.textContent('#stats-count'), hist = await p.textContent('#history');
  console.log('board:', board.replace(/\s+/g, ' ').trim(), '| count:', stats, '| history has wiped:', hist.includes('tog bomben'));
  if (!/lottad \d+ gånger/.test(board) || !board.includes('💀') || !hist.includes('tog bomben')) fail('statistiken efter bomben saknar dragningarna');
  await p.screenshot({ path: shots + '/hjul-statistik-efter-bomb.png' });
  // undo the bomb: the wins come back and are not counted twice
  const before = await p.evaluate(() => JSON.parse(localStorage.getItem('vinsthjulet.v2')).state.session.wiped.length);
  await p.click('#undo'); await p.waitForTimeout(500);
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('vinsthjulet.v2')).state.session);
  console.log('undo bomb: wiped', before, '->', after.wiped.length, 'draws back', after.draws.length);
  if (after.wiped.length !== before - after.draws.length) fail('ångra bomben ska ta bort dubbelräkningen');
  console.log(errs.length ? 'NÅGOT FEL' : 'ALLT OK'); console.log(errs); await b.close();
})();

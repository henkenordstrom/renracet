// Förslag på antal heat: efter anmälan föreslår TV:n ungefär ett heat per fem renar, så att alla tre finaler blir av.
const pw = require('./pw');
(async () => {
  const b = await pw.chromium.launch({ executablePath: pw.exe }), errs = [], fail = m => { console.log('FEL', m); process.exit(1); };
  const tv = await b.newPage({ viewport: { width: 1600, height: 900 } }); tv.on('pageerror', e => errs.push(String(e)));
  await tv.goto('http://localhost:8080/index.html'); await tv.waitForTimeout(500);
  const names = n => Array.from({ length: n }, (_, i) => 'Ren' + (i + 1)).join('\n');
  const setup = async n => { await tv.click('#set-btn'); await tv.click('.tabs [data-tab=fmt]'); await tv.click('#mode-tour'); await tv.fill('#hc', '5'); await tv.click('.tabs [data-tab=ppl]'); await tv.fill('#names', names(n)); await tv.click('#draw'); await tv.waitForTimeout(400); if (!(await tv.$eval('#set', e => e.hidden))) await tv.click('#set-close'); };
  await setup(20);
  const t1 = await tv.$eval('#hc-tip', e => e.hidden ? '' : e.innerText.replace(/\n/g, ' ')); console.log('20 renar:', t1);
  if (!/Förslag: 4 heat ger A 8, B 8, C 4/.test(t1)) fail('fel förslag för 20');
  await (await tv.$('.now')).screenshot({ path: pw.shots + '/heatforslag.png' });
  await tv.click('#hc-use'); await tv.waitForTimeout(300);
  const after = await tv.evaluate(() => [HC(), $('hc-tip').hidden, document.querySelectorAll('#heats .heat').length]); console.log('efter Använd:', after.join(','));
  if (after[0] !== 4 || !after[1] || after[2] !== 5) fail('förslaget användes inte');
  await setup(19);
  const t2 = await tv.$eval('#hc-tip', e => e.hidden ? '' : e.innerText.replace(/\n/g, ' ')); console.log('19 renar:', t2);
  await tv.click('#hc-keep'); await tv.waitForTimeout(300);
  const kept = await tv.evaluate(() => [HC(), $('hc-tip').hidden]); console.log('efter Behåll:', kept.join(','));
  if (kept[0] !== 5 || !kept[1]) fail('Behåll fungerade inte');
  await setup(25); if (!(await tv.$eval('#hc-tip', e => e.hidden))) fail('25 renar med 5 heat ska inte få något förslag');
  console.log(errs); await b.close();
})();

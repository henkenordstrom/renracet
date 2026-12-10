// Programmet, prispallen och texterna på sidan (render).
// ---------- programme ----------
function card(k) {
  const res = S.res[k], ids = res || field(k), cur = current() === k;
  const n = ids.length;
  const body = !n ? `<p class="wait">${k === 'a' ? '1:an och 2:an från varje heat' : k === 'b' ? '3:an och 4:an från varje heat' : k === 'c' ? '5:an från varje heat' : 'Seedas efter kvalet'}</p>`
    : `<ol>${ids.map((id, i) => `<li><span class="p">${res ? i + 1 : ''}</span><span class="n">${esc(nm(id))}</span>${res ? tagFor(k, i, n) : ''}</li>`).join('')}</ol>`;
  return `<div class="heat${cur ? ' cur' : ''}${k === 'a' ? ' fin' : ''}${k === 'q' ? ' wide' : ''}"><h3>${stageName(k)}<small>${res ? 'Klart' : cur ? 'På tur' : n ? n + ' renar' : ''}</small></h3>${body}</div>`;
}
function render() {
  // casting from a phone: the text under the track hides during a race, so 25 lanes get room
  if (document.body.classList.contains('racing') !== !!race) { document.body.classList.toggle('racing', !!race); setTimeout(size, 0); }
  const sg = single(), lbl = sg ? 'Ställ upp renarna' : 'Starta kvalet', reg = regPhase(), hs = heatsArr();
  $('h-prog').textContent = sg ? 'Loppet' : 'Programmet';
  $('heats').innerHTML = reg || !S.pool ? `<p class="note" style="margin:0">${reg ? 'Programmet görs när alla har anmält sig via mobilen.' : 'Lägg till deltagare under Inställningar.'}</p>`
    : (sg ? card('h0') : card('q') + hs.map((_, i) => card('h' + i)).join('')) + (S.out && S.out.length ? `<div class="heat"><h3>Fick inte plats<small>${S.out.length}</small></h3><ol>${S.out.map(id => `<li><span class="n">${esc(nm(id))}</span></li>`).join('')}</ol></div>` : '');
  $('h-fin').hidden = $('finals').hidden = sg || reg || !S.pool;
  $('finals').innerHTML = sg ? '' : card('c') + card('b') + card('a');
  const k = current(), n = k ? field(k).length : 0, joined = activePlayers().length + (S.extra || []).length;
  $('now-t').textContent = reg ? 'Anmälan pågår' : k ? stageName(k) : S.pool ? 'Racet är klart' : 'Renracet';
  const A = S.res.a;
  $('now-s').textContent = reg ? `${joined} har anmält sig via mobilen. ${sg ? 'Ställ upp renarna när alla är med.' : 'Starta kvalet när alla är med. Alla kör samtidigt.'}`
    : !S.pool ? 'Lägg till deltagare under Inställningar.'
    : !k ? (A ? `Kontorets renskötare är ${nm(A[0])}! God jul!` : 'God jul! Se slutresultatet.')
    : sg ? `${n} ${n === 1 ? 'ren' : 'renar'}. Mellan ${tapsText()} ${CTRL(k) !== 'tap' ? 'steg' : 'tryck'} till mål, slumpas vid start. Först i mål vinner.`
    : k === 'q' ? `Alla ${n} kör samtidigt. Placeringen avgör vilket heat man hamnar i, och de bästa hamnar i olika heat.`
    : k === 'a' ? `${n} renar gör upp om pallplatserna. Vinnaren koras till kontorets renskötare.`
    : k === 'b' ? `${n} renar gör upp om segern i B-finalen.`
    : k === 'c' ? `${n} renar gör upp om segern i C-finalen.`
    : `${n} renar. 1:an och 2:an går till A-finalen, 3:an och 4:an till B-finalen, resten till C-finalen.`;
  if (k && !race && document.body.classList.contains('tv') && !matchMedia('(pointer:coarse)').matches) $('now-s').textContent += ' Tryck mellanslag för att starta.';
  if (k && !reg && !sg && S.pool) $('now-s').textContent += ` Styrning: ${CTRLS[CTRL(k)].toLowerCase()}.`;
  const fin = finished();
  document.body.classList.toggle('reg', reg); document.documentElement.style.setProperty('--ts', TS());
  $('warm').hidden = !net || !!race || fin || (!warm && /auto|rand/.test(CTRL())); $('warm').textContent = warm ? 'Avsluta uppvärmning' : 'Uppvärmning';
  if (warm) { $('now-t').textContent = 'Uppvärmning'; $('now-s').textContent = `Alla övar ${CTRLS[warm.ctrl].toLowerCase()} på mobilen, 12 steg. Det räknas inte. Uppvärmningen slutar när du startar loppet.`; }
  // after sign-up, before the qualifier: suggest a number of heats that gives all three finals
  const pn = pool().length, sug = hcSuggest(pn), tip = !sg && !reg && !race && !!S.pool && !S.res.q && pn >= 4 && sug !== HC() && S.hcKeep !== pn + ':' + HC();
  $('hc-tip').hidden = !tip;
  if (tip) {
    const fs = h => finalsFor(pn, h).map((x, i) => x ? 'ABC'[i] + ' ' + x : null).filter(Boolean).join(', ');
    $('hc-tip-t').textContent = `${pn} renar. Förslag: ${sug} heat ger ${fs(sug)}. Nu: ${HC()} heat ger ${fs(HC())}.`;
    $('hc-use').textContent = `Använd ${sug} heat`; $('hc-keep').textContent = `Behåll ${HC()}`;
  }
  $('prog-btn').hidden = !!race || sg || !S.res.q || reg;
  $('stop').hidden = !race; $('redo').hidden = !!race || !stages().some(s => S.res[s]); $('final-btn').hidden = !fin || !!race; $('sec-pod').hidden = !fin;
  $('draw2').hidden = !reg; $('go').hidden = reg; $('open-reg').hidden = !net || reg; $('open-reg').disabled = !!race; $('draw').hidden = !!net; if (armed !== $('open-reg')) $('open-reg').textContent = 'Öppna anmälan'; $('draw2').textContent = sg ? 'Ställ upp renarna' : 'Stäng anmälan'; if (armed !== $('draw')) $('draw').textContent = net ? 'Stäng anmälan' : sg ? 'Ställ upp renarna' : 'Börja med kvalet';
  $('go').disabled = !k || n < 1 || !!race;
  $('go').textContent = k ? 'Starta ' + (/^[A-C]-/.test(stageName(k)) ? stageName(k) : stageName(k).toLowerCase()) : 'Starta loppet';
  $('undo').disabled = !stages().some(s => S.res[s]) || !!race;
  const a = (sg ? S.res.h0 : S.res.a) || [];
  $('podium').innerHTML = (sg ? '' : `<div style="grid-column:1/-1;text-align:center;margin-bottom:4px"><span style="font-size:13px;color:var(--muted);font-weight:700">Kontorets renskötare</span><br><b style="font-family:'Mountains of Christmas',Georgia,serif;font-size:30px;color:var(--red)">${a[0] != null ? esc(nm(a[0])) : '–'}</b></div>`)
    + [1, 0, 2].map(i => `<div class="pod p${i + 1}"><div class="nm">${a[i] != null ? esc(nm(a[i])) : '–'}</div><div class="st">${i + 1}</div></div>`).join('')
    + (sg ? '' : ['b', 'c'].map(f => `<div style="grid-column:1/-1;text-align:center;font-size:14px;color:var(--muted)">${f.toUpperCase()}-finalen: <b style="color:var(--ink)">${S.res[f] ? esc(nm(S.res[f][0])) : '–'}</b></div>`).join(''));
  $('ex-note').hidden = !S.sample || !!net;
  $('ppl-manual').hidden = !!net; $('ppl-mob').hidden = !net; $('sec-ppl').hidden = !net;
  $('mode-tour').setAttribute('aria-pressed', !sg); $('mode-single').setAttribute('aria-pressed', sg);
  ctrlRows();
  // steering for the next race, by the start button
  const showC = !!k && !race && !reg && !S.autoAll; $('ctrl-now').hidden = !showC;
  $('lotta').hidden = !showC || ctrlRaw(k) !== 'rand' || !!drawnFor(k);
  if (showC) {
    const own = (S.ctrlK || {})[k] || '', g = gCtrl(cgrp(k));
    const html = `<option value="">Styrning: ${CTRLS[g]}</option>` + Object.keys(CTRLS).filter(c => c !== g).map(c => `<option value="${c}">Styrning: ${CTRLS[c]}</option>`).join('');
    if ($('ctrl-now').dataset.h !== html) { $('ctrl-now').innerHTML = html; $('ctrl-now').dataset.h = html; }
    $('ctrl-now').value = own === g ? '' : own;
  }
  // emergency list, only in Nödläge with mobile control
  $('ppl-emg').hidden = !(net && S.autoAll);
  if (net && S.autoAll) {
    const items = reg ? activePlayers().map(p => [p.name, 'k:' + p.key]).concat((S.extra || []).map((x, i) => [x, 'x:' + i])) : pool().map(id => [nm(id), 'i:' + id]);
    const locked = !reg && stages().some(s => S.res[s]);
    $('emg-list').innerHTML = items.length ? items.map(([n, d]) => `<li><span>${esc(n)}</span><button type="button" data-e="${esc(d)}" aria-label="Ta bort ${esc(n)}"${race ? ' disabled' : ''}>×</button></li>`).join('') : '<li style="border:0;padding:0;font-weight:400;color:var(--muted)">Inga renar än. Skriv ett namn nedan.</li>';
    $('emg-name').disabled = $('emg-add').disabled = locked || !!race;
    $('emg-note').textContent = `${items.length} renar. ` + (locked ? 'Loppen har börjat, så nya renar kan inte komma med i det här racet. Ta bort går fortfarande, då kör renen inga fler lopp.' : reg ? 'De du lägger till här kommer med när du stänger anmälan.' : 'De du lägger till kommer med i ' + (sg ? 'loppet.' : 'kvalet.'));
  }
  $('tour-opts').hidden = sg;
  const ap = activePlayers();
  if (net) $('chips').innerHTML = ap.length ? ap.map(p => `<li class="${pConnected(p.key) ? '' : 'off'}"><i></i><span>${esc(p.name)}</span><button type="button" data-k="${esc(p.key)}" aria-label="Ta bort ${esc(p.name)}">×</button></li>`).join('') : '<li style="border:0;padding:0;font-weight:400;color:var(--muted)">Ingen har anmält sig än. Skanna QR-koden.</li>';
  const c = net ? ap.length : S.names.length, slots = sg ? 30 : 60, per = c / HC();
  $('ppl-note').textContent = `${c} ${net ? 'anmälda' : 'deltagare'}. ` + (c < minPlayers() ? `Det behövs minst ${minPlayers()}.` : c > slots ? `${c - slots} får inte plats (högst ${slots}).` : sg ? 'Alla kör i samma lopp.' : `Kvalet med alla, sedan ${HC()} heat med ${Number.isInteger(per) ? per : Math.floor(per) + '–' + Math.ceil(per)} renar.`);
  $('plan-note').textContent = sg ? 'Alla anmälda kör i samma lopp, upp till 30 renar. De tre första hamnar på pallen.' : `Kvalet: alla kör samtidigt och seedas till ${HC()} heat. I varje heat går 1:an och 2:an till A-finalen, 3:an och 4:an till B-finalen och resten till C-finalen. Med 25 deltagare och 5 heat blir det 10 renar i A, 10 i B och 5 i C.`;
  $('taps-note').textContent = `Varje lopp slumpar ett antal steg mellan ${TMIN()} och ${TMAX()}. Mobilen visar placering och hur långt det är kvar. Med Tryck snabbt är ett tryck ett steg. Med mobilstyrning springer en ren bara när någon trycker.`;
  if (!race) size();
  pushState();
}

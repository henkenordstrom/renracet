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
  const sg = single(), lbl = sg ? 'Ställ upp renarna' : 'Starta kvalet', reg = regPhase(), hs = heatsArr();
  $('h-prog').textContent = sg ? 'Loppet' : 'Programmet';
  $('heats').innerHTML = reg || !S.pool ? `<p class="note" style="margin:0">${reg ? 'Programmet görs när alla har anmält sig via mobilen.' : 'Lägg till deltagare under Inställningar.'}</p>`
    : (sg ? card('h0') : card('q') + hs.map((_, i) => card('h' + i)).join('')) + (S.out && S.out.length ? `<div class="heat"><h3>Fick inte plats<small>${S.out.length}</small></h3><ol>${S.out.map(id => `<li><span class="n">${esc(nm(id))}</span></li>`).join('')}</ol></div>` : '');
  $('h-fin').hidden = $('finals').hidden = sg || reg || !S.pool;
  $('finals').innerHTML = sg ? '' : card('c') + card('b') + card('a');
  const k = current(), n = k ? field(k).length : 0, joined = activePlayers().length;
  $('now-t').textContent = reg ? 'Anmälan pågår' : k ? stageName(k) : S.pool ? 'Racet är klart' : 'Renracet';
  const A = S.res.a;
  $('now-s').textContent = reg ? `${joined} har anmält sig via mobilen. ${sg ? 'Ställ upp renarna när alla är med.' : 'Starta kvalet när alla är med. Alla kör samtidigt.'}`
    : !S.pool ? 'Lägg till deltagare under Inställningar.'
    : !k ? (A ? `Kontorets renskötare är ${nm(A[0])}! God jul!` : 'God jul! Se prispallen nedan.')
    : sg ? `${n} ${n === 1 ? 'ren' : 'renar'}. Mellan ${tapsText()} ${CTRL() !== 'tap' ? 'steg' : 'tryck'} till mål, slumpas vid start. Först i mål vinner.`
    : k === 'q' ? `Alla ${n} kör samtidigt. Placeringen avgör vilket heat man hamnar i, och de bästa hamnar i olika heat.`
    : k === 'a' ? `${n} renar gör upp om första, andra och tredje pris. Vinnaren koras till kontorets renskötare.`
    : k === 'b' ? `${n} renar. Vinnaren får B-finalens pris.`
    : k === 'c' ? `${n} renar. Vinnaren får C-finalens pris.`
    : `${n} renar. 1:an och 2:an går till A-finalen, 3:an och 4:an till B-finalen, resten till C-finalen.`;
  if (k && document.body.classList.contains('tv')) $('now-s').textContent += ' Tryck mellanslag för att starta.';
  $('draw2').hidden = !reg; $('go').hidden = reg; $('open-reg').hidden = !net || reg; $('open-reg').disabled = !!race; $('draw').hidden = !!net; if (armed !== $('open-reg')) $('open-reg').textContent = 'Öppna anmälan'; $('draw2').textContent = sg ? 'Ställ upp renarna' : 'Stäng anmälan'; if (armed !== $('draw')) $('draw').textContent = net ? 'Stäng anmälan' : sg ? 'Ställ upp renarna' : 'Börja med kvalet';
  $('go').disabled = !k || n < 1 || !!race;
  $('go').textContent = k ? 'Starta ' + (/^[A-C]-/.test(stageName(k)) ? stageName(k) : stageName(k).toLowerCase()) : 'Starta loppet';
  $('undo').disabled = !stages().some(s => S.res[s]) || !!race;
  const a = (sg ? S.res.h0 : S.res.a) || [];
  $('podium').innerHTML = (sg ? '' : `<div style="grid-column:1/-1;text-align:center;margin-bottom:4px"><span style="font-size:13px;color:var(--muted);font-weight:700">Kontorets renskötare</span><br><b style="font-family:'Mountains of Christmas',Georgia,serif;font-size:30px;color:var(--red)">${a[0] != null ? esc(nm(a[0])) : '–'}</b></div>`)
    + [1, 0, 2].map(i => `<div class="pod p${i + 1}"><div class="nm">${a[i] != null ? esc(nm(a[i])) : '–'}</div><div class="st">${i + 1}<div class="pr">${esc(prize('p' + (i + 1)))}</div></div></div>`).join('')
    + (sg ? '' : ['b', 'c'].map(f => `<div style="grid-column:1/-1;text-align:center;font-size:14px;color:var(--muted)">${f.toUpperCase()}-finalen: <b style="color:var(--ink)">${S.res[f] ? esc(nm(S.res[f][0])) : '–'}</b>${prize(f) ? ' · ' + esc(prize(f)) : ''}</div>`).join(''));
  $('ex-note').hidden = !S.sample || !!net;
  $('ppl-manual').hidden = !!net; $('ppl-mob').hidden = !net; $('sec-ppl').hidden = !net;
  $('mode-tour').setAttribute('aria-pressed', !sg); $('mode-single').setAttribute('aria-pressed', sg);
  $('ctrl-tap').setAttribute('aria-pressed', CTRL() === 'tap'); $('ctrl-beat').setAttribute('aria-pressed', CTRL() === 'beat'); $('ctrl-zone').setAttribute('aria-pressed', CTRL() === 'zone');
  $('ctrl-note').textContent = CTRL() === 'zone' ? 'En markör åker fram och tillbaka på mobilen. Tryck när den är i den gröna zonen: mitt i prick ger 4 steg, grönt 3 och gult 1. Zonen flyttar sig efter varje tryck, och ett miss ger en kort paus.' : CTRL() === 'beat' ? 'En ring växer i takt på mobilknappen, tryck när den når den gröna ramen, som lyser upp precis på slaget. Ett tryck mitt på takten ger 3 steg, nästan i takt 2 steg, och fel tryck eller två tryck på samma slag ger inget. Åtta bra tryck i rad ger ett extra steg.' : 'Varje tryck på mobilen är ett steg framåt. Snabbast fingrar vinner.';
  $('adelay-w').hidden = $('adelay-n').hidden = CTRL() !== 'beat';
  $('tour-opts').hidden = sg; ['pzb', 'pzb-l', 'pzc', 'pzc-l'].forEach(x => $(x).hidden = sg);
  const ap = activePlayers();
  if (net) $('chips').innerHTML = ap.length ? ap.map(p => `<li class="${pConnected(p.key) ? '' : 'off'}"><i></i><span>${esc(p.name)}</span><button type="button" data-k="${esc(p.key)}" aria-label="Ta bort ${esc(p.name)}">×</button></li>`).join('') : '<li style="border:0;padding:0;font-weight:400;color:var(--muted)">Ingen har anmält sig än. Skanna QR-koden.</li>';
  const c = net ? ap.length : S.names.length, slots = sg ? 30 : 60, per = c / HC();
  $('ppl-note').textContent = `${c} ${net ? 'anmälda' : 'deltagare'}. ` + (c < minPlayers() ? `Det behövs minst ${minPlayers()}.` : c > slots ? `${c - slots} får inte plats (högst ${slots}).` : sg ? 'Alla kör i samma lopp.' : `Kvalet med alla, sedan ${HC()} heat med ${Number.isInteger(per) ? per : Math.floor(per) + '–' + Math.ceil(per)} renar.`);
  $('plan-note').textContent = sg ? 'Alla anmälda kör i samma lopp, upp till 30 renar. De tre första får priserna.' : `Kvalet: alla kör samtidigt och seedas till ${HC()} heat. I varje heat går 1:an och 2:an till A-finalen, 3:an och 4:an till B-finalen och resten till C-finalen. Med 25 deltagare och 5 heat blir det 10 renar i A, 10 i B och 5 i C.`;
  $('taps-note').textContent = `Varje lopp slumpar ett antal steg mellan ${TMIN()} och ${TMAX()}. Mobilen visar placering och hur långt det är kvar. Med Tryck snabbt är ett tryck ett steg. Med mobilstyrning springer en ren bara när någon trycker.`;
  if (!race) size();
  pushState();
}

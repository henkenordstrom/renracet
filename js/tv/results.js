// Den stora resultatrutan efter varje lopp.
// ---------- result card ----------
function tagText(k, i, n) {
  if (one()) return i < 3 ? ord(i + 1) + ' plats' : '';
  if (k === 'q') return 'Heat ' + (heatOfRank(i) + 1);
  if (k[0] === 'h') return i < 2 ? 'Till A-finalen' : i < 4 ? 'Till B-finalen' : 'Till C-finalen';
  if (k === 'a' && i < 3) return ord(i + 1) + ' plats';
  if ((k === 'b' || k === 'c') && i === 0) return 'Vinnare';
  return '';
}
function tagFor(k, i, n) {
  const t = tagText(k, i, n); if (!t) return '';
  const c = (one() || k === 'a' || k === 'b' || k === 'c') ? 'pr' : k === 'q' ? 'q' : i < 2 ? 'a' : i < 4 ? 'b' : 'c';
  return `<span class="t ${c}">${esc(t)}</span>`;
}
const tm = (k, id) => { const v = S.times && S.times[k] && S.times[k][id]; return v ? `<span class="tm">${String(v.toFixed(1)).replace('.', ',')} s</span>` : ''; };
function showRes(k, order) {
  const n = order.length, w = nm(order[0]);
  const ey = one() ? 'Vinnare' : k === 'a' ? 'Kontorets renskötare ' + new Date().getFullYear() : k === 'b' ? 'Vinnare av B-finalen' : k === 'c' ? 'Vinnare av C-finalen' : k === 'q' ? 'Kvalet avgjort, bäst seedad' : stageName(k) + ' avgjort';
  const nx = current();
  $('res').innerHTML = `<p class="ey">${ey}</p><p class="big">${esc(w)}</p>
    <ol class="${n > 10 ? 'many' : ''}">${order.map((id, i) => `<li><span class="p">${i + 1}</span><span class="n">${esc(nm(id))}</span>${tagFor(k, i, n)}${tm(k, id)}</li>`).join('')}</ol>
    <div class="ctl" style="justify-content:center"><button class="btn" id="res-redo" type="button">Kör om loppet</button><button class="btn go" id="res-next" type="button">${nx ? 'Vidare till ' + (/^[A-C]-/.test(stageName(nx)) ? stageName(nx) : stageName(nx).toLowerCase()) : 'Visa slutresultatet'}</button></div>`;
  const gala = k === 'a' || one();
  if (gala) $('res').querySelector('.big').insertAdjacentHTML('beforebegin', '<p class="crown">👑</p>');
  $('res').classList.toggle('wide', n > 10); $('ov').classList.toggle('gala', gala); $('ov').hidden = false; $('res-next').focus({ preventScroll: true }); $('res').scrollTop = 0;
  $('res-next').onclick = () => { hideRes(); if (!nx) showFinal(false); };
  $('res-redo').onclick = () => confirmBtn($('res-redo'), 'Klicka igen: kör om', redo);
}
function hideRes() { const p = progOpen || $('res').classList.contains('final'); progOpen = false; $('ov').hidden = true; $('ov').classList.remove('gala'); $('res').classList.remove('final', 'prog', 'lotto'); if (shownRes || p) { shownRes = null; pushState(); } }
// the whole tournament on the big screen between races: every heat and final and who is where
let progOpen = false;
function showProg() {
  if (race || one() || !S.res.q || regPhase()) return;
  hideRes();
  $('res').innerHTML = `<p class="ey">Programmet</p><div class="pgrid">${heatsArr().map((_, i) => card('h' + i)).join('')}</div><div class="pgrid fins">${card('c') + card('b') + card('a')}</div>
    <div class="ctl" style="justify-content:center;margin-top:12px"><button class="btn go" id="res-close" type="button">Stäng</button></div>`;
  $('res').classList.add('wide', 'prog'); $('ov').hidden = false; progOpen = true; $('res').scrollTop = 0; $('res-close').focus({ preventScroll: true });
  $('res-close').onclick = hideRes; pushState();
}

// Slutresultatet: pallen, B- och C-vinnarna, några kul siffror och hela tabellen med varje deltagares väg genom racet.
const sec = v => String(v.toFixed(1)).replace('.', ',') + ' s';
function finalRows() {
  const order = one() ? (S.res.h0 || []) : ['a', 'b', 'c'].flatMap(f => S.res[f] || []);
  const rest = pool().filter(id => !order.includes(id));
  const all = order.concat(rest), hs = heatsArr();
  return all.map((id, i) => {
    const r = { id, rank: i + 1, best: null };
    for (const k in (S.times || {})) { const t = S.times[k] && S.times[k][id]; if (t && (!r.best || t < r.best.t)) r.best = { t, k }; }
    if (!one()) {
      r.q = S.res.q ? S.res.q.indexOf(id) + 1 : 0;
      const h = hs.findIndex(x => x.includes(id)); r.h = h; r.hp = h >= 0 && S.res['h' + h] ? S.res['h' + h].indexOf(id) + 1 : 0;
      r.f = ['a', 'b', 'c'].find(f => (S.res[f] || []).includes(id)); r.fp = r.f ? S.res[r.f].indexOf(id) + 1 : 0;
    }
    return r;
  });
}
function showFinal(celebrateIt) {
  const sg = one(), a = (sg ? S.res.h0 : S.res.a) || [], rows = finalRows();
  const withTime = rows.filter(r => r.best).sort((x, y) => x.best.t - y.best.t), fast = withTime[0];
  const climb = sg ? null : rows.filter(r => r.q && r.rank < r.q).sort((x, y) => (y.q - y.rank) - (x.q - x.rank))[0];
  const facts = [
    fast && `<div>Snabbaste loppet<b>${esc(nm(fast.id))}</b>${sec(fast.best.t)} i ${stageName(fast.best.k).toLowerCase()}</div>`,
    !sg && S.res.q && `<div>Vann kvalet<b>${esc(nm(S.res.q[0]))}</b>${S.times && S.times.q && S.times.q[S.res.q[0]] ? sec(S.times.q[S.res.q[0]]) : ''}</div>`,
    climb && `<div>Största klättraren<b>${esc(nm(climb.id))}</b>från ${ord(climb.q)} i kvalet till ${ord(climb.rank)} totalt</div>`,
    `<div>Renar i racet<b>${rows.length}</b>${sg ? '1 lopp' : stages().filter(s => S.res[s]).length + ' lopp'}</div>`,
  ].filter(Boolean).join('');
  const head = sg ? '<tr><th>#</th><th>Namn</th><th>Tid</th></tr>' : '<tr><th>#</th><th>Namn</th><th>Final</th><th>Heat</th><th>Kval</th><th>Bästa tid</th></tr>';
  const row = r => sg ? `<tr><td>${r.rank}</td><td>${esc(nm(r.id))}</td><td>${r.best ? sec(r.best.t) : '–'}</td></tr>`
    : `<tr><td>${r.rank}</td><td><b>${esc(nm(r.id))}</b></td><td>${r.f ? r.f.toUpperCase() + ' ' + ord(r.fp) : '–'}</td><td>${r.h >= 0 && r.hp ? `Heat ${r.h + 1}: ${ord(r.hp)}` : '–'}</td><td>${r.q ? ord(r.q) : '–'}</td><td>${r.best ? sec(r.best.t) : '–'}</td></tr>`;
  const half = rows.length > 12 ? Math.ceil(rows.length / 2) : rows.length, parts = [rows.slice(0, half), rows.slice(half)].filter(x => x.length);
  $('res').innerHTML = `<p class="ey">${sg ? 'Slutresultat' : 'Kontorets renskötare ' + new Date().getFullYear()}</p><p class="crown">👑</p><p class="big">${a[0] != null ? esc(nm(a[0])) : '–'}</p>
    <div class="pods">${[1, 0, 2].map(i => `<div class="pod p${i + 1}"><div class="nm">${a[i] != null ? esc(nm(a[i])) : '–'}</div><div class="st">${i + 1}</div></div>`).join('')}</div>
    ${sg || !['b', 'c'].some(f => S.res[f]) ? '' : `<div class="fside">${['b', 'c'].filter(f => S.res[f]).map(f => `<span>Vinnare ${f.toUpperCase()}-finalen: ${esc(nm(S.res[f][0]))}</span>`).join('')}</div>`}
    <div class="facts">${facts}</div>
    <div class="tbl">${parts.map(p => `<table><thead>${head}</thead><tbody>${p.map(row).join('')}</tbody></table>`).join('')}</div>
    <div class="ctl" style="justify-content:center;margin-top:12px"><button class="btn go" id="res-close" type="button">Stäng</button></div>`;
  $('res').classList.add('wide', 'final'); $('ov').classList.add('gala'); $('ov').hidden = false; $('res-close').focus({ preventScroll: true }); $('res').scrollTop = 0;
  $('res-close').onclick = hideRes;
  pushState();
  if (celebrateIt) { fanfare(true); confetti(true); musHold = Date.now() + 4500; }
}

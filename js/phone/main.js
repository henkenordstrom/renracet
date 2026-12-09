// Namnformuläret, mottagning av läget från TV:n (live + polling) och uppstart.
function joinView() {
  lastView = '';
  main.innerHTML = `<div class="msg"><b>${me ? 'Byt namn' : 'Var med i Renracet!'}</b><span>Skriv ditt namn så får du en egen ren att styra.</span></div>
    <form id="jf" style="display:flex;flex-direction:column;gap:10px"><input id="nm" maxlength="30" placeholder="Ditt namn" autocomplete="given-name" value="${esc(me ? me.name : '')}">
    <button class="tap" type="submit" style="flex:none;min-height:80px;font-size:28px">${me ? 'Spara' : 'Gå med'}</button></form>`;
  const f = $('jf'), inp = $('nm');
  if (!me) inp.focus();
  f.onsubmit = e => {
    e.preventDefault();
    const n = inp.value.replace(/\s+/g, ' ').trim().slice(0, 30); if (!n) { inp.focus(); return; }
    me = me ? { key: me.key, name: n, j: me.j } : { key: Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''), name: n, j: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (x) {}
    editing = false; beat(); view();
  };
}

const stab = v => Array.isArray(v) ? '[' + v.map(stab).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stab(v[k])).join(',') + '}' : JSON.stringify(v ?? null);
function onState(d) {
  const j = stab(d); if (j === lastStateJ) return; lastStateJ = j;
  if (d && d.v && d.v !== VERSION) { const u = new URL(location.href); if (u.searchParams.get('v') !== String(d.v)) { u.searchParams.set('v', d.v); location.replace(u.href); return; } }
  if (d && d.keys) keys = arr(d.keys).map(String);
  plListen();
  wRaw = d;
  // warming up: everyone practises the next steering for real on their phone, but nothing is sent to the tv
  state = d && d.warm && me ? Object.assign({}, d, { stage: 'warm', run: d.warm.id * 100 + wRound, status: 'running', ctrl: d.warm.ctrl, need: 12, runners: [], live: [], fin: 0, warm: 1, beatAt: 0 }) : d && d.stage ? d : null;
  const k = state ? state.stage + ':' + (state.run || 0) : '';
  if (state && (state.status === 'countdown' || state.status === 'running') && k !== runKey) { runKey = k; count = 0; sent = 0; combo = 0; lastB = -1; }
  // came back mid-race (reloaded, battery swap, lost network): carry on from the steps the tv already has
  if (state && state.status === 'running' && !state.warm && k !== resumeK && myId() >= 0) { resumeK = k; net.get(tapPath(), 2500).then(v => { if (runKey === k && +v > count) { count = sent = +v; view(); } }).catch(() => {}); }
  view();
}
let resumeK = '', lastStateJ = '', wRaw = null, wRound = 0, warmT = 0;
function warmAgain() { warmT = 0; wRound++; lastStateJ = ''; if (wRaw) onState(wRaw); }
const stL = net.listen(`rooms/${room}/state`, d => { dg(d); onState(d); }, on => { live = on; if (on) beat(); view(); });
// a backstop in case the live connection has silently died
// some networks hold back live updates, so ask directly too: several times a second while you are in a race, otherwise every few seconds
// my placement only: the tv writes pl/<id> when it changes, and nobody else's data comes to this phone
let plL = null, plId = -2;
function plListen() {
  const id = myId(); if (id === plId) return; plId = id; if (plL) plL.close(); plL = null; myPl = null;
  if (id >= 0) plL = net.listen(`rooms/${room}/pl/${id}`, d => { myPl = d; prog(); });
}
// asking directly is a backstop: often only when the live connection is down, otherwise now and then
let lastPoll = 0, polling = false, plPoll = 0;
setInterval(() => {
  const racing = state && inRace() && state.status !== 'done', gap = live ? (racing ? (state.status === 'running' ? 3000 : 1000) : 5000) : (racing ? 350 : 2500);
  if (!live && state && state.status === 'running' && myId() >= 0 && Date.now() - plPoll > 500) { plPoll = Date.now(); net.get(`rooms/${room}/pl/${myId()}`, 1500).then(d => { myPl = d; prog(); }).catch(() => {}); }
  if (polling || document.visibilityState !== 'visible' || Date.now() - lastPoll < gap) return;
  polling = true; lastPoll = Date.now();
  net.get(`rooms/${room}/state`, 2500).then(d => { dg(d); onState(d); }).catch(e => { if (adm) $('dg').textContent = ' · kan inte nå databasen: ' + e.message; }).finally(() => { polling = false; });
}, 250);
// status line for the admin phone only
function dg(d) { if (!adm) return; $('dg').textContent = ` · rum ${room.slice(0, 4)} · tv: ${d && d.status || 'inget'} ${d && d.stage || ''} · ${new Date().toLocaleTimeString('sv-SE')}`; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { beat(); net.get(`rooms/${room}/state`).then(onState).catch(() => {}); } });

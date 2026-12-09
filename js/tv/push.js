// Hämtar tryck och anmälningar regelbundet och skickar läget (state) till mobilerna.
// some networks hold back live updates, so the tv also asks directly: taps often during a race, sign-ups now and then
let tapPoll = false, plPoll = 0, cmdPoll = 0;
setInterval(() => {
  if (!net) return;
  if (race && race.status === 'running' && !tapPoll) {
    const tk = race.k + '-' + race.run; tapPoll = true;
    net.get(`rooms/${S.room}/taps/${tk}`, 1500).then(v => { if (v && race) mergeTaps({ [tk]: v }); }).catch(() => {}).finally(() => { tapPoll = false; });
  }
  if (S.adm && Date.now() - cmdPoll > 1000) { cmdPoll = Date.now(); net.get(`rooms/${S.room}/cmd`, 1500).then(onCmd).catch(() => {}); }
  if (!race && Date.now() - plPoll > 3000) { plPoll = Date.now(); net.get(`rooms/${S.room}/players`, 2500).then(d => onPlayers(d)).catch(() => {}); }
}, 200);
function diag(t, bad) { const d = $('diag'); d.textContent = t; d.style.color = bad ? 'var(--red)' : ''; }
function pushState() {
  if (!net) return;
  const mo = { names: S.keys ? S.names : [], keys: S.keys || [], v: VERSION }, meta = JSON.stringify(mo);
  if (meta !== lastMeta) { lastMeta = meta; net.put(`rooms/${S.room}/meta`, mo).catch(() => { lastMeta = ''; }); }
  let st;
  if (race) { st = { stage: race.k, label: stageName(race.k), runners: race.runners.map(r => r.id), status: race.status, run: race.run }; if (race.beatAt) { st.beatAt = race.beatAt; st.beatSnd = S.sound !== false; } st.need = race.need; st.fin = race.order.length; st.live = race.order.concat(race.runners.filter(r => !r.place).sort((a, b) => b.pos - a.pos).map(r => r.id)); }
  else if (shownRes) {
    const { k, order } = shownRes, tags = {};
    order.forEach((id, i) => { const t = tagText(k, i, order.length); if (t) tags['p' + id] = t; });
    st = { stage: k, label: stageName(k), runners: order, status: 'done', order, tags, run: 0 };
  } else if (regPhase()) {
    st = { stage: 'reg', label: 'Anmälan', runners: [], status: 'reg', run: 0 };
  } else {
    const k = current();
    st = k ? { stage: k, label: stageName(k), runners: field(k), status: 'lobby', run: 0 } : { stage: 'end', label: '', runners: [], status: 'finished', run: 0 };
  }
  if (st.status !== 'finished') {
    const i = stages().indexOf(st.stage);
    const nk = st.status === 'done' ? current() : stages().slice(i + 1).find(x => !S.res[x] && field(x).length);
    if (nk && nk !== st.stage) { st.next = field(nk); st.nextLabel = stageName(nk); }
  }
  st.keys = S.keys || []; st.ctrl = CTRL(st.stage); if (warm && !race) st.warm = { ctrl: warm.ctrl, id: warm.id }; st.canRedo = !race && stages().some(s => S.res[s]); st.canProg = !race && !one() && !!S.res.q && !regPhase(); st.progOpen = progOpen; st.v = VERSION;
  const j = JSON.stringify(st); if (j === lastState) return; lastState = j;
  const at = new Date().toLocaleTimeString('sv-SE');
  net.put(`rooms/${S.room}/state`, st).then(() => diag(`Skickat till mobilerna: ${st.status} ${at} ✓`)).catch(e => { lastState = ''; diag(`Kunde inte skicka ${st.status} ${at}: ${e.message}`, true); setTimeout(pushState, 1500); });
}
setInterval(() => { if (net) { mobUi(); if (!race) { const j = JSON.stringify(activePlayers().map(p => pConnected(p.key))); if (j !== lastConn) { lastConn = j; render(); } } } }, 1000);
let lastConn = '';

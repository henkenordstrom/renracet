// Uppkoppling mot Firebase: QR-kod, anmälda spelare och tryck från mobilerna.
// ---------- phones (Firebase Realtime Database) ----------
let liveAt = 0, net = null, netOk = false, players = {}, pseen = {}, here = {}, seen = {}, taps = {}, lastState = '', lastMeta = '', streams = [], shownRes = null;
const need = () => TAPS();
function pConnected(key) { return !!(net && pseen[key] && Date.now() - pseen[key] < 12000); }
function connected(id) { const key = S.keys && S.keys[id]; return !!key && pConnected(key); }
function activePlayers() { return Object.keys(players).filter(k => players[k] && players[k].name && !(S.hide && S.hide[k])).map(k => ({ key: k, name: String(players[k].name).replace(/\s+/g, ' ').trim().slice(0, 30), j: +players[k].j || 0 })).filter(p => p.name).sort((a, b) => a.j - b.j || a.name.localeCompare(b.name, 'sv')); }
function bigText(txt, a) {
  ctx.save(); ctx.globalAlpha = a == null ? 1 : Math.max(0, a);
  ctx.font = `800 ${Math.round(H * .32)}px Nunito,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(6, H * .02); ctx.strokeStyle = '#c62f3a'; ctx.strokeText(txt, W / 2, H / 2 + 20);
  ctx.fillStyle = '#fff'; ctx.fillText(txt, W / 2, H / 2 + 20); ctx.restore();
}
const newRoom = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[b % 36]).join('');
const roomShort = () => String(S.room || '').slice(0, 4);
function phoneUrl() { const u = new URL('phone.html', location.href); u.search = ''; u.hash = ''; u.searchParams.set('d', net.host); u.searchParams.set('r', S.room); u.searchParams.set('v', String(VERSION)); return u.href; }
function mobUi() {
  const n = activePlayers().filter(p => pConnected(p.key)).length;
  $('mob-note').textContent = !S.db ? 'Utan databas springer alla renar av sig själva. Klistra in adressen för att styra med mobilen.'
    : !net ? 'Adressen ser inte ut som en Firebase-databas. Den slutar på firebasedatabase.app eller firebaseio.com.'
    : !netOk ? 'Ansluter… Kontrollera adressen och databasens regler om det dröjer.'
    : `Uppkopplad. Rum ${roomShort()}. ${n} mobiler anslutna just nu.`;
  $('qr').hidden = !net || (!!race && document.body.classList.contains('tv'));
  if (net) {
    const url = phoneUrl();
    if ($('qr-img').dataset.u !== url && window.qrcode) { const q = qrcode(0, 'M'); q.addData(url); q.make(); $('qr-img').src = q.createDataURL(6, 2); $('qr-img').dataset.u = url; }
    $('qr-code').textContent = roomShort();
  }
}
function connect() {
  streams.forEach(x => x.close()); streams = []; players = {}; pseen = {}; here = {}; seen = {}; taps = {}; lastState = ''; lastMeta = ''; netOk = false;
  net = S.db ? RenNet(S.db) : null;
  if (net) {
    // the room code is a long secret: only someone with the QR code can find the game in the database (see FIREBASE-REGLER.md)
    if (!S.room || S.room.length < 32) S.room = newRoom();
    save();
    const n0 = net, clk = () => { if (net === n0) n0.sync(`rooms/${S.room}/clock/tv`); };
    clk(); setTimeout(clk, 20000); setInterval(clk, 120000);
    // the tv listens only to what the phones send (taps, sign-ups, admin commands), never to its own writes
    streams.push(net.listen(`rooms/${S.room}/players`, d => { liveAt = Date.now(); onPlayers(d); }, on => { netOk = on; mobUi(); }));
    streams.push(net.listen(`rooms/${S.room}/taps`, d => { liveAt = Date.now(); if (d && typeof d === 'object') mergeTaps(d); }));
    streams.push(net.listen(`rooms/${S.room}/cmd`, onCmd));
  }
  mobUi(); render();
}
function onPlayers(d) {
  d = d && typeof d === 'object' ? d : {}; const before = Object.keys(players).length;
  for (const k in d) { if (!d[k] || !/^[a-z0-9]{6,20}$/i.test(k)) continue; const j = JSON.stringify(d[k]); if (here[k] !== j) { here[k] = j; pseen[k] = Date.now(); } }
  players = {}; for (const k in d) if (d[k] && /^[a-z0-9]{6,20}$/i.test(k)) players[k] = d[k];
  if (!race && (regPhase() || Object.keys(players).length !== before)) render();
}
// taps only ever grow within a race, so the highest count seen is the true one
function mergeTaps(src) {
  for (const k in src) { const v = src[k]; if (!v || typeof v !== 'object') continue; const t = taps[k] || (taps[k] = {}); for (const id in v) if (v[id] != null) t[id] = Math.max(+t[id] || 0, +v[id] || 0); }
}

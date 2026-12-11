// Vinsthjulet på storbilden: QR-kod för spelarna, namn från mobilerna, drag från den som står på tur och signerade kommandon från adminmobilen.
// Allt ligger under rooms/<rum>/ i samma Firebase som Renracet (se FIREBASE-REGLER.md):
//   players/<id> = {name, t}   skrivs av spelarnas mobiler
//   cmd          = {c, n, at, h} skrivs av adminmobilen, HMAC med admin-koden
//   pull         = {id, p, n, at} skrivs av spelarens mobil i Gubbe-läget när det är hens tur
//   hjul         = läget som mobilerna visar, skrivs bara av storbilden
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var VH = window.VH;
  if (!VH || !window.RenNet) return;
  var KEY = 'vinsthjulet.mobil';
  var M = {};
  try { M = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  if (typeof M.reg !== 'boolean') M.reg = true;
  M.seen = M.seen && typeof M.seen === 'object' ? M.seen : {};
  // Renracet on the same site already knows the database: use it until another is entered here
  if (!M.db) { try { var rr = JSON.parse(localStorage.getItem('renracet-v1')); if (rr && rr.db) M.db = rr.db; } catch (e) {} }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {} }
  var code = function (abc) { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(32)), function (b) { return abc[b % abc.length]; }).join(''); };
  var newRoom = function () { return code('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'); };
  var newAdm = function () { return code('abcdefghijkmnpqrstuvwxyz23456789'); };
  // the same rules as the wheel's own form, and at most 20 characters for the database rules
  function cleanName(s) {
    return Array.from(String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f<>,;]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 16).join('').trim();
  }

  var net = null, ok = false, streams = [], players = {}, lastPush = '', pushAt = 0, ack = null, pack = null, TV_LOAD = Date.now(), cmdSeen = {};
  function phoneUrl(adm) {
    var u = new URL('mobil.html', location.href); u.search = ''; u.hash = '';
    u.searchParams.set('d', net.host); u.searchParams.set('r', M.room);
    return u.href + (adm ? '#a=' + M.adm : '');
  }
  function qrSrc(text, cell) { var q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(cell, 2); }

  function connect() {
    streams.forEach(function (s) { s.close(); }); streams = []; ok = false; players = {}; lastPush = '';
    net = M.db ? RenNet(M.db) : null;
    if (net) {
      if (!M.room || M.room.length < 32) M.room = newRoom();
      if (!M.adm || M.adm.length < 32) M.adm = newAdm();
      save();
      var n0 = net, clk = function () { if (net === n0) n0.sync('rooms/' + M.room + '/clock/tv'); };
      clk(); setTimeout(clk, 20000); setInterval(clk, 120000);
      // the tv listens only to what the phones send, never to its own writes
      streams.push(net.listen('rooms/' + M.room + '/players', function (d) { players = d && typeof d === 'object' ? d : {}; takePlayers(); }, function (on) { ok = on; ui(); }));
      streams.push(net.listen('rooms/' + M.room + '/cmd', onCmd));
      streams.push(net.listen('rooms/' + M.room + '/pull', onPull));
    }
    ui();
  }

  // a new name from a phone goes into the wheel once; someone the tv takes out again stays out
  function takePlayers() {
    if (!M.reg) return;
    var changed = false;
    Object.keys(players).forEach(function (k) {
      var p = players[k];
      if (!/^[a-z0-9]{6,20}$/i.test(k) || !p || typeof p.name !== 'string') return;
      var name = cleanName(p.name);
      if (!name || M.seen[k] === name) return;
      var r = VH.join(name);
      if (r === false) return;            // the wheel is spinning: the ticker tries again
      M.seen[k] = name; changed = true;
      if (r === true) VH.toast(name + ' är med från mobilen');
    });
    if (changed) save();
  }

  async function hmac(key, msg) {
    var k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)))).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  async function onCmd(c) {
    if (!c || typeof c !== 'object' || !net || !M.adm || typeof c.c !== 'string' || !c.n || cmdSeen[c.n]) return;
    cmdSeen[c.n] = 1;
    // old commands still in the database, from before the page was opened, are not run again
    if (Math.abs(net.now() - (+c.at || 0)) > 60000 || +c.at < TV_LOAD + (net.now() - Date.now()) - 2000) return;
    var good = false;
    try { good = (await hmac(M.adm, c.c + '|' + c.n + '|' + c.at)) === c.h; } catch (e) {}
    if (!good) { ack = { n: String(c.n).slice(0, 20), r: 'key' }; push(true); return; }
    var r = 'ok', m;
    if (c.c === 'spin') r = VH.spin(null);
    else if ((m = c.c.match(/^spin:(\d{1,3})$/))) r = VH.spin(Math.min(100, +m[1]) / 100);
    else if (c.c === 'rnd:1' || c.c === 'rnd:0') VH.setRnd(c.c === 'rnd:1');
    else if (c.c === 'reg:1' || c.c === 'reg:0') setReg(c.c === 'reg:1');
    else if (c.c === 'qr') bigQr($('qr-big').hidden);
    else r = 'unknown';
    ack = { n: String(c.n).slice(0, 20), r: r };
    push(true);
  }

  // Gubbe mode: the player whose turn it is holds the button on their phone and lets go at the power they want.
  // Only a phone that joined (its id is in M.seen) and whose name is next may pull; the admin phone can always spin.
  function onPull(d) {
    if (!d || typeof d !== 'object' || !net || !d.n || cmdSeen[d.n]) return;
    cmdSeen[d.n] = 1;
    if (Math.abs(net.now() - (+d.at || 0)) > 60000 || +d.at < TV_LOAD + (net.now() - Date.now()) - 2000) return;
    var who = typeof d.id === 'string' && M.seen[d.id], info = VH.info(), r;
    if (!who) r = 'who';
    else if (info.game !== 'wheel' || info.mode !== 'puller') r = 'mode';
    else if (info.turn && info.turn.toLowerCase() !== who.toLowerCase()) r = 'turn';
    else r = VH.spin(Math.min(100, Math.max(1, Math.round(+d.p) || 0)) / 100);
    if (r === 'ok') VH.toast(who + ' drar i hjulet med ' + Math.round(+d.p) + ' % kraft');
    pack = { n: String(d.n).slice(0, 20), r: r };
    push(true);
  }

  // the state the phones show, sent only when it changes
  function push(force) {
    if (!net || !M.room) return;
    var st = VH.info();
    st.reg = !!M.reg; st.ack = ack; st.pack = pack;
    var j = JSON.stringify(st);
    if (j === lastPush) return;
    if (!force && Date.now() - pushAt < 400) return;
    lastPush = j; pushAt = Date.now();
    net.put('rooms/' + M.room + '/hjul', st).catch(function () { lastPush = ''; });
  }

  function setReg(v) { M.reg = !!v; save(); ui(); if (v) takePlayers(); push(true); }
  function bigQr(show) {
    $('qr-big').hidden = !(show && net);
    if (show && net) { $('qr-big-img').src = qrSrc(phoneUrl(false), 10); }
  }
  function joinedCount() { return Object.keys(M.seen).length; }

  function ui() {
    $('mob-db').value = $('mob-db') === document.activeElement ? $('mob-db').value : (M.db || '');
    $('mob-note').textContent = !M.db ? 'Klistra in adressen till er Firebase-databas, samma som i Renracet. Utan databas lägger du till deltagarna för hand.'
      : !net ? 'Adressen ser inte ut som en Firebase-databas. Den slutar på firebasedatabase.app eller firebaseio.com.'
      : !ok ? 'Ansluter… Kontrollera adressen och databasens regler om det dröjer.'
      : 'Uppkopplad. Rum ' + M.room.slice(0, 4) + '.';
    $('mob-note').classList.toggle('mob-ok', !!(net && ok));
    $('mob-reg').checked = !!M.reg; $('mob-reg').disabled = !net;
    var show = !!(net && M.reg);
    $('sec-join').hidden = !show;
    $('mob-manual').hidden = !net;
    if (show) {
      var url = phoneUrl(false);
      if ($('join-qr').dataset.u !== url) { $('join-qr').src = qrSrc(url, 5); $('join-qr').dataset.u = url; }
      var n = joinedCount();
      $('join-count').textContent = (ok ? '' : 'Ansluter… · ') + (n ? n + (n === 1 ? ' har gått med från mobilen' : ' har gått med från mobilen') : 'Ingen har skannat än');
      $('qr-big-n').textContent = $('join-count').textContent;
    } else bigQr(false);
    $('adm-show').disabled = $('adm-new').disabled = $('room-new').disabled = !net;
    if (!net) { $('adm-qr').hidden = true; $('adm-note').textContent = ''; }
  }

  $('mob-go').addEventListener('click', function () { M.db = $('mob-db').value.trim(); save(); connect(); });
  $('mob-db').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('mob-go').click(); } });
  $('mob-reg').addEventListener('change', function () { setReg($('mob-reg').checked); });
  $('join-close').addEventListener('click', function () { setReg(false); });
  $('join-big').addEventListener('click', function () { bigQr(true); });
  $('qr-big-close').addEventListener('click', function () { bigQr(false); });
  $('qr-big').addEventListener('click', function (e) { if (e.target === $('qr-big')) bigQr(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('qr-big').hidden) bigQr(false); });
  $('adm-show').addEventListener('click', function () {
    if (!net) return;
    if (!$('adm-qr').hidden) { $('adm-qr').hidden = true; $('adm-note').textContent = ''; return; }
    $('adm-qr').src = qrSrc(phoneUrl(true), 4); $('adm-qr').hidden = false;
    $('adm-note').textContent = 'Skanna med admin-mobilen. Visa den inte på storbilden. Byt admin-kod om fel person har fått den, då slutar den gamla att fungera.';
  });
  var armNew = { adm: 0, room: 0 };
  function twice(btn, which, text, fn) {
    if (Date.now() - armNew[which] > 4000) { armNew[which] = Date.now(); btn.dataset.t = btn.dataset.t || btn.textContent; btn.textContent = text; setTimeout(function () { btn.textContent = btn.dataset.t; }, 4000); return; }
    armNew[which] = 0; btn.textContent = btn.dataset.t; fn();
  }
  $('adm-new').addEventListener('click', function () { twice($('adm-new'), 'adm', 'Klicka igen för att byta', function () { M.adm = newAdm(); save(); $('adm-qr').hidden = true; $('adm-show').click(); }); });
  $('room-new').addEventListener('click', function () { twice($('room-new'), 'room', 'Klicka igen: alla QR-koder byts', function () { M.room = newRoom(); M.seen = {}; save(); connect(); }); });

  connect();
  // names that came in while the wheel was spinning, and the state for the phones
  setInterval(function () { if (net) { takePlayers(); push(false); } ui(); }, 700);
})();

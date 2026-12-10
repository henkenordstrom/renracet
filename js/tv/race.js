// Banan på canvas: storlek, ritning av renar, nedräkning och själva loppet (run, step, finish).
// ---------- race canvas ----------
const cv = $('cv'), fig = $('fig'), ctx = cv.getContext('2d');
let W = 0, H = 0, race = null, flakes = [];
const lowfx = () => !!S.lowfx, TS = () => S.tscale || 1;
function lanesNow() { if (race) return race.runners.length; const k = current(), lastK = stages().filter(x => S.res[x]).pop(); return Math.max(2, (k ? field(k) : lastK ? S.res[lastK] : []).length || 4); }
function size() {
  document.body.classList.toggle('racing', !!race);
  const n = lanesNow(), w = fig.clientWidth;
  const tv = document.body.classList.contains('tv');
  const lh = w < 520 ? 38 : 50, qrOn = net && !(tv && race), h = tv ? Math.max(360, innerHeight - fig.getBoundingClientRect().top - (qrOn ? (document.body.classList.contains('reg') ? Math.min(innerHeight * .32, 340) + 60 : 230) : 120)) : Math.max(400, Math.min(TOP(n) + n * lh + 16, Math.max(400, innerHeight - 170)));
  // casting from a phone: a small landscape screen, so the track takes what is left under the bar
  const small = tv && innerHeight <= 560, hh = small ? Math.max(150, innerHeight - fig.getBoundingClientRect().top - $('now').offsetHeight - 18) : h;
  fig.style.height = hh + 'px';
  const dpr = Math.min(2, devicePixelRatio || 1);
  W = w; H = hh; cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!flakes.length) flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: .8 + Math.random() * 1.8, v: .02 + Math.random() * .04 }));
  paint(0);
}
// the resize observer is started in controls.js, once every file has loaded

const TOP = n => n > 10 ? 60 : 92;
function geo(n) {
  const tv = document.body.classList.contains('tv'), top = TOP(n), lh = Math.min(tv ? 220 : 70, (H - top - 16) / n), s = lh / 52;
  return { top, lh, x0: 14 + 26 * s, x1: W - (W < 520 ? 30 : tv ? 64 + 40 * TS() : 60), lab: 12 };
}
function bg(n, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 100);
  g.addColorStop(0, '#071027'); g.addColorStop(1, '#173064');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // northern lights
  ctx.save(); ctx.globalAlpha = .35;
  for (let b = 0; b < 2; b++) {
    ctx.beginPath(); ctx.moveTo(0, 40 + b * 10);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 34 + b * 12 + Math.sin(x / 90 + t * .4 + b) * 12);
    ctx.lineTo(W, 0); ctx.lineTo(0, 0); ctx.closePath();
    const a = ctx.createLinearGradient(0, 0, 0, 60); a.addColorStop(0, 'rgba(60,220,160,0)'); a.addColorStop(1, b ? 'rgba(120,120,255,.8)' : 'rgba(60,230,160,.9)');
    ctx.fillStyle = a; ctx.fill();
  }
  ctx.restore();
  // stars
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 30; i++) ctx.fillRect((i * 137.5) % W, (i * 53) % 60 + 4, 1.4, 1.4);
  // snowy hills and firs
  const T = TOP(n);
  ctx.fillStyle = '#c9d7ea'; ctx.beginPath(); ctx.moveTo(0, T); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, T - 20 - Math.sin(x / 90 + 1) * 6); ctx.lineTo(W, T); ctx.fill();
  ctx.save(); ctx.globalAlpha = .55; for (let x = 30; x < W; x += 34) tree(x, T - 14, 8 + ((x * 3) % 6)); ctx.restore();
  ctx.fillStyle = '#dfe9f5'; ctx.beginPath(); ctx.moveTo(0, T);
  for (let x = 0; x <= W; x += 30) ctx.lineTo(x, T - 12 - Math.sin(x / 140) * 8);
  ctx.lineTo(W, T); ctx.fill();
  for (let x = 12; x < W; x += 46) tree(x, T - 6, (T > 70 ? 14 : 10) + ((x * 7) % 9));
  const { top, lh, x0, x1, lab } = geo(n);
  for (let i = 0; i < n; i++) {
    const y = top + i * lh;
    ctx.fillStyle = i % 2 ? '#e8eff8' : '#f6f9fd'; ctx.fillRect(0, y, W, lh);
    if (!lowfx() && lh > 14) { ctx.fillStyle = 'rgba(160,185,215,.18)'; ctx.fillRect(0, y + lh - 4, W, 4); }
    ctx.strokeStyle = '#c3d1e3'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(x0, y + lh); ctx.lineTo(W, y + lh); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.fillStyle = '#dfe9f5'; ctx.fillRect(0, top + n * lh, W, H - top - n * lh);
  // start and finish
  ctx.fillStyle = 'rgba(198,47,58,.7)'; ctx.fillRect(x0 - 2, top, 3, n * lh);
  const sq = 7;
  for (let y = top, r = 0; y < top + n * lh; y += sq, r++) for (let c = 0; c < 2; c++) { ctx.fillStyle = (r + c) % 2 ? '#14213d' : '#fff'; ctx.fillRect(x1 + c * sq, y, sq, Math.min(sq, top + n * lh - y)); }
  ctx.fillStyle = '#c62f3a'; ctx.font = '800 12px Nunito,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MÅL', x1 + sq, top - 16);
}
function tree(x, y, h) {
  ctx.fillStyle = '#1f5e45';
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x, y - h - k * h * .1 + k * h * .35); ctx.lineTo(x - h * .45, y - k * h * .1 + k * 0); ctx.lineTo(x + h * .45, y - k * h * .1); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - h * .18, y - h * .6); ctx.lineTo(x + h * .18, y - h * .6); ctx.fill();
}
function deer(x, y, s, ph, col, num, lead) {
  const sw = a => Math.sin(ph + a) * .55;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(20,33,61,.18)'; ctx.beginPath(); ctx.ellipse(0, 1, 20, 3.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#5c3a1f'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  [[-12, 0], [-9, 2], [10, 1], [13, 3]].forEach(([hx, o], i) => {
    const a = sw(o) * (i % 2 ? 1 : -1);
    ctx.beginPath(); ctx.moveTo(hx, -18); ctx.lineTo(hx + Math.sin(a) * 9, -9); ctx.lineTo(hx + Math.sin(a * 1.4) * 12, 0); ctx.stroke();
  });
  ctx.fillStyle = '#8a5a35'; ctx.beginPath(); ctx.ellipse(0, -21, 17, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2e6d4'; ctx.beginPath(); ctx.ellipse(-17, -24, 3.2, 2.4, -.4, 0, 7); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(-7, -29, 12, 13);
  ctx.fillStyle = '#fff'; ctx.font = '800 9px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(num, -1, -19.5);
  ctx.strokeStyle = '#8a5a35'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(12, -24); ctx.lineTo(19, -34); ctx.stroke();
  ctx.fillStyle = '#8a5a35'; ctx.beginPath(); ctx.ellipse(23, -36, 7, 4.6, .25, 0, 7); ctx.fill();
  ctx.strokeStyle = '#d9c3a0'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(20, -39); ctx.lineTo(16, -50); ctx.moveTo(18, -45); ctx.lineTo(12, -48); ctx.moveTo(17, -48); ctx.lineTo(20, -54);
  ctx.moveTo(23, -40); ctx.lineTo(23, -51); ctx.moveTo(23, -46); ctx.lineTo(28, -50); ctx.stroke();
  ctx.fillStyle = '#14213d'; ctx.beginPath(); ctx.arc(23, -37.5, 1.1, 0, 7); ctx.fill();
  if (lead) { ctx.fillStyle = 'rgba(255,60,60,.45)'; ctx.beginPath(); ctx.arc(30, -34.5, 5, 0, 7); ctx.fill(); }
  ctx.fillStyle = lead ? '#ff2b2b' : '#3a2412'; ctx.beginPath(); ctx.arc(30, -34.5, 2.3, 0, 7); ctx.fill();
  ctx.restore();
}
function paint(t) {
  if (!W) return;
  ctx.save();
  const k = current(), lastK = stages().filter(x => S.res[x]).pop(), ids = race ? race.runners.map(r => r.id) : regPhase() ? [] : k ? field(k) : lastK ? S.res[lastK] : [];
  const n = Math.max(2, ids.length || 4);
  bg(n, t);
  const { top, lh, x0, x1, lab } = geo(n), s = lh / 52;
  const lead = race && race.status === 'running' && !race.order.length ? race.runners.reduce((a, b) => b.pos > a.pos ? b : a) : null;
  ids.forEach((id, i) => {
    const y = top + i * lh, r = race ? race.runners[i] : null, pos = r ? Math.min(r.pos, 1.01) : 0;
    const col = COLORS[i % COLORS.length], dx = x0 + pos * (x1 - x0) - 4 * s, dy = y + lh - Math.max(2, 5 * s);
    ctx.fillStyle = col; ctx.fillRect(3, y + 3, 4, lh - 6);
    if (connected(id)) { ctx.fillStyle = '#1f9d5c'; ctx.beginPath(); ctx.arc(10 + Math.max(3, lh * .08), y + lh / 2, Math.max(3, lh * .08), 0, 7); ctx.fill(); }
    if (r && !lowfx() && pos > .01) { ctx.save(); ctx.strokeStyle = 'rgba(110,135,170,.32)'; ctx.lineWidth = Math.max(1.2, 1.8 * s); ctx.setLineDash([2 * s, 11 * s]); ctx.beginPath(); ctx.moveTo(x0, dy - 1); ctx.lineTo(dx - 16 * s, dy - 1); ctx.moveTo(x0 + 6 * s, dy + 2 * s); ctx.lineTo(dx - 16 * s, dy + 2 * s); ctx.stroke(); ctx.restore(); }
    deer(dx, dy, s, r ? r.ph : 0, col, '', (lead && r === lead) || (r && r.place === 1));
    if (r && lead && r === lead) leadMark(dx, dy, s, lh);
    // the name rides on the reindeer
    const fs = Math.round(Math.max(10, Math.min(19 * TS(), lh * .24 * TS()))), ph = Math.round(fs * 1.4);
    ctx.font = `800 ${fs}px Nunito,sans-serif`;
    let label = nm(id); while (label.length > 3 && ctx.measureText(label).width > Math.max(90, (x1 - x0) * .3)) label = label.slice(0, -2) + '…';
    const tw = ctx.measureText(label).width + ph * .8, cx = Math.max(tw / 2 + 14, dx - 22 * s - tw / 2 - 2), cy = Math.max(y + ph / 2 + 1, dy - 18 * s);
    ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - ph / 2, tw, ph, ph / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, cx, cy + 1); ctx.textBaseline = 'alphabetic';
    // placement last so it sits on top of a reindeer that ran past the line
    if (r && r.place) { ctx.font = `800 ${Math.round(Math.max(11, Math.min(28 * TS(), lh * .4 * TS())))}px Nunito,sans-serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(r.place + ':a', W - 6, y + lh / 2); ctx.fillStyle = r.place === 1 ? '#c62f3a' : '#14213d'; ctx.fillText(r.place + ':a', W - 6, y + lh / 2); ctx.textBaseline = 'alphabetic'; }
  });
  if (!ids.length) { if (regPhase()) drawReg(top); else { ctx.fillStyle = '#14213d'; ctx.textAlign = 'center'; ctx.font = '700 16px Nunito,sans-serif'; ctx.fillText('Lägg till deltagare under Inställningar', W / 2, top + 50); } }
  ctx.restore();
  if (!lowfx()) { ctx.fillStyle = 'rgba(255,255,255,.85)'; flakes.forEach(f => { ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.r, 0, 7); ctx.fill(); }); }
  if (race && race.reveal) reveal();
}
// a gold star over the leader and how many steps ahead of the second they are
function leadMark(dx, dy, s, lh) {
  const x = dx + 6 * s, y = dy - 60 * s, R = Math.max(6, 8 * s);
  ctx.save(); if (!lowfx()) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 14; }
  ctx.fillStyle = '#ffd166'; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .45 : R, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(x + Math.cos(a) * r, Math.max(R + 2, y) + Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.restore();
  const rs = race.runners.filter(r => !r.place).sort((a, b) => b.pos - a.pos);
  if (rs.length > 1) {
    const g = Math.round((rs[0].pos - rs[1].pos) * need());
    if (g >= 1) { const f = Math.round(Math.max(11, Math.min(18 * TS(), lh * .26 * TS()))); ctx.font = `800 ${f}px Nunito,sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = '#14213d'; const tx = `+${g} steg`, ty = Math.max(R + 2, y); ctx.strokeText(tx, x + R + 4, ty); ctx.fillStyle = '#ffd166'; ctx.fillText(tx, x + R + 4, ty); ctx.textBaseline = 'alphabetic'; }
  }
}
// the secret steering is revealed at the start and shown for a few seconds
function reveal() {
  const el = performance.now() - race.reveal; if (el > 6000 || race.tFirst) return;
  banner(`🎲 Styrning: ${CTRLS[race.pick]}!`, el > 5500 ? 1 - (el - 5500) / 500 : Math.min(1, el / 250));
}
function banner(tx, a) {
  const f = Math.round(Math.min(44, H * .07) * TS());
  ctx.save(); ctx.globalAlpha = a; ctx.font = `800 ${f}px Nunito,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(tx).width + f * 1.4;
  ctx.fillStyle = 'rgba(11,22,48,.85)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 14, w, f * 1.7, f * .85); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillText(tx, W / 2, 14 + f * .87); ctx.restore();
}
let idle = 0;
// the sign-up list, drawn on the track so that it shows in big-screen mode too
function drawReg(top) {
  const ap = activePlayers().concat((S.extra || []).map(name => ({ key: '', name }))), area = H - top - 16;
  ctx.textAlign = 'center'; ctx.fillStyle = '#14213d'; ctx.font = `800 ${Math.round(Math.min(32, Math.max(18, H / 20)))}px Nunito,sans-serif`;
  ctx.fillText(ap.length ? `${ap.length} anmälda` : 'Skanna QR-koden och skriv ditt namn för att vara med', W / 2, top + 36);
  if (!ap.length) return;
  const fs = Math.round(Math.min(24 * TS(), Math.max(13, H / 28 * TS()))), rh = fs * 1.55, rows = Math.max(1, Math.floor((area - 56) / rh)), cols = Math.ceil(ap.length / rows), cw = Math.min(300, (W - 40) / cols), x0 = (W - cw * cols) / 2;
  ctx.font = `700 ${fs}px Nunito,sans-serif`; ctx.textAlign = 'left';
  ap.forEach((p, i) => {
    const x = x0 + Math.floor(i / rows) * cw + 22, y = top + 58 + (i % rows) * rh + fs;
    ctx.fillStyle = p.key && pConnected(p.key) ? '#2aa05f' : '#c0c8d4'; ctx.beginPath(); ctx.arc(x - 12, y - fs * .35, fs * .3, 0, 7); ctx.fill();
    ctx.fillStyle = '#14213d'; ctx.fillText(p.name, x, y, cw - 34);
  });
}
// warming up: every phone practises 12 steps of the steering of the next race; nothing counts
let warm = null;
function toggleWarm() {
  if (race || !net) return;
  if (!warm && /auto|rand/.test(CTRL(current() || (one() ? 'h0' : 'q')))) return;
  warm = warm ? null : { ctrl: CTRL(current() || (one() ? 'h0' : 'q')), id: Date.now() % 1e6 };
  render();
}
// stops a race without a result: everyone goes back to the start of the same race
function stopRace() {
  if (!race) return;
  race = null; taps = {}; if (net) net.del(`rooms/${S.room}/taps`).catch(() => {});
  cancelAnimationFrame(idle); idle = requestAnimationFrame(idleLoop); mobUi(); render();
}
// removes the latest result so that race can be run again
function redo() { if (race) return; const done = stages().filter(s => S.res[s]); if (!done.length) return; delete S.res[done[done.length - 1]]; save(); hideRes(); render(); }
function idleLoop(ts) { if (race) return; flakes.forEach(f => { f.y += f.v / 6; f.x += Math.sin(ts / 2000 + f.r) * .0004; if (f.y > 1) { f.y = 0; f.x = Math.random(); } }); paint(ts / 1000); idle = requestAnimationFrame(idleLoop); }

// Lotta: a slot machine on the tv rolls through the steerings Hemlig may land on and stops on one, which is kept for the race
let lottaT = 0;
function lotta() {
  const k = current(); if (!k || race || ctrlRaw(k) !== 'rand' || drawnFor(k) || lottaT) return;
  const rp = randPool(), pick = randDraw(), names = rp.map(c => CTRLS[c]);
  hideRes(); warm = null;
  $('res').innerHTML = `<p class="ey">🎲 Lottning – ${esc(stageName(k))}</p><p class="big slot" id="slot"></p><p id="slot-s" class="slot-s">&nbsp;</p>`;
  $('res').classList.add('lotto'); $('ov').hidden = false;
  // fast at first, then slower and slower, and it ends on the pick
  const steps = 22 + Math.floor(Math.random() * 6); let i = Math.floor(Math.random() * names.length), n = 0;
  const tick = () => {
    n++; i = (i + 1) % names.length; const last = n >= steps;
    $('slot').textContent = last ? CTRLS[pick] : names[i];
    if (!last) { lottaT = setTimeout(tick, 60 + Math.pow(n / steps, 3) * 420); return; }
    lottaT = 0; S.drawn = S.drawn || {}; S.drawn[k] = pick; save();
    $('slot').classList.add('done'); $('slot-s').textContent = `Styrningen i ${stageName(k).toLowerCase()} är ${CTRLS[pick].toLowerCase()}. Kör uppvärmning eller starta loppet.`;
    if (S.sound !== false) { try { finBell(1); } catch (e) {} }
    render(); pushState();
    setTimeout(() => { if ($('res').classList.contains('lotto')) hideRes(); }, 3500);
  };
  tick();
}
function run() {
  const k = current(); if (!k || race) return; audio(); warm = null;
  const ids = field(k); if (ids.length < 1) return;
  cancelAnimationFrame(idle);
  // Slump: every reindeer runs by itself, the phones only watch
  // Slumpa: the steering is drawn now, the phones learn it with the countdown
  const rp = randPool(), pre = ctrlRaw(k) === 'rand' ? drawnFor(k) : '', pick = ctrlRaw(k) === 'rand' ? pre || randDraw() : '';
  const auto = (pick || CTRL(k)) === 'auto', steer = id => !auto && !!(net && S.keys && S.keys[id]), anyMob = ids.some(steer);
  race = { k, need: TMIN() + Math.floor(Math.random() * (TMAX() - TMIN() + 1)), order: [], t0: 0, last: 0, status: anyMob || auto || pick ? 'countdown' : 'running', run: Date.now(), cd0: 0, runners: [] };
  if (pick) { race.pick = pick; if (!pre) race.reveal = performance.now(); }
  S.lastCtrl = pick || CTRL(k); save();
  race.runners = ids.map(id => ({ id, mob: steer(id), pos: 0, ph: Math.random() * 6, base: (.93 + Math.random() * .14) / dur(), f: (.6 + Math.random() * .9) * 11 / dur(), o: Math.random() * 6, kick: .62 + Math.random() * .25, kv: Math.random() * .35 / dur(), place: 0 }));
  if (net) { taps = {}; net.del(`rooms/${S.room}/taps`).catch(() => {}); }
  if (anyMob && CTRL(k) === 'beat' && net) { race.beatAt = Math.round(net.now() + 3000); beatN = -7; }
  $('go').disabled = true; $('undo').disabled = true; $('ctrl-now').hidden = true; $('stop').hidden = false; $('redo').hidden = true; $('final-btn').hidden = true; hideRes(); mobUi(); size(); pushState();
  requestAnimationFrame(step);
}
// frames per second during races, shown under Ljud och bild
let fpsN = 0, fpsT = 0;
function fpsTick(ts) { if (!fpsT) fpsT = ts; fpsN++; if (ts - fpsT > 2000) { const f = Math.round(fpsN * 1000 / (ts - fpsT)); fpsN = 0; fpsT = ts; window.renFps = f; const e = $('fps-note'); if (e) e.textContent = `Senaste loppet gick i ${f} bilder per sekund${f < 40 ? '. Prova Färre effekter.' : '.'}`; } }
function step(ts) {
  if (!race) return; // stopped
  fpsTick(ts);
  if (race.status === 'countdown') {
    if (!race.cd0) race.cd0 = ts;
    const left = race.beatAt ? (race.beatAt - net.now()) / 1000 : 3 - (ts - race.cd0) / 1000;
    flakes.forEach(f => { f.y += f.v / 60; if (f.y > 1) { f.y = 0; f.x = Math.random(); } });
    paint(0); beatPulse(); bigText(left > 0 ? String(Math.ceil(left)) : 'KÖR!');
    if (left <= 0) { race.status = 'running'; pushState(); }
    requestAnimationFrame(step); return;
  }
  if (!race.t0) race.t0 = race.last = ts;
  const dt = Math.min(.05, (ts - race.last) / 1000), t = (ts - race.t0) / 1000; race.last = ts;
  race.runners.forEach(r => {
    if (r.place) { r.pos += dt * .3 / dur(); r.ph += dt * 6; return; }
    if (r.mob) {
      const tk = race.k + '-' + race.run, tp = taps[tk] && taps[tk][r.id] || 0, target = (+tp || 0) >= need() ? 1.01 : (+tp || 0) / need();
      const d = Math.max(0, (target - r.pos) * Math.min(1, dt * 6));
      r.pos += d; r.ph += d * dur() * 12 + (d > 0 ? dt * 2 : 0);
      if (r.pos >= 1) { race.order.push(r.id); r.place = race.order.length; r.time = t; }
      return;
    }
    const v = r.base * (1 + .28 * Math.sin(t * r.f + r.o) + .1 * Math.sin(t * 3.1 + r.o * 2)) + (r.pos > r.kick ? r.kv : 0);
    r.pos += v * dt; r.ph += v * dur() * dt * 12;
    if (r.pos >= 1) { race.order.push(r.id); r.place = race.order.length; r.time = t; }
  });
  race.rung = race.rung || 0; while (race.rung < race.order.length) finBell(++race.rung);
  flakes.forEach(f => { f.y += f.v * dt; if (f.y > 1) { f.y = 0; f.x = Math.random(); } });
  if (race.order.length && !race.tFirst) race.tFirst = t;
  if (race.order.length < race.runners.length && ((race.tFirst && t - race.tFirst > Math.max(8, dur() * 1.5)) || t > Math.max(90, dur() * 8))) {
    race.runners.filter(r => !r.place).sort((a, b) => b.pos - a.pos).forEach(r => { race.order.push(r.id); r.place = race.order.length; });
    race.rung = race.order.length;
  }
  if (ts - (race.liveAt || 0) > 500) { race.liveAt = ts; pushPlaces(); }
  paint(t); beatPulse(); if (t < .8 && (race.runners.some(r => r.mob) || CTRL(race.k) === 'auto')) bigText('KÖR!', 1 - t / .8);
  if (race.order.length < race.runners.length) requestAnimationFrame(step);
  else { const r = race; setTimeout(() => { if (race === r) finish(); }, 700); }
}
function finish() {
  const { k, order } = race;
  S.res[k] = order; S.times = S.times || {}; S.times[k] = {}; race.runners.forEach(r => { if (r.time) S.times[k][r.id] = Math.round(r.time * 10) / 10; }); save();
  race = null; shownRes = { k, order }; mobUi();
  showRes(k, order); render(); idle = requestAnimationFrame(idleLoop); celebrate(k);
}

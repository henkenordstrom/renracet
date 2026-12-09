// Styrsättet Flick (skeeball): dra fingret uppåt från bollen och släpp. Bollen rullar uppför banan och stannar
// i en ring eller faller ner i ett hål. Svårare mål ger fler steg. Tre bollar per runda. Ingen slump och ingen
// rörelsesensor: samma svep ger samma resultat på alla mobiler, eftersom allt räknas i banans bredd.
const flickMode = () => state && state.ctrl === 'flick';
// the lane is 1 wide and FH long; y grows downwards, the ball starts at the bottom
const FH = 1.6, FBALL = [.5, 1.42], FR = .045, FDEC = 2.4, FMAX = 4.2, FBALLS = 3;
const FTGT = [.5, .36], FRINGS = [[.075, 6, 'Mitt i!'], [.16, 4, 'Snyggt!'], [.26, 2, 'Bra!']];
// corner pockets: x, y, radius. 8 steps: the ball must arrive almost stopped (FHOLEV), so both aim and strength must be right
const FHOLES = [[.13, .12, .04], [.87, .12, .04]], FHOLEV = 1;
let fKey = '', fBall = null, fBallNo = 0, fRound = 1, fRoundPts = 0, fPath = [], fAF = 0, fLast = 0, fMsg = '';
function fGeo() {
  const c = $('fcv'); if (!c) return null; const r = c.getBoundingClientRect();
  const s = Math.min(r.width, r.height / FH); return { c, r, s, ox: (r.width - s) / 2, oy: (r.height - s * FH) / 2 };
}
function fPaint() {
  const g = fGeo(); if (!g) return; const { c, r, s, ox, oy } = g, dpr = devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height);
  const X = v => ox + v * s, Y = v => oy + v * s;
  // the lane, the ramp and the target rings
  const lg = x.createLinearGradient(0, Y(0), 0, Y(FH)); lg.addColorStop(0, '#22356b'); lg.addColorStop(.55, '#1a2a57'); lg.addColorStop(1, '#13224a');
  x.fillStyle = lg; x.beginPath(); x.roundRect(X(0), Y(0), s, s * FH, s * .06); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(0), Y(.78)); x.lineTo(X(1), Y(.78)); x.stroke();
  const ringCol = ['#ffd166', '#2f8f63', '#c62f3a'];
  for (let i = FRINGS.length - 1; i >= 0; i--) { x.fillStyle = ringCol[i]; x.globalAlpha = .85; x.beginPath(); x.arc(X(FTGT[0]), Y(FTGT[1]), FRINGS[i][0] * s, 0, 7); x.fill(); }
  x.globalAlpha = 1; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${Math.round(s * .05)}px Nunito,sans-serif`;
  x.fillText(FRINGS[0][1], X(FTGT[0]), Y(FTGT[1])); x.fillText(FRINGS[1][1], X(FTGT[0]), Y(FTGT[1] - .118)); x.fillText(FRINGS[2][1], X(FTGT[0]), Y(FTGT[1] - .21));
  FHOLES.forEach(([hx, hy, hr]) => { x.fillStyle = '#0a1230'; x.beginPath(); x.arc(X(hx), Y(hy), hr * s, 0, 7); x.fill(); x.strokeStyle = '#ffd166'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#ffd166'; x.fillText('8', X(hx), Y(hy)); });
  // the finger's path while aiming
  if (fPath.length > 1) { x.strokeStyle = 'rgba(255,209,102,.5)'; x.lineWidth = s * .02; x.lineCap = 'round'; x.beginPath(); fPath.forEach((p, i) => i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.stroke(); }
  // the ball
  const b = fBall || { x: FBALL[0], y: FBALL[1] };
  if (!b.in) { x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 8; x.beginPath(); x.arc(X(b.x), Y(b.y), FR * s, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#c62f3a'; x.beginPath(); x.arc(X(b.x), Y(b.y), FR * s * .35, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,255,.8)'; x.font = `700 ${Math.round(s * .042)}px Nunito,sans-serif`;
  x.fillText(fMsg || (state && state.status === 'running' ? 'Dra uppåt från bollen och släpp' : 'Vänta på start'), X(.5), Y(1.56));
  $('fname').textContent = `Runda ${fRound} · Boll ${Math.min(fBallNo + 1, FBALLS)} av ${FBALLS}${fRoundPts ? ` · ${fRoundPts} steg` : ''}`;
}
// one throw: v in lane widths per second (negative y is up the lane)
function fThrow(vx, vy) {
  if (fBall || !state || state.status !== 'running' || myDone()) return;
  const sp = Math.hypot(vx, vy); if (sp < .4 || vy > -.2) { fMsg = 'Svep uppåt lite snabbare'; fPaint(); return; }
  const k = Math.min(1, FMAX / sp); fBall = { x: FBALL[0], y: FBALL[1], vx: vx * k, vy: vy * k }; fMsg = ''; fLast = 0;
  cancelAnimationFrame(fAF); fAF = requestAnimationFrame(fStep);
}
function fStep(ts) {
  const b = fBall; if (!b) return; const dt = fLast ? Math.min(.033, (ts - fLast) / 1000) : .016; fLast = ts;
  for (let i = 0; i < 4; i++) {
    const h = dt / 4, sp = Math.hypot(b.vx, b.vy); if (sp < .02) { b.vx = b.vy = 0; break; }
    const ns = Math.max(0, sp - FDEC * h); b.vx *= ns / sp; b.vy *= ns / sp; b.x += b.vx * h; b.y += b.vy * h;
    if (b.x < FR) { b.x = FR; b.vx = Math.abs(b.vx) * .6; } if (b.x > 1 - FR) { b.x = 1 - FR; b.vx = -Math.abs(b.vx) * .6; }
    if (b.y < FR) { b.y = FR; b.vy = Math.abs(b.vy) * .3; }
    const hole = FHOLES.find(([hx, hy, hr]) => Math.hypot(b.x - hx, b.y - hy) < hr && Math.hypot(b.vx, b.vy) < FHOLEV);
    if (hole) { b.in = 1; b.x = hole[0]; b.y = hole[1]; fScore(8, 'I hålet! 8 steg'); return; }
  }
  fPaint();
  if (b.vx || b.vy) { fAF = requestAnimationFrame(fStep); return; }
  const d = Math.hypot(b.x - FTGT[0], b.y - FTGT[1]), ring = FRINGS.find(([rr]) => d < rr);
  if (ring) fScore(ring[1], `${ring[2]} ${ring[1]} steg`); else fScore(0, b.y > .78 ? 'För svagt, bollen rullade tillbaka' : 'Miss');
}
function fScore(pts, txt) {
  count += pts; fRoundPts += pts; fBallNo++;
  const fb = $('fb'); if (fb) { fb.textContent = txt; fb.className = 'fb ' + (pts ? 'good' : 'bad'); }
  if (pts && navigator.vibrate) try { navigator.vibrate(pts >= 6 ? 40 : 20); } catch (x) {}
  fPaint(); prog();
  setTimeout(() => {
    fBall = null; if (fBallNo >= FBALLS) { fMsg = `Runda ${fRound} klar: ${fRoundPts} steg`; fBallNo = 0; fRound++; fRoundPts = 0; }
    fPaint();
  }, pts ? 450 : 650);
}
function flickSetup(running) {
  if (fKey !== runKey) { fKey = runKey; fBall = null; fBallNo = 0; fRound = 1; fRoundPts = 0; fMsg = ''; cancelAnimationFrame(fAF); }
  const c = $('fcv'); if (!c) return; if (c.dataset.on) { fPaint(); return; }
  c.dataset.on = 1; fPaint();
  const pt = e => { const g = fGeo(); return [(e.clientX - g.r.left - g.ox) / g.s, (e.clientY - g.r.top - g.oy) / g.s, performance.now()]; };
  let down = false;
  c.addEventListener('pointerdown', e => {
    e.preventDefault(); if (fBall || !state || state.status !== 'running' || myDone()) return;
    const p = pt(e); if (p[1] < .9) { fMsg = 'Börja svepet nere vid bollen'; fPaint(); return; }
    down = true; c.setPointerCapture(e.pointerId); fPath = [p];
  });
  c.addEventListener('pointermove', e => { if (!down) return; e.preventDefault(); fPath.push(pt(e)); if (fPath.length > 40) fPath.shift(); fPaint(); });
  const end = e => {
    if (!down) return; down = false; const p = pt(e), now = p[2];
    // the speed of the last tenth of a second of the swipe decides the throw
    const recent = fPath.filter(q => now - q[2] < 100), a = recent[0] || fPath[0]; fPath = [];
    const dt = Math.max(.016, (now - a[2]) / 1000); fThrow((p[0] - a[0]) / dt, (p[1] - a[1]) / dt);
    fPaint();
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  ['touchstart', 'touchmove'].forEach(t => c.addEventListener(t, e => e.preventDefault(), { passive: false }));
  addEventListener('resize', fPaint);
}
// for the automated tests: throw with a given speed, and the speed that lands in the middle
window.renTest = Object.assign(window.renTest || {}, { flick: (vx, vy) => fThrow(vx, vy), flickBusy: () => !!fBall, flickCenter: () => -Math.sqrt(2 * FDEC * (FBALL[1] - FTGT[1])),
  flickHole: () => { const [hx, hy] = FHOLES[0], dx = hx - FBALL[0], dy = hy - FBALL[1], d = Math.hypot(dx, dy), v = Math.sqrt(2 * FDEC * d + .36); return [dx / d * v, dy / d * v]; } });

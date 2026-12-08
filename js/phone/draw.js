// Styrsättet Rita mönster: ett julmönster visas, rita av det med fingret i ett drag. Tillräckligt likt ger steg, sedan kommer nästa.
const drawMode = () => state && state.ctrl === 'draw';
const circ = (cx, cy, r, a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const PATTERNS = [
  ['Stjärna', Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .17 : .42; return [.5 + Math.cos(a) * r, .53 + Math.sin(a) * r]; })],
  ['Snöboll', circ(.5, .5, .36)],
  ['Sicksack', [[.1, .3], [.3, .7], [.5, .3], [.7, .7], [.9, .3]]],
  ['Julgran', [[.5, .08], [.24, .4], [.38, .4], [.14, .7], [.44, .7], [.44, .9], [.56, .9], [.56, .7], [.86, .7], [.62, .4], [.76, .4], [.5, .08]]],
  ['Godisstång', [[.62, .92], [.62, .35]].concat(circ(.47, .35, .15, 0, -Math.PI, 20).slice(1))],
  ['Hjärta', [[.5, .85], [.15, .48]].concat(circ(.32, .36, .18, Math.PI * .85, Math.PI * 2, 16), circ(.68, .36, .18, Math.PI, Math.PI * 2.15, 16), [[.85, .48], [.5, .85]])],
  ['Bjällra', [[.2, .75], [.28, .6], [.3, .4]].concat(circ(.5, .4, .2, Math.PI, Math.PI * 2, 20), [[.72, .6], [.8, .75], [.2, .75]])],
  ['Blixt', [[.6, .08], [.3, .52], [.52, .52], [.38, .92], [.75, .4], [.52, .4], [.6, .08]]],
];
let dKey = '', dIdx = -1, dPath = [], dCool = 0;
function nextPattern() { let i; do { i = Math.floor(Math.random() * PATTERNS.length); } while (i === dIdx && PATTERNS.length > 1); dIdx = i; }
// spreads n points evenly along a path, so that drawings at any speed compare fairly
function resample(pts, n) {
  if (pts.length < 2) return pts.slice();
  const seg = [], L = [0]; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L.push(L[i - 1] + d); }
  const tot = L[L.length - 1] || 1, out = []; let j = 0;
  for (let k = 0; k < n; k++) { const t = tot * k / (n - 1); while (j < seg.length - 1 && L[j + 1] < t) j++; const f = seg[j] ? (t - L[j]) / seg[j] : 0; out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]); }
  return out;
}
// how much of the pattern was covered and how much of the drawing stayed on the pattern, 0–1
function likeness(user, pat) {
  const a = resample(pat, 60), b = resample(user, 60), tol = .1;
  const near = (p, set) => set.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < tol);
  const cover = a.filter(p => near(p, b)).length / a.length, stay = b.filter(p => near(p, a)).length / b.length;
  return Math.min(cover, stay);
}
function dGeo() { const c = $('dcv'); if (!c) return null; const r = c.getBoundingClientRect(), s = Math.min(r.width, r.height); return { c, r, s, ox: (r.width - s) / 2, oy: (r.height - s) / 2 }; }
function dPaint(user) {
  const g = dGeo(); if (!g) return; const { c, r, s, ox, oy } = g, dpr = devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height);
  const P = p => [ox + p[0] * s, oy + p[1] * s], pat = PATTERNS[dIdx][1];
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = 'rgba(124,240,168,.35)'; x.lineWidth = s * .09; x.beginPath(); pat.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke();
  const [sx, sy] = P(pat[0]); x.fillStyle = '#7cf0a8'; x.beginPath(); x.arc(sx, sy, s * .035, 0, 7); x.fill();
  if (user && user.length > 1) { x.strokeStyle = '#ffd166'; x.lineWidth = s * .025; x.beginPath(); user.forEach((p, i) => { const [a, b] = P(p); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }
  $('dname').textContent = 'Rita: ' + PATTERNS[dIdx][0];
}
function drawSetup(running) {
  if (dKey !== runKey || dIdx < 0) { dKey = runKey; nextPattern(); }
  const c = $('dcv'); if (!c || c.dataset.on) { dPaint(dPath); return; }
  c.dataset.on = 1; dPaint();
  const pt = e => { const g = dGeo(); return [(e.clientX - g.r.left - g.ox) / g.s, (e.clientY - g.r.top - g.oy) / g.s]; };
  let down = false;
  c.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); if (!state || state.status !== 'running' || myDone() || performance.now() < dCool) return; down = true; c.setPointerCapture(e.pointerId); dPath = [pt(e)]; dPaint(dPath); });
  c.addEventListener('pointermove', e => { if (!down) return; e.preventDefault(); dPath.push(pt(e)); dPaint(dPath); });
  const end = e => {
    if (!down) return; down = false;
    const fb = $('fb'), q = dPath.length > 4 ? likeness(dPath, PATTERNS[dIdx][1]) : 0;
    let pts = 0, txt, cls;
    if (q >= .9) { pts = 6; txt = 'Perfekt!'; cls = 'good'; } else if (q >= .72) { pts = 5; txt = 'Snyggt!'; cls = 'good'; } else { txt = `Försök igen (${Math.round(q * 100)} % likt)`; cls = 'bad'; dCool = performance.now() + 400; }
    if (pts) { count += pts; ding(true); nextPattern(); if (navigator.vibrate) try { navigator.vibrate(30); } catch (x) {} }
    dPath = []; if (fb) { fb.textContent = txt; fb.className = 'fb ' + cls; } dPaint(); prog();
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  ['touchstart', 'touchmove'].forEach(t => c.addEventListener(t, e => e.preventDefault(), { passive: false }));
}
// for the automated tests: the current pattern in screen coordinates
window.renTest = Object.assign(window.renTest || {}, { drawPath: () => { const g = dGeo(); return g && PATTERNS[dIdx][1].map(p => [g.r.left + g.ox + p[0] * g.s, g.r.top + g.oy + p[1] * g.s]); } });

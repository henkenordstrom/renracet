// Fanfar och konfetti när ett lopp är klart.
// ---------- fanfar och konfetti ----------
let actx = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } return actx; }
function brass(ac, out, f, t, d, v) {
  const g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.linearRampToValueAtTime(f * 7, t + .06); lp.frequency.exponentialRampToValueAtTime(f * 3, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v * .8, t + Math.max(.05, d - .08)); g.gain.linearRampToValueAtTime(0, t + d + .05);
  [-6, 6].forEach(c => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; o.connect(lp); o.start(t); o.stop(t + d + .1); });
  lp.connect(g); g.connect(out);
}
function bell(ac, out, f, t, v) {
  [1, 2.76, 5.4].forEach((m, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(v / (i + 1), t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.2 / (i + 1)); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.3); });
}
function jingle(ac, out, t, v) {
  const b = ac.createBuffer(1, Math.round(ac.sampleRate * .12), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = 7000; bp.Q.value = 1.5; g.gain.value = v;
  s.connect(bp); bp.connect(g); g.connect(out); s.start(t);
}
function fanfare(big) {
  if (S.sound === false) return; const ac = audio(); if (!ac) return;
  const out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); const t = ac.currentTime + .05;
  const N = { G4: 392, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, C6: 1046.5 };
  const seq = big ? [['G4', 0, .13], ['G4', .15, .13], ['G4', .3, .13], ['C5', .45, .45], ['E5', .95, .13], ['D5', 1.1, .13], ['E5', 1.25, .13], ['G5', 1.4, 1.1]]
                  : [['G4', 0, .13], ['C5', .15, .13], ['E5', .3, .13], ['G5', .45, .8]];
  seq.forEach(([n, o, d]) => brass(ac, out, N[n], t + o, d, .16));
  const [, end, ld] = seq[seq.length - 1];
  [N.C5, N.E5].forEach(f => brass(ac, out, f, t + end, ld, .1));
  [0, .1, .2, .3].forEach(o => bell(ac, out, N.C6 * (o === .3 ? 1.5 : 1), t + end + o, .08));
  for (let i = 0; i < (big ? 14 : 8); i++) jingle(ac, out, t + end + i * .11, .25 * (1 - i / 16));
}
// a sleigh bell for every reindeer that crosses the line: brighter for the winner, never more than one at a time in a crowd
let finBellAt = 0;
function finBell(place) {
  if (S.sound === false) return; const ac = audio(); if (!ac) return;
  const now = ac.currentTime; if (place > 1 && now - finBellAt < .09) return; finBellAt = now;
  const out = ac.createGain(); out.gain.value = .45; out.connect(ac.destination);
  const f = place === 1 ? 1568 : place <= 3 ? 1318.5 : 1046.5, v = place === 1 ? .16 : .09;
  bell(ac, out, f, now + .01, v); jingle(ac, out, now + .01, place === 1 ? .3 : .15);
  if (place === 1) { bell(ac, out, f * 1.26, now + .13, v * .8); jingle(ac, out, now + .12, .22); }
}
let confAF = 0;
function confetti(big) {
  const cv = $('confetti'), c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = ['#c62f3a', '#e9b43c', '#1f6b4c', '#ffffff', '#e63946', '#2a9d58', '#ffd166'], P = [], n = (big ? 320 : 180) * (S.lowfx ? .4 : 1);
  const add = (x, y, vx, vy) => { const r = Math.random(); P.push({ x, y, vx, vy, a: Math.random() * 6.3, va: (Math.random() - .5) * .3, s: 7 + Math.random() * 9, c: cols[Math.random() * cols.length | 0], k: r < .12 ? 'star' : r < .22 ? 'flake' : 'paper', w: Math.random() * 6.3 }); };
  for (let i = 0; i < n * .6; i++) { const l = i % 2; add(l ? W + 10 : -10, H * .85, (l ? -1 : 1) * (6 + Math.random() * 12), -(12 + Math.random() * 14)); }
  let rain = n * .4;
  const star = s => { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .45 : s, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); };
  const flake = s => { c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.moveTo(0, 0); c.lineTo(Math.cos(a) * s, Math.sin(a) * s); } c.stroke(); };
  cancelAnimationFrame(confAF); const t0 = performance.now(), T = big ? 7000 : 5000;
  const tick = now => {
    const el = now - t0; c.clearRect(0, 0, W, H);
    if (rain > 0 && el < T * .55) for (let i = 0; i < 3 && rain > 0; i++, rain--) add(Math.random() * W, -20, (Math.random() - .5) * 2, 1 + Math.random() * 2);
    P.forEach(p => {
      p.vy = Math.min(p.vy + .25, 3.2 + p.s * .1); p.vx *= .985; p.w += .08; p.x += p.vx + Math.sin(p.w) * .8; p.y += p.vy; p.a += p.va;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.globalAlpha = Math.max(0, Math.min(1, (T - el) / 900));
      c.fillStyle = c.strokeStyle = p.k === 'flake' ? '#ffffff' : p.c;
      if (p.k === 'star') { c.fillStyle = '#e9b43c'; star(p.s * .9); } else if (p.k === 'flake') flake(p.s * .8); else { c.scale(1, Math.cos(p.w * 2)); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); }
      c.restore();
    });
    if (el < T) confAF = requestAnimationFrame(tick); else c.clearRect(0, 0, W, H);
  };
  confAF = requestAnimationFrame(tick);
}
function celebrate(k) { const big = one() || k === 'a'; fanfare(big); confetti(big); musHold = Date.now() + (big ? 4500 : 3000); }

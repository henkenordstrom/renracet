// Styrsättet Tryck i takt: ring, grön ram, poäng per slag.
// ---------- tryck i takt ----------
const P = 500; let bSync = 0, bT0 = 0, bKey = '', lastB = -1, combo = 0, bAF = 0, lastTick = -1, ac = null;
const beatMode = () => state && state.ctrl === 'beat';
function unlock() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
document.addEventListener('pointerdown', unlock, { passive: true });
function tick(hi) {
  if (!ac || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = hi ? 1760 : 1320;
  g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .08); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .1);
}
function startBeat() {
  if (bKey !== runKey) { bKey = runKey; bT0 = performance.now(); lastB = -1; combo = 0; lastTick = -1; }
  if (state.beatAt && net.synced) bT0 = performance.now() - (net.now() - state.beatAt);
  cancelAnimationFrame(bAF);
  const loop = now => {
    const r = $('ring'), b = $('tap'); if (!r || !b || !state || !/running|countdown/.test(state.status)) return;
    const x = (now - bT0) / P, ph = x - Math.floor(x), n = Math.floor(x);
    const win = ph > .82 || ph < .18, tg = $('tgt'); if (tg) tg.classList.toggle('on', win && state.status === 'running');
    r.style.opacity = ph < .18 ? '0' : String(.25 + .75 * ph); r.style.transform = `scale(${.12 + .88 * ph})`;
    if (!b.classList.contains('down')) b.style.transform = `scale(${1 + .05 * Math.max(0, 1 - ph * 5)})`;
    if (n !== lastTick) { lastTick = n; if (!state.beatSnd) tick(((n % 4) + 4) % 4 === 0); if (navigator.vibrate) try { navigator.vibrate(20); } catch (e) {} }
    bAF = requestAnimationFrame(loop);
  };
  bAF = requestAnimationFrame(loop);
}
function beatTap() {
  const x = (performance.now() - bT0) / P, b = Math.round(x), err = Math.abs(x - b) * P, fb = $('fb');
  let pts = 0, txt, cls;
  if (b <= lastB) { combo = 0; txt = 'Två tryck på samma slag'; cls = 'bad'; }
  else {
    lastB = b;
    if (err < 90) { pts = 3; txt = 'Perfekt!'; cls = 'good'; } else if (err < 170) { pts = 2; txt = 'Bra!'; cls = 'ok'; } else { txt = 'Ur takt'; cls = 'bad'; }
    if (pts) { combo++; if (combo >= 8) { pts++; txt += ` ${combo} i rad!`; } } else combo = 0;
  }
  count += pts;
  if (fb) { fb.textContent = txt; fb.className = 'fb ' + cls; }
  prog();
}
// a small sleigh-bell ding on every step, can be muted with the bell button at the top
let sndOn = true; try { sndOn = localStorage.getItem('renracet-snd') !== '0'; } catch (e) {}
const sndBtn = () => { $('snd').textContent = sndOn ? '🔔' : '🔕'; };
$('snd').onclick = () => { sndOn = !sndOn; try { localStorage.setItem('renracet-snd', sndOn ? '1' : '0'); } catch (e) {} sndBtn(); unlock(); };
sndBtn();
function ding(big) {
  if (!sndOn || !ac || ac.state !== 'running') return;
  const t = ac.currentTime, f = [1318.5, 1568, 1760, 2093][Math.floor(Math.random() * 4)];
  [1, 2.76].forEach((m, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime((big ? .14 : .07) / (k + 1), t); g.gain.exponentialRampToValueAtTime(.0005, t + (big ? .5 : .22)); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .55); });
}

// Styrsättet Träffa gröna zonen: markör, zon och poäng.
// ---------- träffa gröna zonen ----------
const SWEEP = 750; let zT0 = 0, zKey = '', zc = .5, zAF = 0, zCool = 0, zPos = .5;
const zoneMode = () => state && state.ctrl === 'zone';
const ZW = { c: .035, g: .085, y: .16 };
function zoneDraw() {
  const put = (id, w) => { const e = $(id); if (e) { const l = Math.max(0, zc - w), r = Math.min(1, zc + w); e.style.left = l * 100 + '%'; e.style.width = (r - l) * 100 + '%'; } };
  put('zy', ZW.y); put('zg', ZW.g); put('zc', ZW.c);
}
function startZone() {
  if (zKey !== runKey) { zKey = runKey; zT0 = performance.now(); zc = .5; zCool = 0; zoneDraw(); }
  cancelAnimationFrame(zAF);
  const loop = now => {
    const m = $('zm'), b = $('tap'); if (!m || !b || !state || state.status !== 'running') return;
    const x = ((now - zT0) / SWEEP) % 2; zPos = .03 + (x < 1 ? x : 2 - x) * .94;
    m.style.left = zPos * 100 + '%';
    b.classList.toggle('cool', now < zCool);
    zAF = requestAnimationFrame(loop);
  };
  zAF = requestAnimationFrame(loop);
}
function zoneTap() {
  const now = performance.now(), fb = $('fb'); if (now < zCool) return;
  const d = Math.abs(zPos - zc); let pts = 0, txt, cls;
  if (d <= ZW.c) { pts = 4; txt = 'Mitt i prick!'; cls = 'good'; } else if (d <= ZW.g) { pts = 3; txt = 'Grönt!'; cls = 'good'; } else if (d <= ZW.y) { pts = 1; txt = 'Nästan'; cls = 'ok'; } else { txt = 'Miss!'; cls = 'bad'; }
  zCool = now + (pts ? 150 : 600);
  if (pts) { zc = .2 + Math.random() * .6; zoneDraw(); }
  count += pts; if (pts) ding(pts >= 3);
  if (fb) { fb.textContent = txt; fb.className = 'fb ' + cls; }
  prog();
}

// Styrsättet Räkna rätt: en kort uppgift i taget med fyra svar. Rätt svar ger steg, fel ger en kort paus.
const mathMode = () => state && state.ctrl === 'math';
let mKey = '', mQ = null, mCool = 0;
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ICONS = ['🎁', '⭐', '🦌', '🎄', '🔔', '❄️', '🍬', '🧦'];
function newQ() {
  const t = rnd(0, 2); let a, b, ans, txt;
  if (t === 0) { a = rnd(2, 19); b = rnd(2, 19); ans = a + b; txt = `${a} + ${b}`; }
  else if (t === 1) { a = rnd(6, 25); b = rnd(2, a - 1); ans = a - b; txt = `${a} − ${b}`; }
  else { a = rnd(2, 9); b = rnd(2, 9); ans = a * b; txt = `${a} × ${b}`; }
  const opts = new Set([ans]);
  while (opts.size < 4) { const w = ans + rnd(-6, 6); if (w >= 0 && w !== ans) opts.add(w); }
  mQ = { txt, ans, icon: ICONS[rnd(0, ICONS.length - 1)], opts: [...opts].sort(() => Math.random() - .5) };
}
function mPaint(running) {
  const q = $('mq'), o = $('mans'); if (!q || !o) return;
  const k = mQ.txt + running; if (o.dataset.k === k) return; o.dataset.k = k;
  q.textContent = running ? `${mQ.icon} ${mQ.txt} = ?` : 'Gör dig redo…';
  o.innerHTML = running ? mQ.opts.map(v => `<button type="button" data-v="${v}">${v}</button>`).join('') : '';
}
function mathSetup(running) {
  if (mKey !== runKey || !mQ) { mKey = runKey; newQ(); }
  const o = $('mans'); if (!o) return;
  mPaint(running);
  if (o.dataset.on) return; o.dataset.on = 1;
  o.addEventListener('pointerdown', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return; e.preventDefault(); unlock();
    if (!state || state.status !== 'running' || myDone() || performance.now() < mCool) return;
    const fb = $('fb');
    if (+b.dataset.v === mQ.ans) { count += 4; if (fb) { fb.textContent = 'Rätt!'; fb.className = 'fb good'; } if (navigator.vibrate) try { navigator.vibrate(25); } catch (x) {} newQ(); mPaint(true); }
    else { b.classList.add('wrong'); mCool = performance.now() + 1000; if (fb) { fb.textContent = `Fel, ${mQ.txt} = ${mQ.ans}`; fb.className = 'fb bad'; } setTimeout(() => { newQ(); mPaint(state && state.status === 'running'); }, 1000); }
    prog();
  });
}
window.renTest = Object.assign(window.renTest || {}, { mathAnswer: () => mQ && mQ.ans });

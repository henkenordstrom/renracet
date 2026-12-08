// Frågestyrsätten: en kort uppgift i taget med fyra svarsknappar. Rätt svar ger 4 steg, fel ger en sekunds paus.
// Räkna rätt (math), Färgfällan (color) och Ordpusslet (word). Ett nytt frågesätt är bara en ny generator i QUIZ.
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[rnd(0, a.length - 1)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const ICONS = ['🎁', '⭐', '🦌', '🎄', '🔔', '❄️', '🍬', '🧦'];
const COLORS = [['RÖD', '#ff4d5a'], ['GRÖN', '#3ccf7f'], ['BLÅ', '#4d8dff'], ['GUL', '#ffd23f'], ['LILA', '#b26bff'], ['VIT', '#ffffff']];
const WORDS = ['TOMTE', 'JULGRAN', 'SNÖGUBBE', 'RENAR', 'KLAPPAR', 'GLÖGG', 'SKINKA', 'LUSSEKATT', 'STJÄRNA', 'LJUSSTAKE', 'MISTEL', 'POLKAGRIS', 'KNÄCK',
  'RISGRYN', 'JULKORT', 'SLÄDE', 'BJÄLLRA', 'ADVENT', 'NISSE', 'PAKET', 'GRANRIS', 'KANEL', 'SAFFRAN', 'MANDEL', 'SNÖFLINGA', 'VANTAR', 'TOFFLOR', 'JULBORD',
  'SILL', 'KÖTTBULLE', 'JANSSON', 'TOMTEMOR', 'GRANKULA', 'LUCIA', 'ISTAPP', 'KOLA', 'DADLAR', 'APELSIN', 'JULMUST', 'KRUBBA', 'ÄNGEL', 'SNÖBOLL'];
const QUIZ = {
  math() {
    const t = rnd(0, 2); let a, b, ans, txt;
    if (t === 0) { a = rnd(2, 19); b = rnd(2, 19); ans = a + b; txt = `${a} + ${b}`; }
    else if (t === 1) { a = rnd(6, 25); b = rnd(2, a - 1); ans = a - b; txt = `${a} − ${b}`; }
    else { a = rnd(2, 9); b = rnd(2, 9); ans = a * b; txt = `${a} × ${b}`; }
    const opts = new Set([ans]); while (opts.size < 4) { const w = ans + rnd(-6, 6); if (w >= 0) opts.add(w); }
    return { html: `${pick(ICONS)} ${txt} = ?`, ans: String(ans), opts: shuffle([...opts].map(String)), wrong: `${txt} = ${ans}` };
  },
  // the word names one colour, the ink is another: answer the ink
  color() {
    const [word, ink] = shuffle(COLORS.slice()).slice(0, 2), rest = shuffle(COLORS.filter(c => c !== word && c !== ink)).slice(0, 2);
    return { html: `<small>Vilken färg har ordet?</small><span class="cw" style="color:${ink[1]}">${word[0]}</span>`, ans: ink[0], opts: shuffle([ink, word, ...rest].map(c => c[0])), wrong: `färgen var ${ink[0]}` };
  },
  // a scrambled Christmas word, pick the real one among words of about the same length
  word() {
    const w = pick(WORDS); let s = w;
    while (s === w) s = shuffle(w.split('')).join('');
    const near = shuffle(WORDS.filter(x => x !== w && Math.abs(x.length - w.length) <= 1)), opts = [w, ...near.slice(0, 3)];
    while (opts.length < 4) { const x = pick(WORDS); if (!opts.includes(x)) opts.push(x); }
    return { html: `<small>Vilket julord är det?</small><span class="cw">${s}</span>`, ans: w, opts: shuffle(opts), wrong: `det var ${w}` };
  },
};
const quizMode = () => !!(state && QUIZ[state.ctrl]);
let mKey = '', mQ = null, mCool = 0;
const newQ = () => { mQ = QUIZ[state.ctrl](); };
function mPaint(running) {
  const q = $('mq'), o = $('mans'); if (!q || !o) return;
  const k = mQ.html + running; if (o.dataset.k === k) return; o.dataset.k = k;
  q.innerHTML = running ? mQ.html : 'Gör dig redo…';
  o.classList.toggle('words', state.ctrl !== 'math');
  o.innerHTML = running ? mQ.opts.map(v => `<button type="button" data-v="${v}">${v}</button>`).join('') : '';
}
function quizSetup(running) {
  if (mKey !== runKey + state.ctrl || !mQ) { mKey = runKey + state.ctrl; newQ(); }
  const o = $('mans'); if (!o) return;
  mPaint(running);
  if (o.dataset.on) return; o.dataset.on = 1;
  o.addEventListener('pointerdown', e => {
    const b = e.target.closest('button[data-v]'); if (!b) return; e.preventDefault(); unlock();
    if (!state || state.status !== 'running' || myDone() || performance.now() < mCool) return;
    const fb = $('fb');
    if (b.dataset.v === mQ.ans) { count += 4; ding(true); if (fb) { fb.textContent = 'Rätt!'; fb.className = 'fb good'; } if (navigator.vibrate) try { navigator.vibrate(25); } catch (x) {} newQ(); mPaint(true); }
    else { b.classList.add('wrong'); mCool = performance.now() + 1000; if (fb) { fb.textContent = `Fel, ${mQ.wrong}`; fb.className = 'fb bad'; } setTimeout(() => { newQ(); mPaint(state && state.status === 'running'); }, 1000); }
    prog();
  });
}
window.renTest = Object.assign(window.renTest || {}, { mathAnswer: () => mQ && mQ.ans });

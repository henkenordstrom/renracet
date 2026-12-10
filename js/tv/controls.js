// Knappar, inställningsrutan, tangentbord och uppstart av sidan.
// ---------- controls ----------
function readNames() { return $('names').value.split('\n').map(cleanName).filter(Boolean); }
let armed = null;
function confirmBtn(btn, label, fn) {
  if (armed === btn) { armed = null; btn.textContent = btn.dataset.l; fn(); return; }
  if (armed) armed.textContent = armed.dataset.l;
  btn.dataset.l = btn.dataset.l || btn.textContent; btn.textContent = label; armed = btn;
  setTimeout(() => { if (armed === btn) { armed = null; btn.textContent = btn.dataset.l; } }, 4000);
}
$('go').onclick = run;
function doDraw(btn) {
  const ap = net ? activePlayers() : null, ex = ap ? (S.extra || []) : [], names = ap ? ap.map(p => p.name).concat(ex) : readNames();
  if (names.length < minPlayers()) { $('ppl-note').textContent = `Bara ${names.length} ${ap ? 'anmälda' : 'namn'}. Det behövs minst ${minPlayers()}.`; if (btn === $('draw2')) $('now-s').textContent = $('ppl-note').textContent; return; }
  const go = () => { S.names = names; S.keys = ap ? ap.map(p => p.key).concat(ex.map(() => '')) : null; S.sample = !ap && S.sample && names.join() === SAMPLE.join(); drawHeats(); save(); hideRes(); render(); };
  if (Object.keys(S.res).length) confirmBtn(btn, 'Säker? Resultaten nollas', go); else go();
}
$('draw').onclick = () => { doDraw($('draw')); if (!$('set').hidden && S.pool && !armed) closeSet(); };
$('draw2').onclick = () => doDraw($('draw2'));
function openReg() { if (!net || race) return; S.keys = null; S.res = {}; save(); hideRes(); render(); }
$('open-reg').onclick = () => Object.keys(S.res).length ? confirmBtn($('open-reg'), 'Säker? Resultaten nollas', openReg) : openReg();
$('chips').onclick = e => { const b = e.target.closest('button[data-k]'); if (b && net) { net.del(`rooms/${S.room}/players/${b.dataset.k}`).catch(() => {}); delete players[b.dataset.k]; render(); } };
const bindPlan = () => ['hc'].forEach(k => { $(k).value = HC(); $(k).oninput = () => { const v = parseInt($(k).value, 10); if (v) { S[k] = v; save(); render(); } }; });
$('reset').onclick = () => confirmBtn($('reset'), 'Klicka igen för att nollställa', () => { S.extra = []; S.hide = {}; if (net) { S.keys = null; S.res = {}; } else drawHeats(); save(); hideRes(); render(); });
// emergency list (Nödläge): add and remove reindeer by hand, also when the network is down
function emgAdd() {
  const name = cleanName($('emg-name').value); if (!name || race) return;
  if (regPhase()) S.extra = (S.extra || []).concat(name);
  else if (stages().some(s => S.res[s])) return;
  else { S.names.push(name); if (S.keys) S.keys.push(''); S.pool.push(S.names.length - 1); }
  $('emg-name').value = ''; save(); render(); $('emg-name').focus();
}
$('emg-add').onclick = emgAdd; $('emg-name').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); emgAdd(); } };
$('emg-list').onclick = e => {
  const b = e.target.closest('button[data-e]'); if (!b || race) return; const [t, v] = b.dataset.e.split(':');
  if (t === 'x') S.extra.splice(+v, 1);
  else if (t === 'k') { S.hide = S.hide || {}; S.hide[v] = 1; delete players[v]; if (net) net.del(`rooms/${S.room}/players/${v}`).catch(() => {}); }
  else { S.gone = S.gone || {}; S.gone[+v] = 1; }
  save(); render();
};
// run again and stop need a second click within four seconds
$('undo').onclick = () => confirmBtn($('undo'), 'Klicka igen: kör om', redo); $('redo').onclick = () => confirmBtn($('redo'), 'Klicka igen: kör om', redo); $('stop').onclick = () => confirmBtn($('stop'), 'Klicka igen: stoppa', stopRace); $('final-btn').onclick = () => showFinal(false); $('warm').onclick = toggleWarm;
$('hc-use').onclick = () => { if (S.res.q) return; S.hc = hcSuggest(pool().length); save(); bindPlan(); render(); };
$('hc-keep').onclick = () => { S.hcKeep = pool().length + ':' + HC(); save(); render(); }; $('prog-btn').onclick = showProg;

const TMIN = () => Math.min(500, Math.max(5, S.tmin || S.taps || 40)), TMAX = () => Math.max(TMIN(), Math.min(500, S.tmax || S.taps || 80));
const TAPS = () => race && race.need ? race.need : Math.round((TMIN() + TMAX()) / 2), tapsText = () => TMIN() === TMAX() ? `${TMIN()}` : `${TMIN()}–${TMAX()}`;
const dur = () => Math.max(4, TAPS() / 6), single = () => S.mode === 'single';
S = load();
if (S) { S.names = S.names.map(n => cleanName(n) || "?"); if (S.extra) S.extra = S.extra.map(cleanName).filter(Boolean); }
if (!S) { S = fresh(SAMPLE.slice()); S.sample = true; drawHeats(); save(); }
if (!S.pool) { if (S.keys) S.keys = null; else drawHeats(); save(); }
// admin keys from before version 28 were short: replace them, the old admin QR stops working
if (S.adm && S.adm.length < 32) { S.adm = newAdm(); save(); }
$('tmin').value = TMIN(); $('tmax').value = TMAX();
$('snd').checked = S.sound !== false; $('snd').onchange = () => { S.sound = $('snd').checked; save(); if (S.sound) fanfare(false); };
['tmin', 'tmax'].forEach(k => { $(k).oninput = () => { const v = parseInt($(k).value, 10); if (v >= 5) { S[k] = Math.min(500, v); save(); render(); } }; $(k).onchange = () => { $('tmin').value = TMIN(); $('tmax').value = TMAX(); }; });
function setMode(m) { if (S.mode === m || (!S.mode && m === 'tour')) return; S.mode = m; if (net) { S.keys = null; S.res = {}; } else drawHeats(); save(); hideRes(); render(); }
// steering can differ between the qualifier (q), the heats or a single race (h) and the finals (f)
const CTRLS = { tap: 'Tryck snabbt', beat: 'Tryck i takt', zone: 'Träffa gröna zonen', draw: 'Rita mönster', math: 'Räkna rätt', color: 'Färgfällan', word: 'Ordpusslet', flick: 'Flick', auto: 'Slump', rand: 'Hemlig (lottas vid start)' };
// what a secret draw can land on
const RANDS = ['tap', 'beat', 'zone', 'draw', 'math', 'color', 'word', 'flick'];
// the ones Hemlig may land on, chosen under Styrning (S.randSet); none ticked means all
const randPool = () => { const r = (S.randSet || []).filter(c => RANDS.includes(c)); return r.length ? r : RANDS; };
// a draw never repeats the steering of the race before (S.lastCtrl), as long as there is something else to pick
const randDraw = () => { const p = randPool(), q = p.length > 1 ? p.filter(c => c !== S.lastCtrl) : p; return q[Math.floor(Math.random() * q.length)]; };
function randRows() {
  const on = randPool();
  $('rand-set').innerHTML = RANDS.map(c => `<label><input type="checkbox" data-r="${c}"${on.includes(c) ? ' checked' : ''}> ${CTRLS[c]}</label>`).join('');
  $('rand-note').textContent = `${on.length} av ${RANDS.length} sätt är med i lottningen.`;
}
$('rand-set').onchange = e => { const c = e.target.dataset.r; if (!c) return; let r = randPool().slice(); r = e.target.checked ? r.concat(c) : r.filter(x => x !== c); if (!r.length) { e.target.checked = true; return; } S.randSet = RANDS.filter(x => r.includes(x)); save(); randRows(); };
const cgrp = k => one() || !k ? 'h' : k === 'q' ? 'q' : 'abc'.includes(k) ? 'f' : 'h';
const okC = c => CTRLS[c] ? c : '';
// steering for a group in settings, and for one race: its own choice from the button by the start button, else its group
const gCtrl = g => okC(S['ctrl_' + g]) || okC(S.ctrl) || 'tap';
const ctrlRaw = k => okC((S.ctrlK || {})[k]) || gCtrl(cgrp(k));
// the steering in force; a secret draw shows as 'rand' until its race has started
// a Hemlig race that was drawn in advance with Lotta (S.drawn[k]) shows its steering at once, so it can be warmed up for
const drawnFor = k => { const d = (S.drawn || {})[k]; return d && RANDS.includes(d) ? d : ''; };
const CTRL = k => { k = k === undefined ? (race ? race.k : current()) : k; if (S.autoAll) return 'auto'; const c = ctrlRaw(k); return c !== 'rand' ? c : race && race.k === k && race.pick ? race.pick : drawnFor(k) || c; };
const ctrlGroups = () => one() ? [['h', 'Loppet']] : [['q', 'Kvalet'], ['h', 'Heaten'], ['f', 'Finalerna']];
function ctrlRows() {
  $('ctrl-rows').innerHTML = ctrlGroups().map(([g, l]) => `<div><div class="lbl">${l}</div><div class="seg" role="group" aria-label="Styrning i ${l.toLowerCase()}">${Object.keys(CTRLS).map(c => `<button type="button" data-g="${g}" data-c="${c}" aria-pressed="${S.autoAll ? c === 'auto' : gCtrl(g) === c}">${CTRLS[c]}</button>`).join('')}</div></div>`).join('');
  $('adelay-w').hidden = $('adelay-n').hidden = !ctrlGroups().some(([g]) => gCtrl(g) === 'beat') && !Object.values(S.ctrlK || {}).includes('beat');
}
// the steering button by the start button: changes only the next race
$('ctrl-now').onchange = () => { const k = current(); if (!k || race) return; S.ctrlK = S.ctrlK || {}; if ($('ctrl-now').value) S.ctrlK[k] = $('ctrl-now').value; else delete S.ctrlK[k]; if (S.drawn) delete S.drawn[k]; save(); render(); };
$('lotta').onclick = lotta;
$('ctrl-rows').onclick = e => { const b = e.target.closest('button[data-g]'); if (b) { S['ctrl_' + b.dataset.g] = b.dataset.c; save(); render(); } };
// settings tabs
document.querySelector('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; document.querySelectorAll('.tabs [data-tab]').forEach(x => x.setAttribute('aria-selected', x === b)); document.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== b.dataset.tab; }); };
$('adelay').value = S.adelay || 0; $('adelay').oninput = () => { const v = parseInt($('adelay').value, 10); S.adelay = Math.max(0, Math.min(600, v || 0)); save(); };
$('mode-tour').onclick = () => setMode('tour'); $('mode-single').onclick = () => setMode('single');
const openSet = () => { $('set').hidden = false; $('set-close').focus(); }, closeSet = () => { $('set').hidden = true; $('set-btn').focus(); };
$('set-btn').onclick = openSet; $('set-close').onclick = closeSet;
$('set').onclick = e => { if (e.target === $('set')) closeSet(); };
function setTv(on) {
  document.body.classList.toggle('tv', on); $('tv').setAttribute('aria-pressed', on); $('tv').textContent = on ? 'Lämna storbild' : 'Storbildsläge';
  try { if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
  if (!on) castUi(false); wakeLock(on);
  render(); scrollTo(0, 0); setTimeout(size, 300);
}
// casting from a phone: the screen stays on while the big screen is on, and the buttons hide behind ⚙
let wl = null, castT = 0;
async function wakeLock(on) {
  try { if (on && !wl && navigator.wakeLock && document.visibilityState === 'visible') { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } else if (!on && wl) { const w = wl; wl = null; w.release(); } } catch (e) { wl = null; }
}
function castUi(on) {
  document.body.classList.toggle('castui', on); $('castb').setAttribute('aria-expanded', on); $('castb').setAttribute('aria-label', on ? 'Göm knapparna' : 'Visa knapparna');
  clearTimeout(castT); if (on) castT = setTimeout(() => castUi(false), 10000);
}
$('castb').onclick = () => castUi(!document.body.classList.contains('castui'));
// a press on a button in the panel hides it again, so the tv picture is clean; a button that asks to be pressed twice keeps it open
document.addEventListener('click', e => { if (!document.body.classList.contains('castui')) return; const b = e.target.closest('button'); if (!b || b.id === 'castb') return; if (!b.closest('.now .ctl') && !b.closest('header') && !b.closest('.res>.ctl')) return; if (armed === b) castUi(true); else setTimeout(() => castUi(false), 50); });
$('ctrl-now').addEventListener('change', () => { if (document.body.classList.contains('castui')) castUi(false); });
let hiddenRace = false;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (race) hiddenRace = true; return; }
  if (document.body.classList.contains('tv')) wakeLock(true);
  if (hiddenRace) { hiddenRace = false; diag('Storbilden var dold en stund under loppet och pausade på TV:n', true); }
});
$('tv').onclick = () => setTv(!document.body.classList.contains('tv'));
document.addEventListener('fullscreenchange', () => setTimeout(size, 100));
addEventListener('keydown', e => {
  if (!$('set').hidden) { if (e.key === 'Escape') closeSet(); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.key !== 'Escape') return;
  if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return;
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!$('ov').hidden) { const nx = $('res-next'); if (nx) nx.click(); else hideRes(); } else if (!$('go').disabled) run(); }
  else if (e.key === 'Escape' && document.body.classList.contains('tv') && !document.fullscreenElement) setTv(false);
});
$('names').value = S.names.join('\n');
bindPlan(); musInit(); randRows();
$('tscale').value = String(S.tscale || 1); $('tscale').onchange = () => { S.tscale = +$('tscale').value; save(); render(); size(); };
$('autoall').checked = !!S.autoAll; $('autoall').onchange = () => { S.autoAll = $('autoall').checked; if (S.autoAll) warm = null; save(); render(); };
$('lowfx').checked = !!S.lowfx; $('lowfx').onchange = () => { S.lowfx = $('lowfx').checked; save(); size(); };
$('db').value = S.db || '';
$('db-go').onclick = () => { S.db = $('db').value.trim(); save(); connect(); };
$('room-new').onclick = () => { S.room = ''; S.keys = null; S.res = {}; save(); connect(); };
// started here, last, so that no callback runs before every file has loaded
const ro = new ResizeObserver(size); ro.observe(fig); addEventListener('resize', size);
connect();
render();
idle = requestAnimationFrame(idleLoop);

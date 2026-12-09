// Vad mobilen visar: anmälan, väntan, knappen, placering och steg kvar.
const myDone = () => !!(state && state.need && state.status === 'running' && count >= +state.need);
const ord = n => n + (n === 1 || n === 2 ? ':a' : ':e');
function prog() {
  const el = $('info'); if (!el || !state || !/running|countdown/.test(state.status)) { if (el) el.innerHTML = ''; return; }
  // my own placement from the tv (pl/<my id>): place * 2, plus 1 once I am over the line
  const need = +state.need || 0, n = arr(state.runners).length, pv = myPl && !state.warm && +myPl.r === (+state.run || 0) % 1e6 ? +myPl.v || 0 : 0, p = pv >> 1, over = !!(pv & 1);
  const done = myDone() || over, left = Math.max(0, need - count), unit = state.ctrl && state.ctrl !== 'tap' ? 'steg' : 'tryck';
  const place = state.warm ? (done ? 'Bra jobbat!' : 'Uppvärmning') : state.status === 'countdown' ? 'Snart start' : over && p ? `I mål som ${ord(p)}!` : done ? 'I mål!' : p ? `Plats ${p} av ${n}` : `${n} renar`;
  if (state.ctrl === 'auto') { el.innerHTML = `<div class="row"><span class="pl">${place}</span><span class="st">${n} renar</span></div>`; return; }
  el.innerHTML = (state.warm && done ? '<div class="row"><span class="st">Nu vet du hur det går till! Vänta på start.</span><button type="button" class="fs" id="again">Öva igen</button></div>' : '') + `<div class="row"><span class="pl">${place}</span><span class="st">${need ? (done ? 'Klart!' : `${left} ${unit} kvar`) : count + ' ' + unit}</span></div>`
    + (need ? `<div class="bar"><i style="width:${Math.min(100, count / need * 100).toFixed(1)}%"></i></div><div class="st">${Math.min(count, need)} av ${need} ${unit}</div>` : '');
  const ag = $('again'); if (ag) ag.onclick = warmAgain;
  const b = $('tap');
  if (done) document.querySelectorAll('.dwrap,.mwrap').forEach(e => { if (!e.classList.contains('goal')) { e.classList.add('goal'); e.innerHTML = '<p>I MÅL!</p>'; } });
  if (b && done && !b.disabled) { b.disabled = true; b.textContent = 'I MÅL!'; const r = $('ring'); if (r) r.style.display = 'none'; const t = $('tgt'); if (t) t.style.display = 'none'; }
}

function view() {
  admView();
  $('me').innerHTML = me ? `<span class="dot${live ? ' on' : ''}"></span>${esc(me.name)}<br><button id="chg" type="button">Byt namn</button>` : `<span class="dot${live ? ' on' : ''}"></span>${live ? 'Ansluten' : 'Ansluter…'}`;
  const chg = $('chg'); if (chg) chg.onclick = () => { editing = true; view(); };
  if (!me || editing) { joinView(); return; }
  if (state && state.warm) { raceView('Uppvärmning'); return; }
  if (!state || state.status === 'reg') { set(`<div class="msg"><b>Du är anmäld!</b><span>Vänta tills anmälan stängs och kvalet börjar. Håll sidan öppen.</span></div>`); return; }
  if (myId() < 0) { set(`<div class="msg"><b>Anmälan är stängd</b><span>Du anmälde dig efter att racet började. Säg till den som sköter tv:n, så kan hen öppna anmälan igen.</span></div>`); return; }
  const lab = esc(state.label || '');
  if (state.status === 'finished') { set(`<div class="msg"><b>Racet är slut</b><span>God jul och tack för i kväll!</span></div>`); return; }
  if (!inRace()) {
    const nxt = arr(state.next).map(Number).includes(myId());
    set(`<div class="msg"><b>Nu kör ${lab}</b><span>Du är inte med i det här loppet.${nxt ? ' Du kör i ' + esc(state.nextLabel || 'nästa lopp') + '.' : ' Heja på de andra!'}</span></div>`);
    return;
  }
  if (state.status === 'done') {
    const order = arr(state.order).map(Number), p = order.indexOf(myId()) + 1;
    set(`<div class="msg"><span>${lab}</span><p class="place">${p ? p + ':a' : '–'}</p><b>${esc(state.tags && state.tags['p' + myId()] || (p === 1 ? 'Bra sprunget!' : 'Bra kämpat!'))}</b></div>`);
    return;
  }
  raceView(lab);
}
// the race controls, also used for warming up
function raceView(lab) {
  const running = state.status === 'running', racing = running || state.status === 'countdown';
  const hdr = msg => racing ? '<div class="info" id="info"></div>' : `<div class="msg"><b>${lab}</b><span>${msg}</span></div>`;
  if (state.ctrl === 'auto') {
    set(`${hdr('Du är med! Den här gången springer renarna av sig själva.')}<div class="msg"><b>🦌 Heja på din ren!</b><span>Renarna springer själva i slumpvis takt. Titta på TV:n, du behöver inte trycka.</span></div>`, true);
    return;
  }
  if (drawMode()) {
    set(`${hdr('Du är med! Den här gången ritar du av julmönster med fingret.')}<div class="dwrap"><p class="dname" id="dname"></p><canvas id="dcv" class="dcv"></canvas></div><p class="fb" id="fb"></p>`, true);
    drawSetup(running); return;
  }
  if (flickMode()) {
    set(`${hdr('Du är med! Den här gången är det Flick: svep bollen uppför banan mot ringarna. Svårare mål ger fler steg.')}<div class="dwrap"><p class="dname" id="fname"></p><canvas id="fcv" class="dcv fcv"></canvas></div><p class="fb" id="fb"></p>`, true);
    flickSetup(running); return;
  }
  if (quizMode()) {
    set(`${hdr({ math: 'Du är med! Den här gången gäller det att räkna rätt.', color: 'Du är med! Färgfällan: tryck på färgen ordet är skrivet i, inte vad det står.', word: 'Du är med! Ordpusslet: lista ut vilket julord bokstäverna bildar.' }[state.ctrl])}<div class="mwrap"><p class="mq" id="mq"></p><div class="mans" id="mans"></div></div><p class="fb" id="fb"></p>`, true);
    quizSetup(running); return;
  }
  if (zoneMode()) {
    set(`${racing ? '<div class="info" id="info"></div>' : `<div class="msg"><b>${lab}</b><span>Du är med! Den här gången gäller det att träffa den gröna zonen.</span></div>`}
    <div class="zbar" id="zbar"><div class="y" id="zy"></div><div class="g" id="zg"></div><div class="c" id="zc"></div><div class="m" id="zm"></div></div>
    <button class="tap" id="tap" type="button" ${running ? '' : 'disabled'}>${running ? 'TRYCK!' : state.status === 'countdown' ? 'Snart…' : 'Vänta på start'}</button>
    <p class="fb" id="fb"></p>`, true);
    zoneDraw(); if (running) startZone();
    return;
  }
  if (beatMode()) {
    set(`${racing ? '<div class="info" id="info"></div>' : `<div class="msg"><b>${lab}</b><span>Du är med! Den här gången gäller det att trycka i takt.</span></div>`}
    <div class="tapw"><div class="tgt" id="tgt"></div><div class="ring" id="ring"></div><button class="tap" id="tap" type="button" ${running ? '' : 'disabled'}>${running ? 'I TAKT!' : state.status === 'countdown' ? 'Snart…' : 'Vänta på start'}</button></div>
    <p class="fb" id="fb"></p>`, true);
    if (running || (state.status === 'countdown' && state.beatAt)) startBeat();
    return;
  }
  set(`${racing ? '<div class="info" id="info"></div>' : `<div class="msg"><b>${lab}</b><span>${state.ctrl === 'rand' ? 'Du är med! 🎲 Styrningen är hemlig och avslöjas när loppet startar. Håll koll på mobilen!' : 'Du är med! Vänta på start.'}</span></div>`}
    <button class="tap" id="tap" type="button" ${running ? '' : 'disabled'}>${running ? 'SPRING!' : state.status === 'countdown' ? 'Snart…' : 'Vänta på start'}</button>`, true);
}
function set(html, isTap) {
  setView(html, isTap); if (isTap) prog();
}
function setView(html, isTap) {
  const key = isTap ? 'tap:' + state.stage + state.run + state.status + (state.ctrl || '') : html;
  if (key === lastView) return;
  lastView = key; main.innerHTML = html;
  const b = $('tap');
  if (b) {
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); if (b.disabled || myDone()) return;
      b.classList.add('down');
      if (beatMode()) { beatTap(); return; }
      if (zoneMode()) { zoneTap(); return; }
      count++; prog();
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => b.addEventListener(t, () => b.classList.remove('down')));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
}

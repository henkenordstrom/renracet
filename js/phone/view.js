// Vad mobilen visar: anmälan, väntan, knappen, placering och steg kvar.
const myDone = () => !!(state && state.need && state.status === 'running' && count >= +state.need);
const ord = n => n + (n === 1 || n === 2 ? ':a' : ':e');
function prog() {
  const el = $('info'); if (!el || !state || !/running|countdown/.test(state.status)) { if (el) el.innerHTML = ''; return; }
  const need = +state.need || 0, live = arr(state.live).map(Number), me_ = myId(), fin = +state.fin || 0, p = live.indexOf(me_) + 1, n = arr(state.runners).length;
  const done = myDone() || (p && p <= fin), left = Math.max(0, need - count), unit = state.ctrl === 'beat' || state.ctrl === 'zone' ? 'steg' : 'tryck';
  const place = state.status === 'countdown' ? 'Snart start' : p && p <= fin ? `I mål som ${ord(p)}!` : done ? 'I mål!' : p ? `Plats ${p} av ${n}` : `${n} renar`;
  el.innerHTML = `<div class="row"><span class="pl">${place}</span><span class="st">${need ? (done ? 'Klart!' : `${left} ${unit} kvar`) : count + ' ' + unit}</span></div>`
    + (need ? `<div class="bar"><i style="width:${Math.min(100, count / need * 100).toFixed(1)}%"></i></div><div class="st">${Math.min(count, need)} av ${need} ${unit}</div>` : '');
  const b = $('tap');
  if (b && done && !b.disabled) { b.disabled = true; b.textContent = 'I MÅL!'; const r = $('ring'); if (r) r.style.display = 'none'; const t = $('tgt'); if (t) t.style.display = 'none'; }
}

function view() {
  admView();
  $('me').innerHTML = me ? `<span class="dot${live ? ' on' : ''}"></span>${esc(me.name)}<br><button id="chg" type="button">Byt namn</button>` : `<span class="dot${live ? ' on' : ''}"></span>${live ? 'Ansluten' : 'Ansluter…'}`;
  const chg = $('chg'); if (chg) chg.onclick = () => { editing = true; view(); };
  if (!me || editing) { joinView(); return; }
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
  const running = state.status === 'running';
  if (zoneMode()) {
    set(`<div class="msg"><b>${lab}</b><span>${running ? 'Tryck när markören är i det gröna!' : state.status === 'countdown' ? 'Gör dig redo… träffa den gröna zonen.' : 'Du är med! Den här gången gäller det att träffa den gröna zonen.'}</span></div>
    <div class="zbar" id="zbar"><div class="y" id="zy"></div><div class="g" id="zg"></div><div class="c" id="zc"></div><div class="m" id="zm"></div></div>
    <button class="tap" id="tap" type="button" ${running ? '' : 'disabled'}>${running ? 'TRYCK!' : state.status === 'countdown' ? 'Snart…' : 'Vänta på start'}</button>
    <p class="fb" id="fb"></p><div class="info" id="info"></div>`, true);
    zoneDraw(); if (running) startZone();
    return;
  }
  if (beatMode()) {
    set(`<div class="msg"><b>${lab}</b><span>${running ? 'Tryck när ringen når den gröna ramen!' : state.status === 'countdown' ? 'Gör dig redo… tryck i takt med pulsen.' : 'Du är med! Den här gången gäller det att trycka i takt.'}</span></div>
    <div class="tapw"><div class="tgt" id="tgt"></div><div class="ring" id="ring"></div><button class="tap" id="tap" type="button" ${running ? '' : 'disabled'}>${running ? 'I TAKT!' : state.status === 'countdown' ? 'Snart…' : 'Vänta på start'}</button></div>
    <p class="fb" id="fb"></p><div class="info" id="info"></div>`, true);
    if (running || (state.status === 'countdown' && state.beatAt)) startBeat();
    return;
  }
  set(`<div class="msg"><b>${lab}</b><span>${running ? 'Tryck så snabbt du kan!' : state.status === 'countdown' ? 'Gör dig redo…' : 'Du är med! Vänta på start.'}</span></div>
    <button class="tap" id="tap" type="button" ${running ? '' : 'disabled'}>${running ? 'SPRING!' : state.status === 'countdown' ? 'Snart…' : 'Vänta på start'}</button>
    <div class="info" id="info"></div>`, true);
}
function set(html, isTap) {
  setView(html, isTap); if (isTap) prog();
}
function setView(html, isTap) {
  const key = isTap ? 'tap:' + state.stage + state.status + (state.ctrl || '') : html;
  if (key === lastView) return;
  lastView = key; main.innerHTML = html;
  const b = $('tap');
  if (b) {
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); unlock(); if (b.disabled || myDone()) return;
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

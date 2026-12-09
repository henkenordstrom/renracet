// Admin-mobilen: admin-QR och signerade kommandon (stäng/öppna anmälan, starta, vidare).
// ---------- admin från mobilen ----------
// the admin phone signs each command with a secret that only it and this tv know, so nobody else can start races
const newAdm = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const admUrl = () => phoneUrl() + '#a=' + S.adm;
async function hmac(key, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg))), b => b.toString(16).padStart(2, '0')).join('');
}
const cmdSeen = new Set(), TV_LOAD = Date.now();
async function onCmd(c) {
  if (!c || typeof c !== 'object' || !S.adm || S.adm.length < 32 || !net || !c.n || cmdSeen.has(c.n)) return;
  cmdSeen.add(c.n);
  if (Math.abs(net.now() - (+c.at || 0)) > 60000 || +c.at < TV_LOAD + (net.now() - Date.now()) - 2000) return;
  let ok = false; try { ok = (await hmac(S.adm, `${c.c}|${c.n}|${c.at}`)) === c.h; } catch (e) {}
  if (!ok) { diag('Ett admin-kommando med fel kod ignorerades', true); return; }
  const at = new Date().toLocaleTimeString('sv-SE');
  if (c.c === 'close' && regPhase()) doDraw($('draw2'));
  else if (c.c === 'open' && !race && !regPhase()) openReg();
  else if (c.c === 'next' && !$('ov').hidden) $('res-next').click();
  else if (c.c === 'stop' && race) stopRace();
  else if (c.c === 'warm' && !race) toggleWarm();
  else if (c.c === 'redo' && !race) redo();
  else if (/^ctrl:\w*$/.test(c.c) && !race && current()) { const v = c.c.slice(5), k = current(); S.ctrlK = S.ctrlK || {}; if (v && okC(v)) S.ctrlK[k] = v; else delete S.ctrlK[k]; save(); render(); pushState(); }
  else if (c.c === 'final' && !race && finished()) { if (!$('ov').hidden && $('res').classList.contains('final')) hideRes(); else { hideRes(); showFinal(false); } }
  else if (c.c === 'lotta' && !race) lotta();
  else if (c.c === 'prog' && !race) { if (progOpen) hideRes(); else showProg(); }
  else if (c.c === 'start' && !race) { if (!$('ov').hidden) hideRes(); if (current()) run(); }
  else return;
  diag(`Admin-mobilen: ${({ close: 'stängde anmälan', open: 'öppnade anmälan', next: 'gick vidare', start: 'startade loppet', stop: 'stoppade loppet', redo: 'kör om loppet', warm: 'startade eller avslutade uppvärmningen', prog: 'visade eller stängde programmet' })[c.c] || (c.c.startsWith('ctrl:') ? 'ändrade styrningen' : c.c === 'final' ? 'visade slutresultatet' : c.c)} ${at} ✓`);
}
function admShow() {
  if (!net) { $('adm-note').textContent = 'Koppla upp mot databasen först.'; $('adm-box').hidden = false; $('adm-qr').hidden = true; return; }
  if (!S.adm || S.adm.length < 32) { S.adm = newAdm(); save(); }
  const q = qrcode(0, 'M'); q.addData(admUrl()); q.make(); $('adm-qr').src = q.createDataURL(5, 2); $('adm-qr').hidden = false;
  $('adm-note').textContent = 'Skanna med admin-mobilen. Byt admin-kod om fel person har fått den, då slutar den gamla att fungera.'; $('adm-box').hidden = false;
}
$('adm-show').onclick = () => { if ($('adm-box').hidden) admShow(); else $('adm-box').hidden = true; };
$('adm-new').onclick = () => confirmBtn($('adm-new'), 'Klicka igen, gamla admin-QR slutar fungera', () => { S.adm = newAdm(); save(); admShow(); });

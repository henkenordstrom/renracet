// Adminpanelen på mobilen: signerar och skickar kommandon till TV:n.
// ---------- admin ----------
const AKEY = 'renracet-adm-' + room;
let adm = null; try { adm = localStorage.getItem(AKEY); } catch (e) {}
{ const m = location.hash.match(/[#&]a=([a-z0-9]{8,40})/i); if (m) { adm = m[1]; try { localStorage.setItem(AKEY, adm); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); } }
let admArm = '', admMsg = '', admLast = '';
async function sendCmd(c) {
  const n = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), at = Math.round(net.now());
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(adm), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const h = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${c}|${n}|${at}`))), b => b.toString(16).padStart(2, '0')).join('');
  await net.put(`rooms/${room}/cmd`, { c, n, at, h });
}
const lc = t => /^[A-C]-/.test(t) ? t : String(t).toLowerCase();
function admView() {
  const el = $('adm'); if (!adm) { el.innerHTML = ''; return; }
  const raw = state && state.warm ? wRaw : state, st = raw ? raw.status : '', busy = /countdown|running/.test(st);
  const btns = [];
  if (st === 'reg') btns.push(['close', 'Stäng anmälan och lotta']);
  if (st === 'lobby') btns.push(['start', 'Starta ' + lc(raw.label || 'loppet')]);
  if (st === 'done') { if (raw.nextLabel) btns.push(['start', 'Starta ' + lc(raw.nextLabel)]); btns.push(['next', 'Stäng resultatet', 1]); }
  if (busy) btns.push(['stop', 'Stoppa loppet']);
  if (!busy && raw && raw.canProg) btns.push(['prog', raw.progOpen ? 'Stäng programmet på TV:n' : 'Visa programmet på TV:n', 1]);
  if (!busy && st !== 'finished') btns.push(['warm', raw && raw.warm ? 'Avsluta uppvärmningen' : 'Starta uppvärmning', 1]);
  if ((st === 'lobby' || st === 'done' || st === 'finished') && raw.canRedo) btns.push(['redo', 'Kör om senaste loppet', 1]);
  if (st === 'lobby' || st === 'done' || st === 'finished') btns.push(['open', admArm === 'open' ? 'Tryck igen: resultaten nollas' : 'Öppna anmälan igen', 1]);
  const key = st + '|' + !!(state && state.warm) + '|' + (state && state.label) + '|' + (state && state.nextLabel) + '|' + (state && raw.canRedo) + '|' + (raw && raw.canProg) + '|' + (raw && raw.progOpen) + '|' + admArm + '|' + admMsg;
  if (key === admLast) return; admLast = key;
  el.innerHTML = `<div class="adm"><h2>Admin</h2>${btns.map(([c, t, sec]) => `<button type="button" data-c="${c}" class="${sec ? 'sec' : ''}">${esc(t)}</button>`).join('') || '<small>Väntar på tv:n…</small>'}${admMsg ? `<small>${esc(admMsg)}</small>` : ''}</div>`;
  el.querySelectorAll('button[data-c]').forEach(b => b.onclick = () => {
    const c = b.dataset.c;
    if (c === 'open' && admArm !== 'open') { admArm = 'open'; admView(); setTimeout(() => { if (admArm === 'open') { admArm = ''; admView(); } }, 4000); return; }
    admArm = ''; admMsg = 'Skickar…'; admView();
    sendCmd(c).then(() => { admMsg = 'Skickat till tv:n ✓'; }).catch(e => { admMsg = 'Kunde inte skicka: ' + e.message; }).finally(() => { admView(); setTimeout(() => { admMsg = ''; admView(); }, 3000); });
  });
}

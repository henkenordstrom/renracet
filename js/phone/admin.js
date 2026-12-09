// Adminpanelen på mobilen: signerar och skickar kommandon till TV:n.
// ---------- admin ----------
const AKEY = 'renracet-adm-' + room;
let adm = null; try { adm = localStorage.getItem(AKEY); } catch (e) {}
{ const m = location.hash.match(/[#&]a=([a-z0-9]{8,40})/i); if (m) { adm = m[1]; try { localStorage.setItem(AKEY, adm); } catch (e) {} history.replaceState(null, '', location.pathname + location.search); } }
let admOpen = false, admArm = '', admMsg = '', admLast = '';
async function sendCmd(c) {
  const n = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), at = Math.round(net.now());
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(adm), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const h = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${c}|${n}|${at}`))), b => b.toString(16).padStart(2, '0')).join('');
  await net.put(`rooms/${room}/cmd`, { c, n, at, h });
}
const CNAMES = { tap: 'Tryck snabbt', beat: 'Tryck i takt', zone: 'Träffa gröna zonen', draw: 'Rita mönster', math: 'Räkna rätt', color: 'Färgfällan', word: 'Ordpusslet', flick: 'Flick', auto: 'Slump', rand: 'Hemlig (lottas vid start)' };
const lc = t => /^[A-C]-/.test(t) ? t : String(t).toLowerCase();
function admView() {
  const el = $('adm'); if (!adm) { el.innerHTML = ''; return; }
  const raw = state && state.warm ? wRaw : state, st = raw ? raw.status : '', busy = /countdown|running/.test(st);
  const btns = [], cn = !busy && raw && raw.cnext;
  if (st === 'reg') btns.push(['close', 'Stäng anmälan och lotta']);
  if (st === 'lobby') btns.push(['start', 'Starta ' + lc(raw.label || 'loppet')]);
  if (st === 'done') { if (raw.nextLabel) btns.push(['start', 'Starta ' + lc(raw.nextLabel)]); btns.push(['next', 'Stäng resultatet', 1]); }
  if (!busy && raw && raw.canLotta) btns.push(['lotta', '🎲 Lotta styrningen']);
  if (busy) btns.push(['stop', admArm === 'stop' ? 'Tryck igen för att stoppa' : 'Stoppa loppet', 1]);
  if (!busy && raw && (st === 'finished' || (st === 'done' && !raw.nextLabel))) btns.push(['final', raw.finOpen ? 'Stäng slutresultatet på TV:n' : 'Visa slutresultatet på TV:n']);
  if (!busy && raw && raw.canProg) btns.push(['prog', raw.progOpen ? 'Stäng programmet på TV:n' : 'Visa programmet på TV:n', 1]);
  if (!busy && st !== 'finished') btns.push(['warm', raw && raw.warm ? 'Avsluta uppvärmningen' : 'Starta uppvärmning', 1]);
  if ((st === 'lobby' || st === 'done' || st === 'finished') && raw.canRedo) btns.push(['redo', admArm === 'redo' ? 'Tryck igen för att köra om' : 'Kör om senaste loppet', 1]);
  if (st === 'lobby' || st === 'done' || st === 'finished') btns.push(['open', admArm === 'open' ? 'Tryck igen: resultaten nollas' : 'Öppna anmälan igen', 1]);
  const key = st + '|' + !!(state && state.warm) + '|' + (state && state.label) + '|' + (state && state.nextLabel) + '|' + (state && raw.canRedo) + '|' + (raw && raw.canProg) + '|' + (raw && raw.progOpen) + '|' + (raw && raw.finOpen) + '|' + (raw && raw.canLotta) + '|' + JSON.stringify(raw && !busy && raw.cnext || null) + '|' + admArm + '|' + admMsg + '|' + admOpen;
  if (key === admLast) return; admLast = key;
  // during a race the panel folds into a small button, so it takes no room and Stop is not hit by mistake
  if (!busy) admOpen = false;
  if (busy && !admOpen) { el.innerHTML = `<button type="button" class="admt" id="admt">⚙ Admin</button>`; $('admt').onclick = () => { admOpen = true; admView(); }; return; }
  el.innerHTML = `<div class="adm"><h2>Admin${busy ? '<button type="button" class="admx" id="admx" aria-label="Fäll ihop">▾</button>' : ''}</h2>${btns.map(([c, t, sec]) => `<button type="button" data-c="${c}" class="${sec ? 'sec' : ''}">${esc(t)}</button>`).join('') || '<small>Väntar på tv:n…</small>'}${cn ? `<label class="acl">Styrning i ${esc(lc(cn.l))}<select id="adm-ctrl">${[''].concat(Object.keys(CNAMES).filter(c => c !== cn.g)).map(c => `<option value="${c}"${c === (cn.v === cn.g ? '' : cn.v) ? ' selected' : ''}>${esc(c ? CNAMES[c] : (CNAMES[cn.g] || cn.g) + ' (inställningarna)')}</option>`).join('')}</select></label>` : ''}${admMsg ? `<small>${esc(admMsg)}</small>` : ''}</div>`;
  const ax = $('admx'); if (ax) ax.onclick = () => { admOpen = false; admArm = ''; admView(); };
  const sel = $('adm-ctrl'); if (sel) sel.onchange = () => { admMsg = 'Skickar…'; admView(); sendCmd('ctrl:' + sel.value).then(() => { admMsg = 'Skickat till tv:n ✓'; }).catch(e => { admMsg = 'Kunde inte skicka: ' + e.message; }).finally(() => { admView(); setTimeout(() => { admMsg = ''; admView(); }, 3000); }); };
  el.querySelectorAll('button[data-c]').forEach(b => b.onclick = () => {
    const c = b.dataset.c;
    if ((c === 'open' || c === 'stop' || c === 'redo') && admArm !== c) { admArm = c; admView(); setTimeout(() => { if (admArm === c) { admArm = ''; admView(); } }, 4000); return; }
    admArm = ''; admMsg = 'Skickar…'; admView();
    sendCmd(c).then(() => { admMsg = 'Skickat till tv:n ✓'; }).catch(e => { admMsg = 'Kunde inte skicka: ' + e.message; }).finally(() => { admView(); setTimeout(() => { admMsg = ''; admView(); }, 3000); });
  });
}

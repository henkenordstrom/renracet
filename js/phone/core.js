// Grunden på mobilen: rum, vem jag är, skicka tryck och hjärtslag.
document.querySelectorAll('.ver').forEach(e => { e.textContent = VERSION; });
const $ = id => document.getElementById(id);
// names: at most 10 characters, no control or invisible characters, no < > and single spaces (shown as plain text everywhere)
const NAMEMAX = 10, cleanName = s => Array.from(String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, NAMEMAX).join('').trim();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qs = new URLSearchParams(location.search), room = (qs.get('r') || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
const net = RenNet(qs.get('d'));
const main = $('main');
if (!net || !room) { main.innerHTML = '<div class="msg"><b class="err">Fel länk</b><span>Skanna QR-koden på tv:n igen.</span></div>'; throw 0; }
const KEY = 'renracet-me2-' + room;
let myPl = null, names = null, keys = [], state = null, me = null, live = false, editing = false;
try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && /^[a-z0-9]{6,20}$/.test(v.key) && cleanName(v.name)) me = Object.assign(v, { name: cleanName(v.name) }); } catch (e) {}
const myId = () => me ? keys.indexOf(me.key) : -1;

let count = 0, sent = 0, busy = false, runKey = '', lastView = '';
function tapPath() { return `rooms/${room}/taps/${state.stage}-${state.run}/${myId()}`; }
setInterval(() => {
  if (busy || !state || !me || state.warm || state.status !== 'running' || count === sent) return;
  busy = true; const c = count;
  net.put(tapPath(), c).then(() => { sent = c; }).catch(() => {}).finally(() => { busy = false; });
}, 125); // the steps since last time go together, eight times a second
function beat() { if (me) net.put(`rooms/${room}/players/${me.key}`, { name: me.name, j: me.j, t: { '.sv': 'timestamp' }, n: Math.random() }).catch(() => {}); }
setInterval(beat, 4000);
const clk = () => net.sync(`rooms/${room}/clock/${me ? me.key : 'x' + Math.random().toString(36).slice(2, 8)}`);
setTimeout(clk, 500); setInterval(clk, 60000);

const arr = v => Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v).sort((a, b) => a - b).map(k => v[k]) : [];
const inRace = () => state && myId() >= 0 && arr(state.runners).map(Number).includes(myId());

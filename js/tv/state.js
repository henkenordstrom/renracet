// Inställningar (S), sparning och turneringslogik: kval, seedning av heat, finaler.
document.querySelectorAll('.ver').forEach(e => { e.textContent = VERSION; });
const KEY = 'renracet-v1';
// Firebase-databasen som TV:n kopplar upp mot om ingen annan adress har angetts. Adressen är inte hemlig (den finns i varje spelar-QR),
// skyddet är rumsnyckeln och reglerna i FIREBASE-REGLER.md. Används inte när sidan körs lokalt, så att testerna aldrig rör den riktiga databasen.
const DEFAULT_DB = 'renracet-default-rtdb.europe-west1.firebasedatabase.app';
const defaultDb = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '' : DEFAULT_DB;
const HC = () => Math.min(10, Math.max(2, S.hc || 5)), PER = () => Math.min(12, Math.max(2, S.per || 5));
const SAMPLE = ['Anna','Björn','Cecilia','David','Elin','Fredrik','Greta','Hampus','Ida','Johan','Karin','Lars','Maja','Nils','Olivia','Per','Rebecka','Simon','Tove','Viktor'];
const COLORS = ['#c62f3a','#1f6b4c','#e9b43c','#2f6fb3','#8e3ea8','#e0702a','#17867f','#b0346b','#5b6b2e','#3c4fa0','#a8452a','#2b8a3e'];
const $ = id => document.getElementById(id);
// names: at most 10 characters, no control or invisible characters, no < > and single spaces (shown as plain text everywhere)
const NAMEMAX = 10, cleanName = s => Array.from(String(s ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, NAMEMAX).join('').trim();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let S;
function fresh(names) { return { names, sample: false, heats: [], res: {} }; }
function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && Array.isArray(v.names)) return v; } catch (e) {}
  return null;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function drawHeats() {
  const all = shuffle(S.names.map((_, i) => i)), cap = single() ? 30 : 60;
  S.pool = all.slice(0, cap); S.out = all.slice(cap); S.times = {}; S.res = {}; S.heats = null; S.gone = {}; S.ctrlK = {}; S.drawn = {};
}

// the running order: a qualifier with everyone, seeded heats, then the C, B and A finals
const one = () => single();
// a reindeer taken out in the emergency list (S.gone) stays in old results but runs no more races
const gone = id => !!(S.gone && S.gone[id]), notGone = ids => ids.filter(id => !gone(id));
const pool = () => notGone(S.pool || []);
function heatsArr() {
  if (one()) return [pool()];
  const n = HC(), hs = Array.from({ length: n }, () => []);
  (S.res.q || []).forEach((id, r) => { const round = Math.floor(r / n), p = r % n; hs[round % 2 ? n - 1 - p : p].push(id); });
  return hs;
}
// how many reindeer reach each final with n runners in h heats, and the number of heats that suggests itself (about one per five)
function finalsFor(n, h) { const hs = Array(h).fill(0); for (let r = 0; r < n; r++) { const round = Math.floor(r / h), p = r % h; hs[round % 2 ? h - 1 - p : p]++; } return [hs.reduce((a, x) => a + Math.min(2, x), 0), hs.reduce((a, x) => a + Math.max(0, Math.min(4, x) - 2), 0), hs.reduce((a, x) => a + Math.max(0, x - 4), 0)]; }
function hcSuggest(n) { let h = Math.max(2, Math.min(10, Math.round(n / 5))); while (h > 2 && !finalsFor(n, h)[2]) h--; return h; }
const heatOfRank = r => { const n = HC(), round = Math.floor(r / n), p = r % n; return round % 2 ? n - 1 - p : p; };
const heatsDone = () => !one() && !!S.res.q && heatsArr().every((h, i) => !notGone(h).length || S.res['h' + i]);
function stages() {
  if (!S.pool) return [];
  if (one()) return ['h0'];
  const hs = heatsArr().map((_, i) => 'h' + i), fin = ['c', 'b', 'a'];
  return ['q'].concat(hs, heatsDone() ? fin.filter(k => S.res[k] || field(k).length) : fin);
}
const stageName = k => k === 'q' ? 'Kvalet' : k === 'a' ? 'A-finalen' : k === 'b' ? 'B-finalen' : k === 'c' ? 'C-finalen' : one() ? 'Loppet' : 'Heat ' + (+k.slice(1) + 1);
const minPlayers = () => one() ? 1 : HC();
const regPhase = () => !!(net && !S.keys);
function field(k) {
  if (k === 'q') return pool();
  if (k[0] === 'h') return notGone(heatsArr()[+k.slice(1)] || []);
  if (!heatsDone()) return [];
  const rs = heatsArr().map((_, i) => S.res['h' + i] || []);
  const sl = k === 'a' ? [0, 2] : k === 'b' ? [2, 4] : [4, 99];
  return notGone(rs.flatMap(r => r.slice(sl[0], sl[1])));
}
const current = () => regPhase() ? null : stages().find(k => !S.res[k] && field(k).length) || null;
const nm = id => S.names[id] ?? '?';
const ord = n => n + (n === 1 || n === 2 ? ':a' : ':e');
const finished = () => !regPhase() && !!S.pool && !current() && stages().some(s => S.res[s]);

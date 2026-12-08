// Helskärm, tänd skärm och varning innan man lämnar sidan mitt i ett lopp.
// ---------- helskärm och tänd skärm ----------
const de = document.documentElement, fsOk = !!(de.requestFullscreen || de.webkitRequestFullscreen);
const inFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement) || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function fsBtn() { $('fs').hidden = inFs(); }
$('fs').onclick = () => {
  if (fsOk) { const r = de.requestFullscreen ? de.requestFullscreen({ navigationUI: 'hide' }) : de.webkitRequestFullscreen(); if (r && r.catch) r.catch(() => {}); lock(); return; }
  const h = $('fsh'); h.innerHTML = h.innerHTML ? '' : '<div class="hint"><b>Helskärm på iPhone:</b> tryck på Dela-knappen <b>⬆︎</b> och välj <b>Lägg till på hemskärmen</b>. Öppna sedan Renracet från ikonen på hemskärmen, så försvinner adressfältet.</div>';
};
['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, fsBtn));
fsBtn();
let wl = null;
async function lock() { try { if (navigator.wakeLock && !wl && document.visibilityState === 'visible') { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) {} }
document.addEventListener('pointerdown', lock, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lock(); });
addEventListener('beforeunload', e => { if (state && inRace() && /countdown|running/.test(state.status)) { e.preventDefault(); e.returnValue = ''; } });

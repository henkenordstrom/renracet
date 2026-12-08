// Bakgrundsmusik: en mp3 som sparas i webbläsaren (IndexedDB) och spelas mellan loppen. Tystnar mjukt när ett lopp startar.
const bgm = $('bgm'); let musUrl = '', musHold = 0, musTry = 0;
function idb(mode, fn) {
  return new Promise((res, rej) => {
    const o = indexedDB.open('renracet', 1);
    o.onupgradeneeded = () => o.result.createObjectStore('files');
    o.onerror = () => rej(o.error);
    o.onsuccess = () => { const tx = o.result.transaction('files', mode), r = fn(tx.objectStore('files')); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); };
  });
}
function musSet(f) {
  if (musUrl) URL.revokeObjectURL(musUrl);
  musUrl = f && f.blob ? URL.createObjectURL(f.blob) : '';
  if (musUrl) bgm.src = musUrl; else bgm.removeAttribute('src');
  $('mus-note').textContent = musUrl ? `Vald: ${f.name}. Musiken startar när du har klickat någonstans på sidan.` : 'Ingen musik vald.';
}
function musInit() {
  $('mus-on').checked = S.musOn !== false; $('mus-vol').value = S.musVol ?? 50;
  $('mus-on').onchange = () => { S.musOn = $('mus-on').checked; save(); };
  $('mus-vol').oninput = () => { S.musVol = +$('mus-vol').value; save(); };
  $('mus-file').onchange = () => {
    const file = $('mus-file').files[0]; if (!file) return;
    const f = { blob: file, name: file.name };
    idb('readwrite', st => st.put(f, 'music')).catch(() => { $('mus-note').textContent = 'Kunde inte spara filen i webbläsaren, den spelas bara tills sidan laddas om.'; });
    musSet(f); musTry = Date.now() + 8000; $('mus-file').value = '';
  };
  $('mus-test').onclick = () => { musTry = musTry > Date.now() ? 0 : Date.now() + 15000; };
  $('mus-del').onclick = () => { idb('readwrite', st => st.delete('music')).catch(() => {}); musSet(null); };
  idb('readonly', st => st.get('music')).then(musSet).catch(() => {});
}
// fades towards the right volume ten times a second
setInterval(() => {
  const want = !!musUrl && (musTry > Date.now() || (S.musOn !== false && !race && Date.now() > musHold));
  const target = want ? (S.musVol ?? 50) / 100 : 0, v = bgm.volume, d = .04;
  if (want && bgm.paused) bgm.play().catch(() => {});
  bgm.volume = Math.abs(target - v) <= d ? target : v + Math.sign(target - v) * d;
  if (!want && bgm.volume === 0 && !bgm.paused) bgm.pause();
}, 100);

// Tryck i takt: takten på TV:n (trummor, bjällror, blinkande ram) på den gemensamma klockan.
// ---------- takt på TV:n (gemensam klocka med mobilerna) ----------
const BP = 500; let beatN = 0;
function beatPulse() {
  if (!race || !race.beatAt) return;
  const x = (net.now() - race.beatAt) / BP, ph = x - Math.floor(x), a = Math.max(0, 1 - ph * 2.5), dn = Math.floor(x + .001) % 4 === 0;
  ctx.save(); ctx.lineWidth = 6 + 10 * a; ctx.strokeStyle = `rgba(60,207,127,${.15 + .75 * a})`; ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, W - ctx.lineWidth, H - ctx.lineWidth);
  const r = 16 + 14 * a; ctx.fillStyle = dn ? `rgba(60,207,127,${.55 + .45 * a})` : `rgba(42,160,95,${.35 + .65 * a})`;
  ctx.beginPath(); ctx.arc(W / 2, 48, r, 0, 6.3); ctx.fill(); ctx.restore();
}
function drum(ac, out, t, kind, v) {
  if (kind === 'kick') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .15); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g); g.connect(out); o.start(t); o.stop(t + .3); return; }
  const len = kind === 'snare' ? .18 : .05, b = ac.createBuffer(1, Math.round(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, kind === 'snare' ? 2 : 4);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = kind === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'snare' ? 1800 : 7000; g.gain.value = v;
  s.connect(f); f.connect(g); g.connect(out); s.start(t);
}
setInterval(() => {
  if (!race || !race.beatAt || S.sound === false || race.order.length >= race.runners.length) return;
  const ac = audio(); if (!ac) return;
  const now = net.now(), dl = S.adelay || 0;
  if (!race.bOut) { race.bOut = ac.createGain(); race.bOut.gain.value = .55; race.bOut.connect(ac.destination); }
  while (true) {
    const bt = race.beatAt + beatN * BP - dl, wait = (bt - now) / 1000;
    if (wait > .2) break;
    if (wait > -.02) {
      const t = ac.currentTime + Math.max(0, wait), o = race.bOut, n = beatN;
      if (n < 0) { if (n >= -6 && n % 2 === 0) bell(ac, o, n === -2 ? 1046.5 : 784, t, .12); }
      else {
        drum(ac, o, t, n % 2 ? 'snare' : 'kick', n % 2 ? .35 : .9);
        jingle(ac, o, t, .22); jingle(ac, o, t + BP / 2000, .12);
        if (n % 8 === 0) bell(ac, o, 1046.5, t, .07);
      }
    }
    beatN++;
  }
}, 25);

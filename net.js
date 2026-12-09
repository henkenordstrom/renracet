// Small client for the Firebase Realtime Database REST API: no SDK, no keys.
// The database rules (FIREBASE-REGLER.md) only allow rooms/<long secret from the QR code>/..., nothing can be listed.
window.RenNet = function (host) {
  host = String(host || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!/^[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(host) && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return null;
  const base = (/^(localhost|127)/.test(host) ? 'http://' : 'https://') + host;
  const url = p => `${base}/${p}.json`;
  // a request that hangs on a poor network must not block the ones after it
  const send = (m, p, v, ms) => {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms || 5000);
    return fetch(url(p), { method: m, body: v === undefined ? undefined : JSON.stringify(v), signal: ac.signal, cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(e => { throw e.name === 'AbortError' ? new Error('svarade inte i tid') : e; })
      .finally(() => clearTimeout(tm));
  };
  // server clock: off is how far Firebase's clock is ahead of this device's, worked out from the fastest of a few round trips
  let off = 0, synced = false;
  async function sync(p) {
    let best = null;
    for (let i = 0; i < 6; i++) {
      try {
        const a = Date.now(); let v = await send('PUT', p, { '.sv': 'timestamp' }, 3000); const b = Date.now();
        if (typeof v !== 'number') v = await send('GET', p, undefined, 3000);
        if (typeof v === 'number' && (!best || b - a < best.rtt)) best = { rtt: b - a, off: v - (a + b) / 2 };
      } catch (e) {}
    }
    if (best) { off = best.off; synced = true; }
    return synced;
  }
  return {
    host, sync, now: () => Date.now() + off, get synced() { return synced; },
    put: (p, v) => send('PUT', p, v),
    patch: (p, v) => send('PATCH', p, v),
    get: (p, ms) => send('GET', p, undefined, ms),
    del: p => send('DELETE', p),
    // keeps a local copy of a path up to date and calls fn(copy) on every change
    listen(p, fn, onState) {
      let data = null, es = null, closed = false;
      const apply = (path, v, merge) => {
        const ks = path.split('/').filter(Boolean);
        if (!ks.length) { data = merge ? Object.assign({}, data || {}, v) : v; return; }
        if (!data || typeof data !== 'object') data = {};
        let o = data;
        for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
        const k = ks[ks.length - 1];
        if (merge) o[k] = Object.assign({}, o[k] || {}, v); else if (v === null) delete o[k]; else o[k] = v;
      };
      const open = () => {
        if (closed) return;
        es = new EventSource(url(p));
        es.onopen = () => onState && onState(true);
        es.addEventListener('put', e => { const m = JSON.parse(e.data); apply(m.path, m.data, false); fn(data); });
        es.addEventListener('patch', e => { const m = JSON.parse(e.data); apply(m.path, m.data, true); fn(data); });
        es.onerror = () => { onState && onState(false); if (es.readyState === 2) { es.close(); setTimeout(open, 1500); } };
      };
      open();
      // phones kill live connections when the screen sleeps without telling the page: reconnect when it wakes
      const wake = () => { if (document.visibilityState === 'visible' && !closed) { es && es.close(); open(); } };
      document.addEventListener('visibilitychange', wake);
      addEventListener('pageshow', wake); addEventListener('online', wake);
      return { close() { closed = true; es && es.close(); document.removeEventListener('visibilitychange', wake); }, reopen() { if (!closed) { es && es.close(); open(); } } };
    }
  };
};

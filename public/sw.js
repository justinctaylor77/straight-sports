// Service worker: app shell cache-first, API network-first (offline fallback: flagged + age-capped since v1.7.2), logos stale-while-revalidate.
const VERSION = 'ss-v38';
const IMG = 'scfb-img-cors';
const SHELL = ['/', '/index.html', '/styles.css?v=38', '/app.js?v=38', '/lib.js', '/gamecast.js?v=38', '/scorecard.js?v=38', '/plays.js?v=38', '/whoplay.js?v=38', '/bigplay.js?v=38', '/sync.js?v=38', '/picker.js?v=38', '/anim.js?v=18', '/teamtheme.js', '/backdrop.js', '/catalog.js', '/lists.js?v=38', '/watch.js', '/people.js?v=38', '/logotone.js?v=38', '/fuzzy.js?v=38', '/hsfb.js?v=38', '/aliases.js?v=38', '/fonts/barlow-condensed-600.woff2', '/fonts/barlow-condensed-700.woff2', '/fonts/barlow-condensed-800.woff2', '/fonts/caveat-latin-700-normal.woff2', '/manifest.webmanifest', '/icons/mark-96.png?v=38', '/icons/mark-192.png?v=38', '/icons/logo-full-640.png?v=38', '/icons/apple-touch-icon.png?v=38', '/icons/favicon-32.png?v=38', '/icons/favicon-16.png?v=38', '/icons/icon-maskable-512.png?v=38', '/favicon.ico?v=38', '/icons/icon-192.png?v=38', '/icons/icon-512.png?v=38'];
// Cache each shell file on its own: one failing file must not stop the new version from installing (a stuck install = users stay on old code).
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== IMG).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin && url.pathname.startsWith('/api/sync')) return; // backups: never cached, never served stale
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) { e.respondWith(apiFetch(e.request)); return; }
  if (url.hostname.endsWith('espncdn.com')) {
    // v1.5.0: logos are fetched in CORS mode (ESPN sends Access-Control-Allow-Origin: *) so the page can measure their contrast;
    // a CORS response also satisfies plain <img> requests. New cache name so no old opaque entries are served to crossorigin images.
    const req = new Request(e.request.url, { mode: 'cors', credentials: 'omit' });
    e.respondWith(caches.open(IMG).then(async (c) => { const hit = await c.match(req); const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit || fetch(e.request)); return hit || net; }));
    return;
  }
  if (url.origin === location.origin) {
    // network-first for the shell so updates land quickly; cache fallback offline
    e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/index.html'))));
  }
});

// v1.7.2 "Fresh Start": API calls go to the network first. Each good response is saved with the time it was saved
// (X-SW-Saved-At). On a network error a saved copy is used only if it is at most API_MAX_AGE_MS old, and it is never passed
// off as fresh: it carries X-SW-Stale: 1 + X-SW-Saved-At, and the app shows "Offline — showing saved data from <time>".
// Older copies are dropped and the app gets a 503 { error: 'offline' } instead.
const API_MAX_AGE_MS = 6 * 3600e3;
const OFFLINE = () => new Response(JSON.stringify({ error: 'offline' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
async function apiFetch(req) {
  let r;
  try { r = await fetch(req); } catch (err) { return savedCopy(req); }
  if (r.ok) {
    try {
      const h = new Headers(r.headers); h.set('X-SW-Saved-At', new Date().toISOString());
      const body = await r.clone().arrayBuffer();
      const c = await caches.open(VERSION); await c.put(req, new Response(body, { status: r.status, statusText: r.statusText, headers: h }));
    } catch { /* quota / opaque: just don't save */ }
  }
  return r;
}
async function savedCopy(req) {
  const c = await caches.open(VERSION);
  const hit = await c.match(req);
  if (!hit) return OFFLINE();
  const saved = Date.parse(hit.headers.get('X-SW-Saved-At') || '');
  if (!saved || Date.now() - saved > API_MAX_AGE_MS) { await c.delete(req); return OFFLINE(); }
  const h = new Headers(hit.headers); h.set('X-SW-Stale', '1');
  return new Response(await hit.arrayBuffer(), { status: 200, headers: h });
}

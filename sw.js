// Dome Capture service worker: lets the app open without network once it has been loaded.
// Network first (so updates arrive at once), cache only as the offline fallback. Photos are never cached here
// (they live in IndexedDB). Versioned cache per build; old caches are deleted on activate.
// Escape hatch: open the page with ?nosw=1 (unregisters this worker and drops its caches).
const CACHE = 'dome-capture-1e3c16fc';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png', './favicon.png'];

self.addEventListener('install', e => {
  // one missing file must not break the install
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(new Request(a, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (req.method !== 'GET' || url.origin !== location.origin || /[?&]nosw=1/.test(url.search) || url.pathname.endsWith('/sw.js')) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')).then(r => r || Response.error()))
  );
});

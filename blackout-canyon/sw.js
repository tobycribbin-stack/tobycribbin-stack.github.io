// Newest version first; the saved copy is only used when there is no internet.
const CACHE = 'blackout-canyon';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || (u.origin !== location.origin && u.host !== 'cdn.jsdelivr.net')) return;
  const own = u.origin === location.origin;
  e.respondWith(fetch(e.request.url, own ? { cache: 'no-cache' } : {}).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(CACHE).then(s => s.put(e.request.url, c)); }
    return r;
  }).catch(() => caches.open(CACHE).then(s => s.match(e.request.url)).then(r => r || Response.error())));
});

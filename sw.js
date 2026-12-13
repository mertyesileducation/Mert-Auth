// Auth Easy: çevrimdışı önbellek
const CACHE = 'auth-easy-v1';
const FILES = ['./', 'index.html', 'app.html', 'app.js', 'totp.js', 'style.css', 'icon.svg', 'manifest.webmanifest', 'vendor/jsQR.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
// Önce ağ, olmazsa önbellek: güncellemeler hemen gelir, internet yoksa uygulama yine açılır.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

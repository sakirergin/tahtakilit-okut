// TahtaKilit PIN: sayfa telefona kaydedilir, internetsiz açılır (önce önbellek)
const CACHE = 'tkpin-v1';
const FILES = ['./', './index.html', './pin.js', './manifest.json', './icon.svg', './icon-180.png', './icon-512.png', './jsQR.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((res) => {
    const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res;
  }).catch(() => caches.match('./index.html'))));
});

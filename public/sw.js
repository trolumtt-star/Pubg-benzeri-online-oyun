// Son Bölge service worker: büyük dosyaları önbellekte tutar, oyun kodunu her zaman güncel alır
const CACHE = 'son-bolge-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin || url.pathname.startsWith('/ws')) return;
  const big = /^\/(lib|assets|icons)\//.test(url.pathname);
  if (big) {
    // önce önbellek, yoksa ağ
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(r => r || fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }))));
  } else {
    // önce ağ (güncel kod), ağ yoksa önbellek
    e.respondWith(fetch(req).then(res => { if (res.ok) { const cl = res.clone(); caches.open(CACHE).then(c => c.put(req, cl)); } return res; }).catch(() => caches.match(req).then(r => r || caches.match('/'))));
  }
});

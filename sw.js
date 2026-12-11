/* HoverLab · sw.js (service worker) — kaynak: src/pwa/sw.js; kökteki sw.js `npm run build` ile üretilir, doğrudan düzenleme.
 * Güncelleme ilkesi:
 *   - Sayfanın kendisi (index.html) İNTERNET VARKEN HER ZAMAN AĞDAN gelir; önbellek yalnız internet yokken kullanılır.
 *     Böylece siteye gönderilen her değişiklik bir sonraki açılışta görünür.
 *   - Diğer dosyalar (three.js, simgeler, yazı tipleri) önbellekten hemen verilir, arkada tazelenir.
 *   - Ders PDF'leri ve şekilleri (assets/dersler/) önbelleğe alınmaz; uygulama hafif kalır.
 *   - CACHE adı sürüm + içerik özetidir; build her değişiklikte yeni ad yazar, eski önbellekler silinir. */
'use strict';
const CACHE = 'hoverlab-v2.30.0-1aaa6eb4c2-desktop';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './vendor/three.min.js', './assets/favicon.svg', './assets/app/icon-192.png', './assets/app/icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();   // sayfa zaten ağdan geldiği için yeni işçi beklemeden devreye girebilir
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('hoverlab-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Sayfa sürümünü sorar: açık sayfa eskiyse "Yeni sürüm hazır" uyarısı gösterir
self.addEventListener('message', e => { if (e.data === 'VERSION' && e.source) e.source.postMessage({ version: CACHE }); });

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.cache === 'no-store' && r.mode !== 'navigate') return;
  const u = new URL(r.url);
  if (u.origin === location.origin && u.pathname.includes('/assets/dersler/')) return;
  if (r.mode === 'navigate') {
    const cached = () => caches.match('./index.html').then(x => x || caches.match('./'));
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return res; }
      return res.status >= 500 ? cached().then(x => x || res) : res;   // sunucu hatasında da önbellekteki sürüm
    }).catch(() => cached().then(x => x || Response.error())));
    return;
  }
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});

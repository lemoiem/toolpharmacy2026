// TOOLPHARMACY — Service Worker
// Mỗi lần CẬP NHẬT NỘI DUNG file index.html, hãy đổi số bản dưới đây (v1 -> v2 -> v3...)
// để trình duyệt biết xoá cache cũ và tải bản mới.
const CACHE_NAME = 'toolpharmacy-v1';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Stale-while-revalidate: trả ngay bản trong cache (nhanh + chạy được khi mất mạng),
// đồng thời âm thầm tải bản mới nhất từ mạng để cập nhật cache cho lần sau.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && event.request.url.startsWith(self.location.origin)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => cached); // mất mạng -> dùng bản cache

      return cached || network;
    })
  );
});

// Gỡ service worker của bản TOOLPHARMACY cũ (toolpharmacy-v*).
// Máy đã cài bản cũ sẽ tải tệp này khi kiểm tra cập nhật: xoá bộ đệm cũ, tự huỷ đăng ký, tải lại trang.
// Bản mới dùng sw.js. Có thể xoá tệp này sau khi mọi máy đã chuyển sang bản mới.
self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('toolpharmacy-') === 0; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () {
      return self.registration.unregister();
    }).then(function () {
      return self.clients.matchAll({ type: 'window' });
    }).then(function (clients) {
      clients.forEach(function (c) { c.navigate(c.url); });
    })
  );
});

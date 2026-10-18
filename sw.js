/* Service worker. Tăng CACHE_VERSION mỗi khi đổi dữ liệu hoặc mã nguồn. */
var CACHE_VERSION = 'cp-pn-1.0.0';
var CDN_CACHE = 'cp-pn-cdn-1';

var SHELL = [
  './', 'index.html', 'manifest.webmanifest',
  'css/base.css', 'css/theme-phuong-nam.css',
  'js/calc-core.js', 'js/core.js',
  'js/modules/thu-vien.js', 'js/modules/cong-cu.js', 'js/modules/than.js', 'js/modules/nhan-trac.js', 'js/modules/nguon.js',
  'data/thu-vien.json', 'data/tai-lieu-tham-khao.json', 'data/phan-do-gfr.json',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  // 15 tài liệu gốc (giữ nguyên, không sửa)
  'acr-2026-osteoarthritis.html', 'ada-easd-2026-dai-thao-duong-tip-2.html', 'aha-acc-ada-ckm-syndrome-2026.html',
  'ash-2026-iron-deficiency.html', 'azithromycin-du-phong-mo-lay-thai.html', 'cap-nhat-esc-2026-suy-tim.html',
  'idsa-2026-gram-am-khang-thuoc.html', 'Lipitor_Tai_lieu_thong_tin_thuoc.html', 'Meronem_IV_Tai_lieu_thong_tin_thuoc.html',
  'nhiem-trung-da-mo-mem-staphylococcus-aureus.html', 'so-sanh-carbapenem-duoc-ly-lam-sang.html',
  'so-sanh-fluoroquinolone-duoc-ly-lam-sang.html', 'so-sanh-macrolid-duoc-ly-lam-sang.html',
  'so-sanh-ppi-duoc-ly-lam-sang.html', 'statin-7-so-sanh-duoc-ly-lam-sang.html'
];

// Thư viện CDN mà các tài liệu gốc dùng: lưu sẵn theo kiểu "cố gắng hết sức" (lỗi thì bỏ qua)
var CDN = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js',
  'https://cdn.jsdelivr.net/npm/alpinejs@3.13.5/dist/cdn.min.js',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE_VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () {
      return caches.open(CDN_CACHE).then(function (c) {
        return Promise.all(CDN.map(function (u) {
          return fetch(u, { mode: 'no-cors' }).then(function (r) { return c.put(u, r); }).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_VERSION && k !== CDN_CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // Cùng nguồn: stale-while-revalidate (trả bản đệm ngay, cập nhật ngầm)
    e.respondWith(caches.open(CACHE_VERSION).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req).then(function (r) {
          if (r && r.ok) c.put(req, r.clone());
          return r;
        }).catch(function () { return hit || Response.error(); });
        return hit || net;
      });
    }));
    return;
  }

  // Khác nguồn (CDN, phông chữ): ưu tiên bộ đệm, không có thì lấy mạng rồi lưu
  e.respondWith(caches.open(CDN_CACHE).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
        return r;
      });
    });
  }));
});

/* core.js — khung ứng dụng: nạp dữ liệu, định tuyến theo hash, tiện ích dùng chung, trình xem tài liệu.
 * Mỗi module trong js/modules/ gọi CP.register(tên, { init(container, ctx) }) và chỉ sửa DOM trong container của mình.
 * KHÔNG lưu dữ liệu bệnh nhân: không localStorage, không IndexedDB, không gửi lên server. */
(function () {
  'use strict';

  var DATA_FILES = {
    thuVien: 'data/thu-vien.json',
    taiLieu: 'data/tai-lieu-tham-khao.json',
    phanDoGfr: 'data/phan-do-gfr.json'
  };
  var modules = {};
  var data = null;

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function alertBox(kind, items) {
    if (!items || !items.length) return '';
    var icon = kind === 'err' ? '⛔' : kind === 'warn' ? '⚠️' : 'ℹ️';
    return '<div class="alert ' + kind + '" role="' + (kind === 'err' ? 'alert' : 'note') + '"><span aria-hidden="true">' + icon + '</span>' +
      (items.length === 1 ? '<div>' + esc(items[0]) + '</div>' :
        '<ul>' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>') + '</div>';
  }

  function statusBadge(dataset) {
    return dataset && dataset.status === 'verified'
      ? '<span class="badge-ok">Đã đối chiếu</span>'
      : '<span class="badge-unv">Chưa kiểm chứng</span>';
  }

  function legalNote() {
    return '<div class="legal">Công cụ hỗ trợ quyết định, không thay thế phán đoán lâm sàng; người dùng là người duyệt cuối. ' +
      'Ứng dụng tính toán hoàn toàn trên máy, không lưu và không gửi dữ liệu bệnh nhân. ' +
      'Dữ liệu sức khỏe là dữ liệu cá nhân nhạy cảm (Nghị định 13/2023/NĐ-CP); đơn vị triển khai chịu trách nhiệm pháp lý và nên đối chiếu với bộ phận pháp chế.</div>';
  }

  function loadData() {
    var keys = Object.keys(DATA_FILES);
    return Promise.all(keys.map(function (k) {
      return fetch(DATA_FILES[k]).then(function (r) {
        if (!r.ok) throw new Error(DATA_FILES[k] + ': HTTP ' + r.status);
        return r.json();
      });
    })).then(function (arr) {
      var out = {};
      keys.forEach(function (k, i) { out[k] = arr[i]; });
      return out;
    });
  }

  // ---------- Trình xem tài liệu ----------
  var viewer, frame, vTitle, vOpen, lastFocus;
  function openViewer(rec) {
    lastFocus = document.activeElement;
    vTitle.textContent = rec.title;
    vOpen.href = rec.file;
    if (frame.getAttribute('src') !== rec.file) frame.setAttribute('src', rec.file);
    viewer.hidden = false;
    document.body.classList.add('cp-viewing');
    document.title = rec.title + ' · ClinPharmAI Phương Nam';
    viewer.querySelector('[data-viewer-close]').focus();
  }
  function closeViewer() {
    if (viewer.hidden) return;
    viewer.hidden = true;
    document.body.classList.remove('cp-viewing');
    document.title = 'ClinPharmAI Phương Nam';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  // ---------- Định tuyến ----------
  var ROUTES = [
    { re: /^\/?$/, tab: 'thu-vien', mod: 'thuVien' },
    { re: /^\/cong-cu\/?$/, tab: 'cong-cu', mod: 'congCu' },
    { re: /^\/cong-cu\/than\/?$/, tab: 'cong-cu', mod: 'than' },
    { re: /^\/cong-cu\/nhan-trac\/?$/, tab: 'cong-cu', mod: 'nhanTrac' },
    { re: /^\/nguon\/?$/, tab: 'nguon', mod: 'nguon' }
  ];
  var currentKey = null;

  function route() {
    var path = (location.hash || '#/').slice(1).split('?')[0];
    var m = path.match(/^\/xem\/([\w-]+)$/);
    if (m) {
      var rec = data.thuVien.records.filter(function (r) { return r.id === m[1]; })[0];
      if (rec) {
        if (currentKey === null) render('thuVien', 'thu-vien');
        openViewer(rec);
        return;
      }
    }
    closeViewer();
    var r = ROUTES.filter(function (x) { return x.re.test(path); })[0] || ROUTES[0];
    render(r.mod, r.tab);
  }

  function render(modName, tab) {
    var view = document.getElementById('view');
    if (currentKey === modName && view.childNodes.length) return; // giữ nguyên nội dung khi đóng trình xem
    currentKey = modName;
    document.querySelectorAll('.tabbar a').forEach(function (a) {
      if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    view.innerHTML = '';
    var box = document.createElement('div');
    view.appendChild(box);
    var mod = modules[modName];
    if (!mod) { box.innerHTML = alertBox('err', ['Không tìm thấy module ' + modName + '.']); return; }
    mod.init(box, ctx);
    window.scrollTo(0, 0);
  }

  function updateNet() {
    var el = document.getElementById('net-status');
    if (!el) return;
    var on = navigator.onLine;
    el.textContent = on ? 'Trực tuyến' : 'Ngoại tuyến';
    el.classList.toggle('off', !on);
  }

  var ctx = {
    get data() { return data; },
    norm: norm, esc: esc, alertBox: alertBox, statusBadge: statusBadge, legalNote: legalNote,
    calc: window.CalcCore
  };

  window.CP = {
    register: function (name, mod) { modules[name] = mod; },
    start: function () {
      viewer = document.getElementById('cp-viewer');
      frame = document.getElementById('cp-viewer-frame');
      vTitle = document.getElementById('cp-viewer-title');
      vOpen = document.getElementById('cp-viewer-open');
      viewer.querySelector('[data-viewer-close]').addEventListener('click', function () {
        if (history.length > 1 && /^#\/xem\//.test(location.hash)) history.back();
        else location.hash = '#/';
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !viewer.hidden) viewer.querySelector('[data-viewer-close]').click();
      });
      window.addEventListener('online', updateNet);
      window.addEventListener('offline', updateNet);
      updateNet();

      loadData().then(function (d) {
        data = d;
        window.addEventListener('hashchange', route);
        route();
      }).catch(function (err) {
        document.getElementById('view').innerHTML = alertBox('err', [
          'Không nạp được dữ liệu (' + err.message + ').',
          'Nếu đang mở tệp trực tiếp (file://), hãy chạy qua máy chủ web: mở thư mục dự án và chạy "python -m http.server 8080", rồi vào http://localhost:8080.'
        ]);
      });
    }
  };
})();

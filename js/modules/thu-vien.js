/* Module Thư viện: tìm kiếm không phân biệt dấu + lọc theo nhóm. Chỉ sửa DOM trong container. */
(function () {
  'use strict';
  var ICONS = {
    'huong-dan': '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
    'so-sanh': '<path d="M3 3v18h18"/><path d="M8 17V9M13 17V5M18 17v-6"/>',
    'thong-tin-thuoc': '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    'infographic': '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>'
  };

  function init(box, ctx) {
    var lib = ctx.data.thuVien;
    var esc = ctx.esc, norm = ctx.norm;
    var state = { q: '', cat: '' };
    var index = lib.records.map(function (r) {
      return { rec: r, hay: norm([r.title, r.subtitle, (r.tags || []).join(' ')].join(' ')) };
    });
    var catLabel = {};
    lib.categories.forEach(function (c) { catLabel[c.id] = c.label; });

    box.innerHTML =
      '<div class="search">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<label class="sr-only" for="tv-q">Tìm tài liệu</label>' +
      '<input id="tv-q" type="search" autocomplete="off" placeholder="Tìm: suy tim, carbapenem, statin, khang sinh…">' +
      '<button type="button" class="clear" aria-label="Xoá tìm kiếm" hidden>×</button></div>' +
      '<div class="chips" role="group" aria-label="Lọc theo nhóm">' +
      '<button type="button" class="chip" data-cat="" aria-pressed="true">Tất cả</button>' +
      lib.categories.map(function (c) {
        return '<button type="button" class="chip" data-cat="' + esc(c.id) + '" aria-pressed="false">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      '<div class="tv-results"></div>' +
      '<p class="small muted" style="margin-top:18px">Danh mục v' + esc(lib.version) + ' · cập nhật ' + esc(lib.updated) +
      '. Nội dung chuyên môn và nguồn trích dẫn nằm trong từng tài liệu.</p>' + ctx.legalNote();

    var q = box.querySelector('#tv-q');
    var clear = box.querySelector('.clear');
    var out = box.querySelector('.tv-results');

    function draw() {
      var terms = norm(state.q).split(/\s+/).filter(Boolean);
      var hits = index.filter(function (x) {
        if (state.cat && x.rec.category !== state.cat) return false;
        return terms.every(function (t) { return x.hay.indexOf(t) !== -1; });
      }).map(function (x) { return x.rec; });

      if (!hits.length) {
        out.innerHTML = '<div class="empty">Không tìm thấy tài liệu phù hợp với “' + esc(state.q) + '”.</div>';
        return;
      }
      var html = '';
      lib.categories.forEach(function (c) {
        var items = hits.filter(function (r) { return r.category === c.id; });
        if (!items.length) return;
        html += '<section class="lib-group"><h3>' + esc(c.label) + ' (' + items.length + ')</h3><div class="lib-list">' +
          items.map(function (r) {
            return '<a class="lib-item" href="#/xem/' + esc(r.id) + '">' +
              '<span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[r.category] || '') + '</svg></span>' +
              '<span><span class="t">' + esc(r.title) + '</span><span class="s" style="display:block">' + esc(r.subtitle) + '</span>' +
              '<span class="tags">' + (r.tags || []).slice(0, 4).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</span></span></a>';
          }).join('') + '</div></section>';
      });
      out.innerHTML = html;
    }

    q.addEventListener('input', function () { state.q = q.value; clear.hidden = !q.value; draw(); });
    clear.addEventListener('click', function () { q.value = ''; state.q = ''; clear.hidden = true; draw(); q.focus(); });
    box.querySelector('.chips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      state.cat = b.getAttribute('data-cat');
      box.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      draw();
    });
    draw();
  }

  CP.register('thuVien', { init: init });
})();

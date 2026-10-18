/* Module Công cụ: danh sách công cụ tính. */
(function () {
  'use strict';
  var TOOLS = [
    { href: '#/cong-cu/than', title: 'Chức năng thận', sub: 'eGFR CKD-EPI 2021, độ thanh thải creatinine Cockcroft–Gault, Schwartz cạnh giường (trẻ em), phân độ GFR', tags: ['µmol/L', 'mg/dL'] },
    { href: '#/cong-cu/nhan-trac', title: 'Nhân trắc', sub: 'Chỉ số khối cơ thể, diện tích da Mosteller, cân nặng lý tưởng Devine, cân nặng hiệu chỉnh', tags: ['kg', 'cm'] }
  ];
  function init(box, ctx) {
    var esc = ctx.esc;
    box.innerHTML = '<h2 class="section-title">Công cụ tính</h2><div class="tool-list">' +
      TOOLS.map(function (t) {
        return '<a class="lib-item" href="' + t.href + '"><span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h8M8 15h5"/></svg></span>' +
          '<span><span class="t">' + esc(t.title) + '</span><span class="s" style="display:block">' + esc(t.sub) + '</span>' +
          '<span class="tags">' + t.tags.map(function (x) { return '<span class="tag">' + esc(x) + '</span>'; }).join('') + '</span></span></a>';
      }).join('') + '</div>' +
      ctx.alertBox('info', ['Mọi phép tính chạy trên máy của bạn. Không có dữ liệu nào được lưu hoặc gửi đi; tải lại trang là xoá sạch.']) +
      ctx.legalNote();
  }
  CP.register('congCu', { init: init });
})();

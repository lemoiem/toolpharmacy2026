/* Module Nguồn & giới thiệu: tài liệu tham khảo, phiên bản dữ liệu, cài đặt offline. */
(function () {
  'use strict';

  function init(box, ctx) {
    var d = ctx.data, esc = ctx.esc;
    var refs = d.taiLieu;

    function verRow(name, ds) {
      return '<tr><td>' + esc(name) + '</td><td>v' + esc(ds.version) + '</td><td>' + esc(ds.updated) + '</td><td>' + ctx.statusBadge(ds) + '</td></tr>';
    }

    box.innerHTML =
      '<h2 class="section-title">Tài liệu tham khảo cho công cụ tính ' + ctx.statusBadge(refs) + '</h2>' +
      '<div class="card"><ol class="refs">' +
      refs.records.map(function (r) {
        return '<li value="' + esc(r.id) + '">' + esc(r.citation) + ' <span class="muted">(' + esc(r.used_for) + ')</span></li>';
      }).join('') + '</ol>' +
      ctx.alertBox('warn', ['Các trích dẫn và hệ số trên chưa được đối chiếu nguyên văn với bản gốc. Cần một dược sĩ hoặc bác sĩ khác đối chiếu trước khi dùng trên bệnh nhân thật.']) +
      '</div>' +

      '<h2 class="section-title">Phiên bản dữ liệu</h2>' +
      '<div class="card" style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:14px">' +
      '<thead><tr><th style="text-align:left">Bảng</th><th style="text-align:left">Phiên bản</th><th style="text-align:left">Cập nhật</th><th style="text-align:left">Trạng thái</th></tr></thead><tbody>' +
      verRow('Danh mục thư viện', d.thuVien) + verRow('Tài liệu tham khảo', d.taiLieu) + verRow('Phân độ GFR', d.phanDoGfr) +
      '</tbody></table></div>' +

      '<h2 class="section-title">Dùng offline và cài lên điện thoại</h2>' +
      '<div class="card small"><p style="margin-top:0">Lần đầu mở khi có mạng, ứng dụng tự lưu đệm trang chủ, công cụ tính và 15 tài liệu. ' +
      'Thư viện giao diện (Tailwind, Alpine, phông chữ) của từng tài liệu được lưu khi tài liệu đó được mở có mạng ít nhất một lần.</p>' +
      '<p><b>Android (Chrome):</b> menu ⋮ → <i>Thêm vào màn hình chính</i>. <b>iPhone (Safari):</b> nút Chia sẻ → <i>Thêm vào MH chính</i>.</p>' +
      '<p class="sw-state muted" style="margin-bottom:0"></p></div>' +

      '<h2 class="section-title">Quyền riêng tư</h2>' +
      '<div class="card small">Ứng dụng không có tài khoản, không lưu giá trị đã nhập vào bộ nhớ trình duyệt và không gửi dữ liệu đi. ' +
      'Không nhập họ tên, số hồ sơ hoặc thông tin định danh người bệnh.</div>' +
      ctx.legalNote();

    var sw = box.querySelector('.sw-state');
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') {
      sw.textContent = 'Chế độ offline chưa bật: cần mở qua http://localhost hoặc một địa chỉ HTTPS.';
    } else {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        sw.textContent = reg && reg.active ? 'Chế độ offline: đã bật.' : 'Chế độ offline: đang chuẩn bị, tải lại trang sau ít giây.';
      });
    }
  }

  CP.register('nguon', { init: init });
})();

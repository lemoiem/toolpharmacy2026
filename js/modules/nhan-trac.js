/* Module Nhân trắc: BMI, BSA Mosteller, IBW Devine, cân nặng hiệu chỉnh. Gọi CalcCore, không lưu dữ liệu nhập. */
(function () {
  'use strict';

  function init(box, ctx) {
    var C = ctx.calc, esc = ctx.esc, fmt = C.fmt;
    var st = { sex: '', tried: false };

    box.innerHTML =
      '<p class="small"><a href="#/cong-cu">← Công cụ tính</a></p>' +
      '<h2 class="section-title">Nhân trắc</h2>' +
      '<form class="card" novalidate autocomplete="off"><div class="form-grid">' +
      '<div class="field"><label for="nt-wt">Cân nặng thực (kg)</label><input id="nt-wt" inputmode="decimal" placeholder="kg"></div>' +
      '<div class="field"><label for="nt-ht">Chiều cao (cm)</label><input id="nt-ht" inputmode="decimal" placeholder="cm"></div>' +
      '<div class="field full"><span id="nt-sex-l" style="display:block;font-weight:600;font-size:13.5px;margin-bottom:5px;color:var(--mut)">Giới tính <span class="opt">(cần cho cân nặng lý tưởng)</span></span>' +
      '<div class="seg block" role="group" aria-labelledby="nt-sex-l"><button type="button" data-sex="nam" aria-pressed="false">Nam</button><button type="button" data-sex="nu" aria-pressed="false">Nữ</button></div></div>' +
      '</div><div class="actions"><button type="submit" class="btn primary">Tính</button><button type="reset" class="btn">Xoá</button></div></form>' +
      '<div class="results" aria-live="polite"></div>' + ctx.legalNote();

    var form = box.querySelector('form'), out = box.querySelector('.results');
    var $ = function (id) { return box.querySelector('#' + id); };

    box.querySelectorAll('[data-sex]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.sex = b.getAttribute('data-sex');
        box.querySelectorAll('[data-sex]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (st.tried) compute();
      });
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); st.tried = true; compute(); });
    form.addEventListener('input', function () { if (st.tried) compute(); });
    form.addEventListener('reset', function () {
      setTimeout(function () {
        st.sex = ''; st.tried = false; out.innerHTML = '';
        box.querySelectorAll('[data-sex]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        box.querySelectorAll('input').forEach(function (x) { x.removeAttribute('aria-invalid'); });
      }, 0);
    });

    function card(label, value, unit, sub, hl) {
      return '<div class="res' + (hl ? ' hl' : '') + '"><div class="lbl">' + esc(label) + '</div><div class="num">' + fmt(value, unit === 'm²' ? 2 : 1) +
        '<span class="u">' + esc(unit) + '</span></div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
    }

    function compute() {
      var wt = $('nt-wt').value, ht = $('nt-ht').value;
      var errors = [], warns = [], html = '';
      function take(r) {
        (r.errors || []).forEach(function (x) { if (errors.indexOf(x) === -1) errors.push(x); });
        (r.warnings || []).forEach(function (x) { if (warns.indexOf(x) === -1) warns.push(x); });
        return r.ok;
      }
      var b = C.bmi(wt, ht), s = C.bsaMosteller(wt, ht);
      if (take(b)) html += card('Chỉ số khối cơ thể (BMI)', b.value, 'kg/m²', 'cân nặng / (chiều cao m)²', true);
      if (take(s)) html += card('Diện tích da – Mosteller [5]', s.value, 'm²', '√(chiều cao cm × cân nặng kg / 3600)');
      if (st.sex) {
        var i = C.ibwDevine(ht, st.sex);
        if (take(i)) {
          html += card('Cân nặng lý tưởng – Devine [4]', i.value, 'kg', (st.sex === 'nam' ? '50' : '45,5') + ' + 2,3 × (chiều cao inch − 60)');
          var a = C.adjustedBodyWeight(wt, i.value);
          if (take(a)) html += card('Cân nặng hiệu chỉnh [7]', a.value, 'kg', 'IBW + 0,4 × (cân nặng thực − IBW) <span class="badge-unv">Chưa kiểm chứng</span>');
        }
      } else {
        html += ctx.alertBox('info', ['Chọn giới tính để tính cân nặng lý tưởng và cân nặng hiệu chỉnh.']);
      }
      ['nt-wt', 'nt-ht'].forEach(function (id) {
        var re = id === 'nt-wt' ? /Cân nặng/ : /Chiều cao/;
        if (errors.some(function (e) { return re.test(e); })) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid');
      });
      out.innerHTML = ctx.alertBox('err', errors) + ctx.alertBox('warn', warns) + html;
    }
  }

  CP.register('nhanTrac', { init: init });
})();

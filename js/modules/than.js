/* Module Chức năng thận. Toàn bộ phép tính gọi CalcCore (một điểm quy đổi creatinine: scrToMgdl).
 * Module này KHÔNG tự quy đổi đơn vị và không lưu giá trị nhập. */
(function () {
  'use strict';

  function init(box, ctx) {
    var C = ctx.calc, esc = ctx.esc, fmt = C.fmt;
    var stages = ctx.data.phanDoGfr;
    var st = { sex: '', unit: 'umol', tried: false };

    box.innerHTML =
      '<p class="small"><a href="#/cong-cu">← Công cụ tính</a></p>' +
      '<h2 class="section-title">Chức năng thận</h2>' +
      '<form class="card" novalidate autocomplete="off">' +
      '<div class="form-grid">' +
      field('th-age', 'Tuổi', 'năm', '') +
      '<div class="field"><span id="th-sex-l" style="display:block;font-weight:600;font-size:13.5px;margin-bottom:5px;color:var(--mut)">Giới tính</span>' +
      '<div class="seg block" role="group" aria-labelledby="th-sex-l"><button type="button" data-sex="nam" aria-pressed="false">Nam</button><button type="button" data-sex="nu" aria-pressed="false">Nữ</button></div></div>' +
      field('th-wt', 'Cân nặng thực', 'kg', '') +
      field('th-ht', 'Chiều cao', 'cm', ' <span class="opt">(cần cho IBW, BSA, trẻ em)</span>') +
      '<div class="field full"><label for="th-scr">Creatinine huyết thanh</label><div class="input-unit">' +
      '<input id="th-scr" inputmode="decimal" placeholder="Nhập giá trị">' +
      '<div class="seg" role="group" aria-label="Đơn vị creatinine"><button type="button" data-unit="umol" aria-pressed="true">µmol/L</button><button type="button" data-unit="mgdl" aria-pressed="false">mg/dL</button></div>' +
      '</div></div></div>' +
      '<div class="actions"><button type="submit" class="btn primary">Tính</button><button type="reset" class="btn">Xoá</button></div>' +
      '</form>' +
      '<div class="results" aria-live="polite"></div>' +
      ctx.legalNote();

    function field(id, label, unit, extra) {
      return '<div class="field"><label for="' + id + '">' + label + ' (' + unit + ')' + extra + '</label>' +
        '<input id="' + id + '" inputmode="decimal" placeholder="' + unit + '"></div>';
    }

    var form = box.querySelector('form');
    var out = box.querySelector('.results');
    var $ = function (id) { return box.querySelector('#' + id); };

    box.querySelectorAll('[data-sex]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.sex = b.getAttribute('data-sex');
        box.querySelectorAll('[data-sex]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (st.tried) compute();
      });
    });
    box.querySelectorAll('[data-unit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var u = b.getAttribute('data-unit');
        if (u === st.unit) return;
        st.unit = u;
        box.querySelectorAll('[data-unit]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        // Không tự quy đổi số đã nhập (tránh quy đổi hai lần): xoá ô để nhập lại theo đơn vị mới
        $('th-scr').value = '';
        $('th-scr').placeholder = 'Nhập lại theo ' + (u === 'umol' ? 'µmol/L' : 'mg/dL');
        $('th-scr').focus();
        if (st.tried) compute();
      });
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); st.tried = true; compute(); });
    form.addEventListener('input', function () { if (st.tried) compute(); });
    form.addEventListener('reset', function () {
      setTimeout(function () {
        st.sex = ''; st.tried = false;
        box.querySelectorAll('[data-sex]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        box.querySelectorAll('input').forEach(function (x) { x.removeAttribute('aria-invalid'); });
        out.innerHTML = '';
      }, 0);
    });

    function unitLabel() { return st.unit === 'umol' ? 'µmol/L' : 'mg/dL'; }

    function compute() {
      var age = $('th-age').value, wt = $('th-wt').value, ht = $('th-ht').value, scr = $('th-scr').value;
      var a = C.parseNum(age);
      var html = '', errors = [], warns = [];
      var addW = function (r) { (r.warnings || []).forEach(function (w) { if (warns.indexOf(w) === -1) warns.push(w); }); };

      if (Number.isFinite(a) && a > 0 && a < 18) {
        // Trẻ em: Schwartz cạnh giường [3]
        var s = C.egfrSchwartzBedside(age, ht, scr, st.unit);
        addW(s);
        if (!s.ok) errors = s.errors;
        else html += egfrCard('eGFR – Schwartz cạnh giường [3]', s, '0,413 × chiều cao (cm) / creatinine (mg/dL)');
      } else {
        var e = C.egfrCkdEpi2021(age, scr, st.unit, st.sex);
        var cg = C.crclCockcroftGault(age, wt, scr, st.unit, st.sex);
        addW(e); addW(cg);
        if (!e.ok) errors = errors.concat(e.errors);
        if (!cg.ok) cg.errors.forEach(function (x) {
          if (e.errors.indexOf(x) === -1) errors.push('Cockcroft–Gault – ' + x);
        });

        if (e.ok) {
          var extra = '';
          var bsa = C.bsaMosteller(wt, ht);
          if (bsa.ok) {
            var d = C.deindexEgfr(e.value, bsa.value);
            extra = '<div class="sub">Bỏ chuẩn hoá theo BSA ' + fmt(bsa.value, 2) + ' m² [5]: <b>' + fmt(d.value, 1) +
              ' mL/phút</b> (eGFR × BSA / 1,73) <span class="badge-unv">Chưa kiểm chứng</span></div>';
          }
          html += egfrCard('eGFR – CKD-EPI 2021, không dùng biến chủng tộc [2]', e, null, extra);
        }
        if (cg.ok) html += cgCard(age, wt, ht, scr);
      }

      markInvalid(errors);
      out.innerHTML = ctx.alertBox('err', errors) + ctx.alertBox('warn', warns) + html;
    }

    function markInvalid(errors) {
      var map = { 'th-age': /Tuổi/, 'th-wt': /Cân nặng/, 'th-ht': /Chiều cao/, 'th-scr': /Creatinine/ };
      Object.keys(map).forEach(function (id) {
        var bad = errors.some(function (e) { return map[id].test(e); });
        if (bad) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid');
      });
    }

    function scrLine(r) {
      return 'Creatinine dùng để tính: ' + fmt(r.scrMgdl, 2) + ' mg/dL = ' + fmt(r.scrMgdl * C.SCR_UMOL_PER_MGDL, 1) + ' µmol/L';
    }

    function egfrCard(label, r, formula, extra) {
      var cat = C.gfrCategory(r.value, stages.records);
      return '<div class="res hl"><div class="lbl">' + esc(label) + '</div>' +
        '<div class="num">' + fmt(r.value, 1) + '<span class="u">mL/phút/1,73 m²</span></div>' +
        (cat ? '<span class="stage">Phân độ ' + esc(cat.id) + ' (' + esc(cat.range) + '): ' + esc(cat.term_en) + ' [6]</span> ' + ctx.statusBadge(stages) : '') +
        '<div class="sub">' + esc(scrLine(r)) + '</div>' +
        (formula ? '<div class="sub">Công thức: ' + esc(formula) + '</div>' : '') +
        (extra || '') + '</div>';
    }

    function cgCard(age, wt, ht, scr) {
      var rows = [];
      var tbw = C.crclCockcroftGault(age, wt, scr, st.unit, st.sex);
      rows.push(['Cân nặng thực', C.parseNum(wt), tbw.value]);
      var ibw = C.ibwDevine(ht, st.sex);
      var note = '';
      if (ibw.ok) {
        var cgI = C.crclCockcroftGault(age, ibw.value, scr, st.unit, st.sex);
        rows.push(['Cân nặng lý tưởng Devine [4]', ibw.value, cgI.ok ? cgI.value : NaN]);
        var adj = C.adjustedBodyWeight(wt, ibw.value);
        if (adj.ok) {
          var cgA = C.crclCockcroftGault(age, adj.value, scr, st.unit, st.sex);
          rows.push(['Cân nặng hiệu chỉnh [7]', adj.value, cgA.ok ? cgA.value : NaN]);
        }
        var extraW = (ibw.warnings || []).concat(adj.warnings || []);
        if (extraW.length) note = ctx.alertBox('warn', extraW);
      } else {
        note = '<div class="sub">Nhập chiều cao để xem thêm theo cân nặng lý tưởng và cân nặng hiệu chỉnh.</div>';
      }
      return '<div class="res"><div class="lbl">Độ thanh thải creatinine – Cockcroft–Gault [1]</div>' +
        '<table><thead><tr><th>Cân nặng dùng để tính</th><th class="n">kg</th><th class="n">mL/phút</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td>' + esc(r[0]) + '</td><td class="n">' + fmt(r[1], 1) + '</td><td class="n">' + fmt(r[2], 1) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<div class="sub">Công thức: (140 − tuổi) × cân nặng / (72 × creatinine mg/dL), × 0,85 nếu nữ. ' + esc(scrLine(tbw)) + '</div>' +
        note +
        '<div class="sub">ℹ️ Chọn loại cân nặng theo tờ hướng dẫn sử dụng của từng thuốc hoặc quy định của đơn vị.</div></div>';
    }
  }

  CP.register('than', { init: init });
})();

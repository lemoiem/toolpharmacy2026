/* calc-core.js — hàm tính thuần, KHÔNG đụng DOM. Dùng chung cho trình duyệt và Node (tests/calc.test.js).
 * Quy tắc an toàn (skill web-app-cdss-final, mục 3):
 *  - Mỗi đại lượng chỉ có MỘT hàm quy đổi đơn vị: creatinine -> scrToMgdl(); chiều cao/cân nặng chỉ nhận cm/kg.
 *  - Hàm tính nhận giá trị đã chuẩn hoá; không đọc cờ đơn vị toàn cục.
 *  - Đầu vào rỗng/0/âm/chữ -> trả { ok:false }, không bao giờ trả số.
 * Nguồn: xem data/tai-lieu-tham-khao.json (số thứ tự trong ngoặc vuông).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CalcCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Hệ số quy đổi creatinine: 1 mg/dL = 88,4 µmol/L [8] — chưa kiểm chứng nguyên văn
  var SCR_UMOL_PER_MGDL = 88.4;
  var CM_PER_INCH = 2.54;

  // Khoảng chấp nhận của ứng dụng (kiểm tra tính hợp lý đầu vào, KHÔNG phải ngưỡng lâm sàng)
  var LIMITS = {
    ageAdult: [18, 120],
    agePeds: [1, 17],
    weightKg: [1, 300],
    heightCm: [40, 250],
    scrMgdl: [0.1, 20]
  };

  /** Đọc số từ ô nhập: chấp nhận dấu phẩy thập phân kiểu Việt Nam. Rỗng/chữ -> NaN. */
  function parseNum(value) {
    if (value === '' || value === null || value === undefined) return NaN; // Number('') = 0 sẽ lọt qua
    if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
    var s = String(value).trim();
    if (s === '') return NaN;
    if (s.indexOf(',') !== -1 && s.indexOf('.') !== -1) return NaN; // "1.200,5" mơ hồ -> từ chối
    s = s.replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(s) && !/^-?\.\d+$/.test(s)) return NaN;
    var n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  /** ĐIỂM QUY ĐỔI DUY NHẤT cho creatinine huyết thanh. unit: 'mgdl' | 'umol'. */
  function scrToMgdl(value, unit) {
    var v = parseNum(value);
    if (!Number.isFinite(v)) return NaN;
    if (unit === 'mgdl') return v;
    if (unit === 'umol') return v / SCR_UMOL_PER_MGDL;
    return NaN;
  }

  function isSex(s) { return s === 'nam' || s === 'nu'; }

  function checkRange(name, v, range, label, unit, out) {
    if (!Number.isFinite(v)) { out.errors.push(label + ': chưa nhập hoặc không phải số.'); return; }
    if (v <= 0) { out.errors.push(label + ': phải lớn hơn 0.'); return; }
    if (v < range[0] || v > range[1]) {
      out.warnings.push(label + ' = ' + fmt(v, 2) + ' ' + unit + ' nằm ngoài khoảng ' + range[0] + '–' + range[1] + ' ' + unit + '. Kiểm tra lại số liệu.');
    }
  }

  function fmt(n, d) {
    if (!Number.isFinite(n)) return '—';
    var p = Math.pow(10, d);
    return String(Math.round(n * p) / p).replace('.', ',');
  }

  function result(errors, warnings, value, extra) {
    var r = { ok: errors.length === 0, errors: errors, warnings: warnings };
    if (r.ok) { r.value = value; if (extra) for (var k in extra) r[k] = extra[k]; }
    return r;
  }

  // ---------- Nhân trắc ----------

  /** Cân nặng lý tưởng Devine [4]. heightCm (cm), sex 'nam'|'nu' -> kg */
  function ibwDevine(heightCm, sex) {
    var out = { errors: [], warnings: [] };
    var h = parseNum(heightCm);
    checkRange('h', h, LIMITS.heightCm, 'Chiều cao', 'cm', out);
    if (!isSex(sex)) out.errors.push('Giới tính: chưa chọn.');
    if (out.errors.length) return result(out.errors, out.warnings);
    var inches = h / CM_PER_INCH;
    if (inches < 60) out.warnings.push('Chiều cao dưới 152,4 cm (60 inch): công thức Devine kém tin cậy, kết quả thấp hơn mức nền.');
    var base = sex === 'nam' ? 50 : 45.5;
    var v = base + 2.3 * (inches - 60);
    if (v <= 0) return result(['Cân nặng lý tưởng tính ra ≤ 0 kg: không áp dụng được Devine cho chiều cao này.'], out.warnings);
    return result(out.errors, out.warnings, v);
  }

  /** Cân nặng hiệu chỉnh: IBW + 0,4 × (TBW − IBW) [7] — chưa kiểm chứng nguyên văn */
  function adjustedBodyWeight(tbwKg, ibwKg) {
    var out = { errors: [], warnings: [] };
    var t = parseNum(tbwKg), i = parseNum(ibwKg);
    checkRange('w', t, LIMITS.weightKg, 'Cân nặng thực', 'kg', out);
    if (!Number.isFinite(i) || i <= 0) out.errors.push('Cân nặng lý tưởng không hợp lệ.');
    if (out.errors.length) return result(out.errors, out.warnings);
    if (t <= i) out.warnings.push('Cân nặng thực ≤ cân nặng lý tưởng: cân nặng hiệu chỉnh thường không dùng trong trường hợp này.');
    return result(out.errors, out.warnings, i + 0.4 * (t - i));
  }

  /** BMI = kg / m² */
  function bmi(weightKg, heightCm) {
    var out = { errors: [], warnings: [] };
    var w = parseNum(weightKg), h = parseNum(heightCm);
    checkRange('w', w, LIMITS.weightKg, 'Cân nặng', 'kg', out);
    checkRange('h', h, LIMITS.heightCm, 'Chiều cao', 'cm', out);
    if (out.errors.length) return result(out.errors, out.warnings);
    var m = h / 100;
    return result(out.errors, out.warnings, w / (m * m));
  }

  /** Diện tích da Mosteller [5]: √(cm × kg / 3600) -> m² */
  function bsaMosteller(weightKg, heightCm) {
    var out = { errors: [], warnings: [] };
    var w = parseNum(weightKg), h = parseNum(heightCm);
    checkRange('w', w, LIMITS.weightKg, 'Cân nặng', 'kg', out);
    checkRange('h', h, LIMITS.heightCm, 'Chiều cao', 'cm', out);
    if (out.errors.length) return result(out.errors, out.warnings);
    return result(out.errors, out.warnings, Math.sqrt(h * w / 3600));
  }

  // ---------- Chức năng thận ----------

  /** Cockcroft–Gault [1]: (140 − tuổi) × cân nặng / (72 × SCr mg/dL) × 0,85 nếu nữ -> mL/phút */
  function crclCockcroftGault(age, weightKg, scrValue, scrUnit, sex) {
    var out = { errors: [], warnings: [] };
    var a = parseNum(age), w = parseNum(weightKg), scr = scrToMgdl(scrValue, scrUnit);
    if (Number.isFinite(a) && a > 0 && a < 18) {
      out.errors.push('Tuổi < 18: Cockcroft–Gault không dùng cho trẻ em. Dùng Schwartz cạnh giường.');
    } else {
      checkRange('a', a, LIMITS.ageAdult, 'Tuổi', 'năm', out);
    }
    checkRange('w', w, LIMITS.weightKg, 'Cân nặng', 'kg', out);
    checkRange('s', scr, LIMITS.scrMgdl, 'Creatinine huyết thanh (quy đổi)', 'mg/dL', out);
    if (!isSex(sex)) out.errors.push('Giới tính: chưa chọn.');
    if (out.errors.length) return result(out.errors, out.warnings);
    var v = ((140 - a) * w) / (72 * scr) * (sex === 'nu' ? 0.85 : 1);
    if (v <= 0) return result(['Kết quả ≤ 0 (tuổi ≥ 140?): kiểm tra lại tuổi.'], out.warnings);
    return result(out.errors, out.warnings, v, { scrMgdl: scr });
  }

  /** CKD-EPI 2021 creatinine, không dùng biến chủng tộc [2] -> mL/phút/1,73 m² */
  function egfrCkdEpi2021(age, scrValue, scrUnit, sex) {
    var out = { errors: [], warnings: [] };
    var a = parseNum(age), scr = scrToMgdl(scrValue, scrUnit);
    if (Number.isFinite(a) && a > 0 && a < 18) {
      out.errors.push('Tuổi < 18: CKD-EPI 2021 xây dựng cho người lớn. Dùng Schwartz cạnh giường.');
    } else {
      checkRange('a', a, LIMITS.ageAdult, 'Tuổi', 'năm', out);
    }
    checkRange('s', scr, LIMITS.scrMgdl, 'Creatinine huyết thanh (quy đổi)', 'mg/dL', out);
    if (!isSex(sex)) out.errors.push('Giới tính: chưa chọn.');
    if (out.errors.length) return result(out.errors, out.warnings);
    var female = sex === 'nu';
    var k = female ? 0.7 : 0.9;
    var alpha = female ? -0.241 : -0.302;
    var r = scr / k;
    var v = 142 * Math.pow(Math.min(r, 1), alpha) * Math.pow(Math.max(r, 1), -1.200) *
      Math.pow(0.9938, a) * (female ? 1.012 : 1);
    return result(out.errors, out.warnings, v, { scrMgdl: scr });
  }

  /** Schwartz cạnh giường (bedside) [3]: 0,413 × chiều cao (cm) / SCr (mg/dL) -> mL/phút/1,73 m² */
  function egfrSchwartzBedside(age, heightCm, scrValue, scrUnit) {
    var out = { errors: [], warnings: [] };
    var a = parseNum(age), h = parseNum(heightCm), scr = scrToMgdl(scrValue, scrUnit);
    if (Number.isFinite(a) && a >= 18) {
      out.errors.push('Tuổi ≥ 18: Schwartz dành cho trẻ em. Dùng CKD-EPI 2021.');
    } else {
      checkRange('a', a, LIMITS.agePeds, 'Tuổi', 'năm', out);
    }
    checkRange('h', h, LIMITS.heightCm, 'Chiều cao', 'cm', out);
    checkRange('s', scr, LIMITS.scrMgdl, 'Creatinine huyết thanh (quy đổi)', 'mg/dL', out);
    if (out.errors.length) return result(out.errors, out.warnings);
    return result(out.errors, out.warnings, 0.413 * h / scr, { scrMgdl: scr });
  }

  /** Bỏ chuẩn hoá diện tích da: eGFR × BSA / 1,73 -> mL/phút — chưa kiểm chứng nguyên văn */
  function deindexEgfr(egfr, bsaM2) {
    var e = parseNum(egfr), b = parseNum(bsaM2);
    if (!Number.isFinite(e) || e <= 0 || !Number.isFinite(b) || b <= 0) return result(['Thiếu eGFR hoặc BSA hợp lệ.'], []);
    return result([], [], e * b / 1.73);
  }

  /** Xếp giai đoạn GFR theo bảng dữ liệu (data/phan-do-gfr.json): records có min, sắp xếp giảm dần. */
  function gfrCategory(egfr, records) {
    var e = parseNum(egfr);
    if (!Number.isFinite(e) || e < 0 || !records || !records.length) return null;
    var sorted = records.slice().sort(function (x, y) { return y.min - x.min; });
    for (var i = 0; i < sorted.length; i++) if (e >= sorted[i].min) return sorted[i];
    return sorted[sorted.length - 1];
  }

  return {
    SCR_UMOL_PER_MGDL: SCR_UMOL_PER_MGDL,
    LIMITS: LIMITS,
    parseNum: parseNum,
    scrToMgdl: scrToMgdl,
    fmt: fmt,
    ibwDevine: ibwDevine,
    adjustedBodyWeight: adjustedBodyWeight,
    bmi: bmi,
    bsaMosteller: bsaMosteller,
    crclCockcroftGault: crclCockcroftGault,
    egfrCkdEpi2021: egfrCkdEpi2021,
    egfrSchwartzBedside: egfrSchwartzBedside,
    deindexEgfr: deindexEgfr,
    gfrCategory: gfrCategory
  };
});

// Bộ ca kiểm thử chuẩn cho js/calc-core.js. Chạy: node tests/calc.test.js
// Giá trị mong đợi được tính tay từ công thức gốc (ghi trong chú thích từng ca).
const C = require('../js/calc-core.js');
const stages = require('../data/phan-do-gfr.json').records;

let pass = 0, fail = 0;
function eq(name, actual, expected, tol = 0) {
  const ok = typeof expected === 'number'
    ? Number.isFinite(actual) && Math.abs(actual - expected) <= tol
    : actual === expected;
  ok ? pass++ : fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : ` | nhận ${actual}, mong đợi ${expected}`));
}
const invalid = (name, r) => eq(name + ' -> không trả số', r.ok === false && r.value === undefined, true);
const warned = (name, r) => eq(name + ' -> có cảnh báo', r.warnings.length > 0, true);

console.log('--- parseNum ---');
eq('"1,2" -> 1,2', C.parseNum('1,2'), 1.2, 1e-12);
eq('"  80 " -> 80', C.parseNum(' 80 '), 80);
eq('rỗng -> NaN', Number.isNaN(C.parseNum('')), true);
eq('null -> NaN', Number.isNaN(C.parseNum(null)), true);
eq('chữ -> NaN', Number.isNaN(C.parseNum('abc')), true);
eq('"1.200,5" mơ hồ -> NaN', Number.isNaN(C.parseNum('1.200,5')), true);
eq('"12abc" -> NaN', Number.isNaN(C.parseNum('12abc')), true);

console.log('--- Quy đổi creatinine (một điểm duy nhất) ---');
eq('88,4 µmol/L -> 1 mg/dL', C.scrToMgdl(88.4, 'umol'), 1, 1e-12);
eq('1 mg/dL giữ nguyên', C.scrToMgdl(1, 'mgdl'), 1);
eq('442 µmol/L -> 5 mg/dL', C.scrToMgdl(442, 'umol'), 5, 1e-12);
eq('đơn vị lạ -> NaN', Number.isNaN(C.scrToMgdl(1, 'mmol')), true);

console.log('--- Cockcroft–Gault ---');
// (140-60)*70/(72*1) = 77,78
eq('Nam 60t 70kg SCr 1 mg/dL = 77,78', C.crclCockcroftGault(60, 70, 1, 'mgdl', 'nam').value, 77.78, 0.01);
eq('Nữ 60t 70kg SCr 1 mg/dL = 66,11', C.crclCockcroftGault(60, 70, 1, 'mgdl', 'nu').value, 66.11, 0.01);
eq('Cùng ca nhập 88,4 µmol/L = 77,78', C.crclCockcroftGault(60, 70, 88.4, 'umol', 'nam').value, 77.78, 0.01);
// Ca suy thận: (140-80)*50/(72*4) = 10,42
eq('Suy thận: nam 80t 50kg SCr 4 mg/dL = 10,42', C.crclCockcroftGault(80, 50, 4, 'mgdl', 'nam').value, 10.42, 0.01);
eq('Suy thận: cùng ca 353,6 µmol/L = 10,42', C.crclCockcroftGault(80, 50, 353.6, 'umol', 'nam').value, 10.42, 0.01);
// Bẫy quy đổi hai lần: nếu nhập 88,4 với đơn vị mg/dL thì phải ra CẢNH BÁO ngoài khoảng, không im lặng
warned('88,4 nhầm đơn vị mg/dL', C.crclCockcroftGault(60, 70, 88.4, 'mgdl', 'nam'));
invalid('Tuổi 17 (trẻ em)', C.crclCockcroftGault(17, 50, 0.6, 'mgdl', 'nam'));
eq('Tuổi 18 (ngưỡng) được tính', C.crclCockcroftGault(18, 60, 0.8, 'mgdl', 'nam').ok, true);
invalid('SCr = 0', C.crclCockcroftGault(60, 70, 0, 'mgdl', 'nam'));
invalid('SCr âm', C.crclCockcroftGault(60, 70, -1, 'mgdl', 'nam'));
invalid('SCr rỗng', C.crclCockcroftGault(60, 70, '', 'mgdl', 'nam'));
invalid('Cân nặng chữ', C.crclCockcroftGault(60, 'abc', 1, 'mgdl', 'nam'));
invalid('Chưa chọn giới', C.crclCockcroftGault(60, 70, 1, 'mgdl', ''));
warned('Cân nặng 350 kg ngoài khoảng', C.crclCockcroftGault(60, 350, 1, 'mgdl', 'nam'));
invalid('Tuổi 150 (kết quả âm)', C.crclCockcroftGault(150, 70, 1, 'mgdl', 'nam'));

console.log('--- CKD-EPI 2021 ---');
// 142 × (1/0,9)^-1,2 × 0,9938^50 = 91,69
eq('Nam 50t SCr 1,0 mg/dL = 91,7', C.egfrCkdEpi2021(50, 1.0, 'mgdl', 'nam').value, 91.69, 0.05);
// 142 × (0,8/0,7)^-1,2 × 0,9938^60 × 1,012 = 84,30
eq('Nữ 60t SCr 0,8 mg/dL = 84,3', C.egfrCkdEpi2021(60, 0.8, 'mgdl', 'nu').value, 84.30, 0.05);
// Nhánh SCr < κ: nữ 40t SCr 0,5: 142 × (0,5/0,7)^-0,241 × 0,9938^40 × 1,012 = 142 × 1,0845 × 0,7798 × 1,012 = 121,52
eq('Nữ 40t SCr 0,5 (nhánh < κ) = 121,5', C.egfrCkdEpi2021(40, 0.5, 'mgdl', 'nu').value, 121.52, 0.05);
// Sát ngưỡng κ: SCr đúng bằng 0,9 ở nam -> cả hai thừa số = 1: 142 × 0,9938^50
eq('Nam 50t SCr = κ (0,9) = 104,05', C.egfrCkdEpi2021(50, 0.9, 'mgdl', 'nam').value, 104.05, 0.05);
eq('Liên tục quanh κ (0,8999 vs 0,9001)',
  Math.abs(C.egfrCkdEpi2021(50, 0.8999, 'mgdl', 'nam').value - C.egfrCkdEpi2021(50, 0.9001, 'mgdl', 'nam').value) < 0.05, true);
for (const mg of [0.5, 0.9, 1.0, 2.0, 5.0]) {
  eq(`Tương đương đơn vị tại ${mg} mg/dL`,
    C.egfrCkdEpi2021(65, mg, 'mgdl', 'nam').value,
    C.egfrCkdEpi2021(65, mg * C.SCR_UMOL_PER_MGDL, 'umol', 'nam').value, 1e-9);
}
invalid('Tuổi 10', C.egfrCkdEpi2021(10, 0.5, 'mgdl', 'nam'));
invalid('Tuổi 0', C.egfrCkdEpi2021(0, 0.5, 'mgdl', 'nam'));
invalid('SCr rỗng', C.egfrCkdEpi2021(50, '', 'umol', 'nam'));

console.log('--- Schwartz cạnh giường ---');
// 0,413 × 120 / 0,5 = 99,12
eq('Trẻ 8t cao 120 cm SCr 0,5 mg/dL = 99,12', C.egfrSchwartzBedside(8, 120, 0.5, 'mgdl').value, 99.12, 0.01);
eq('Cùng ca 44,2 µmol/L = 99,12', C.egfrSchwartzBedside(8, 120, 44.2, 'umol').value, 99.12, 0.01);
invalid('Tuổi 18 (người lớn)', C.egfrSchwartzBedside(18, 170, 1, 'mgdl'));
eq('Tuổi 17 (ngưỡng) được tính', C.egfrSchwartzBedside(17, 165, 0.8, 'mgdl').ok, true);
invalid('Chiều cao rỗng', C.egfrSchwartzBedside(8, '', 0.5, 'mgdl'));

console.log('--- Nhân trắc ---');
// 170 cm = 66,93 in -> 50 + 2,3 × 6,93 = 65,94
eq('IBW nam 170 cm = 65,94', C.ibwDevine(170, 'nam').value, 65.94, 0.01);
// 160 cm = 62,99 in -> 45,5 + 2,3 × 2,99 = 52,38
eq('IBW nữ 160 cm = 52,38', C.ibwDevine(160, 'nu').value, 52.38, 0.01);
warned('IBW chiều cao 150 cm', C.ibwDevine(150, 'nu'));
invalid('IBW chiều cao 60 cm (ra ≤ 0)', C.ibwDevine(60, 'nu'));
eq('AdjBW TBW 100, IBW 65,94 = 79,56', C.adjustedBodyWeight(100, 65.94).value, 79.56, 0.01);
warned('AdjBW khi TBW < IBW', C.adjustedBodyWeight(50, 65.94));
eq('BMI 70 kg 170 cm = 24,22', C.bmi(70, 170).value, 24.22, 0.01);
eq('BSA Mosteller 70 kg 170 cm = 1,82', C.bsaMosteller(70, 170).value, 1.82, 0.005);
invalid('BSA cân nặng 0', C.bsaMosteller(0, 170));
eq('Bỏ chuẩn hoá: 90 × 2,0 / 1,73 = 104,05', C.deindexEgfr(90, 2.0).value, 104.05, 0.01);

console.log('--- Phân độ GFR (data/phan-do-gfr.json) ---');
eq('90 -> G1', C.gfrCategory(90, stages).id, 'G1');
eq('89,9 -> G2', C.gfrCategory(89.9, stages).id, 'G2');
eq('60 -> G2', C.gfrCategory(60, stages).id, 'G2');
eq('59,99 -> G3a', C.gfrCategory(59.99, stages).id, 'G3a');
eq('45 -> G3a', C.gfrCategory(45, stages).id, 'G3a');
eq('44 -> G3b', C.gfrCategory(44, stages).id, 'G3b');
eq('30 -> G3b', C.gfrCategory(30, stages).id, 'G3b');
eq('29 -> G4', C.gfrCategory(29, stages).id, 'G4');
eq('15 -> G4', C.gfrCategory(15, stages).id, 'G4');
eq('14,9 -> G5', C.gfrCategory(14.9, stages).id, 'G5');
eq('Rỗng -> null', C.gfrCategory('', stages), null);

console.log(`\nTổng: ${pass} đạt, ${fail} lỗi`);
process.exit(fail ? 1 : 0);

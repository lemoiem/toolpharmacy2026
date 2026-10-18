# Nhật ký thay đổi công thức

Mỗi lần thêm hoặc sửa công thức trong `js/calc-core.js`: ghi ngày, nguồn, ca kiểm thử đã chạy, người đối chiếu.
Chạy kiểm thử: `node tests/calc.test.js`

| Ngày | Công thức | Nguồn | Kiểm thử | Người đối chiếu |
|---|---|---|---|---|
| 2026-10-18 | Cockcroft–Gault (cân nặng thực, lý tưởng, hiệu chỉnh) | [1], [4], [7] | 65/65 đạt | Chưa có, cần dược sĩ hoặc bác sĩ thứ hai |
| 2026-10-18 | CKD-EPI 2021, không dùng biến chủng tộc | [2] | 65/65 đạt | Chưa có |
| 2026-10-18 | Schwartz cạnh giường (dưới 18 tuổi) | [3] | 65/65 đạt | Chưa có |
| 2026-10-18 | BMI, BSA Mosteller, IBW Devine, cân nặng hiệu chỉnh | [4], [5], [7] | 65/65 đạt | Chưa có |
| 2026-10-18 | Phân độ GFR G1–G5 (`data/phan-do-gfr.json`) | [6] | 65/65 đạt | Chưa có |
| 2026-10-18 | Quy đổi creatinine 1 mg/dL = 88,4 µmol/L (điểm quy đổi duy nhất: `scrToMgdl`) | [8] | 65/65 đạt | Chưa có |

Trạng thái nguồn: **chưa kiểm chứng nguyên văn**. Danh sách tài liệu: `data/tai-lieu-tham-khao.json`.

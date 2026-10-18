# ClinPharmAI · Phương Nam

PWA offline của Khoa Dược Lâm Sàng, BVĐK Phương Nam, gồm:

- **Thư viện:** 15 tài liệu (hướng dẫn điều trị 2026, so sánh dược lý, thông tin thuốc, infographic). Tìm kiếm được khi gõ không dấu.
- **Công cụ tính:** chức năng thận (CKD-EPI 2021, Cockcroft–Gault, Schwartz cạnh giường, phân độ GFR) và nhân trắc (BMI, BSA Mosteller, IBW Devine, cân nặng hiệu chỉnh).

Mọi phép tính chạy trên máy người dùng. Ứng dụng không lưu và không gửi dữ liệu bệnh nhân.

## Chạy thử trên máy

```bash
python -m http.server 8080
```

Sau đó mở http://localhost:8080. Service worker chỉ hoạt động qua localhost hoặc HTTPS, không chạy khi mở bằng `file://`.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Khung ứng dụng |
| `js/calc-core.js` | Các hàm tính thuần, có một điểm quy đổi creatinine duy nhất |
| `js/modules/` | Mỗi module xuất một hàm `init()` |
| `data/*.json` | Dữ liệu có `version`, `updated`, `source`, `records` |
| `sw.js` | Bộ đệm offline. Tăng `CACHE_VERSION` mỗi lần cập nhật |
| `service-worker.js` | Gỡ service worker của bản cũ |
| `tests/calc.test.js` | Bộ ca kiểm thử. Chạy bằng `node tests/calc.test.js` |
| `CHANGELOG-cong-thuc.md` | Nhật ký thay đổi công thức |

## Lưu ý an toàn

Nguồn trích dẫn của các công thức **chưa được kiểm chứng nguyên văn**. Trước khi dùng trên bệnh nhân thật, cần một dược sĩ hoặc bác sĩ khác đối chiếu. Đây là công cụ hỗ trợ quyết định, không thay thế phán đoán lâm sàng.

# BÁO CÁO KIỂM THỬ HỆ THỐNG & ĐÁNH GIÁ NGHIỆM THU (G4)

## ĐỀ TÀI: WEBSITE ĐẶT LỊCH KHÁM BỆNH TÍCH HỢP AI TƯ VẤN

| Thông tin tài liệu | Chi tiết |
| :--- | :--- |
| **Học phần** | Đồ án Cơ sở 2 |
| **Mã tài liệu** | `G4_Test_Report` |
| **Môi trường kiểm thử** | Windows 11, Node.js v26, Python 3.12, Microsoft SQL Server 2022 (`LAPTOP-TH7348DF`) |
| **Kịch bản tự động** | `tests/e2e_full_suite.mjs` (`node tests/e2e_full_suite.mjs`) |
| **Tỷ lệ đạt (Pass Rate)** | **15 / 15 (100% PASS)** |

---

## 1. Tổng hợp kết quả kiểm thử toàn trình 3 tầng (E2E)

Toàn bộ kiểm thử được thực thi trực tiếp xuyên suốt 3 tầng dịch vụ thật: **Frontend Vite Proxy (`5173`) → Backend Express (`5000`) → FastAPI AI Service (`8000`) → SQL Server 2022 (`1433`)**.

| Mã TC | Nhóm chức năng | Kịch bản kiểm thử | Yêu cầu SRS đối chiếu | Thời gian thực đo | Kết quả thực tế | Trạng thái |
| :---: | :--- | :--- | :---: | :---: | :--- | :---: |
| `TC-01` | Hạ tầng 3 tầng | Kiểm tra `/api/health` (SQL Server) & `/health` (FastAPI ML + RAG) | `NFR-MAIN-01` | `199.5 ms` | DB `dat_lich_kham_ai` OK; `TF-IDF + LinearSVC` Acc `86.08%` | **PASS** |
| `TC-02` | Dữ liệu công khai | Truy vấn 8 chuyên khoa & 16 bác sĩ kèm slot trống gần nhất | `FR-PAT-01`, `FR-PAT-02`, `NFR-PERF-02` | `195.0 ms` | Trả đúng 8 khoa (`95.2 ms`), 16 BS (`97.8 ms`) | **PASS** |
| `TC-03` | Xác thực | Đăng ký Bệnh nhân mới & chặn trùng email/SĐT | `FR-AUTH-01` | `492.5 ms` | Tạo mới `201 Created`, trùng email bị chặn `409 Conflict` | **PASS** |
| `TC-04` | Xác thực & Bảo mật | Đăng nhập sai mật khẩu (`401`) & đúng mật khẩu `bcrypt` + cấp JWT cho 3 vai trò | `FR-AUTH-02`, `NFR-SEC-01/02` | `1398.2 ms` *(5 lượt bcrypt)* | Sai MK → `401`; 3 vai trò `PATIENT`/`DOCTOR`/`ADMIN` nhận JWT hợp lệ | **PASS** |
| `TC-05` | Phân quyền RBAC | Chặn truy cập trái phép không JWT, `PATIENT` vào `/manage`, `DOCTOR` vào `/admin` | `FR-AUTH-03`, `NFR-SEC-03` | `63.1 ms` | Không JWT → `401`; sai vai trò → `403 Forbidden` | **PASS** |
| `TC-06` | Đặt lịch khám | Đặt 01 khung giờ 30 phút hợp lệ & xác minh khóa slot | `FR-PAT-04`, `BR-03` | `270.6 ms` | `201 Created` (`208.8 ms`), `time_slots.is_booked = true` | **PASS** |
| `TC-07` | **Đồng thời (Concurrency)** | 2 bệnh nhân gửi `Promise.all` đặt **cùng 01 slot** tại **cùng 01 thời điểm** | `BR-01`, `NFR-REL-01` | `166.1 ms` | Chính xác **01 request `201 Created`** và **01 request `409 Conflict`** | **PASS** |
| `TC-08` | Chống trùng cá nhân | Cùng 01 bệnh nhân đặt bác sĩ khác trùng ngày & giờ đã có lịch | `BR-02` | `50.3 ms` | Bị chặn chính xác với mã `409 Conflict` | **PASS** |
| `TC-09` | Hủy lịch hẹn | Bệnh nhân hủy lịch hợp lệ (trước ≥ 2 giờ) & xác minh giải phóng khung giờ | `FR-PAT-06`, `BR-04`, `BR-05` | `64.9 ms` | Trạng thái chuyển `CANCELLED`, slot tự động mở lại `is_booked = false` | **PASS** |
| `TC-10` | Luồng Bác sĩ | Bác sĩ duyệt lịch (`PENDING → CONFIRMED`) & hoàn thành kèm ghi chú (`COMPLETED`) | `FR-DOC-04` | `226.5 ms` | Chuyển trạng thái đúng State Machine & lưu `doctor_note` | **PASS** |
| `TC-11` | Quản trị lịch trực | Admin phân ca Sáng tự động sinh 7 slot 30p, chặn trùng ca (`409`) & khóa/mở slot | `FR-ADM-04`, `UC-18` | `252.4 ms` | Sinh 7 slot (`201`), trùng ca (`409`), khóa/mở slot OK | **PASS** |
| `TC-12` | Hồ sơ cá nhân | Đổi mật khẩu (`bcrypt`), đăng nhập bằng mật khẩu mới & khôi phục | `FR-AUTH-04` | `1339.9 ms` | Đổi MK `200`, đăng nhập MK mới `200`, khôi phục `200` | **PASS** |
| `TC-13` | AI An toàn y tế | Nhập triệu chứng nguy hiểm (*đau thắt ngực dữ dội, khó thở cấp*) | `FR-PAT-07` | `271.5 ms` | Kích hoạt `RED_FLAG_SAFETY` (`isEmergency=true`), gọi 115, `0` BS ngoại trú | **PASS** |
| `TC-14` | AI 3 tầng + RAG | Nhập triệu chứng Tiêu hóa → FastAPI ML + RAG + truy vấn BS trống lịch SQL Server | `FR-PAT-07`, `NFR-AI-01/02/03` | `160.0 ms` | Dự đoán `Tiêu hóa` (`88.6%`), **ML `25.6 ms`**, **RAG `8.2 ms`**, 2 BS thật + miễn trừ y tế | **PASS** |
| `TC-15` | Bảo mật nội bộ & RAG Sync | Chặn gọi FastAPI không có `X-Internal-API-Key` (`403`) & Admin đồng bộ lại RAG | `FR-ADM-06`, `UC-21` | `118.2 ms` | Không key → `403`; Admin Reindex → `200` (`24 đoạn tri thức`) | **PASS** |

---

## 2. Kết quả đánh giá mô hình AI Baseline (`G2.3`)

Huấn luyện và đánh giá trên bộ dữ liệu sạch `ai-service/data/symptoms_specialty_vi.csv` gồm **392 mẫu** (đúng **49 mẫu / chuyên khoa × 8 chuyên khoa**, chia `80/20 Stratified`: 313 Train / 79 Test):

| Mô hình | 5-Fold CV Accuracy | Test Accuracy | Test Macro F1 | Chỉ tiêu SRS (`>= 85%`, `F1 >= 0.83`) |
| :--- | :---: | :---: | :---: | :---: |
| **TF-IDF + LinearSVC (Calibrated)** *(Đưa vào FastAPI)* | **89.45%** | **86.08%** | **0.8632** | **ĐẠT** |
| TF-IDF + Logistic Regression | 88.48% | 84.81% | 0.8494 | Chưa đạt ngưỡng 85% |

Biểu đồ Confusion Matrix được lưu tại `docs/G2.3_confusion_matrix.png`.

---

## 3. Đối chiếu tiêu chí Yêu cầu Phi chức năng (NFR)

| Mã NFR | Chỉ tiêu theo SRS | Kết quả đo thực tế | Đánh giá |
| :---: | :--- | :--- | :---: |
| `NFR-PERF-01` | Frontend tải nhanh, đóng gói tối ưu bằng Vite | `vite build` sạch lỗi trong `2.63s` (bundle JS gzip `85 kB`) | **ĐẠT** |
| `NFR-PERF-02` | API Web trung bình `< 300 ms` | `/api/specialties`: `95.2 ms`, `/api/doctors`: `97.8 ms`, đặt lịch: `208.8 ms` | **ĐẠT** |
| `NFR-AI-01` | Phân loại ML cục bộ `< 100 ms` | `6.4 ms – 25.6 ms` (nạp sẵn `.joblib` trong RAM) | **ĐẠT** |
| `NFR-AI-02` | Truy xuất RAG cục bộ `< 200 ms` | `1.4 ms – 8.2 ms` (24 đoạn tri thức lập chỉ mục trong RAM) | **ĐẠT** |
| `NFR-AI-03` | Tổng thời gian AI `<= 4–8s` + Fallback | Fallback Cấp 1: `~160 ms`; timeout Gemini cấu hình `10s` | **ĐẠT** |
| `NFR-AI-04` | Rate Limit `10–15 req/phút` | Đã áp dụng `express-rate-limit` (`15 req/phút`) trên `/api/ai/consult` | **ĐẠT** |
| `NFR-SEC-01/02/03` | `bcrypt >= 10`, JWT `HS256`, RBAC chặt chẽ | Đã xác minh ở `TC-04`, `TC-05`, `TC-12`, `TC-15` | **ĐẠT** |
| `NFR-REL-01` | Nhất quán khi 2 người đặt cùng 1 slot | Đã xác minh ở `TC-07` (`Promise.all` → đúng 1 `201` + 1 `409`) | **ĐẠT** |

---

## 4. Lỗi thực tế đã phát hiện và khắc phục trong quá trình kiểm thử

1. **Lỗi vòng lặp `useEffect` gây giật giao diện trang Đặt lịch (`/booking`):** Do `refreshManageAppointments` phụ thuộc vào `currentUser` trong `ClinicContext.jsx` khiến `useEffect` gọi lại liên tục → Đã khắc phục bằng `useRef` + tách `loadSlots` theo `doctor.id` + cố định `min-h-[180px]` (commit `b82134a`).
2. **Lỗi hiển thị slot đã qua giờ của ngày hiện tại (`BR-03`):** Phát hiện khi chạy `TC-06` vào buổi tối (`18:37`), truy vấn `work_date >= CAST(GETDATE() AS DATE)` vẫn lấy slot buổi sáng của ngày hôm đó → Đã bổ sung kiểm tra `start_time >= DATEADD(MINUTE, 30, ...)` cho `nextAvailableSlot` và cờ `isPast` trong `backend/src/routes/public.routes.js`.
3. **Tương thích Windows Smart App Control với `pandas 3.1.2`:** Chuyển về bản ổn định `pandas>=2.2.0,<3.0.0` (`2.2.3`) giúp cả `pandas` và `seaborn` chạy ổn định 100% trên Windows 11.

# KỊCH BẢN DEMO & HƯỚNG DẪN BẢO VỆ ĐỒ ÁN CƠ SỞ 2 (G4)

## ĐỀ TÀI: WEBSITE ĐẶT LỊCH KHÁM BỆNH TÍCH HỢP AI TƯ VẤN

Thời lượng trình bày đề xuất: **10 – 12 phút** (Demo trực tiếp trên hệ thống 3 tầng + SQL Server 2022).

---

## 1. Chuẩn bị trước giờ bảo vệ (Checklist 3 phút)

Đảm bảo cả 3 dịch vụ đều đang chạy xanh trước khi chia sẻ màn hình:
- **Frontend (React + Vite):** `http://localhost:5173/`
- **Backend API (Node.js + Express):** `http://localhost:5000/api/health`
- **AI Service (FastAPI Swagger):** `http://localhost:8000/docs`
- **SSMS (SQL Server Management Studio):** Mở sẵn kết nối tới `LAPTOP-TH7348DF` → database `dat_lich_kham_ai` và 1 tab query sẵn:
  ```sql
  SELECT TOP 5 appointment_code, status, work_date, start_time, source, symptoms_note
  FROM dbo.appointments ORDER BY id DESC;

  SELECT TOP 5 symptom_input, predicted_specialty_code, confidence_score, is_emergency, fallback_level
  FROM dbo.chat_logs ORDER BY id DESC;
  ```

---

## 2. Kịch bản Demo 6 bước (Live Walkthrough)

### Bước 1 — Giới thiệu tổng quan & Trang chủ (1.5 phút)
- Mở `http://localhost:5173/`.
- Giới thiệu bài toán thực tế: bệnh nhân thường chờ lâu và không biết triệu chứng của mình khám khoa nào.
- Lướt nhanh **8 chuyên khoa** và **16 bác sĩ** (tải trực tiếp từ SQL Server). Thử bấm vào chuyên khoa **Tiêu hóa** hoặc gõ từ khóa tìm kiếm để chứng minh bộ lọc hoạt động tức thì.

### Bước 2 — Demo điểm nhấn: Trợ lý AI Tư vấn Triệu chứng (3 phút)
- Mở **nút nổi "AI Tư vấn triệu chứng"** ở góc phải (hoặc vào trang `/ai-consult`).
- **Tình huống A (An toàn cấp cứu 115):** Bấm chip *"Đau thắt ngực dữ dội kèm khó thở cấp..."* → Chỉ cho Hội đồng thấy **bộ lọc Red-Flag Safety** lập tức hiển thị **khung cảnh báo đỏ gọi 115**, không gợi ý đặt lịch ngoại trú.
- **Tình huống B (Phân loại chuyên khoa + RAG + Đặt lịch nhanh):** Nhập *"Tôi hay bị ợ chua buổi tối và đau âm ỉ vùng thượng vị sau khi ăn"*.
  - Giải thích luồng vừa chạy: Frontend → Backend Express → FastAPI AI Service (`TF-IDF + LinearSVC` dự đoán **Tiêu hóa** ~88–90% trong `< 30ms` + RAG truy xuất lưu ý nhịn ăn nội soi từ `specialties_guide.json` + câu **Miễn trừ trách nhiệm y tế** bắt buộc) → Backend truy vấn 2 bác sĩ Tiêu hóa đang có lịch trống thật từ SQL Server.
  - Nhấn nút **"Đặt lịch ngay"** trên thẻ **TS.BS Ngô Quang Dũng** → chuyển thẳng sang `/booking/9` với triệu chứng đã tự động điền sẵn!

### Bước 3 — Đặt lịch khám không trùng giờ & Hủy lịch giải phóng slot (2 phút)
- Đăng nhập nhanh tài khoản Bệnh nhân **Nguyễn Văn An** (`nguyenvanan@gmail.com` / `password`) — xác thực `bcrypt` + cấp JWT thật.
- Chọn ngày ngày mai và 01 khung giờ **30 phút** còn trống, nhấn **"Xác nhận đặt lịch khám"**.
- Cho thấy khung giờ vừa đặt lập tức chuyển sang trạng thái **Đã đặt (gạch mờ)** và mã lịch hẹn `AP...` xuất hiện ở trang **Lịch hẹn của tôi (`/appointments`)**.
- Thử bấm **Hủy lịch hẹn**, nhập lý do → quay lại thấy khung giờ 30 phút đó tự động mở lại trạng thái trống (`BR-05`).

### Bước 4 — Demo Phân quyền RBAC & Luồng Bác sĩ / Quản trị viên (2.5 phút)
- Vào trang **Quản lý BS / Admin (`/manage`)**:
  - Chuyển sang **Phiên Bác sĩ (`BS.CKII Võ Thành Công`)**: chỉ nhìn thấy đúng lịch hẹn của chuyên khoa Tai - Mũi - Họng; thao tác bấm **Duyệt** hoặc **Hoàn thành** kèm ghi chú dặn dò.
  - Chuyển sang **Phiên Quản trị viên (`Admin`)**:
    - Xem Dashboard thống kê toàn phòng khám (số bệnh nhân, bác sĩ, lượt đặt từ AI, cảnh báo cấp cứu 115).
    - Mở nhanh tab **Quản lý Bác sĩ**, **Quản lý Chuyên khoa** và **Phân ca & Khung giờ 30p** (thử tạo 1 ca trực mới tự động sinh 7 slot 30 phút và bấm khóa 1 slot lẻ).
    - Bấm nút **"Đồng bộ tri thức RAG"** trên góc phải để minh họa `UC-21` gọi trực tiếp sang FastAPI tái lập chỉ mục 24 đoạn tri thức.

### Bước 5 — Chứng minh dữ liệu thật trên SQL Server & FastAPI Swagger (1.5 phút)
- Mở **SSMS**, bấm `F5` chạy 2 câu `SELECT` trên `dbo.appointments` và `dbo.chat_logs` để Hội đồng thấy bản ghi vừa thao tác trên web đã lưu thật trong SQL Server 2022.
- Mở nhanh `http://localhost:8000/docs` để giới thiệu kiến trúc AI Microservice độc lập chuẩn OpenAPI.
- *(Tùy chọn gây ấn tượng mạnh)* Chạy nhanh `node tests/e2e_full_suite.mjs` ngay trong terminal để chứng minh **15/15 test case PASS** bao gồm cả kịch bản Race Condition 2 người đặt cùng 1 slot đồng thời!

---

## 3. Bộ câu hỏi vấn đáp thường gặp của Hội đồng & Gợi ý trả lời

1. **Hỏi: Nếu 2 bệnh nhân cùng bấm đặt 1 khung giờ của cùng 1 bác sĩ tại đúng cùng 1 thời điểm thì hệ thống xử lý thế nào?**
   - *Trả lời:* Em thiết kế **bảo vệ 2 lớp**: Lớp 1 dùng Transaction SQL Server khóa hàng độc quyền `SELECT ... FROM dbo.time_slots WITH (UPDLOCK, ROWLOCK)` nên yêu cầu thứ hai phải chờ và thấy `is_booked = 1`; Lớp 2 dùng **Filtered UNIQUE Index** `uq_appointments_active_slot` trên `(time_slot_id) WHERE status IN ('PENDING','CONFIRMED','COMPLETED')`. Em đã kiểm thử thực tế bằng `Promise.all` trong `TC-07`: chắc chắn chỉ 1 người nhận `201 Created`, người còn lại nhận `409 Conflict` và tự tải lại lịch trống.

2. **Hỏi: Tại sao không gọi thẳng Gemini API luôn mà phải kết hợp thêm Scikit-learn và RAG?**
   - *Trả lời:* Nếu gọi thuần LLM rất dễ bịa đặt tên bác sĩ không tồn tại (hallucination), phân loại không nhất quán và khi hết quota/mất mạng thì toàn bộ chức năng chết theo. Với kiến trúc lai 3 lớp: (1) `Scikit-learn` phân loại chuyên khoa ổn định trong `< 30ms` trên tập dữ liệu tiếng Việt đã làm sạch (Accuracy `86.08%`), (2) `RAG` cung cấp dữ liệu phòng khám xác thực, (3) danh sách bác sĩ và slot trống truy vấn trực tiếp từ SQL Server, và (4) có cơ chế **Fallback 2 cấp** nên dù Gemini API lỗi/quá tải, người bệnh vẫn nhận đúng chuyên khoa và bấm **"Đặt lịch ngay"** bình thường.

3. **Hỏi: Tại sao dùng Filtered UNIQUE Index thay vì UNIQUE thường trên `time_slot_id` trong bảng `appointments`?**
   - *Trả lời:* Vì khi bệnh nhân A đặt rồi hủy (`status = 'CANCELLED'`), hệ thống vẫn phải lưu lại bản ghi đã hủy để đối chiếu lịch sử, đồng thời cho phép bệnh nhân B đặt lại chính khung giờ đó (`BR-05`). Nếu đặt `UNIQUE` thường trên `time_slot_id` thì bệnh nhân B sẽ không thể đặt lại được. Filtered UNIQUE Index chỉ ràng buộc duy nhất cho các trạng thái hiệu lực (`PENDING`, `CONFIRMED`, `COMPLETED`), giải quyết triệt để cả 2 yêu cầu.

4. **Hỏi: Hệ thống xử lý vấn đề an toàn y tế như thế nào khi AI tư vấn sai?**
   - *Trả lời:* Hệ thống áp dụng 3 lớp bảo vệ: (1) Bộ lọc **Red-Flag 115** chặn ngay các triệu chứng nguy hiểm cấp tính để cảnh báo gọi cấp cứu; (2) System Prompt cấm AI chẩn đoán xác định hay kê đơn thuốc, ngưỡng tin cậy `< 0.45` tự chuyển về *Nội tổng quát*; (3) Luôn hiển thị nổi bật **Thông báo miễn trừ trách nhiệm y tế** ở mọi phản hồi AI.

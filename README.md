# MedAI Clinic — Website Đặt Lịch Khám Bệnh Tích Hợp AI Tư Vấn

> **Đồ án Cơ sở 2** — Hệ thống đặt lịch khám ngoại trú trực tuyến theo kiến trúc 3 tầng hiện đại, tích hợp **Trợ lý AI tư vấn triệu chứng tiếng Việt** (`Scikit-learn` + `RAG` + `Gemini API`) và cơ chế chống đặt trùng khung giờ 30 phút bằng giao dịch ACID.

---

## 1. Kiến trúc & Công nghệ sử dụng

| Tầng hệ thống | Công nghệ | Cổng mặc định | Vai trò chính |
| :--- | :--- | :---: | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, React Router, Lucide Icons | `5173` | Giao diện tiếng Việt chuẩn y tế Responsive cho 3 vai trò (Bệnh nhân, Bác sĩ, Quản trị viên) + Khung Chat AI nổi & toàn màn hình. |
| **Backend API** | Node.js, Express.js, `mssql`, `bcryptjs`, `jsonwebtoken`, `express-rate-limit` | `5000` | RESTful API nghiệp vụ, xác thực JWT/RBAC, đặt lịch chống trùng giờ (`WITH (UPDLOCK, ROWLOCK)`), làm cổng gọi AI Service kèm Fallback Cấp 2. |
| **AI Service** | Python 3.12, FastAPI, Uvicorn, Scikit-learn, Joblib, Google GenAI SDK | `8000` | Microservice AI độc lập: Bộ lọc cấp cứu **115**, phân loại **8 chuyên khoa** (`TF-IDF + LinearSVC`, Accuracy `86.08%`), truy xuất **RAG** (3 tệp tri thức), gọi **Gemini API** + Fallback Cấp 1. |
| **Cơ sở dữ liệu** | Microsoft SQL Server 2022 *(kèm bản script MySQL 8 tương đương)* | `1433` | Database `dat_lich_kham_ai` gồm **9 bảng**, Filtered UNIQUE Indexes chống đặt trùng giờ (`BR-01`, `BR-02`), 8 chuyên khoa, 16 bác sĩ và 1.176 khung giờ 30 phút cho 7 ngày tới. |

---

## 2. Cấu trúc thư mục dự án

```text
dat-lich-kham-ai/
├── docs/                              # Bộ tài liệu báo cáo Đồ án Cơ sở 2
│   ├── G1.2_SRS.md                    # Đặc tả yêu cầu phần mềm (SRS)
│   ├── G1.3_UML_KienTruc.md           # Bộ sơ đồ UML & Kiến trúc hệ thống
│   ├── G2.1_ERD.md                    # Thiết kế CSDL & Sơ đồ ERD
│   ├── G2.3_confusion_matrix.png      # Biểu đồ Confusion Matrix mô hình AI Baseline
│   ├── G4_Test_Report.md              # Báo cáo kiểm thử E2E (15/15 PASS) & NFR
│   └── G4_Demo_Script.md              # Kịch bản Demo & Q&A bảo vệ đồ án
├── database/                          # Script khởi tạo & dữ liệu mẫu
│   ├── schema_sqlserver.sql           # Script T-SQL cho Microsoft SQL Server 2022
│   ├── seed_sqlserver.sql             # Dữ liệu mẫu SQL Server (8 khoa, 16 BS, 7 ngày slot)
│   ├── schema.sql                     # Script MySQL 8.0+ (dự phòng tương thích)
│   └── seed.sql                       # Dữ liệu mẫu MySQL 8.0+
├── ai-service/                        # Dịch vụ AI độc lập (Python + FastAPI)
│   ├── app/                           # FastAPI Router & Services (classifier, rag, advisor, orchestrator)
│   ├── data/
│   │   ├── raw/symptoms_raw.csv       # 400 mẫu triệu chứng thô tiếng Việt
│   │   ├── symptoms_specialty_vi.csv  # 392 mẫu sạch cân bằng (49 mẫu x 8 chuyên khoa)
│   │   └── rag/                       # 3 tệp tri thức RAG (clinic_info.md, specialties_guide.json, faq_booking.json)
│   ├── models/                        # Mô hình đã huấn luyện (specialty_classifier_baseline.joblib)
│   ├── notebooks/G2.3_baseline_ai.ipynb # Notebook huấn luyện & đánh giá Baseline (đã lưu output)
│   ├── scripts/clean_data.py          # Script làm sạch dữ liệu tiếng Việt
│   ├── requirements.txt
│   └── .env.example
├── backend/                           # Backend RESTful API (Node.js + Express)
│   ├── src/
│   │   ├── config/db.js               # Connection Pool SQL Server (mssql)
│   │   ├── middleware/auth.js         # JWT & RBAC middleware
│   │   ├── routes/                    # auth, public, appointments, ai, admin
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
├── frontend/                          # Giao diện Web (React + Vite + Tailwind CSS)
│   ├── src/
│   │   ├── api/client.js              # Fetch client tự động gắn JWT Bearer
│   │   ├── context/ClinicContext.jsx  # Quản lý trạng thái toàn ứng dụng
│   │   ├── components/                # Navbar, Footer, AIChatWidget, AIChatPanel, ProfileModal
│   │   └── pages/                     # Home, Booking, Appointments, Auth, Management, AIConsult
│   └── package.json
├── tests/
│   └── e2e_full_suite.mjs             # Bộ kiểm thử tự động 15 kịch bản (gồm Race Condition)
├── .env.example
└── .gitignore
```

---

## 3. Hướng dẫn cài đặt và khởi chạy 3 dịch vụ

### Bước 1: Khởi tạo Cơ sở dữ liệu (SQL Server 2022)
Chạy lần lượt 2 tệp SQL trên SQL Server (qua SSMS hoặc `sqlcmd`):
```powershell
sqlcmd -S LAPTOP-TH7348DF -U sa -P 123456 -C -I -b -i database/schema_sqlserver.sql
sqlcmd -S LAPTOP-TH7348DF -U sa -P 123456 -C -I -b -i database/seed_sqlserver.sql
```
*(Nếu dùng MySQL 8, chạy tương ứng `database/schema.sql` và `database/seed.sql`.)*

### Bước 2: Cấu hình biến môi trường (`.env`)
Sao chép `.env.example` thành `.env` ở thư mục gốc và điền thông tin kết nối SQL Server của bạn.
- Để bật sinh câu trả lời tự nhiên bằng **Google Gemini API**, điền khóa thật vào biến `GEMINI_API_KEY=...`.
- Nếu chưa điền `GEMINI_API_KEY`, AI Service tự động hoạt động ở chế độ **Fallback Cấp 1** (vẫn chạy đủ `Scikit-learn` + `RAG` + truy vấn bác sĩ thật từ SQL Server kèm miễn trừ trách nhiệm y tế).

### Bước 3: Cài đặt thư viện & Khởi chạy 3 dịch vụ (mở 3 cửa sổ terminal)

**Terminal 1 — AI Service (Python + FastAPI, cổng `8000`):**
```powershell
python -m pip install -r ai-service/requirements.txt
python -m uvicorn app.main:app --app-dir ai-service --host 0.0.0.0 --port 8000
```
- Swagger UI kiểm thử AI Service: `http://localhost:8000/docs`

**Terminal 2 — Backend API (Node.js + Express, cổng `5000`):**
```powershell
npm --prefix backend install
npm --prefix backend start
```
- Kiểm tra kết nối DB: `http://localhost:5000/api/health`

**Terminal 3 — Frontend Web (React + Vite, cổng `5173`):**
```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```
- Mở trình duyệt truy cập: **`http://localhost:5173/`**

---

## 4. Tài khoản kiểm thử mẫu (Mật khẩu chung: `password`)

| Vai trò | Họ và tên | Email đăng nhập | Số điện thoại |
| :---: | :--- | :--- | :---: |
| **Quản trị viên (`ADMIN`)** | Nguyễn Quản Trị | `admin@phongkhamai.vn` | `0901000001` |
| **Bác sĩ (`DOCTOR`)** | BS.CKII Võ Thành Công *(Tai - Mũi - Họng)* | `bs.thanhcong@phongkhamai.vn` | `0902000005` |
| **Bệnh nhân 1 (`PATIENT`)** | Nguyễn Văn An | `nguyenvanan@gmail.com` | `0912000001` |
| **Bệnh nhân 2 (`PATIENT`)** | Trần Thị Bình | `tranthibinh@gmail.com` | `0912000002` |

*(Ngoài ra còn 15 tài khoản bác sĩ khác từ `0902000001` đến `0902000016` đều dùng mật khẩu `password`.)*

---

## 5. Chạy bộ kiểm thử tự động toàn trình (15 kịch bản E2E)

Sau khi bật đủ 3 dịch vụ, chạy lệnh sau để kiểm tra toàn bộ luồng nghiệp vụ, bảo mật RBAC, kiểm thử đồng thời Race Condition và luồng AI 3 tầng:
```powershell
node tests/e2e_full_suite.mjs
```
Kết quả chuẩn: **`15/15 PASS | 0 FAIL`** (tự động dọn dẹp dữ liệu test tạm sau khi hoàn tất).

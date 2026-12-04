-- ============================================================================
-- HỆ THỐNG: WEBSITE ĐẶT LỊCH KHÁM BỆNH TÍCH HỢP AI TƯ VẤN (Đồ án Cơ sở 2)
-- HỆ QUẢN TRỊ: Microsoft SQL Server 2022 (T-SQL)
-- TỆP: database/seed_sqlserver.sql
-- ============================================================================
-- THÔNG TIN TÀI KHOẢN KIỂM THỬ (BCRYPT HASH SALT ROUNDS 10)
--   * Mật khẩu gốc dùng chung : password
--   * Quản trị viên (ADMIN)   : admin@phongkhamai.vn       | SĐT: 0901000001
--   * Bác sĩ mẫu (DOCTOR)     : bs.minhanh@phongkhamai.vn  | SĐT: 0902000001 (+15 BS khác)
--   * Bệnh nhân 1 (PATIENT)   : nguyenvanan@gmail.com      | SĐT: 0912000001
--   * Bệnh nhân 2 (PATIENT)   : tranthibinh@gmail.com      | SĐT: 0912000002
-- ============================================================================

USE dat_lich_kham_ai;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET NOCOUNT ON;
GO

-- ----------------------------------------------------------------------------
-- 1. Chèn 8 chuyên khoa đã chốt trong SRS
-- ----------------------------------------------------------------------------
SET IDENTITY_INSERT dbo.specialties ON;
INSERT INTO dbo.specialties (id, code, name, description, icon_url, is_active) VALUES
(1, 'NOI_TONG_QUAT', N'Nội tổng quát',
    N'Khám sức khỏe định kỳ, sàng lọc bệnh lý nội khoa tổng quát, xử lý triệu chứng sốt kéo dài, mệt mỏi, rối loạn chuyển hóa.',
    N'/assets/icons/noi-tong-quat.svg', 1),
(2, 'TIM_MACH', N'Tim mạch',
    N'Chẩn đoán và theo dõi tăng huyết áp, rối loạn nhịp tim, đau thắt ngực, bệnh mạch vành và suy tim mạn tính.',
    N'/assets/icons/tim-mach.svg', 1),
(3, 'TAI_MUI_HONG', N'Tai - Mũi - Họng',
    N'Khám nội soi và điều trị viêm họng, viêm amidan, viêm xoang, viêm mũi dị ứng, ù tai, viêm tai giữa và rối loạn thanh quản.',
    N'/assets/icons/tai-mui-hong.svg', 1),
(4, 'DA_LIEU', N'Da liễu',
    N'Khám và điều trị mụn trứng cá, viêm da cơ địa, dị ứng, mề đay, nấm da, vảy nến và các bệnh lý tóc - móng.',
    N'/assets/icons/da-lieu.svg', 1),
(5, 'TIEU_HOA', N'Tiêu hóa',
    N'Thăm khám bệnh lý dạ dày - tá tràng, trào ngược dạ dày thực quản (GERD), hội chứng ruột kích thích, bệnh lý gan mật.',
    N'/assets/icons/tieu-hoa.svg', 1),
(6, 'CO_XUONG_KHOP', N'Cơ xương khớp',
    N'Chẩn đoán và điều trị thoái hóa khớp, thoát vị đĩa đệm, đau vai gáy, viêm khớp dạng thấp, loãng xương và chấn thương thể thao.',
    N'/assets/icons/co-xuong-khop.svg', 1),
(7, 'THAN_KINH', N'Thần kinh',
    N'Khám đau nửa đầu, rối loạn tiền đình, mất ngủ kéo dài, tê bì tay chân, đau dây thần kinh tọa và suy giảm trí nhớ.',
    N'/assets/icons/than-kinh.svg', 1),
(8, 'NHI_KHOA', N'Nhi khoa',
    N'Chăm sóc sức khỏe toàn diện cho trẻ em từ sơ sinh đến 15 tuổi: bệnh lý hô hấp, tiêu hóa nhi, dinh dưỡng và tư vấn tiêm chủng.',
    N'/assets/icons/nhi-khoa.svg', 1);
SET IDENTITY_INSERT dbo.specialties OFF;
GO

-- ----------------------------------------------------------------------------
-- 2. Chèn 19 tài khoản (1 Admin, 16 Bác sĩ, 2 Bệnh nhân) — mật khẩu gốc: password
-- ----------------------------------------------------------------------------
DECLARE @DEMO_BCRYPT_HASH VARCHAR(255) = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

SET IDENTITY_INSERT dbo.users ON;
INSERT INTO dbo.users (id, full_name, email, phone, password_hash, role, avatar_url, is_active) VALUES
(1,  N'Nguyễn Quản Trị',       N'admin@phongkhamai.vn',        '0901000001', @DEMO_BCRYPT_HASH, 'ADMIN',   N'/assets/avatars/admin.png', 1),
(2,  N'Nguyễn Minh Anh',       N'bs.minhanh@phongkhamai.vn',   '0902000001', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-01.png', 1),
(3,  N'Trần Quốc Bảo',         N'bs.quocbao@phongkhamai.vn',   '0902000002', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-02.png', 1),
(4,  N'Lê Hoàng Nam',          N'bs.hoangnam@phongkhamai.vn',  '0902000003', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-03.png', 1),
(5,  N'Phạm Thị Thu Hà',       N'bs.thuha@phongkhamai.vn',     '0902000004', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-04.png', 1),
(6,  N'Võ Thành Công',         N'bs.thanhcong@phongkhamai.vn', '0902000005', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-05.png', 1),
(7,  N'Đặng Ngọc Linh',        N'bs.ngoclinh@phongkhamai.vn',  '0902000006', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-06.png', 1),
(8,  N'Bùi Thị Mai Phương',    N'bs.maiphuong@phongkhamai.vn', '0902000007', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-07.png', 1),
(9,  N'Hoàng Đức Huy',         N'bs.duchuy@phongkhamai.vn',    '0902000008', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-08.png', 1),
(10, N'Ngô Quang Dũng',        N'bs.quangdung@phongkhamai.vn', '0902000009', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-09.png', 1),
(11, N'Đỗ Thị Khánh Vân',      N'bs.khanhvan@phongkhamai.vn',  '0902000010', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-10.png', 1),
(12, N'Phan Văn Kiên',         N'bs.vankien@phongkhamai.vn',   '0902000011', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-11.png', 1),
(13, N'Lý Thị Thanh Thảo',     N'bs.thanhthao@phongkhamai.vn', '0902000012', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-12.png', 1),
(14, N'Vũ Đình Khôi',          N'bs.dinhkhoi@phongkhamai.vn',  '0902000013', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-13.png', 1),
(15, N'Trương Thị Hồng Nhung', N'bs.hongnhung@phongkhamai.vn', '0902000014', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-14.png', 1),
(16, N'Huỳnh Tấn Phát',        N'bs.tanphat@phongkhamai.vn',   '0902000015', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-15.png', 1),
(17, N'Nguyễn Thị Bích Ngọc',  N'bs.bichngoc@phongkhamai.vn',  '0902000016', @DEMO_BCRYPT_HASH, 'DOCTOR',  N'/assets/avatars/doc-16.png', 1),
(18, N'Nguyễn Văn An',         N'nguyenvanan@gmail.com',       '0912000001', @DEMO_BCRYPT_HASH, 'PATIENT', N'/assets/avatars/patient-01.png', 1),
(19, N'Trần Thị Bình',         N'tranthibinh@gmail.com',       '0912000002', @DEMO_BCRYPT_HASH, 'PATIENT', N'/assets/avatars/patient-02.png', 1);
SET IDENTITY_INSERT dbo.users OFF;
GO

-- ----------------------------------------------------------------------------
-- 3. Chèn hồ sơ 2 Bệnh nhân
-- ----------------------------------------------------------------------------
SET IDENTITY_INSERT dbo.patient_profiles ON;
INSERT INTO dbo.patient_profiles (id, user_id, date_of_birth, gender, address, medical_history) VALUES
(1, 18, '1995-04-12', 'MALE',   N'124 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh', N'Không có tiền sử dị ứng thuốc; hay bị viêm mũi dị ứng khi chuyển mùa.'),
(2, 19, '1998-09-25', 'FEMALE', N'58 Lê Lợi, Quận Hải Châu, TP. Đà Nẵng',      N'Tiền sử viêm dạ dày nhẹ năm 2024.');
SET IDENTITY_INSERT dbo.patient_profiles OFF;
GO

-- ----------------------------------------------------------------------------
-- 4. Chèn hồ sơ 16 Bác sĩ (2 bác sĩ / chuyên khoa x 8 chuyên khoa)
-- ----------------------------------------------------------------------------
SET IDENTITY_INSERT dbo.doctors ON;
INSERT INTO dbo.doctors (id, user_id, specialty_id, degree, experience_years, consultation_fee, room_number, bio, is_active) VALUES
(1,  2,  1, N'BS.CKII',   16, 250000, N'P101', N'Hơn 16 năm kinh nghiệm khám nội tổng quát, quản lý bệnh mạn tính (đái tháo đường, rối loạn mỡ máu) và tầm soát sức khỏe định kỳ.', 1),
(2,  3,  1, N'ThS.BS',    10, 200000, N'P102', N'Tốt nghiệp Thạc sĩ Nội khoa tại Đại học Y Dược, chuyên sâu khám tổng quát, tư vấn dinh dưỡng và theo dõi sức khỏe người trưởng thành.', 1),
(3,  4,  2, N'PGS.TS.BS', 22, 450000, N'P103', N'Chuyên gia đầu ngành Tim mạch với 22 năm kinh nghiệm chẩn đoán và điều trị tăng huyết áp kháng trị, rối loạn nhịp tim và bệnh mạch vành.', 1),
(4,  5,  2, N'BS.CKI',    12, 300000, N'P104', N'Bác sĩ Chuyên khoa I Tim mạch, giàu kinh nghiệm siêu âm tim, đọc điện tâm đồ và quản lý bệnh nhân tim mạch ngoại trú.', 1),
(5,  6,  3, N'BS.CKII',   15, 280000, N'P201', N'Chuyên sâu nội soi Tai - Mũi - Họng, điều trị viêm xoang mạn tính, viêm amidan, ù tai và các rối loạn dây thanh quản.', 1),
(6,  7,  3, N'ThS.BS',     9, 220000, N'P202', N'Kinh nghiệm điều trị viêm mũi dị ứng, viêm họng cấp - mạn tính và bệnh lý Tai - Mũi - Họng ở cả người lớn và trẻ nhỏ.', 1),
(7,  8,  4, N'BS.CKII',   14, 300000, N'P203', N'Chuyên gia Da liễu lâm sàng với 14 năm kinh nghiệm điều trị mụn trứng cá nặng, viêm da cơ địa, mề đay mạn tính và nấm da.', 1),
(8,  9,  4, N'ThS.BS',     8, 250000, N'P204', N'Tận tâm trong điều trị da nhạy cảm, dị ứng mỹ phẩm, viêm da tiếp xúc và chăm sóc phục hồi hàng rào bảo vệ da.', 1),
(9,  10, 5, N'TS.BS',     18, 350000, N'P301', N'Tiến sĩ chuyên ngành Tiêu hóa - Gan mật, thế mạnh điều trị viêm loét dạ dày HP, trào ngược dạ dày thực quản (GERD) và bệnh lý đại tràng.', 1),
(10, 11, 5, N'BS.CKI',    11, 250000, N'P302', N'Kinh nghiệm thăm khám rối loạn tiêu hóa kéo dài, hội chứng ruột kích thích và tư vấn chế độ ăn cho bệnh nhân dạ dày.', 1),
(11, 12, 6, N'BS.CKII',   17, 320000, N'P303', N'17 năm công tác chuyên khoa Cơ xương khớp, điều trị hiệu quả thoái hóa khớp gối, thoát vị đĩa đệm cột sống và bệnh Gout.', 1),
(12, 13, 6, N'ThS.BS',     9, 240000, N'P304', N'Chuyên khám đau cổ vai gáy dân văn phòng, viêm khớp, loãng xương và phục hồi vận động sau chấn thương thể thao.', 1),
(13, 14, 7, N'TS.BS',     19, 380000, N'P401', N'Chuyên sâu bệnh lý Thần kinh nội khoa: đau nửa đầu Migraine, rối loạn tiền đình, mất ngủ mạn tính và phòng ngừa đột quỵ.', 1),
(14, 15, 7, N'BS.CKI',    11, 280000, N'P402', N'Giàu kinh nghiệm điều trị tê bì chân tay, đau dây thần kinh tọa, rối loạn lo âu kèm mất ngủ và suy giảm trí nhớ.', 1),
(15, 16, 8, N'BS.CKII',   16, 280000, N'P403', N'16 năm kinh nghiệm Nhi khoa tổng quát, điều trị bệnh hô hấp nhi (viêm phế quản, ho kéo dài), sốt siêu vi và tiêu hóa ở trẻ.', 1),
(16, 17, 8, N'ThS.BS',    10, 220000, N'P404', N'Bác sĩ Nhi khoa nhẹ nhàng, thân thiện với trẻ nhỏ; chuyên khám dinh dưỡng, biếng ăn, phát ban và tư vấn lịch tiêm chủng.', 1);
SET IDENTITY_INSERT dbo.doctors OFF;
GO

-- ----------------------------------------------------------------------------
-- 5. Tự động sinh lịch làm việc (work_schedules) cho 7 ngày tới
-- ----------------------------------------------------------------------------
;WITH next_days AS (
    SELECT 1 AS day_offset
    UNION ALL
    SELECT day_offset + 1 FROM next_days WHERE day_offset < 7
)
INSERT INTO dbo.work_schedules (doctor_id, work_date, shift_type, start_time, end_time, slot_duration_min, room_number, is_active, created_by)
SELECT
    d.id,
    DATEADD(DAY, nd.day_offset, CAST(GETDATE() AS DATE)),
    'MORNING',
    CAST('08:00:00' AS TIME(0)),
    CAST('11:30:00' AS TIME(0)),
    30,
    d.room_number,
    1,
    1
FROM dbo.doctors d
CROSS JOIN next_days nd
WHERE (d.id % 2 = 1) OR (d.id % 2 = 0 AND nd.day_offset % 2 = 0)

UNION ALL

SELECT
    d.id,
    DATEADD(DAY, nd.day_offset, CAST(GETDATE() AS DATE)),
    'AFTERNOON',
    CAST('13:30:00' AS TIME(0)),
    CAST('17:00:00' AS TIME(0)),
    30,
    d.room_number,
    1,
    1
FROM dbo.doctors d
CROSS JOIN next_days nd
WHERE (d.id % 2 = 0) OR (d.id % 2 = 1 AND nd.day_offset % 2 = 1);
GO

-- ----------------------------------------------------------------------------
-- 6. Tự động sinh khung giờ 30 phút (time_slots) cho 7 ngày tới (7 slot / ca)
-- ----------------------------------------------------------------------------
;WITH slot_idx AS (
    SELECT 0 AS n
    UNION ALL
    SELECT n + 1 FROM slot_idx WHERE n < 6
)
INSERT INTO dbo.time_slots (schedule_id, doctor_id, work_date, start_time, end_time, is_booked, is_locked)
SELECT
    ws.id,
    ws.doctor_id,
    ws.work_date,
    DATEADD(MINUTE, si.n * ws.slot_duration_min, ws.start_time),
    DATEADD(MINUTE, (si.n + 1) * ws.slot_duration_min, ws.start_time),
    0,
    0
FROM dbo.work_schedules ws
INNER JOIN slot_idx si
    ON DATEADD(MINUTE, (si.n + 1) * ws.slot_duration_min, ws.start_time) <= ws.end_time
ORDER BY ws.work_date, ws.doctor_id, DATEADD(MINUTE, si.n * ws.slot_duration_min, ws.start_time);
GO

-- ----------------------------------------------------------------------------
-- 7. Chèn 3 lịch hẹn mẫu (1 CONFIRMED, 1 PENDING từ AI, 1 CANCELLED đã trả slot)
-- ----------------------------------------------------------------------------
INSERT INTO dbo.appointments (
    appointment_code, patient_id, doctor_id, time_slot_id,
    work_date, start_time, end_time, consultation_fee,
    symptoms_note, status, doctor_note, source
)
SELECT TOP (1)
    'AP' + CONVERT(VARCHAR(8), ts.work_date, 112) + '-0001',
    1,
    ts.doctor_id,
    ts.id,
    ts.work_date,
    ts.start_time,
    ts.end_time,
    d.consultation_fee,
    N'Đau rát họng 3 ngày nay, kèm nghẹt mũi và hơi khàn tiếng vào buổi sáng.',
    'CONFIRMED',
    N'Vui lòng đến trước 15 phút để làm thủ tục nội soi Tai - Mũi - Họng.',
    'DIRECT'
FROM dbo.time_slots ts
INNER JOIN dbo.doctors d ON d.id = ts.doctor_id
WHERE ts.doctor_id = 5
  AND ts.work_date = DATEADD(DAY, 1, CAST(GETDATE() AS DATE))
  AND ts.start_time = CAST('08:30:00' AS TIME(0));

INSERT INTO dbo.appointments (
    appointment_code, patient_id, doctor_id, time_slot_id,
    work_date, start_time, end_time, consultation_fee,
    symptoms_note, status, doctor_note, source
)
SELECT TOP (1)
    'AP' + CONVERT(VARCHAR(8), ts.work_date, 112) + '-0002',
    2,
    ts.doctor_id,
    ts.id,
    ts.work_date,
    ts.start_time,
    ts.end_time,
    d.consultation_fee,
    N'Đau âm ỉ vùng thượng vị sau ăn và thường xuyên bị ợ chua buổi tối khoảng 1 tuần nay.',
    'PENDING',
    NULL,
    'AI_SUGGESTION'
FROM dbo.time_slots ts
INNER JOIN dbo.doctors d ON d.id = ts.doctor_id
WHERE ts.doctor_id = 9
  AND ts.work_date = DATEADD(DAY, 2, CAST(GETDATE() AS DATE))
  AND ts.start_time = CAST('09:00:00' AS TIME(0));

INSERT INTO dbo.appointments (
    appointment_code, patient_id, doctor_id, time_slot_id,
    work_date, start_time, end_time, consultation_fee,
    symptoms_note, status, cancel_reason, cancelled_by, cancelled_at, source
)
SELECT TOP (1)
    'AP' + CONVERT(VARCHAR(8), ts.work_date, 112) + '-0003',
    1,
    ts.doctor_id,
    ts.id,
    ts.work_date,
    ts.start_time,
    ts.end_time,
    d.consultation_fee,
    N'Khám sức khỏe tổng quát định kỳ.',
    'CANCELLED',
    N'Bận lịch công tác đột xuất, sẽ đặt lại vào cuối tuần.',
    18,
    SYSDATETIME(),
    'DIRECT'
FROM dbo.time_slots ts
INNER JOIN dbo.doctors d ON d.id = ts.doctor_id
WHERE ts.doctor_id = 1
  AND ts.work_date = DATEADD(DAY, 3, CAST(GETDATE() AS DATE))
  AND ts.start_time = CAST('10:00:00' AS TIME(0));
GO

-- Đồng bộ cờ is_booked = 1 chỉ cho các lịch hiệu lực
UPDATE ts
SET ts.is_booked = 1
FROM dbo.time_slots ts
INNER JOIN dbo.appointments a ON a.time_slot_id = ts.id
WHERE a.status IN ('PENDING', 'CONFIRMED', 'COMPLETED');
GO

-- ----------------------------------------------------------------------------
-- 8. Chèn dữ liệu mẫu lịch sử tư vấn AI (chat_sessions & chat_logs)
-- ----------------------------------------------------------------------------
SET IDENTITY_INSERT dbo.chat_sessions ON;
INSERT INTO dbo.chat_sessions (id, session_token, user_id, title) VALUES
(1, 'sess-demo-patient-02-tieuhoa', 19, N'Tư vấn triệu chứng ợ chua và đau thượng vị'),
(2, 'sess-demo-patient-01-tmh',     18, N'Tư vấn đau rát họng kèm nghẹt mũi');
SET IDENTITY_INSERT dbo.chat_sessions OFF;
GO

INSERT INTO dbo.chat_logs (
    session_id, user_id, symptom_input,
    predicted_specialty_id, predicted_specialty_code, confidence_score,
    is_emergency, fallback_level, rag_sources_json, recommended_doctor_ids,
    ai_response, disclaimer_text, response_time_ms
) VALUES
(
    1, 19,
    N'Tôi hay bị ợ chua buổi tối và đau âm ỉ vùng trên rốn sau khi ăn khoảng 1 tuần nay, nên khám khoa nào?',
    5, 'TIEU_HOA', 0.9240,
    0, 0,
    N'["specialties_guide.json", "clinic_info.md"]',
    N'[9, 10]',
    N'Dựa trên triệu chứng đau âm ỉ vùng thượng vị sau ăn và ợ chua vào buổi tối, bạn nên đăng ký khám chuyên khoa Tiêu hóa để bác sĩ thăm khám trực tiếp. Trước khi đi khám, bạn nên hạn chế đồ ăn cay nóng, cà phê và ghi lại các loại thuốc từng sử dụng gần đây.',
    N'Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn.',
    2150
),
(
    2, 18,
    N'Em bị đau rát cổ họng 3 ngày nay kèm nghẹt mũi và hơi khàn tiếng thì đặt khám bác sĩ nào ạ?',
    3, 'TAI_MUI_HONG', 0.9415,
    0, 0,
    N'["specialties_guide.json", "faq_booking.json"]',
    N'[5, 6]',
    N'Các triệu chứng đau rát họng, nghẹt mũi và khàn tiếng kéo dài 3 ngày rất phù hợp để thăm khám tại chuyên khoa Tai - Mũi - Họng. Bạn nên mang theo CCCD và đến sớm trước giờ hẹn khoảng 15 phút để làm thủ tục tiếp đón.',
    N'Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn.',
    1890
);
GO

PRINT N'Nạp dữ liệu mẫu (8 chuyên khoa, 16 bác sĩ, 1.176 khung giờ 7 ngày tới) thành công!';
GO

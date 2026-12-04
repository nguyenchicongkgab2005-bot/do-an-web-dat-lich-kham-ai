-- ============================================================================
-- HỆ THỐNG: WEBSITE ĐẶT LỊCH KHÁM BỆNH TÍCH HỢP AI TƯ VẤN (Đồ án Cơ sở 2)
-- MỐC: G2.1 - Dữ liệu mẫu kiểm thử (MySQL 8.0+)
-- TỆP: database/seed.sql
-- ============================================================================
-- THÔNG TIN TÀI KHOẢN KIỂM THỬ (TẤT CẢ DÙNG BCRYPT HASH HỢP LỆ - SALT ROUNDS 10)
-- ----------------------------------------------------------------------------
-- Mật khẩu gốc dùng chung để test đăng nhập : password
-- Chuỗi hash bcrypt tương ứng               : $2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
--   * Quản trị viên (ADMIN) : admin@phongkhamai.vn       | SĐT: 0901000001
--   * Bác sĩ mẫu (DOCTOR)   : bs.minhanh@phongkhamai.vn  | SĐT: 0902000001 (và 15 bác sĩ khác)
--   * Bệnh nhân 1 (PATIENT) : nguyenvanan@gmail.com      | SĐT: 0912000001
--   * Bệnh nhân 2 (PATIENT) : tranthibinh@gmail.com      | SĐT: 0912000002
-- ============================================================================

USE dat_lich_kham_ai;
SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ----------------------------------------------------------------------------
-- 1. Chèn 8 chuyên khoa đã chốt trong docs/G1.2_SRS.md
-- ----------------------------------------------------------------------------
INSERT INTO specialties (id, code, name, description, icon_url, is_active) VALUES
(1, 'NOI_TONG_QUAT', 'Nội tổng quát',
    'Khám sức khỏe định kỳ, sàng lọc bệnh lý nội khoa tổng quát, xử lý triệu chứng sốt kéo dài, mệt mỏi, rối loạn chuyển hóa.',
    '/assets/icons/noi-tong-quat.svg', 1),
(2, 'TIM_MACH', 'Tim mạch',
    'Chẩn đoán và theo dõi tăng huyết áp, rối loạn nhịp tim, đau thắt ngực, bệnh mạch vành và suy tim mạn tính.',
    '/assets/icons/tim-mach.svg', 1),
(3, 'TAI_MUI_HONG', 'Tai - Mũi - Họng',
    'Khám nội soi và điều trị viêm họng, viêm amidan, viêm xoang, viêm mũi dị ứng, ù tai, viêm tai giữa và rối loạn thanh quản.',
    '/assets/icons/tai-mui-hong.svg', 1),
(4, 'DA_LIEU', 'Da liễu',
    'Khám và điều trị mụn trứng cá, viêm da cơ địa, dị ứng, mề đay, nấm da, vảy nến và các bệnh lý tóc - móng.',
    '/assets/icons/da-lieu.svg', 1),
(5, 'TIEU_HOA', 'Tiêu hóa',
    'Thăm khám bệnh lý dạ dày - tá tràng, trào ngược dạ dày thực quản (GERD), hội chứng ruột kích thích, bệnh lý gan mật.',
    '/assets/icons/tieu-hoa.svg', 1),
(6, 'CO_XUONG_KHOP', 'Cơ xương khớp',
    'Chẩn đoán và điều trị thoái hóa khớp, thoát vị đĩa đệm, đau vai gáy, viêm khớp dạng thấp, loãng xương và chấn thương thể thao.',
    '/assets/icons/co-xuong-khop.svg', 1),
(7, 'THAN_KINH', 'Thần kinh',
    'Khám đau nửa đầu, rối loạn tiền đình, mất ngủ kéo dài, tê bì tay chân, đau dây thần kinh tọa và suy giảm trí nhớ.',
    '/assets/icons/than-kinh.svg', 1),
(8, 'NHI_KHOA', 'Nhi khoa',
    'Chăm sóc sức khỏe toàn diện cho trẻ em từ sơ sinh đến 15 tuổi: bệnh lý hô hấp, tiêu hóa nhi, dinh dưỡng và tư vấn tiêm chủng.',
    '/assets/icons/nhi-khoa.svg', 1);

-- ----------------------------------------------------------------------------
-- 2. Chèn tài khoản người dùng (1 Admin, 16 Bác sĩ, 2 Bệnh nhân)
--    Mật khẩu gốc để kiểm thử: password
-- ----------------------------------------------------------------------------
SET @DEMO_BCRYPT_HASH = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

INSERT INTO users (id, full_name, email, phone, password_hash, role, avatar_url, is_active) VALUES
-- Quản trị viên (1 tài khoản)
(1,  'Nguyễn Quản Trị',       'admin@phongkhamai.vn',        '0901000001', @DEMO_BCRYPT_HASH, 'ADMIN',   '/assets/avatars/admin.png', 1),

-- 16 Bác sĩ (2 bác sĩ / chuyên khoa x 8 chuyên khoa)
(2,  'Nguyễn Minh Anh',       'bs.minhanh@phongkhamai.vn',   '0902000001', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-01.png', 1),
(3,  'Trần Quốc Bảo',         'bs.quocbao@phongkhamai.vn',   '0902000002', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-02.png', 1),
(4,  'Lê Hoàng Nam',          'bs.hoangnam@phongkhamai.vn',  '0902000003', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-03.png', 1),
(5,  'Phạm Thị Thu Hà',       'bs.thuha@phongkhamai.vn',     '0902000004', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-04.png', 1),
(6,  'Võ Thành Công',         'bs.thanhcong@phongkhamai.vn', '0902000005', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-05.png', 1),
(7,  'Đặng Ngọc Linh',        'bs.ngoclinh@phongkhamai.vn',  '0902000006', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-06.png', 1),
(8,  'Bùi Thị Mai Phương',    'bs.maiphuong@phongkhamai.vn', '0902000007', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-07.png', 1),
(9,  'Hoàng Đức Huy',         'bs.duchuy@phongkhamai.vn',    '0902000008', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-08.png', 1),
(10, 'Ngô Quang Dũng',        'bs.quangdung@phongkhamai.vn', '0902000009', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-09.png', 1),
(11, 'Đỗ Thị Khánh Vân',      'bs.khanhvan@phongkhamai.vn',  '0902000010', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-10.png', 1),
(12, 'Phan Văn Kiên',         'bs.vankien@phongkhamai.vn',   '0902000011', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-11.png', 1),
(13, 'Lý Thị Thanh Thảo',     'bs.thanhthao@phongkhamai.vn', '0902000012', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-12.png', 1),
(14, 'Vũ Đình Khôi',          'bs.dinhkhoi@phongkhamai.vn',  '0902000013', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-13.png', 1),
(15, 'Trương Thị Hồng Nhung', 'bs.hongnhung@phongkhamai.vn', '0902000014', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-14.png', 1),
(16, 'Huỳnh Tấn Phát',        'bs.tanphat@phongkhamai.vn',   '0902000015', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-15.png', 1),
(17, 'Nguyễn Thị Bích Ngọc',  'bs.bichngoc@phongkhamai.vn',  '0902000016', @DEMO_BCRYPT_HASH, 'DOCTOR',  '/assets/avatars/doc-16.png', 1),

-- 2 Bệnh nhân mẫu
(18, 'Nguyễn Văn An',         'nguyenvanan@gmail.com',       '0912000001', @DEMO_BCRYPT_HASH, 'PATIENT', '/assets/avatars/patient-01.png', 1),
(19, 'Trần Thị Bình',         'tranthibinh@gmail.com',       '0912000002', @DEMO_BCRYPT_HASH, 'PATIENT', '/assets/avatars/patient-02.png', 1);

-- ----------------------------------------------------------------------------
-- 3. Chèn hồ sơ Bệnh nhân (2 bệnh nhân)
-- ----------------------------------------------------------------------------
INSERT INTO patient_profiles (id, user_id, date_of_birth, gender, address, medical_history) VALUES
(1, 18, '1995-04-12', 'MALE',   '124 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh', 'Không có tiền sử dị ứng thuốc; hay bị viêm mũi dị ứng khi chuyển mùa.'),
(2, 19, '1998-09-25', 'FEMALE', '58 Lê Lợi, Quận Hải Châu, TP. Đà Nẵng',      'Tiền sử viêm dạ dày nhẹ năm 2024.');

-- ----------------------------------------------------------------------------
-- 4. Chèn hồ sơ 16 Bác sĩ (2 bác sĩ cho mỗi chuyên khoa trong 8 chuyên khoa)
-- ----------------------------------------------------------------------------
INSERT INTO doctors (id, user_id, specialty_id, degree, experience_years, consultation_fee, room_number, bio, is_active) VALUES
-- 1. Nội tổng quát (specialty_id = 1)
(1,  2,  1, 'BS.CKII',   16, 250000, 'P101', 'Hơn 16 năm kinh nghiệm khám nội tổng quát, quản lý bệnh mạn tính (đái tháo đường, rối loạn mỡ máu) và tầm soát sức khỏe định kỳ.', 1),
(2,  3,  1, 'ThS.BS',    10, 200000, 'P102', 'Tốt nghiệp Thạc sĩ Nội khoa tại Đại học Y Dược, chuyên sâu khám tổng quát, tư vấn dinh dưỡng và theo dõi sức khỏe người trưởng thành.', 1),

-- 2. Tim mạch (specialty_id = 2)
(3,  4,  2, 'PGS.TS.BS', 22, 450000, 'P103', 'Chuyên gia đầu ngành Tim mạch với 22 năm kinh nghiệm chẩn đoán và điều trị tăng huyết áp kháng trị, rối loạn nhịp tim và bệnh mạch vành.', 1),
(4,  5,  2, 'BS.CKI',    12, 300000, 'P104', 'Bác sĩ Chuyên khoa I Tim mạch, giàu kinh nghiệm siêu âm tim, đọc điện tâm đồ và quản lý bệnh nhân tim mạch ngoại trú.', 1),

-- 3. Tai - Mũi - Họng (specialty_id = 3)
(5,  6,  3, 'BS.CKII',   15, 280000, 'P201', 'Chuyên sâu nội soi Tai - Mũi - Họng, điều trị viêm xoang mạn tính, viêm amidan, ù tai và các rối loạn dây thanh quản.', 1),
(6,  7,  3, 'ThS.BS',     9, 220000, 'P202', 'Kinh nghiệm điều trị viêm mũi dị ứng, viêm họng cấp - mạn tính và bệnh lý Tai - Mũi - Họng ở cả người lớn và trẻ nhỏ.', 1),

-- 4. Da liễu (specialty_id = 4)
(7,  8,  4, 'BS.CKII',   14, 300000, 'P203', 'Chuyên gia Da liễu lâm sàng với 14 năm kinh nghiệm điều trị mụn trứng cá nặng, viêm da cơ địa, mề đay mạn tính và nấm da.', 1),
(8,  9,  4, 'ThS.BS',     8, 250000, 'P204', 'Tận tâm trong điều trị da nhạy cảm, dị ứng mỹ phẩm, viêm da tiếp xúc và chăm sóc phục hồi hàng rào bảo vệ da.', 1),

-- 5. Tiêu hóa (specialty_id = 5)
(9,  10, 5, 'TS.BS',     18, 350000, 'P301', 'Tiến sĩ chuyên ngành Tiêu hóa - Gan mật, thế mạnh điều trị viêm loét dạ dày HP, trào ngược dạ dày thực quản (GERD) và bệnh lý đại tràng.', 1),
(10, 11, 5, 'BS.CKI',    11, 250000, 'P302', 'Kinh nghiệm thăm khám rối loạn tiêu hóa kéo dài, hội chứng ruột kích thích và tư vấn chế độ ăn cho bệnh nhân dạ dày.', 1),

-- 6. Cơ xương khớp (specialty_id = 6)
(11, 12, 6, 'BS.CKII',   17, 320000, 'P303', '17 năm công tác chuyên khoa Cơ xương khớp, điều trị hiệu quả thoái hóa khớp gối, thoát vị đĩa đệm cột sống và bệnh Gout.', 1),
(12, 13, 6, 'ThS.BS',     9, 240000, 'P304', 'Chuyên khám đau cổ vai gáy dân văn phòng, viêm khớp, loãng xương và phục hồi vận động sau chấn thương thể thao.', 1),

-- 7. Thần kinh (specialty_id = 7)
(13, 14, 7, 'TS.BS',     19, 380000, 'P401', 'Chuyên sâu bệnh lý Thần kinh nội khoa: đau nửa đầu Migraine, rối loạn tiền đình, mất ngủ mạn tính và phòng ngừa đột quỵ.', 1),
(14, 15, 7, 'BS.CKI',    11, 280000, 'P402', 'Giàu kinh nghiệm điều trị tê bì chân tay, đau dây thần kinh tọa, rối loạn lo âu kèm mất ngủ và suy giảm trí nhớ.', 1),

-- 8. Nhi khoa (specialty_id = 8)
(15, 16, 8, 'BS.CKII',   16, 280000, 'P403', '16 năm kinh nghiệm Nhi khoa tổng quát, điều trị bệnh hô hấp nhi (viêm phế quản, ho kéo dài), sốt siêu vi và tiêu hóa ở trẻ.', 1),
(16, 17, 8, 'ThS.BS',    10, 220000, 'P404', 'Bác sĩ Nhi khoa nhẹ nhàng, thân thiện với trẻ nhỏ; chuyên khám dinh dưỡng, biếng ăn, phát ban và tư vấn lịch tiêm chủng.', 1);

-- ----------------------------------------------------------------------------
-- 5. Tự động sinh lịch làm việc (work_schedules) cho 7 ngày tới (CURDATE()+1..+7)
--    - Bác sĩ ID lẻ (BS 1 của mỗi khoa): Trực Ca Sáng cả 7 ngày + Ca Chiều ngày lẻ
--    - Bác sĩ ID chẵn (BS 2 của mỗi khoa): Trực Ca Chiều cả 7 ngày + Ca Sáng ngày chẵn
--    => Đảm bảo cả 16 bác sĩ đều có lịch 7 ngày tới và 8 khoa đều đủ Sáng + Chiều!
-- ----------------------------------------------------------------------------
INSERT INTO work_schedules (doctor_id, work_date, shift_type, start_time, end_time, slot_duration_min, room_number, is_active, created_by)
WITH RECURSIVE next_days AS (
    SELECT 1 AS day_offset
    UNION ALL
    SELECT day_offset + 1 FROM next_days WHERE day_offset < 7
)
-- Ca Sáng (08:00 - 11:30): tất cả BS ID lẻ mỗi ngày + BS ID chẵn vào ngày chẵn
SELECT
    d.id AS doctor_id,
    DATE_ADD(CURDATE(), INTERVAL nd.day_offset DAY) AS work_date,
    'MORNING' AS shift_type,
    '08:00:00' AS start_time,
    '11:30:00' AS end_time,
    30 AS slot_duration_min,
    d.room_number,
    1 AS is_active,
    1 AS created_by
FROM doctors d
CROSS JOIN next_days nd
WHERE (d.id % 2 = 1) OR (d.id % 2 = 0 AND nd.day_offset % 2 = 0)

UNION ALL

-- Ca Chiều (13:30 - 17:00): tất cả BS ID chẵn mỗi ngày + BS ID lẻ vào ngày lẻ
SELECT
    d.id AS doctor_id,
    DATE_ADD(CURDATE(), INTERVAL nd.day_offset DAY) AS work_date,
    'AFTERNOON' AS shift_type,
    '13:30:00' AS start_time,
    '17:00:00' AS end_time,
    30 AS slot_duration_min,
    d.room_number,
    1 AS is_active,
    1 AS created_by
FROM doctors d
CROSS JOIN next_days nd
WHERE (d.id % 2 = 0) OR (d.id % 2 = 1 AND nd.day_offset % 2 = 1);

-- ----------------------------------------------------------------------------
-- 6. Tự động sinh các khung giờ 30 phút (time_slots) từ work_schedules
--    Mỗi ca 3.5 tiếng (08:00-11:30 hoặc 13:30-17:00) sinh đúng 7 slot 30 phút
-- ----------------------------------------------------------------------------
INSERT INTO time_slots (schedule_id, doctor_id, work_date, start_time, end_time, is_booked, is_locked)
WITH RECURSIVE slot_idx AS (
    SELECT 0 AS n
    UNION ALL
    SELECT n + 1 FROM slot_idx WHERE n < 6
)
SELECT
    ws.id AS schedule_id,
    ws.doctor_id,
    ws.work_date,
    ADDTIME(ws.start_time, SEC_TO_TIME(si.n * ws.slot_duration_min * 60)) AS start_time,
    ADDTIME(ws.start_time, SEC_TO_TIME((si.n + 1) * ws.slot_duration_min * 60)) AS end_time,
    0 AS is_booked,
    0 AS is_locked
FROM work_schedules ws
JOIN slot_idx si
  ON ADDTIME(ws.start_time, SEC_TO_TIME((si.n + 1) * ws.slot_duration_min * 60)) <= ws.end_time
ORDER BY ws.work_date, ws.doctor_id, start_time;

-- ----------------------------------------------------------------------------
-- 7. Chèn 3 lịch hẹn mẫu (1 CONFIRMED, 1 PENDING từ AI, 1 CANCELLED đã trả slot)
-- ----------------------------------------------------------------------------
-- Lịch hẹn 1 (CONFIRMED - Đặt trực tiếp): Bệnh nhân Nguyễn Văn An khám BS.CKII Võ Thành Công (Tai - Mũi - Họng)
INSERT INTO appointments (
    appointment_code, patient_id, doctor_id, time_slot_id,
    work_date, start_time, end_time, consultation_fee,
    symptoms_note, status, doctor_note, source
)
SELECT
    CONCAT('AP', DATE_FORMAT(ts.work_date, '%Y%m%d'), '-0001'),
    1,
    ts.doctor_id,
    ts.id,
    ts.work_date,
    ts.start_time,
    ts.end_time,
    d.consultation_fee,
    'Đau rát họng 3 ngày nay, kèm nghẹt mũi và hơi khàn tiếng vào buổi sáng.',
    'CONFIRMED',
    NULL,
    'DIRECT'
FROM time_slots ts
JOIN doctors d ON d.id = ts.doctor_id
WHERE ts.doctor_id = 5
  AND ts.work_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
  AND ts.start_time = '08:30:00'
LIMIT 1;

-- Lịch hẹn 2 (PENDING - Đặt từ nút "Đặt lịch ngay" của AI): Bệnh nhân Trần Thị Bình khám TS.BS Ngô Quang Dũng (Tiêu hóa)
INSERT INTO appointments (
    appointment_code, patient_id, doctor_id, time_slot_id,
    work_date, start_time, end_time, consultation_fee,
    symptoms_note, status, doctor_note, source
)
SELECT
    CONCAT('AP', DATE_FORMAT(ts.work_date, '%Y%m%d'), '-0002'),
    2,
    ts.doctor_id,
    ts.id,
    ts.work_date,
    ts.start_time,
    ts.end_time,
    d.consultation_fee,
    'Đau âm ỉ vùng thượng vị sau ăn và thường xuyên bị ợ chua buổi tối khoảng 1 tuần nay.',
    'PENDING',
    NULL,
    'AI_SUGGESTION'
FROM time_slots ts
JOIN doctors d ON d.id = ts.doctor_id
WHERE ts.doctor_id = 9
  AND ts.work_date = DATE_ADD(CURDATE(), INTERVAL 2 DAY)
  AND ts.start_time = '09:00:00'
LIMIT 1;

-- Lịch hẹn 3 (CANCELLED - Minh họa giải phóng khung giờ BR-05): Bệnh nhân Nguyễn Văn An hủy lịch Nội tổng quát
INSERT INTO appointments (
    appointment_code, patient_id, doctor_id, time_slot_id,
    work_date, start_time, end_time, consultation_fee,
    symptoms_note, status, cancel_reason, cancelled_by, cancelled_at, source
)
SELECT
    CONCAT('AP', DATE_FORMAT(ts.work_date, '%Y%m%d'), '-0003'),
    1,
    ts.doctor_id,
    ts.id,
    ts.work_date,
    ts.start_time,
    ts.end_time,
    d.consultation_fee,
    'Khám sức khỏe tổng quát định kỳ.',
    'CANCELLED',
    'Bận lịch công tác đột xuất, sẽ đặt lại vào cuối tuần.',
    18,
    NOW(),
    'DIRECT'
FROM time_slots ts
JOIN doctors d ON d.id = ts.doctor_id
WHERE ts.doctor_id = 1
  AND ts.work_date = DATE_ADD(CURDATE(), INTERVAL 3 DAY)
  AND ts.start_time = '10:00:00'
LIMIT 1;

-- Đồng bộ cờ is_booked = 1 trên time_slots chỉ cho các lịch hiệu lực (PENDING/CONFIRMED/COMPLETED)
SET @prev_safe_updates = @@SQL_SAFE_UPDATES;
SET SQL_SAFE_UPDATES = 0;

UPDATE time_slots ts
INNER JOIN appointments a ON a.time_slot_id = ts.id
SET ts.is_booked = 1
WHERE a.status IN ('PENDING', 'CONFIRMED', 'COMPLETED');

SET SQL_SAFE_UPDATES = @prev_safe_updates;

-- ----------------------------------------------------------------------------
-- 8. Chèn dữ liệu mẫu lịch sử tư vấn AI (chat_sessions & chat_logs)
-- ----------------------------------------------------------------------------
INSERT INTO chat_sessions (id, session_token, user_id, title) VALUES
(1, 'sess-demo-patient-02-tieuhoa', 19, 'Tư vấn triệu chứng ợ chua và đau thượng vị'),
(2, 'sess-demo-patient-01-tmh',     18, 'Tư vấn đau rát họng kèm nghẹt mũi');

INSERT INTO chat_logs (
    session_id, user_id, symptom_input,
    predicted_specialty_id, predicted_specialty_code, confidence_score,
    is_emergency, fallback_level, rag_sources_json, recommended_doctor_ids,
    ai_response, disclaimer_text, response_time_ms
) VALUES
(
    1, 19,
    'Tôi hay bị ợ chua buổi tối và đau âm ỉ vùng trên rốn sau khi ăn khoảng 1 tuần nay, nên khám khoa nào?',
    5, 'TIEU_HOA', 0.9240,
    0, 0,
    JSON_ARRAY('specialties_guide.json', 'clinic_info.md'),
    JSON_ARRAY(9, 10),
    'Dựa trên triệu chứng đau âm ỉ vùng thượng vị sau ăn và ợ chua vào buổi tối, bạn nên đăng ký khám chuyên khoa Tiêu hóa để bác sĩ thăm khám trực tiếp. Trước khi đi khám, bạn nên hạn chế đồ ăn cay nóng, cà phê và ghi lại các loại thuốc từng sử dụng gần đây. Phòng khám làm việc từ 08:00 đến 17:00 hàng ngày.',
    'Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn.',
    2150
),
(
    2, 18,
    'Em bị đau rát cổ họng 3 ngày nay kèm nghẹt mũi và hơi khàn tiếng thì đặt khám bác sĩ nào ạ?',
    3, 'TAI_MUI_HONG', 0.9415,
    0, 0,
    JSON_ARRAY('specialties_guide.json', 'faq_booking.json'),
    JSON_ARRAY(5, 6),
    'Các triệu chứng đau rát họng, nghẹt mũi và khàn tiếng kéo dài 3 ngày rất phù hợp để thăm khám tại chuyên khoa Tai - Mũi - Họng. Bạn nên mang theo CCCD và đến sớm trước giờ hẹn khoảng 15 phút để làm thủ tục tiếp đón. Bạn có thể chọn bác sĩ gợi ý bên dưới để đặt lịch ngay.',
    'Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn.',
    1890
);

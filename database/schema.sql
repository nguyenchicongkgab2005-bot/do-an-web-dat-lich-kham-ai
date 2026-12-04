-- ============================================================================
-- HỆ THỐNG: WEBSITE ĐẶT LỊCH KHÁM BỆNH TÍCH HỢP AI TƯ VẤN (Đồ án Cơ sở 2)
-- MỐC: G2.1 - Thiết kế Cơ sở dữ liệu (MySQL 8.0+)
-- TỆP: database/schema.sql
-- MÔ TẢ: Khởi tạo database dat_lich_kham_ai (utf8mb4_unicode_ci) cùng toàn bộ
--        9 bảng, khóa ngoại, ràng buộc UNIQUE chống trùng khung giờ 30 phút
--        (BR-01, BR-02) và các chỉ mục (INDEX) tối ưu truy vấn.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

DROP DATABASE IF EXISTS dat_lich_kham_ai;

CREATE DATABASE dat_lich_kham_ai
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE dat_lich_kham_ai;

-- ----------------------------------------------------------------------------
-- 1. Bảng users: Tài khoản chung cho 3 vai trò (PATIENT, DOCTOR, ADMIN)
-- ----------------------------------------------------------------------------
CREATE TABLE users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL COMMENT 'Mật khẩu băm bcrypt (salt rounds >= 10)',
    role ENUM('PATIENT', 'DOCTOR', 'ADMIN') NOT NULL DEFAULT 'PATIENT',
    avatar_url VARCHAR(500) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    UNIQUE KEY uq_users_phone (phone),
    KEY idx_users_role_active (role, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Bảng patient_profiles: Hồ sơ thông tin mở rộng của Bệnh nhân (1:1 users)
-- ----------------------------------------------------------------------------
CREATE TABLE patient_profiles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    date_of_birth DATE NULL,
    gender ENUM('MALE', 'FEMALE', 'OTHER') NULL,
    address VARCHAR(255) NULL,
    medical_history TEXT NULL COMMENT 'Tiền sử bệnh hoặc dị ứng cơ bản',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_patient_profiles_user_id (user_id),
    CONSTRAINT fk_patient_profiles_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Bảng specialties: Danh mục 8 chuyên khoa đã chốt trong SRS
-- ----------------------------------------------------------------------------
CREATE TABLE specialties (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(50) NOT NULL COMMENT 'Mã chuyên khoa khớp với nhãn mô hình Scikit-learn',
    name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    icon_url VARCHAR(500) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_specialties_code (code),
    UNIQUE KEY uq_specialties_name (name),
    KEY idx_specialties_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Bảng doctors: Hồ sơ chuyên môn Bác sĩ (1:1 users, N:1 specialties)
-- ----------------------------------------------------------------------------
CREATE TABLE doctors (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    specialty_id INT UNSIGNED NOT NULL,
    degree VARCHAR(100) NOT NULL COMMENT 'Học vị/học hàm: BS.CKI, BS.CKII, ThS.BS, TS.BS, PGS.TS.BS',
    experience_years TINYINT UNSIGNED NOT NULL DEFAULT 1,
    consultation_fee DECIMAL(12, 0) NOT NULL DEFAULT 200000 COMMENT 'Phí khám dự kiến (VNĐ)',
    room_number VARCHAR(30) NOT NULL COMMENT 'Phòng khám mặc định, VD: P101',
    bio TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_doctors_user_id (user_id),
    KEY idx_doctors_specialty_active (specialty_id, is_active),
    KEY idx_doctors_fee (consultation_fee),
    KEY idx_doctors_experience (experience_years),
    CONSTRAINT chk_doctors_fee CHECK (consultation_fee >= 0),
    CONSTRAINT fk_doctors_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_doctors_specialty
        FOREIGN KEY (specialty_id) REFERENCES specialties (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Bảng work_schedules: Lịch phân ca trực theo ngày của Bác sĩ (FR-ADM-04)
-- ----------------------------------------------------------------------------
CREATE TABLE work_schedules (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    doctor_id BIGINT UNSIGNED NOT NULL,
    work_date DATE NOT NULL,
    shift_type ENUM('MORNING', 'AFTERNOON') NOT NULL COMMENT 'MORNING: 08:00-11:30, AFTERNOON: 13:30-17:00',
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    slot_duration_min TINYINT UNSIGNED NOT NULL DEFAULT 30 COMMENT 'Thời lượng mỗi khung giờ (mặc định 30 phút)',
    room_number VARCHAR(30) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_by BIGINT UNSIGNED NULL COMMENT 'ID Quản trị viên phân công lịch',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_work_schedules_doctor_date_shift (doctor_id, work_date, shift_type),
    KEY idx_work_schedules_date_active (work_date, is_active),
    CONSTRAINT chk_work_schedules_time CHECK (end_time > start_time),
    CONSTRAINT chk_work_schedules_duration CHECK (slot_duration_min IN (15, 30, 45, 60)),
    CONSTRAINT fk_work_schedules_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_work_schedules_admin
        FOREIGN KEY (created_by) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Bảng time_slots: Khung giờ khám 30 phút sinh từ work_schedules
--    Hỗ trợ trực tiếp khóa hàng SELECT ... FOR UPDATE trong giao dịch đặt lịch
-- ----------------------------------------------------------------------------
CREATE TABLE time_slots (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    schedule_id BIGINT UNSIGNED NOT NULL,
    doctor_id BIGINT UNSIGNED NOT NULL,
    work_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_booked TINYINT(1) NOT NULL DEFAULT 0 COMMENT '0: Còn trống, 1: Đã có lịch hiệu lực',
    is_locked TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1: Admin tạm khóa slot (bác sĩ nghỉ)',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_time_slots_doctor_date_start (doctor_id, work_date, start_time),
    KEY idx_time_slots_schedule (schedule_id),
    KEY idx_time_slots_lookup (doctor_id, work_date, is_booked, is_locked, start_time),
    KEY idx_time_slots_date_available (work_date, is_booked, is_locked),
    CONSTRAINT chk_time_slots_time CHECK (end_time > start_time),
    CONSTRAINT fk_time_slots_schedule
        FOREIGN KEY (schedule_id) REFERENCES work_schedules (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_time_slots_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Bảng appointments: Lịch hẹn khám bệnh với bảo vệ 2 lớp chống trùng giờ
--    - Lớp 1 (Ứng dụng): Transaction + SELECT ... FOR UPDATE trên time_slots
--    - Lớp 2 (MySQL 8): Generated Columns + UNIQUE KEY cho BR-01 và BR-02
-- ----------------------------------------------------------------------------
CREATE TABLE appointments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    appointment_code VARCHAR(25) NOT NULL COMMENT 'Mã hiển thị, VD: AP20261205-0001',
    patient_id BIGINT UNSIGNED NOT NULL,
    doctor_id BIGINT UNSIGNED NOT NULL,
    time_slot_id BIGINT UNSIGNED NOT NULL,
    work_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    consultation_fee DECIMAL(12, 0) NOT NULL COMMENT 'Lưu cố định phí khám tại thời điểm đặt',
    symptoms_note TEXT NOT NULL COMMENT 'Triệu chứng / lý do khám bệnh nhân khai báo',
    status ENUM('PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    doctor_note TEXT NULL COMMENT 'Ghi chú / dặn dò sau khám của bác sĩ',
    cancel_reason VARCHAR(500) NULL,
    cancelled_by BIGINT UNSIGNED NULL,
    cancelled_at TIMESTAMP NULL,
    source ENUM('DIRECT', 'AI_SUGGESTION') NOT NULL DEFAULT 'DIRECT' COMMENT 'Nguồn đặt lịch trực tiếp hay từ AI',

    -- Cột sinh tự động (MySQL 8 STORED) thực thi ràng buộc UNIQUE có điều kiện:
    -- BR-01: Mỗi time_slot_id chỉ có tối đa 01 lịch hiệu lực (PENDING/CONFIRMED/COMPLETED).
    --        Khi status = CANCELLED hoặc NO_SHOW -> NULL -> không cản bệnh nhân khác đặt lại (BR-05).
    active_slot_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            IF(status IN ('PENDING', 'CONFIRMED', 'COMPLETED'), time_slot_id, NULL)
        ) STORED,

    -- BR-02: Một bệnh nhân không thể có 02 lịch PENDING/CONFIRMED trùng ngày và giờ bắt đầu.
    active_patient_start_time TIME
        GENERATED ALWAYS AS (
            IF(status IN ('PENDING', 'CONFIRMED'), start_time, NULL)
        ) STORED,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_appointments_code (appointment_code),
    UNIQUE KEY uq_appointments_active_slot (active_slot_id),
    UNIQUE KEY uq_appointments_patient_active_time (patient_id, work_date, active_patient_start_time),
    KEY idx_appointments_patient_status (patient_id, status, work_date),
    KEY idx_appointments_doctor_date_status (doctor_id, work_date, status),
    KEY idx_appointments_slot (time_slot_id),
    KEY idx_appointments_status_date (status, work_date),
    KEY idx_appointments_source (source, created_at),
    CONSTRAINT chk_appointments_time CHECK (end_time > start_time),
    CONSTRAINT fk_appointments_patient
        FOREIGN KEY (patient_id) REFERENCES patient_profiles (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_appointments_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_appointments_time_slot
        FOREIGN KEY (time_slot_id) REFERENCES time_slots (id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_appointments_cancelled_by
        FOREIGN KEY (cancelled_by) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Bảng chat_sessions: Phiên hội thoại với Trợ lý AI tư vấn
-- ----------------------------------------------------------------------------
CREATE TABLE chat_sessions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    session_token VARCHAR(64) NOT NULL COMMENT 'UUID định danh phiên chat từ Frontend',
    user_id BIGINT UNSIGNED NULL COMMENT 'NULL nếu khách vãng lai chưa đăng nhập',
    title VARCHAR(200) NULL COMMENT 'Tóm tắt triệu chứng mở đầu phiên tư vấn',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_chat_sessions_token (session_token),
    KEY idx_chat_sessions_user_updated (user_id, updated_at),
    CONSTRAINT fk_chat_sessions_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Bảng chat_logs: Nhật ký chi tiết từng lượt tư vấn AI (ML + RAG + Gemini)
-- ----------------------------------------------------------------------------
CREATE TABLE chat_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    session_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NULL,
    symptom_input TEXT NOT NULL COMMENT 'Câu mô tả triệu chứng tiếng Việt của người dùng',
    predicted_specialty_id INT UNSIGNED NULL COMMENT 'Chuyên khoa dự đoán bởi Scikit-learn',
    predicted_specialty_code VARCHAR(50) NULL,
    confidence_score DECIMAL(5, 4) NULL COMMENT 'Độ tin cậy phân loại (0.0000 - 1.0000)',
    is_emergency TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1: Phát hiện dấu hiệu cấp cứu (Red-Flag 115)',
    fallback_level TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0: Chuẩn, 1: Fallback AI Service, 2: Fallback Backend',
    rag_sources_json JSON NULL COMMENT 'Danh sách nguồn RAG đã dùng (clinic_info.md, specialties_guide.json, ...)',
    recommended_doctor_ids JSON NULL COMMENT 'Mảng ID các bác sĩ gợi ý kèm nút Đặt lịch ngay',
    ai_response TEXT NOT NULL,
    disclaimer_text VARCHAR(500) NOT NULL COMMENT 'Thông báo miễn trừ trách nhiệm y tế bắt buộc',
    response_time_ms INT UNSIGNED NULL COMMENT 'Tổng thời gian phản hồi (ms) theo dõi NFR-AI-03',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_chat_logs_session_created (session_id, created_at),
    KEY idx_chat_logs_user_created (user_id, created_at),
    KEY idx_chat_logs_specialty_created (predicted_specialty_id, created_at),
    KEY idx_chat_logs_emergency_fallback (is_emergency, fallback_level, created_at),
    CONSTRAINT chk_chat_logs_confidence CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 1)),
    CONSTRAINT chk_chat_logs_fallback CHECK (fallback_level IN (0, 1, 2)),
    CONSTRAINT fk_chat_logs_session
        FOREIGN KEY (session_id) REFERENCES chat_sessions (id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_chat_logs_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,
    CONSTRAINT fk_chat_logs_specialty
        FOREIGN KEY (predicted_specialty_id) REFERENCES specialties (id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

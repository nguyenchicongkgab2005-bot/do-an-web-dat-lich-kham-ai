-- ============================================================================
-- HỆ THỐNG: WEBSITE ĐẶT LỊCH KHÁM BỆNH TÍCH HỢP AI TƯ VẤN (Đồ án Cơ sở 2)
-- HỆ QUẢN TRỊ: Microsoft SQL Server 2022 (T-SQL)
-- SERVER MỤC TIÊU: LAPTOP-TH7348DF (localhost,1433)
-- TỆP: database/schema_sqlserver.sql
-- MÔ TẢ: Tạo database dat_lich_kham_ai cùng toàn bộ 9 bảng, khóa ngoại,
--        Filtered UNIQUE Index chống đặt trùng khung giờ 30 phút (BR-01, BR-02)
--        và chỉ mục tối ưu truy vấn.
-- ============================================================================

USE master;
GO

IF DB_ID(N'dat_lich_kham_ai') IS NOT NULL
BEGIN
    ALTER DATABASE dat_lich_kham_ai SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE dat_lich_kham_ai;
END
GO

CREATE DATABASE dat_lich_kham_ai;
GO

USE dat_lich_kham_ai;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- ----------------------------------------------------------------------------
-- 1. Bảng users: Tài khoản chung cho 3 vai trò (PATIENT, DOCTOR, ADMIN)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.users (
    id            BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    full_name     NVARCHAR(120)        NOT NULL,
    email         NVARCHAR(150)        NOT NULL,
    phone         VARCHAR(20)          NOT NULL,
    password_hash VARCHAR(255)         NOT NULL,
    role          VARCHAR(20)          NOT NULL CONSTRAINT df_users_role DEFAULT 'PATIENT',
    avatar_url    NVARCHAR(500)        NULL,
    is_active     BIT                  NOT NULL CONSTRAINT df_users_active DEFAULT 1,
    created_at    DATETIME2(0)         NOT NULL CONSTRAINT df_users_created DEFAULT SYSDATETIME(),
    updated_at    DATETIME2(0)         NOT NULL CONSTRAINT df_users_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_phone UNIQUE (phone),
    CONSTRAINT chk_users_role CHECK (role IN ('PATIENT', 'DOCTOR', 'ADMIN'))
);
GO

CREATE NONCLUSTERED INDEX idx_users_role_active
    ON dbo.users (role, is_active);
GO

-- ----------------------------------------------------------------------------
-- 2. Bảng patient_profiles: Hồ sơ mở rộng của Bệnh nhân (1:1 users)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.patient_profiles (
    id              BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id         BIGINT               NOT NULL,
    date_of_birth   DATE                 NULL,
    gender          VARCHAR(10)          NULL,
    address         NVARCHAR(255)        NULL,
    medical_history NVARCHAR(MAX)        NULL,
    created_at      DATETIME2(0)         NOT NULL CONSTRAINT df_patient_created DEFAULT SYSDATETIME(),
    updated_at      DATETIME2(0)         NOT NULL CONSTRAINT df_patient_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_patient_profiles_user_id UNIQUE (user_id),
    CONSTRAINT chk_patient_gender CHECK (gender IS NULL OR gender IN ('MALE', 'FEMALE', 'OTHER')),
    CONSTRAINT fk_patient_profiles_user
        FOREIGN KEY (user_id) REFERENCES dbo.users (id) ON DELETE CASCADE
);
GO

-- ----------------------------------------------------------------------------
-- 3. Bảng specialties: Danh mục 8 chuyên khoa đã chốt trong SRS
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.specialties (
    id          INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    code        VARCHAR(50)       NOT NULL,
    name        NVARCHAR(120)     NOT NULL,
    description NVARCHAR(MAX)     NULL,
    icon_url    NVARCHAR(500)     NULL,
    is_active   BIT               NOT NULL CONSTRAINT df_specialties_active DEFAULT 1,
    created_at  DATETIME2(0)      NOT NULL CONSTRAINT df_specialties_created DEFAULT SYSDATETIME(),
    updated_at  DATETIME2(0)      NOT NULL CONSTRAINT df_specialties_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_specialties_code UNIQUE (code),
    CONSTRAINT uq_specialties_name UNIQUE (name)
);
GO

CREATE NONCLUSTERED INDEX idx_specialties_active
    ON dbo.specialties (is_active);
GO

-- ----------------------------------------------------------------------------
-- 4. Bảng doctors: Hồ sơ chuyên môn Bác sĩ (1:1 users, N:1 specialties)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.doctors (
    id               BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    user_id          BIGINT               NOT NULL,
    specialty_id     INT                  NOT NULL,
    degree           NVARCHAR(100)        NOT NULL,
    experience_years SMALLINT             NOT NULL CONSTRAINT df_doctors_exp DEFAULT 1,
    consultation_fee DECIMAL(12, 0)       NOT NULL CONSTRAINT df_doctors_fee DEFAULT 200000,
    room_number      NVARCHAR(30)         NOT NULL,
    bio              NVARCHAR(MAX)        NULL,
    is_active        BIT                  NOT NULL CONSTRAINT df_doctors_active DEFAULT 1,
    created_at       DATETIME2(0)         NOT NULL CONSTRAINT df_doctors_created DEFAULT SYSDATETIME(),
    updated_at       DATETIME2(0)         NOT NULL CONSTRAINT df_doctors_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_doctors_user_id UNIQUE (user_id),
    CONSTRAINT chk_doctors_fee CHECK (consultation_fee >= 0),
    CONSTRAINT chk_doctors_exp CHECK (experience_years >= 0),
    CONSTRAINT fk_doctors_user
        FOREIGN KEY (user_id) REFERENCES dbo.users (id) ON DELETE NO ACTION,
    CONSTRAINT fk_doctors_specialty
        FOREIGN KEY (specialty_id) REFERENCES dbo.specialties (id) ON DELETE NO ACTION
);
GO

CREATE NONCLUSTERED INDEX idx_doctors_specialty_active
    ON dbo.doctors (specialty_id, is_active);
CREATE NONCLUSTERED INDEX idx_doctors_fee
    ON dbo.doctors (consultation_fee);
CREATE NONCLUSTERED INDEX idx_doctors_experience
    ON dbo.doctors (experience_years);
GO

-- ----------------------------------------------------------------------------
-- 5. Bảng work_schedules: Lịch phân ca trực theo ngày của Bác sĩ (FR-ADM-04)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.work_schedules (
    id                BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    doctor_id         BIGINT               NOT NULL,
    work_date         DATE                 NOT NULL,
    shift_type        VARCHAR(20)          NOT NULL,
    start_time        TIME(0)              NOT NULL,
    end_time          TIME(0)              NOT NULL,
    slot_duration_min SMALLINT             NOT NULL CONSTRAINT df_ws_duration DEFAULT 30,
    room_number       NVARCHAR(30)         NULL,
    is_active         BIT                  NOT NULL CONSTRAINT df_ws_active DEFAULT 1,
    created_by        BIGINT               NULL,
    created_at        DATETIME2(0)         NOT NULL CONSTRAINT df_ws_created DEFAULT SYSDATETIME(),
    updated_at        DATETIME2(0)         NOT NULL CONSTRAINT df_ws_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_work_schedules_doctor_date_shift UNIQUE (doctor_id, work_date, shift_type),
    CONSTRAINT chk_ws_shift CHECK (shift_type IN ('MORNING', 'AFTERNOON')),
    CONSTRAINT chk_ws_time CHECK (end_time > start_time),
    CONSTRAINT chk_ws_duration CHECK (slot_duration_min IN (15, 30, 45, 60)),
    CONSTRAINT fk_work_schedules_doctor
        FOREIGN KEY (doctor_id) REFERENCES dbo.doctors (id) ON DELETE NO ACTION,
    CONSTRAINT fk_work_schedules_admin
        FOREIGN KEY (created_by) REFERENCES dbo.users (id) ON DELETE SET NULL
);
GO

CREATE NONCLUSTERED INDEX idx_work_schedules_date_active
    ON dbo.work_schedules (work_date, is_active);
GO

-- ----------------------------------------------------------------------------
-- 6. Bảng time_slots: Khung giờ khám 30 phút sinh từ work_schedules
--    Trong giao dịch đặt lịch T-SQL, khóa dòng bằng WITH (UPDLOCK, ROWLOCK)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.time_slots (
    id          BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    schedule_id BIGINT               NOT NULL,
    doctor_id   BIGINT               NOT NULL,
    work_date   DATE                 NOT NULL,
    start_time  TIME(0)              NOT NULL,
    end_time    TIME(0)              NOT NULL,
    is_booked   BIT                  NOT NULL CONSTRAINT df_ts_booked DEFAULT 0,
    is_locked   BIT                  NOT NULL CONSTRAINT df_ts_locked DEFAULT 0,
    created_at  DATETIME2(0)         NOT NULL CONSTRAINT df_ts_created DEFAULT SYSDATETIME(),
    updated_at  DATETIME2(0)         NOT NULL CONSTRAINT df_ts_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_time_slots_doctor_date_start UNIQUE (doctor_id, work_date, start_time),
    CONSTRAINT chk_ts_time CHECK (end_time > start_time),
    CONSTRAINT fk_time_slots_schedule
        FOREIGN KEY (schedule_id) REFERENCES dbo.work_schedules (id) ON DELETE CASCADE,
    CONSTRAINT fk_time_slots_doctor
        FOREIGN KEY (doctor_id) REFERENCES dbo.doctors (id) ON DELETE NO ACTION
);
GO

CREATE NONCLUSTERED INDEX idx_time_slots_schedule
    ON dbo.time_slots (schedule_id);
CREATE NONCLUSTERED INDEX idx_time_slots_lookup
    ON dbo.time_slots (doctor_id, work_date, is_booked, is_locked, start_time);
CREATE NONCLUSTERED INDEX idx_time_slots_date_available
    ON dbo.time_slots (work_date, is_booked, is_locked);
GO

-- ----------------------------------------------------------------------------
-- 7. Bảng appointments: Lịch hẹn khám bệnh với bảo vệ 2 lớp chống trùng giờ
--    - Lớp 1 (Transaction): SELECT ... FROM dbo.time_slots WITH (UPDLOCK, ROWLOCK)
--    - Lớp 2 (SQL Server Filtered UNIQUE Indexes): Thực thi tuyệt đối BR-01 & BR-02
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.appointments (
    id               BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    appointment_code VARCHAR(25)          NOT NULL,
    patient_id       BIGINT               NOT NULL,
    doctor_id        BIGINT               NOT NULL,
    time_slot_id     BIGINT               NOT NULL,
    work_date        DATE                 NOT NULL,
    start_time       TIME(0)              NOT NULL,
    end_time         TIME(0)              NOT NULL,
    consultation_fee DECIMAL(12, 0)       NOT NULL,
    symptoms_note    NVARCHAR(MAX)        NOT NULL,
    status           VARCHAR(20)          NOT NULL CONSTRAINT df_apt_status DEFAULT 'PENDING',
    doctor_note      NVARCHAR(MAX)        NULL,
    cancel_reason    NVARCHAR(500)        NULL,
    cancelled_by     BIGINT               NULL,
    cancelled_at     DATETIME2(0)         NULL,
    source           VARCHAR(20)          NOT NULL CONSTRAINT df_apt_source DEFAULT 'DIRECT',
    created_at       DATETIME2(0)         NOT NULL CONSTRAINT df_apt_created DEFAULT SYSDATETIME(),
    updated_at       DATETIME2(0)         NOT NULL CONSTRAINT df_apt_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_appointments_code UNIQUE (appointment_code),
    CONSTRAINT chk_apt_time CHECK (end_time > start_time),
    CONSTRAINT chk_apt_status CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED')),
    CONSTRAINT chk_apt_source CHECK (source IN ('DIRECT', 'AI_SUGGESTION')),
    CONSTRAINT fk_appointments_patient
        FOREIGN KEY (patient_id) REFERENCES dbo.patient_profiles (id) ON DELETE NO ACTION,
    CONSTRAINT fk_appointments_doctor
        FOREIGN KEY (doctor_id) REFERENCES dbo.doctors (id) ON DELETE NO ACTION,
    CONSTRAINT fk_appointments_time_slot
        FOREIGN KEY (time_slot_id) REFERENCES dbo.time_slots (id) ON DELETE NO ACTION,
    CONSTRAINT fk_appointments_cancelled_by
        FOREIGN KEY (cancelled_by) REFERENCES dbo.users (id) ON DELETE SET NULL
);
GO

-- BR-01: Chỉ tối đa 01 lịch hiệu lực (PENDING/CONFIRMED/COMPLETED) cho mỗi time_slot_id
-- Khi lịch chuyển sang CANCELLED/NO_SHOW -> tự động không bị ràng buộc, cho phép đặt lại (BR-05)
CREATE UNIQUE NONCLUSTERED INDEX uq_appointments_active_slot
    ON dbo.appointments (time_slot_id)
    WHERE status IN ('PENDING', 'CONFIRMED', 'COMPLETED');
GO

-- BR-02: Một bệnh nhân không thể đặt 02 lịch PENDING/CONFIRMED trùng ngày & giờ bắt đầu
CREATE UNIQUE NONCLUSTERED INDEX uq_appointments_patient_active_time
    ON dbo.appointments (patient_id, work_date, start_time)
    WHERE status IN ('PENDING', 'CONFIRMED');
GO

CREATE NONCLUSTERED INDEX idx_appointments_patient_status
    ON dbo.appointments (patient_id, status, work_date);
CREATE NONCLUSTERED INDEX idx_appointments_doctor_date_status
    ON dbo.appointments (doctor_id, work_date, status);
CREATE NONCLUSTERED INDEX idx_appointments_status_date
    ON dbo.appointments (status, work_date);
CREATE NONCLUSTERED INDEX idx_appointments_source
    ON dbo.appointments (source, created_at);
GO

-- ----------------------------------------------------------------------------
-- 8. Bảng chat_sessions: Phiên hội thoại với Trợ lý AI tư vấn
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.chat_sessions (
    id            BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    session_token VARCHAR(64)          NOT NULL,
    user_id       BIGINT               NULL,
    title         NVARCHAR(200)        NULL,
    created_at    DATETIME2(0)         NOT NULL CONSTRAINT df_cs_created DEFAULT SYSDATETIME(),
    updated_at    DATETIME2(0)         NOT NULL CONSTRAINT df_cs_updated DEFAULT SYSDATETIME(),
    CONSTRAINT uq_chat_sessions_token UNIQUE (session_token),
    CONSTRAINT fk_chat_sessions_user
        FOREIGN KEY (user_id) REFERENCES dbo.users (id) ON DELETE SET NULL
);
GO

CREATE NONCLUSTERED INDEX idx_chat_sessions_user_updated
    ON dbo.chat_sessions (user_id, updated_at);
GO

-- ----------------------------------------------------------------------------
-- 9. Bảng chat_logs: Nhật ký chi tiết từng lượt tư vấn AI (ML + RAG + Gemini)
-- ----------------------------------------------------------------------------
CREATE TABLE dbo.chat_logs (
    id                       BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    session_id               BIGINT               NOT NULL,
    user_id                  BIGINT               NULL,
    symptom_input            NVARCHAR(MAX)        NOT NULL,
    predicted_specialty_id   INT                  NULL,
    predicted_specialty_code VARCHAR(50)          NULL,
    confidence_score         DECIMAL(5, 4)        NULL,
    is_emergency             BIT                  NOT NULL CONSTRAINT df_cl_emergency DEFAULT 0,
    fallback_level           TINYINT              NOT NULL CONSTRAINT df_cl_fallback DEFAULT 0,
    rag_sources_json         NVARCHAR(MAX)        NULL,
    recommended_doctor_ids   NVARCHAR(MAX)        NULL,
    ai_response              NVARCHAR(MAX)        NOT NULL,
    disclaimer_text          NVARCHAR(500)        NOT NULL,
    response_time_ms         INT                  NULL,
    created_at               DATETIME2(0)         NOT NULL CONSTRAINT df_cl_created DEFAULT SYSDATETIME(),
    CONSTRAINT chk_cl_confidence CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 1)),
    CONSTRAINT chk_cl_fallback CHECK (fallback_level IN (0, 1, 2)),
    CONSTRAINT chk_cl_rag_json CHECK (rag_sources_json IS NULL OR ISJSON(rag_sources_json) = 1),
    CONSTRAINT chk_cl_doc_json CHECK (recommended_doctor_ids IS NULL OR ISJSON(recommended_doctor_ids) = 1),
    CONSTRAINT fk_chat_logs_session
        FOREIGN KEY (session_id) REFERENCES dbo.chat_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_logs_user
        FOREIGN KEY (user_id) REFERENCES dbo.users (id) ON DELETE NO ACTION,
    CONSTRAINT fk_chat_logs_specialty
        FOREIGN KEY (predicted_specialty_id) REFERENCES dbo.specialties (id) ON DELETE SET NULL
);
GO

CREATE NONCLUSTERED INDEX idx_chat_logs_session_created
    ON dbo.chat_logs (session_id, created_at);
CREATE NONCLUSTERED INDEX idx_chat_logs_specialty_created
    ON dbo.chat_logs (predicted_specialty_id, created_at);
CREATE NONCLUSTERED INDEX idx_chat_logs_emergency_fallback
    ON dbo.chat_logs (is_emergency, fallback_level, created_at);
GO

PRINT N'Khởi tạo database dat_lich_kham_ai (9 bảng + Filtered UNIQUE Indexes) thành công!';
GO

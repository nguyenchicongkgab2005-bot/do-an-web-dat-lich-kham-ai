import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getPool, sql } from '../config/db.js';
import { authenticateJWT, authorizeRoles } from '../middleware/auth.js';
import { invalidateSpecialtiesCache } from './public.routes.js';

const router = Router();

// Tất cả route trong tệp này chỉ dành cho Quản trị viên (ADMIN)
router.use(authenticateJWT, authorizeRoles('ADMIN'));

function formatDateISO(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function formatTimeHHMM(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(11, 16);
  return String(val).slice(0, 5);
}

// ============================================================================
// 1. DASHBOARD THỐNG KÊ TỔNG QUAN (FR-ADM-01)
// ============================================================================
router.get('/dashboard', async (_req, res, next) => {
  try {
    const pool = await getPool();
    const summaryRes = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM dbo.users WHERE role = 'PATIENT' AND is_active = 1) AS total_patients,
        (SELECT COUNT(*) FROM dbo.doctors WHERE is_active = 1) AS total_doctors,
        (SELECT COUNT(*) FROM dbo.specialties WHERE is_active = 1) AS total_specialties,
        (SELECT COUNT(*) FROM dbo.appointments) AS total_appointments,
        (SELECT COUNT(*) FROM dbo.appointments WHERE status = 'PENDING') AS pending_appointments,
        (SELECT COUNT(*) FROM dbo.appointments WHERE status = 'CONFIRMED') AS confirmed_appointments,
        (SELECT COUNT(*) FROM dbo.appointments WHERE status = 'COMPLETED') AS completed_appointments,
        (SELECT COUNT(*) FROM dbo.appointments WHERE status = 'CANCELLED') AS cancelled_appointments,
        (SELECT COUNT(*) FROM dbo.appointments WHERE source = 'AI_SUGGESTION') AS ai_appointments,
        (SELECT COUNT(*) FROM dbo.chat_logs) AS total_ai_consults,
        (SELECT COUNT(*) FROM dbo.chat_logs WHERE is_emergency = 1) AS emergency_alerts
    `);

    const topSpecRes = await pool.request().query(`
      SELECT TOP (5)
        s.code, s.name, COUNT(a.id) AS booking_count
      FROM dbo.specialties s
      LEFT JOIN dbo.doctors d ON d.specialty_id = s.id
      LEFT JOIN dbo.appointments a ON a.doctor_id = d.id AND a.status <> 'CANCELLED'
      GROUP BY s.code, s.name
      ORDER BY booking_count DESC, s.name ASC
    `);

    const s = summaryRes.recordset[0];
    return res.json({
      success: true,
      data: {
        totalPatients: Number(s.total_patients),
        totalDoctors: Number(s.total_doctors),
        totalSpecialties: Number(s.total_specialties),
        totalAppointments: Number(s.total_appointments),
        pendingAppointments: Number(s.pending_appointments),
        confirmedAppointments: Number(s.confirmed_appointments),
        completedAppointments: Number(s.completed_appointments),
        cancelledAppointments: Number(s.cancelled_appointments),
        aiAppointments: Number(s.ai_appointments),
        totalAiConsults: Number(s.total_ai_consults),
        emergencyAlerts: Number(s.emergency_alerts),
        topSpecialties: topSpecRes.recordset.map((r) => ({
          code: r.code,
          name: r.name,
          bookingCount: Number(r.booking_count),
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
});

// ============================================================================
// 2. QUẢN LÝ CHUYÊN KHOA (FR-ADM-02)
// ============================================================================
router.get('/specialties', async (_req, res, next) => {
  try {
    const pool = await getPool();
    const rs = await pool.request().query(`
      SELECT
        s.id, s.code, s.name, s.description, s.is_active,
        COUNT(d.id) AS doctor_count
      FROM dbo.specialties s
      LEFT JOIN dbo.doctors d ON d.specialty_id = s.id
      GROUP BY s.id, s.code, s.name, s.description, s.is_active
      ORDER BY s.id ASC
    `);
    return res.json({
      success: true,
      data: rs.recordset.map((r) => ({
        id: Number(r.id),
        code: r.code,
        name: r.name,
        description: r.description || '',
        isActive: Boolean(r.is_active),
        doctorCount: Number(r.doctor_count),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/specialties', async (req, res, next) => {
  try {
    const { code, name, description } = req.body || {};
    if (!code || !name) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập mã và tên chuyên khoa.' });
    }
    const cleanCode = String(code).trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
    const cleanName = String(name).trim();
    const pool = await getPool();

    const dup = await pool
      .request()
      .input('code', sql.VarChar(50), cleanCode)
      .input('name', sql.NVarChar(120), cleanName)
      .query('SELECT id FROM dbo.specialties WHERE code = @code OR name = @name');
    if (dup.recordset.length > 0) {
      return res.status(409).json({ success: false, message: 'Mã hoặc tên chuyên khoa đã tồn tại.' });
    }

    const inserted = await pool
      .request()
      .input('code', sql.VarChar(50), cleanCode)
      .input('name', sql.NVarChar(120), cleanName)
      .input('desc', sql.NVarChar(sql.MAX), description ? String(description).trim() : null)
      .query(`
        INSERT INTO dbo.specialties (code, name, description, is_active)
        OUTPUT INSERTED.id, INSERTED.code, INSERTED.name, INSERTED.description, INSERTED.is_active
        VALUES (@code, @name, @desc, 1)
      `);

    const r = inserted.recordset[0];
    invalidateSpecialtiesCache();
    return res.status(201).json({
      success: true,
      message: `Đã thêm chuyên khoa ${r.name}.`,
      data: {
        id: Number(r.id),
        code: r.code,
        name: r.name,
        description: r.description || '',
        isActive: Boolean(r.is_active),
        doctorCount: 0,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/specialties/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, description } = req.body || {};
    if (!name) {
      return res.status(400).json({ success: false, message: 'Tên chuyên khoa không được để trống.' });
    }
    const pool = await getPool();
    const rs = await pool
      .request()
      .input('id', sql.Int, id)
      .input('name', sql.NVarChar(120), String(name).trim())
      .input('desc', sql.NVarChar(sql.MAX), description ? String(description).trim() : null)
      .query(`
        UPDATE dbo.specialties
        SET name = @name, description = @desc, updated_at = SYSDATETIME()
        OUTPUT INSERTED.id, INSERTED.code, INSERTED.name, INSERTED.description, INSERTED.is_active
        WHERE id = @id
      `);
    if (rs.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy chuyên khoa.' });
    }
    const r = rs.recordset[0];
    invalidateSpecialtiesCache();
    return res.json({
      success: true,
      message: 'Cập nhật chuyên khoa thành công.',
      data: {
        id: Number(r.id),
        code: r.code,
        name: r.name,
        description: r.description || '',
        isActive: Boolean(r.is_active),
      },
    });
  } catch (err) {
    if (err?.number === 2627 || err?.number === 2601) {
      return res.status(409).json({ success: false, message: 'Tên chuyên khoa bị trùng với khoa khác.' });
    }
    return next(err);
  }
});

router.patch('/specialties/:id/toggle', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const pool = await getPool();
    const rs = await pool
      .request()
      .input('id', sql.Int, id)
      .query(`
        UPDATE dbo.specialties
        SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END,
            updated_at = SYSDATETIME()
        OUTPUT INSERTED.id, INSERTED.name, INSERTED.is_active
        WHERE id = @id
      `);
    if (rs.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy chuyên khoa.' });
    }
    const r = rs.recordset[0];
    invalidateSpecialtiesCache();
    return res.json({
      success: true,
      message: r.is_active ? `Đã kích hoạt lại khoa ${r.name}.` : `Đã tạm ẩn khoa ${r.name}.`,
      data: { id: Number(r.id), isActive: Boolean(r.is_active) },
    });
  } catch (err) {
    return next(err);
  }
});

// ============================================================================
// 3. QUẢN LÝ BÁC SĨ (FR-ADM-03)
// ============================================================================
router.get('/doctors', async (_req, res, next) => {
  try {
    const pool = await getPool();
    const rs = await pool.request().query(`
      SELECT
        d.id, d.user_id, u.full_name, u.email, u.phone, u.is_active AS user_active,
        d.specialty_id, s.code AS specialty_code, s.name AS specialty_name,
        d.degree, d.experience_years, d.consultation_fee, d.room_number, d.bio, d.is_active,
        ISNULL(slot_stats.open_slots_count, 0) AS open_slots_count,
        ISNULL(slot_stats.total_slots_count, 0) AS total_slots_count
      FROM dbo.doctors d
      INNER JOIN dbo.users u ON u.id = d.user_id
      INNER JOIN dbo.specialties s ON s.id = d.specialty_id
      OUTER APPLY (
        SELECT
          SUM(CASE WHEN ts.is_booked = 0 AND ts.is_locked = 0 THEN 1 ELSE 0 END) AS open_slots_count,
          COUNT(*) AS total_slots_count
        FROM dbo.time_slots ts
        WHERE ts.doctor_id = d.id AND ts.work_date >= CAST(GETDATE() AS DATE)
      ) slot_stats
      ORDER BY d.id ASC
    `);

    return res.json({
      success: true,
      data: rs.recordset.map((r) => ({
        id: Number(r.id),
        userId: Number(r.user_id),
        fullName: r.full_name,
        email: r.email,
        phone: r.phone,
        specialtyId: Number(r.specialty_id),
        specialtyCode: r.specialty_code,
        specialtyName: r.specialty_name,
        degree: r.degree,
        experienceYears: Number(r.experience_years),
        consultationFee: Number(r.consultation_fee),
        roomNumber: r.room_number,
        bio: r.bio || '',
        isActive: Boolean(r.is_active) && Boolean(r.user_active),
        openSlotsCount: Number(r.open_slots_count),
        totalSlotsCount: Number(r.total_slots_count),
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/doctors', async (req, res, next) => {
  const {
    fullName,
    email,
    phone,
    password = 'password',
    specialtyId,
    degree,
    experienceYears = 5,
    consultationFee = 250000,
    roomNumber,
    bio = '',
  } = req.body || {};

  if (!fullName || !email || !phone || !specialtyId || !degree || !roomNumber) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng điền đủ họ tên, email, SĐT, chuyên khoa, học vị và số phòng khám.',
    });
  }

  let tx;
  try {
    const pool = await getPool();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPhone = String(phone).trim();

    const dup = await pool
      .request()
      .input('email', sql.NVarChar(150), cleanEmail)
      .input('phone', sql.VarChar(20), cleanPhone)
      .query('SELECT id FROM dbo.users WHERE email = @email OR phone = @phone');
    if (dup.recordset.length > 0) {
      return res.status(409).json({ success: false, message: 'Email hoặc số điện thoại bác sĩ đã tồn tại.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    tx = new sql.Transaction(pool);
    await tx.begin();

    const userInsert = await new sql.Request(tx)
      .input('fullName', sql.NVarChar(120), String(fullName).trim())
      .input('email', sql.NVarChar(150), cleanEmail)
      .input('phone', sql.VarChar(20), cleanPhone)
      .input('passwordHash', sql.VarChar(255), passwordHash)
      .query(`
        INSERT INTO dbo.users (full_name, email, phone, password_hash, role, is_active)
        OUTPUT INSERTED.id
        VALUES (@fullName, @email, @phone, @passwordHash, 'DOCTOR', 1)
      `);

    const newUserId = Number(userInsert.recordset[0].id);

    const docInsert = await new sql.Request(tx)
      .input('userId', sql.BigInt, newUserId)
      .input('specialtyId', sql.Int, Number(specialtyId))
      .input('degree', sql.NVarChar(100), String(degree).trim())
      .input('exp', sql.SmallInt, Number(experienceYears))
      .input('fee', sql.Decimal(12, 0), Number(consultationFee))
      .input('room', sql.NVarChar(30), String(roomNumber).trim())
      .input('bio', sql.NVarChar(sql.MAX), String(bio || '').trim())
      .query(`
        INSERT INTO dbo.doctors (user_id, specialty_id, degree, experience_years, consultation_fee, room_number, bio, is_active)
        OUTPUT INSERTED.id
        VALUES (@userId, @specialtyId, @degree, @exp, @fee, @room, @bio, 1)
      `);

    await tx.commit();
    return res.status(201).json({
      success: true,
      message: `Đã tạo tài khoản bác sĩ ${degree} ${fullName} thành công!`,
      data: { id: Number(docInsert.recordset[0].id), userId: newUserId },
    });
  } catch (err) {
    if (tx) {
      try {
        await tx.rollback();
      } catch {}
    }
    return next(err);
  }
});

router.put('/doctors/:id', async (req, res, next) => {
  const doctorId = Number(req.params.id);
  const { fullName, phone, specialtyId, degree, experienceYears, consultationFee, roomNumber, bio } = req.body || {};

  let tx;
  try {
    const pool = await getPool();
    const existing = await pool
      .request()
      .input('id', sql.BigInt, doctorId)
      .query('SELECT id, user_id FROM dbo.doctors WHERE id = @id');
    if (existing.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ bác sĩ.' });
    }
    const userId = Number(existing.recordset[0].user_id);

    tx = new sql.Transaction(pool);
    await tx.begin();

    if (fullName || phone) {
      await new sql.Request(tx)
        .input('userId', sql.BigInt, userId)
        .input('fullName', sql.NVarChar(120), fullName ? String(fullName).trim() : null)
        .input('phone', sql.VarChar(20), phone ? String(phone).trim() : null)
        .query(`
          UPDATE dbo.users
          SET full_name = COALESCE(@fullName, full_name),
              phone = COALESCE(@phone, phone),
              updated_at = SYSDATETIME()
          WHERE id = @userId
        `);
    }

    await new sql.Request(tx)
      .input('id', sql.BigInt, doctorId)
      .input('specialtyId', sql.Int, specialtyId ? Number(specialtyId) : null)
      .input('degree', sql.NVarChar(100), degree ? String(degree).trim() : null)
      .input('exp', sql.SmallInt, experienceYears != null ? Number(experienceYears) : null)
      .input('fee', sql.Decimal(12, 0), consultationFee != null ? Number(consultationFee) : null)
      .input('room', sql.NVarChar(30), roomNumber ? String(roomNumber).trim() : null)
      .input('bio', sql.NVarChar(sql.MAX), bio != null ? String(bio).trim() : null)
      .query(`
        UPDATE dbo.doctors
        SET specialty_id = COALESCE(@specialtyId, specialty_id),
            degree = COALESCE(@degree, degree),
            experience_years = COALESCE(@exp, experience_years),
            consultation_fee = COALESCE(@fee, consultation_fee),
            room_number = COALESCE(@room, room_number),
            bio = COALESCE(@bio, bio),
            updated_at = SYSDATETIME()
        WHERE id = @id
      `);

    await tx.commit();
    return res.json({ success: true, message: 'Cập nhật hồ sơ bác sĩ thành công.' });
  } catch (err) {
    if (tx) {
      try {
        await tx.rollback();
      } catch {}
    }
    if (err?.number === 2627 || err?.number === 2601) {
      return res.status(409).json({ success: false, message: 'Số điện thoại bị trùng với tài khoản khác.' });
    }
    return next(err);
  }
});

router.patch('/doctors/:id/toggle', async (req, res, next) => {
  const doctorId = Number(req.params.id);
  let tx;
  try {
    const pool = await getPool();
    const found = await pool
      .request()
      .input('id', sql.BigInt, doctorId)
      .query('SELECT id, user_id, is_active FROM dbo.doctors WHERE id = @id');
    if (found.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bác sĩ.' });
    }
    const row = found.recordset[0];
    const nextState = row.is_active ? 0 : 1;

    tx = new sql.Transaction(pool);
    await tx.begin();
    await new sql.Request(tx)
      .input('id', sql.BigInt, doctorId)
      .input('state', sql.Bit, nextState)
      .query('UPDATE dbo.doctors SET is_active = @state, updated_at = SYSDATETIME() WHERE id = @id');
    await new sql.Request(tx)
      .input('userId', sql.BigInt, Number(row.user_id))
      .input('state', sql.Bit, nextState)
      .query('UPDATE dbo.users SET is_active = @state, updated_at = SYSDATETIME() WHERE id = @userId');
    await tx.commit();

    return res.json({
      success: true,
      message: nextState ? 'Đã mở khóa tài khoản bác sĩ.' : 'Đã tạm khóa tài khoản bác sĩ.',
      data: { id: doctorId, isActive: Boolean(nextState) },
    });
  } catch (err) {
    if (tx) {
      try {
        await tx.rollback();
      } catch {}
    }
    return next(err);
  }
});

// ============================================================================
// 4. QUẢN LÝ LỊCH LÀM VIỆC & SINH KHUNG GIỜ 30 PHÚT (FR-ADM-04 / UC-18)
// ============================================================================
router.get('/schedules', async (req, res, next) => {
  try {
    const { doctorId, date } = req.query;
    const pool = await getPool();
    const request = pool.request();
    const conds = ['ws.work_date >= CAST(GETDATE() AS DATE)'];

    if (doctorId) {
      request.input('doctorId', sql.BigInt, Number(doctorId));
      conds.push('ws.doctor_id = @doctorId');
    }
    if (date) {
      request.input('workDate', sql.Date, String(date));
      conds.push('ws.work_date = @workDate');
    }

    const schedRes = await request.query(`
      SELECT
        ws.id, ws.doctor_id, u.full_name AS doctor_name, d.degree, s.name AS specialty_name,
        ws.work_date, ws.shift_type, ws.start_time, ws.end_time, ws.slot_duration_min, ws.room_number
      FROM dbo.work_schedules ws
      INNER JOIN dbo.doctors d ON d.id = ws.doctor_id
      INNER JOIN dbo.users u ON u.id = d.user_id
      INNER JOIN dbo.specialties s ON s.id = d.specialty_id
      WHERE ${conds.join(' AND ')}
      ORDER BY ws.work_date ASC, ws.start_time ASC
    `);

    const scheduleIds = schedRes.recordset.map((r) => Number(r.id));
    let slotsBySchedule = {};
    if (scheduleIds.length > 0) {
      const slotRes = await pool.request().query(`
        SELECT id, schedule_id, start_time, end_time, is_booked, is_locked
        FROM dbo.time_slots
        WHERE schedule_id IN (${scheduleIds.join(',')})
        ORDER BY start_time ASC
      `);
      for (const s of slotRes.recordset) {
        const sid = Number(s.schedule_id);
        if (!slotsBySchedule[sid]) slotsBySchedule[sid] = [];
        slotsBySchedule[sid].push({
          id: Number(s.id),
          startTime: formatTimeHHMM(s.start_time),
          endTime: formatTimeHHMM(s.end_time),
          isBooked: Boolean(s.is_booked),
          isLocked: Boolean(s.is_locked),
        });
      }
    }

    return res.json({
      success: true,
      data: schedRes.recordset.map((r) => ({
        id: Number(r.id),
        doctorId: Number(r.doctor_id),
        doctorName: `${r.degree} ${r.doctor_name}`,
        specialtyName: r.specialty_name,
        workDate: formatDateISO(r.work_date),
        shiftType: r.shift_type,
        startTime: formatTimeHHMM(r.start_time),
        endTime: formatTimeHHMM(r.end_time),
        roomNumber: r.room_number,
        slots: slotsBySchedule[Number(r.id)] || [],
      })),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/schedules', async (req, res, next) => {
  const { doctorId, workDate, shiftType, roomNumber } = req.body || {};
  if (!doctorId || !workDate || !['MORNING', 'AFTERNOON'].includes(shiftType)) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng chọn bác sĩ, ngày làm việc và ca trực (MORNING hoặc AFTERNOON).',
    });
  }

  const startTime = shiftType === 'MORNING' ? '08:00:00' : '13:30:00';
  const endTime = shiftType === 'MORNING' ? '11:30:00' : '17:00:00';

  let tx;
  try {
    const pool = await getPool();
    const docRes = await pool
      .request()
      .input('doctorId', sql.BigInt, Number(doctorId))
      .query('SELECT id, room_number FROM dbo.doctors WHERE id = @doctorId');
    if (docRes.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bác sĩ.' });
    }
    const finalRoom = roomNumber ? String(roomNumber).trim() : docRes.recordset[0].room_number;

    tx = new sql.Transaction(pool);
    await tx.begin();

    const wsInsert = await new sql.Request(tx)
      .input('doctorId', sql.BigInt, Number(doctorId))
      .input('workDate', sql.Date, String(workDate))
      .input('shiftType', sql.VarChar(20), shiftType)
      .input('startTime', sql.VarChar(8), startTime)
      .input('endTime', sql.VarChar(8), endTime)
      .input('room', sql.NVarChar(30), finalRoom)
      .input('createdBy', sql.BigInt, req.user.userId)
      .query(`
        INSERT INTO dbo.work_schedules (
          doctor_id, work_date, shift_type, start_time, end_time, slot_duration_min, room_number, is_active, created_by
        )
        OUTPUT INSERTED.id
        VALUES (
          @doctorId, @workDate, @shiftType, CAST(@startTime AS TIME(0)), CAST(@endTime AS TIME(0)), 30, @room, 1, @createdBy
        )
      `);

    const scheduleId = Number(wsInsert.recordset[0].id);

    // Tự động sinh 7 khung giờ 30 phút
    await new sql.Request(tx)
      .input('scheduleId', sql.BigInt, scheduleId)
      .input('doctorId', sql.BigInt, Number(doctorId))
      .input('workDate', sql.Date, String(workDate))
      .input('startTime', sql.VarChar(8), startTime)
      .input('endTime', sql.VarChar(8), endTime)
      .query(`
        ;WITH slot_idx AS (
          SELECT 0 AS n
          UNION ALL
          SELECT n + 1 FROM slot_idx WHERE n < 6
        )
        INSERT INTO dbo.time_slots (schedule_id, doctor_id, work_date, start_time, end_time, is_booked, is_locked)
        SELECT
          @scheduleId,
          @doctorId,
          @workDate,
          DATEADD(MINUTE, n * 30, CAST(@startTime AS TIME(0))),
          DATEADD(MINUTE, (n + 1) * 30, CAST(@startTime AS TIME(0))),
          0,
          0
        FROM slot_idx
        WHERE DATEADD(MINUTE, (n + 1) * 30, CAST(@startTime AS TIME(0))) <= CAST(@endTime AS TIME(0))
      `);

    await tx.commit();
    return res.status(201).json({
      success: true,
      message: `Đã phân công ${shiftType === 'MORNING' ? 'Ca Sáng' : 'Ca Chiều'} ngày ${workDate} và tự động sinh 7 khung giờ 30 phút.`,
      data: { scheduleId, generatedSlots: 7 },
    });
  } catch (err) {
    if (tx) {
      try {
        await tx.rollback();
      } catch {}
    }
    if (err?.number === 2627 || err?.number === 2601) {
      return res.status(409).json({
        success: false,
        message: 'Bác sĩ này đã có ca làm việc trùng ngày và buổi (UC-18 E1).',
      });
    }
    return next(err);
  }
});

// Khóa / Mở khóa 01 khung giờ khi bác sĩ nghỉ đột xuất (UC-18 E2: chặn khóa nếu đã có người đặt)
router.patch('/slots/:id/toggle-lock', async (req, res, next) => {
  try {
    const slotId = Number(req.params.id);
    const pool = await getPool();
    const found = await pool
      .request()
      .input('id', sql.BigInt, slotId)
      .query('SELECT id, is_booked, is_locked FROM dbo.time_slots WHERE id = @id');

    const slot = found.recordset[0];
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khung giờ.' });
    }
    if (slot.is_booked && !slot.is_locked) {
      return res.status(409).json({
        success: false,
        message: 'Khung giờ này đã có bệnh nhân đặt (UC-18 E2). Vui lòng hủy/điều phối lịch hẹn trước khi khóa.',
      });
    }

    const nextLocked = slot.is_locked ? 0 : 1;
    await pool
      .request()
      .input('id', sql.BigInt, slotId)
      .input('locked', sql.Bit, nextLocked)
      .query('UPDATE dbo.time_slots SET is_locked = @locked, updated_at = SYSDATETIME() WHERE id = @id');

    return res.json({
      success: true,
      message: nextLocked ? 'Đã tạm khóa khung giờ khám.' : 'Đã mở lại khung giờ khám.',
      data: { id: slotId, isLocked: Boolean(nextLocked) },
    });
  } catch (err) {
    return next(err);
  }
});

// ============================================================================
// 5. ĐỒNG BỘ LẠI TRI THỨC AI / RAG (FR-ADM-06 / UC-21)
// ============================================================================
router.post('/ai/reindex', async (_req, res, next) => {
  try {
    const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    const resp = await fetch(`${aiServiceUrl.replace(/\/$/, '')}/internal/ai/reindex`, {
      method: 'POST',
      headers: {
        'X-Internal-API-Key': process.env.INTERNAL_API_KEY || '',
      },
    });
    if (!resp.ok) {
      return res.status(502).json({
        success: false,
        message: `AI Service trả lỗi HTTP ${resp.status} khi tái lập chỉ mục RAG.`,
      });
    }
    const payload = await resp.json();
    return res.json({
      success: true,
      message: `Đã đồng bộ lại kho tri thức RAG thành công (${payload.ragChunks} đoạn tri thức).`,
      data: payload,
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      message: `Không thể kết nối AI Service để đồng bộ RAG: ${err.message}`,
    });
  }
});

export default router;

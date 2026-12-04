import { Router } from 'express';
import { getPool, sql } from '../config/db.js';
import { authenticateJWT, authorizeRoles } from '../middleware/auth.js';

const router = Router();

function formatTimeHHMM(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(11, 16);
  return String(val).slice(0, 5);
}

function formatDateISO(val) {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

function formatDateTimeVi(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function mapAppointmentRow(r) {
  return {
    id: Number(r.id),
    appointmentCode: r.appointment_code,
    patientId: Number(r.patient_id),
    patientUserId: Number(r.patient_user_id),
    patientName: r.patient_name,
    patientPhone: r.patient_phone,
    doctorId: Number(r.doctor_id),
    doctorName: `${r.doctor_degree} ${r.doctor_full_name}`,
    specialtyCode: r.specialty_code,
    specialtyName: r.specialty_name,
    roomNumber: r.room_number,
    timeSlotId: Number(r.time_slot_id),
    workDate: formatDateISO(r.work_date),
    startTime: formatTimeHHMM(r.start_time),
    endTime: formatTimeHHMM(r.end_time),
    consultationFee: Number(r.consultation_fee),
    symptomsNote: r.symptoms_note,
    status: r.status,
    source: r.source,
    doctorNote: r.doctor_note || null,
    cancelReason: r.cancel_reason || null,
    createdAt: formatDateTimeVi(r.created_at),
  };
}

const APPOINTMENT_SELECT_BASE = `
  SELECT
    a.id, a.appointment_code, a.patient_id, a.doctor_id, a.time_slot_id,
    a.work_date, a.start_time, a.end_time, a.consultation_fee,
    a.symptoms_note, a.status, a.doctor_note, a.cancel_reason, a.source, a.created_at,
    pp.user_id AS patient_user_id,
    pu.full_name AS patient_name, pu.phone AS patient_phone,
    du.full_name AS doctor_full_name, d.degree AS doctor_degree, d.room_number,
    s.code AS specialty_code, s.name AS specialty_name
  FROM dbo.appointments a
  INNER JOIN dbo.patient_profiles pp ON pp.id = a.patient_id
  INNER JOIN dbo.users pu ON pu.id = pp.user_id
  INNER JOIN dbo.doctors d ON d.id = a.doctor_id
  INNER JOIN dbo.users du ON du.id = d.user_id
  INNER JOIN dbo.specialties s ON s.id = d.specialty_id
`;

// POST /api/appointments — Đặt lịch khám chống trùng giờ (BR-01, BR-02, BR-03)
router.post('/', authenticateJWT, async (req, res, next) => {
  const { doctorId, timeSlotId, symptomsNote, source = 'DIRECT' } = req.body || {};

  if (!timeSlotId || !symptomsNote || String(symptomsNote).trim().length < 5) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng chọn khung giờ 30 phút và nhập lý do khám (tối thiểu 5 ký tự).',
    });
  }

  let pool;
  let tx;
  try {
    pool = await getPool();

    // Xác định patient_profile.id của người đặt (nếu Admin/Doctor đặt thử thì dùng hồ sơ patient đầu tiên nếu chưa có)
    let patientProfileId = req.user.patientId;
    if (!patientProfileId) {
      const ppRes = await pool
        .request()
        .input('userId', sql.BigInt, req.user.userId)
        .query('SELECT id FROM dbo.patient_profiles WHERE user_id = @userId');
      if (ppRes.recordset.length > 0) {
        patientProfileId = Number(ppRes.recordset[0].id);
      } else {
        // Tự động tạo hồ sơ bệnh nhân cho tài khoản đang đăng nhập để có thể đặt khám
        const createdPp = await pool
          .request()
          .input('userId', sql.BigInt, req.user.userId)
          .query('INSERT INTO dbo.patient_profiles (user_id) OUTPUT INSERTED.id VALUES (@userId)');
        patientProfileId = Number(createdPp.recordset[0].id);
      }
    }

    tx = new sql.Transaction(pool);
    await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);

    // 1. Khóa hàng độc quyền trên time_slots (tương đương SELECT ... FOR UPDATE)
    const slotRes = await new sql.Request(tx)
      .input('slotId', sql.BigInt, Number(timeSlotId))
      .query(`
        SELECT ts.id, ts.doctor_id, ts.work_date, ts.start_time, ts.end_time, ts.is_booked, ts.is_locked,
               d.consultation_fee
        FROM dbo.time_slots ts WITH (UPDLOCK, ROWLOCK)
        INNER JOIN dbo.doctors d ON d.id = ts.doctor_id
        WHERE ts.id = @slotId
      `);

    const slot = slotRes.recordset[0];
    if (!slot) {
      await tx.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy khung giờ khám.' });
    }
    if (doctorId && Number(slot.doctor_id) !== Number(doctorId)) {
      await tx.rollback();
      return res.status(400).json({ success: false, message: 'Khung giờ không thuộc bác sĩ đã chọn.' });
    }
    if (slot.is_booked || slot.is_locked) {
      await tx.rollback();
      return res.status(409).json({
        success: false,
        message: 'Khung giờ này vừa có người đặt hoặc đã bị khóa (BR-01). Vui lòng chọn khung giờ trống khác.',
      });
    }

    // Kiểm tra BR-03: Khung giờ phải ở tương lai (>= 30 phút và <= 30 ngày)
    const workDateStr = formatDateISO(slot.work_date);
    const startTimeStr = formatTimeHHMM(slot.start_time);
    const slotDateTime = new Date(`${workDateStr}T${startTimeStr}:00`);
    const diffMin = (slotDateTime.getTime() - Date.now()) / 60000;
    if (diffMin < 30 || diffMin > 31 * 24 * 60) {
      await tx.rollback();
      return res.status(400).json({
        success: false,
        message: 'Khung giờ đặt phải cách hiện tại tối thiểu 30 phút và trong vòng 30 ngày tới (BR-03).',
      });
    }

    // Kiểm tra BR-02: Bệnh nhân không đặt trùng 2 lịch hiệu lực trong cùng ngày & giờ bắt đầu
    const dupPersonal = await new sql.Request(tx)
      .input('patientId', sql.BigInt, patientProfileId)
      .input('workDate', sql.Date, workDateStr)
      .input('startTime', sql.VarChar(8), `${startTimeStr}:00`)
      .query(`
        SELECT TOP (1) appointment_code
        FROM dbo.appointments
        WHERE patient_id = @patientId
          AND work_date = @workDate
          AND start_time = CAST(@startTime AS TIME(0))
          AND status IN ('PENDING', 'CONFIRMED')
      `);

    if (dupPersonal.recordset.length > 0) {
      await tx.rollback();
      return res.status(409).json({
        success: false,
        message: `Bạn đã có lịch hẹn ${dupPersonal.recordset[0].appointment_code} trùng khung giờ ${startTimeStr} ngày ${workDateStr} (BR-02).`,
      });
    }

    // Sinh mã lịch hẹn duy nhất (VD: AP20261205-1234)
    const compactDate = workDateStr.replaceAll('-', '');
    const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const appointmentCode = `AP${compactDate}-${randomSuffix}`;
    const validSource = source === 'AI_SUGGESTION' ? 'AI_SUGGESTION' : 'DIRECT';

    // 2. Chèn lịch hẹn mới (SQL Server tiếp tục kiểm chứng Filtered UNIQUE Indexes BR-01 & BR-02)
    const insertRes = await new sql.Request(tx)
      .input('code', sql.VarChar(25), appointmentCode)
      .input('patientId', sql.BigInt, patientProfileId)
      .input('doctorId', sql.BigInt, Number(slot.doctor_id))
      .input('slotId', sql.BigInt, Number(slot.id))
      .input('workDate', sql.Date, workDateStr)
      .input('startTime', sql.VarChar(8), `${startTimeStr}:00`)
      .input('endTime', sql.VarChar(8), `${formatTimeHHMM(slot.end_time)}:00`)
      .input('fee', sql.Decimal(12, 0), Number(slot.consultation_fee))
      .input('symptoms', sql.NVarChar(sql.MAX), String(symptomsNote).trim())
      .input('source', sql.VarChar(20), validSource)
      .query(`
        INSERT INTO dbo.appointments (
          appointment_code, patient_id, doctor_id, time_slot_id,
          work_date, start_time, end_time, consultation_fee,
          symptoms_note, status, source
        )
        OUTPUT INSERTED.id
        VALUES (
          @code, @patientId, @doctorId, @slotId,
          @workDate, CAST(@startTime AS TIME(0)), CAST(@endTime AS TIME(0)), @fee,
          @symptoms, 'PENDING', @source
        )
      `);

    const newAptId = Number(insertRes.recordset[0].id);

    // 3. Đánh dấu khung giờ đã đặt
    await new sql.Request(tx)
      .input('slotId', sql.BigInt, Number(slot.id))
      .query('UPDATE dbo.time_slots SET is_booked = 1, updated_at = SYSDATETIME() WHERE id = @slotId');

    await tx.commit();

    const fullRes = await pool
      .request()
      .input('id', sql.BigInt, newAptId)
      .query(`${APPOINTMENT_SELECT_BASE} WHERE a.id = @id`);

    return res.status(201).json({
      success: true,
      message: `Đặt lịch thành công! Mã lịch hẹn: ${appointmentCode}`,
      data: mapAppointmentRow(fullRes.recordset[0]),
    });
  } catch (err) {
    if (tx) {
      try {
        await tx.rollback();
      } catch {
        // Bỏ qua nếu đã rollback
      }
    }
    // Mã lỗi trùng UNIQUE KEY của SQL Server (2601 / 2627)
    if (err?.number === 2601 || err?.number === 2627) {
      return res.status(409).json({
        success: false,
        message: 'Khung giờ này đã được đặt trùng bởi một giao dịch đồng thời khác. Vui lòng chọn giờ khác.',
      });
    }
    return next(err);
  }
});

// GET /api/appointments/my — Lịch hẹn cá nhân của bệnh nhân (FR-PAT-05)
router.get('/my', authenticateJWT, async (req, res, next) => {
  try {
    const pool = await getPool();
    const request = pool.request();
    let where = '';

    if (req.user.role === 'PATIENT') {
      request.input('userId', sql.BigInt, req.user.userId);
      where = 'WHERE pp.user_id = @userId';
    } else if (req.user.role === 'DOCTOR' && req.user.doctorId) {
      request.input('doctorId', sql.BigInt, req.user.doctorId);
      where = 'WHERE a.doctor_id = @doctorId';
    }

    const result = await request.query(`
      ${APPOINTMENT_SELECT_BASE}
      ${where}
      ORDER BY a.created_at DESC, a.id DESC
    `);

    return res.json({ success: true, data: result.recordset.map(mapAppointmentRow) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/appointments/manage — Danh sách lịch hẹn cho Bác sĩ / Admin (FR-DOC-02, FR-ADM-05)
router.get('/manage', authenticateJWT, authorizeRoles('DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { status, specialty, doctorId } = req.query;
    const pool = await getPool();
    const request = pool.request();
    const conditions = [];

    if (req.user.role === 'DOCTOR') {
      request.input('doctorId', sql.BigInt, req.user.doctorId);
      conditions.push('a.doctor_id = @doctorId');
    } else if (doctorId) {
      request.input('doctorId', sql.BigInt, Number(doctorId));
      conditions.push('a.doctor_id = @doctorId');
    }

    if (status && status !== 'ALL') {
      request.input('status', sql.VarChar(20), String(status));
      conditions.push('a.status = @status');
    }
    if (specialty && specialty !== 'ALL') {
      request.input('specialty', sql.VarChar(50), String(specialty));
      conditions.push('s.code = @specialty');
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await request.query(`
      ${APPOINTMENT_SELECT_BASE}
      ${where}
      ORDER BY a.created_at DESC, a.id DESC
    `);

    return res.json({ success: true, data: result.recordset.map(mapAppointmentRow) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/appointments/:id/cancel — Bệnh nhân (hoặc Admin) hủy lịch & mở lại slot (BR-04, BR-05)
router.patch('/:id/cancel', authenticateJWT, async (req, res, next) => {
  const aptId = Number(req.params.id);
  const { reason } = req.body || {};

  let tx;
  try {
    const pool = await getPool();
    tx = new sql.Transaction(pool);
    await tx.begin();

    const foundRes = await new sql.Request(tx)
      .input('id', sql.BigInt, aptId)
      .query(`
        SELECT a.id, a.time_slot_id, a.status, a.work_date, a.start_time, pp.user_id AS patient_user_id
        FROM dbo.appointments a WITH (UPDLOCK, ROWLOCK)
        INNER JOIN dbo.patient_profiles pp ON pp.id = a.patient_id
        WHERE a.id = @id
      `);

    const apt = foundRes.recordset[0];
    if (!apt) {
      await tx.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch hẹn.' });
    }

    if (req.user.role === 'PATIENT' && Number(apt.patient_user_id) !== Number(req.user.userId)) {
      await tx.rollback();
      return res.status(403).json({ success: false, message: 'Bạn không có quyền hủy lịch hẹn của người khác.' });
    }
    if (!['PENDING', 'CONFIRMED'].includes(apt.status)) {
      await tx.rollback();
      return res.status(400).json({ success: false, message: 'Chỉ có thể hủy lịch đang Chờ xác nhận hoặc Đã xác nhận.' });
    }

    // Kiểm tra quy tắc BR-04: Bệnh nhân phải hủy trước giờ khám >= 2 giờ
    if (req.user.role === 'PATIENT') {
      const slotDt = new Date(`${formatDateISO(apt.work_date)}T${formatTimeHHMM(apt.start_time)}:00`);
      const hoursBefore = (slotDt.getTime() - Date.now()) / 3600000;
      if (hoursBefore < 2) {
        await tx.rollback();
        return res.status(400).json({
          success: false,
          message: 'Chỉ được tự hủy lịch trước giờ khám tối thiểu 02 giờ (BR-04). Vui lòng gọi Hotline 1900 6868.',
        });
      }
    }

    await new sql.Request(tx)
      .input('id', sql.BigInt, aptId)
      .input('reason', sql.NVarChar(500), String(reason || 'Bệnh nhân chủ động hủy lịch').trim())
      .input('cancelledBy', sql.BigInt, req.user.userId)
      .query(`
        UPDATE dbo.appointments
        SET status = 'CANCELLED',
            cancel_reason = @reason,
            cancelled_by = @cancelledBy,
            cancelled_at = SYSDATETIME(),
            updated_at = SYSDATETIME()
        WHERE id = @id
      `);

    // Giải phóng khung giờ 30 phút (BR-05)
    await new sql.Request(tx)
      .input('slotId', sql.BigInt, Number(apt.time_slot_id))
      .query('UPDATE dbo.time_slots SET is_booked = 0, updated_at = SYSDATETIME() WHERE id = @slotId');

    await tx.commit();

    const updatedRes = await pool
      .request()
      .input('id', sql.BigInt, aptId)
      .query(`${APPOINTMENT_SELECT_BASE} WHERE a.id = @id`);

    return res.json({
      success: true,
      message: 'Đã hủy lịch hẹn và mở lại khung giờ thành công.',
      data: mapAppointmentRow(updatedRes.recordset[0]),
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

// PATCH /api/appointments/:id/status — Bác sĩ / Admin duyệt, hoàn thành hoặc từ chối (FR-DOC-04)
router.patch('/:id/status', authenticateJWT, authorizeRoles('DOCTOR', 'ADMIN'), async (req, res, next) => {
  const aptId = Number(req.params.id);
  const { status, doctorNote, cancelReason } = req.body || {};
  const validStatuses = ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Trạng thái cập nhật không hợp lệ.' });
  }

  let tx;
  try {
    const pool = await getPool();
    tx = new sql.Transaction(pool);
    await tx.begin();

    const foundRes = await new sql.Request(tx)
      .input('id', sql.BigInt, aptId)
      .query(`
        SELECT id, doctor_id, time_slot_id, status
        FROM dbo.appointments WITH (UPDLOCK, ROWLOCK)
        WHERE id = @id
      `);

    const apt = foundRes.recordset[0];
    if (!apt) {
      await tx.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch hẹn.' });
    }

    if (req.user.role === 'DOCTOR' && Number(apt.doctor_id) !== Number(req.user.doctorId)) {
      await tx.rollback();
      return res.status(403).json({ success: false, message: 'Bạn chỉ có quyền cập nhật lịch hẹn của mình.' });
    }

    // Kiểm tra vòng đời trạng thái hợp lệ (State Machine)
    const allowedTransitions = {
      PENDING: ['CONFIRMED', 'CANCELLED'],
      CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
      COMPLETED: [],
      NO_SHOW: [],
      CANCELLED: [],
    };
    if (!allowedTransitions[apt.status]?.includes(status)) {
      await tx.rollback();
      return res.status(400).json({
        success: false,
        message: `Không thể chuyển lịch hẹn từ trạng thái ${apt.status} sang ${status}.`,
      });
    }

    if (status === 'CANCELLED') {
      await new sql.Request(tx)
        .input('id', sql.BigInt, aptId)
        .input('reason', sql.NVarChar(500), String(cancelReason || 'Từ chối / Hủy bởi phòng khám').trim())
        .input('cancelledBy', sql.BigInt, req.user.userId)
        .query(`
          UPDATE dbo.appointments
          SET status = 'CANCELLED',
              cancel_reason = @reason,
              cancelled_by = @cancelledBy,
              cancelled_at = SYSDATETIME(),
              updated_at = SYSDATETIME()
          WHERE id = @id
        `);

      await new sql.Request(tx)
        .input('slotId', sql.BigInt, Number(apt.time_slot_id))
        .query('UPDATE dbo.time_slots SET is_booked = 0, updated_at = SYSDATETIME() WHERE id = @slotId');
    } else {
      const noteValue =
        doctorNote !== undefined
          ? String(doctorNote).trim()
          : status === 'CONFIRMED'
            ? 'Lịch hẹn đã được phòng khám xác nhận.'
            : null;

      await new sql.Request(tx)
        .input('id', sql.BigInt, aptId)
        .input('status', sql.VarChar(20), status)
        .input('doctorNote', sql.NVarChar(sql.MAX), noteValue)
        .query(`
          UPDATE dbo.appointments
          SET status = @status,
              doctor_note = COALESCE(@doctorNote, doctor_note),
              updated_at = SYSDATETIME()
          WHERE id = @id
        `);
    }

    await tx.commit();

    const updatedRes = await pool
      .request()
      .input('id', sql.BigInt, aptId)
      .query(`${APPOINTMENT_SELECT_BASE} WHERE a.id = @id`);

    return res.json({
      success: true,
      message: 'Cập nhật trạng thái lịch hẹn thành công.',
      data: mapAppointmentRow(updatedRes.recordset[0]),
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

export default router;

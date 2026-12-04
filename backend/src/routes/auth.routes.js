import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { getPool, sql } from '../config/db.js';
import { authenticateJWT, signToken } from '../middleware/auth.js';

const router = Router();

function formatUserResponse(row) {
  const roleLabelMap = {
    PATIENT: 'Bệnh nhân',
    DOCTOR: row.specialty_name ? `Bác sĩ ${row.specialty_name}` : 'Bác sĩ',
    ADMIN: 'Quản trị viên',
  };
  return {
    id: Number(row.id),
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    roleLabel: roleLabelMap[row.role] || row.role,
    avatarUrl: row.avatar_url,
    patientId: row.patient_id ? Number(row.patient_id) : null,
    doctorId: row.doctor_id ? Number(row.doctor_id) : null,
    dateOfBirth: row.date_of_birth ? row.date_of_birth.toISOString().slice(0, 10) : null,
    gender: row.gender || null,
  };
}

async function fetchFullUserById(pool, userId) {
  const result = await pool
    .request()
    .input('userId', sql.BigInt, userId)
    .query(`
      SELECT
        u.id, u.full_name, u.email, u.phone, u.role, u.avatar_url, u.is_active,
        pp.id AS patient_id, pp.date_of_birth, pp.gender,
        d.id AS doctor_id, s.name AS specialty_name
      FROM dbo.users u
      LEFT JOIN dbo.patient_profiles pp ON pp.user_id = u.id
      LEFT JOIN dbo.doctors d ON d.user_id = u.id
      LEFT JOIN dbo.specialties s ON s.id = d.specialty_id
      WHERE u.id = @userId
    `);
  return result.recordset[0] || null;
}

// POST /api/auth/register — Đăng ký tài khoản Bệnh nhân mới (FR-AUTH-01)
router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, phone, password, dateOfBirth, gender, address } = req.body || {};
    if (!fullName || !email || !phone || !password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên, email, số điện thoại và mật khẩu tối thiểu 6 ký tự.',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedPhone = String(phone).trim();
    const pool = await getPool();

    const dupCheck = await pool
      .request()
      .input('email', sql.NVarChar(150), normalizedEmail)
      .input('phone', sql.VarChar(20), normalizedPhone)
      .query('SELECT id FROM dbo.users WHERE email = @email OR phone = @phone');

    if (dupCheck.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email hoặc số điện thoại này đã được đăng ký.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const genderMap = { Nam: 'MALE', Nữ: 'FEMALE', Khác: 'OTHER', MALE: 'MALE', FEMALE: 'FEMALE', OTHER: 'OTHER' };
    const normalizedGender = genderMap[gender] || 'OTHER';

    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      const insertUser = await new sql.Request(tx)
        .input('fullName', sql.NVarChar(120), String(fullName).trim())
        .input('email', sql.NVarChar(150), normalizedEmail)
        .input('phone', sql.VarChar(20), normalizedPhone)
        .input('passwordHash', sql.VarChar(255), passwordHash)
        .query(`
          INSERT INTO dbo.users (full_name, email, phone, password_hash, role, is_active)
          OUTPUT INSERTED.id
          VALUES (@fullName, @email, @phone, @passwordHash, 'PATIENT', 1)
        `);

      const newUserId = Number(insertUser.recordset[0].id);

      await new sql.Request(tx)
        .input('userId', sql.BigInt, newUserId)
        .input('dob', sql.Date, dateOfBirth || null)
        .input('gender', sql.VarChar(10), normalizedGender)
        .input('address', sql.NVarChar(255), address ? String(address).trim() : null)
        .query(`
          INSERT INTO dbo.patient_profiles (user_id, date_of_birth, gender, address)
          VALUES (@userId, @dob, @gender, @address)
        `);

      await tx.commit();

      const fullRow = await fetchFullUserById(pool, newUserId);
      const user = formatUserResponse(fullRow);
      const token = signToken({
        userId: user.id,
        role: user.role,
        patientId: user.patientId,
        doctorId: user.doctorId,
      });

      return res.status(201).json({ success: true, token, user });
    } catch (err) {
      await tx.rollback();
      throw err;
    }
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/login — Đăng nhập & cấp JWT (FR-AUTH-02)
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập email (hoặc số điện thoại) và mật khẩu.',
      });
    }

    const identifier = String(email).trim().toLowerCase();
    const pool = await getPool();
    const result = await pool
      .request()
      .input('identifier', sql.NVarChar(150), identifier)
      .query(`
        SELECT
          u.id, u.full_name, u.email, u.phone, u.password_hash, u.role, u.avatar_url, u.is_active,
          pp.id AS patient_id, pp.date_of_birth, pp.gender,
          d.id AS doctor_id, s.name AS specialty_name
        FROM dbo.users u
        LEFT JOIN dbo.patient_profiles pp ON pp.user_id = u.id
        LEFT JOIN dbo.doctors d ON d.user_id = u.id
        LEFT JOIN dbo.specialties s ON s.id = d.specialty_id
        WHERE LOWER(u.email) = @identifier OR u.phone = @identifier
      `);

    const row = result.recordset[0];
    if (!row) {
      return res.status(401).json({ success: false, message: 'Email/SĐT hoặc mật khẩu không chính xác.' });
    }
    if (!row.is_active) {
      return res.status(403).json({ success: false, message: 'Tài khoản này đang bị tạm khóa.' });
    }

    const isMatch = await bcrypt.compare(String(password), row.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email/SĐT hoặc mật khẩu không chính xác.' });
    }

    const user = formatUserResponse(row);
    const token = signToken({
      userId: user.id,
      role: user.role,
      patientId: user.patientId,
      doctorId: user.doctorId,
    });

    return res.json({ success: true, token, user });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me — Lấy thông tin phiên hiện tại
router.get('/me', authenticateJWT, async (req, res, next) => {
  try {
    const pool = await getPool();
    const row = await fetchFullUserById(pool, req.user.userId);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }
    return res.json({ success: true, user: formatUserResponse(row) });
  } catch (err) {
    return next(err);
  }
});

export default router;

import { Router } from 'express';
import { getPool, sql } from '../config/db.js';

const router = Router();

const SPECIALTY_UI_META = {
  NOI_TONG_QUAT: {
    floor: 'Tầng 1',
    rooms: ['P101', 'P102'],
    feeRange: '200.000 – 250.000đ',
    color: 'from-sky-500 to-blue-600',
    bgSoft: 'bg-sky-50 text-sky-700 border-sky-200',
    iconName: 'Stethoscope',
    preparationTips: [
      'Nếu dự định xét nghiệm đường huyết đói hoặc mỡ máu, nên nhịn ăn tối thiểu 8 giờ (chỉ uống nước lọc).',
      'Mang theo kết quả xét nghiệm máu, siêu âm gần nhất và danh sách thuốc đang dùng.',
    ],
  },
  TIM_MACH: {
    floor: 'Tầng 1',
    rooms: ['P103', 'P104'],
    feeRange: '300.000 – 450.000đ',
    color: 'from-rose-500 to-red-600',
    bgSoft: 'bg-rose-50 text-rose-700 border-rose-200',
    iconName: 'HeartPulse',
    preparationTips: [
      'Nghỉ ngơi thư giãn 10–15 phút trước khi đo huyết áp; tránh cà phê, trà đặc trước giờ khám 2 giờ.',
      'Mang theo sổ theo dõi huyết áp tại nhà, đơn thuốc tim mạch hiện tại và phim ECG cũ.',
    ],
  },
  TAI_MUI_HONG: {
    floor: 'Tầng 2',
    rooms: ['P201', 'P202'],
    feeRange: '220.000 – 280.000đ',
    color: 'from-cyan-500 to-teal-600',
    bgSoft: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    iconName: 'Ear',
    preparationTips: [
      'Không tự ý dùng bông tăm ngoáy sâu vào tai hoặc tự nhỏ thuốc tai khi chưa có chỉ định.',
      'Nếu dự kiến nội soi họng/thanh quản, tránh ăn quá no ngay trước giờ khám.',
    ],
  },
  DA_LIEU: {
    floor: 'Tầng 2',
    rooms: ['P203', 'P204'],
    feeRange: '250.000 – 300.000đ',
    color: 'from-amber-500 to-orange-500',
    bgSoft: 'bg-amber-50 text-amber-700 border-amber-200',
    iconName: 'Sparkles',
    preparationTips: [
      'Nếu khám da mặt, nên để mặt mộc (không trang điểm) để bác sĩ quan sát trực tiếp tổn thương da.',
      'Chụp lại ảnh các sản phẩm dưỡng da hoặc thuốc bôi đã dùng trong 1 tháng gần nhất.',
    ],
  },
  TIEU_HOA: {
    floor: 'Tầng 3',
    rooms: ['P301', 'P302'],
    feeRange: '250.000 – 350.000đ',
    color: 'from-emerald-500 to-green-600',
    bgSoft: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconName: 'Activity',
    preparationTips: [
      'Nếu dự kiến nội soi dạ dày, test hơi thở HP hoặc siêu âm gan mật, cần nhịn ăn 6–8 giờ trước khi khám.',
      'Ghi chú lại thời điểm cơn đau thường xuất hiện và thuốc dạ dày/kháng sinh đã dùng gần đây.',
    ],
  },
  CO_XUONG_KHOP: {
    floor: 'Tầng 3',
    rooms: ['P303', 'P304'],
    feeRange: '240.000 – 320.000đ',
    color: 'from-indigo-500 to-blue-700',
    bgSoft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconName: 'Bone',
    preparationTips: [
      'Mặc trang phục rộng rãi, dễ xắn ống quần/tay áo để bác sĩ thuận tiện đánh giá vận động khớp.',
      'Mang theo phim X-quang, MRI cột sống/khớp hoặc kết quả đo axit uric gần nhất (nếu có).',
    ],
  },
  THAN_KINH: {
    floor: 'Tầng 4',
    rooms: ['P401', 'P402'],
    feeRange: '280.000 – 380.000đ',
    color: 'from-violet-500 to-purple-600',
    bgSoft: 'bg-violet-50 text-violet-700 border-violet-200',
    iconName: 'Brain',
    preparationTips: [
      'Ghi lại tần suất cơn đau đầu/chóng mặt và thời gian mất ngủ trong 1–2 tuần gần đây.',
      'Mang theo phim chụp CT/MRI sọ não (nếu có) và tên các thuốc giảm đau/an thần từng sử dụng.',
    ],
  },
  NHI_KHOA: {
    floor: 'Tầng 4',
    rooms: ['P403', 'P404'],
    feeRange: '220.000 – 280.000đ',
    color: 'from-pink-500 to-rose-500',
    bgSoft: 'bg-pink-50 text-pink-700 border-pink-200',
    iconName: 'Baby',
    preparationTips: [
      'Mang theo sổ tiêm chủng, sổ khám cũ của bé và ghi lại nhiệt độ sốt + liều thuốc hạ sốt gần nhất.',
      'Chuẩn bị thêm nước ấm, sữa hoặc đồ chơi nhỏ giúp bé thoải mái khi chờ khám.',
    ],
  },
};

const AVATAR_COLORS = [
  'from-sky-500 to-blue-600',
  'from-blue-500 to-indigo-600',
  'from-rose-500 to-red-600',
  'from-pink-500 to-rose-600',
  'from-cyan-500 to-teal-600',
  'from-teal-500 to-emerald-600',
  'from-amber-500 to-orange-500',
  'from-orange-500 to-amber-600',
  'from-emerald-500 to-green-600',
  'from-green-500 to-teal-600',
  'from-indigo-500 to-blue-700',
  'from-blue-600 to-sky-600',
  'from-violet-500 to-purple-600',
  'from-purple-500 to-indigo-600',
  'from-pink-500 to-rose-500',
  'from-rose-400 to-pink-600',
];

function formatTimeHHMM(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return val.toISOString().slice(11, 16);
  }
  return String(val).slice(0, 5);
}

function formatDateISO(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  return String(val).slice(0, 10);
}

function getInitials(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/);
  if (parts.length < 2) return parts[0]?.slice(0, 2).toUpperCase() || 'BS';
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function mapDoctorRow(row) {
  const id = Number(row.id);
  const nextDate = row.next_work_date ? formatDateISO(row.next_work_date) : null;
  const nextStart = row.next_start_time ? formatTimeHHMM(row.next_start_time) : null;
  let nextAvailableSlot = 'Liên hệ phòng khám';
  if (nextDate && nextStart) {
    const [, mm, dd] = nextDate.split('-');
    nextAvailableSlot = `${nextStart} (${dd}/${mm})`;
  }
  return {
    id,
    specialtyId: Number(row.specialty_id),
    specialtyCode: row.specialty_code,
    specialtyName: row.specialty_name,
    fullName: row.full_name,
    degree: row.degree,
    experienceYears: Number(row.experience_years),
    consultationFee: Number(row.consultation_fee),
    roomNumber: row.room_number,
    bio: row.bio || '',
    rating: id % 2 === 1 ? 4.9 : 4.8,
    reviewCount: 90 + id * 11,
    featured: id % 2 === 1,
    initials: getInitials(row.full_name),
    avatarBg: AVATAR_COLORS[(id - 1) % AVATAR_COLORS.length],
    nextAvailableSlot,
    openSlotsCount: row.open_slots_count != null ? Number(row.open_slots_count) : undefined,
    totalSlotsCount: row.total_slots_count != null ? Number(row.total_slots_count) : undefined,
  };
}

// G4.2: In-memory TTL Cache (60s) cho danh mục 8 chuyên khoa ít thay đổi
let specialtiesCache = { data: null, expiresAt: 0 };

export function invalidateSpecialtiesCache() {
  specialtiesCache = { data: null, expiresAt: 0 };
}

// GET /api/specialties — Lấy 8 chuyên khoa từ SQL Server (có TTL Cache 60s)
router.get('/specialties', async (_req, res, next) => {
  try {
    if (specialtiesCache.data && Date.now() < specialtiesCache.expiresAt) {
      res.setHeader('X-Cache', 'HIT');
      return res.json({ success: true, data: specialtiesCache.data });
    }
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT
        s.id, s.code, s.name, s.description, s.icon_url,
        COUNT(d.id) AS doctor_count
      FROM dbo.specialties s
      LEFT JOIN dbo.doctors d ON d.specialty_id = s.id AND d.is_active = 1
      WHERE s.is_active = 1
      GROUP BY s.id, s.code, s.name, s.description, s.icon_url
      ORDER BY s.id ASC
    `);

    const specialties = result.recordset.map((row) => ({
      id: Number(row.id),
      code: row.code,
      name: row.name,
      description: row.description,
      doctorCount: Number(row.doctor_count),
      ...(SPECIALTY_UI_META[row.code] || SPECIALTY_UI_META.NOI_TONG_QUAT),
    }));

    specialtiesCache = { data: specialties, expiresAt: Date.now() + 60_000 };
    res.setHeader('X-Cache', 'MISS');
    return res.json({ success: true, data: specialties });
  } catch (err) {
    return next(err);
  }
});

// GET /api/doctors — Danh sách 16 bác sĩ kèm slot trống gần nhất từ SQL Server
router.get('/doctors', async (req, res, next) => {
  try {
    const { specialty, q } = req.query;
    const pool = await getPool();
    const request = pool.request();

    let where = 'WHERE d.is_active = 1 AND u.is_active = 1';
    if (specialty && specialty !== 'ALL') {
      request.input('specialtyCode', sql.VarChar(50), String(specialty));
      where += ' AND s.code = @specialtyCode';
    }
    if (q && String(q).trim()) {
      request.input('search', sql.NVarChar(150), `%${String(q).trim()}%`);
      where += ' AND (u.full_name LIKE @search OR s.name LIKE @search OR d.degree LIKE @search OR d.bio LIKE @search)';
    }

    const result = await request.query(`
      SELECT
        d.id, d.specialty_id, s.code AS specialty_code, s.name AS specialty_name,
        u.full_name, d.degree, d.experience_years, d.consultation_fee, d.room_number, d.bio,
        next_slot.work_date AS next_work_date,
        next_slot.start_time AS next_start_time,
        ISNULL(slot_stats.open_slots_count, 0) AS open_slots_count,
        ISNULL(slot_stats.total_slots_count, 0) AS total_slots_count
      FROM dbo.doctors d
      INNER JOIN dbo.users u ON u.id = d.user_id
      INNER JOIN dbo.specialties s ON s.id = d.specialty_id
      OUTER APPLY (
        SELECT TOP (1) ts.work_date, ts.start_time
        FROM dbo.time_slots ts
        WHERE ts.doctor_id = d.id
          AND ts.is_booked = 0
          AND ts.is_locked = 0
          AND (
            ts.work_date > CAST(GETDATE() AS DATE)
            OR (ts.work_date = CAST(GETDATE() AS DATE) AND ts.start_time >= DATEADD(MINUTE, 30, CAST(GETDATE() AS TIME(0))))
          )
        ORDER BY ts.work_date ASC, ts.start_time ASC
      ) next_slot
      OUTER APPLY (
        SELECT
          SUM(CASE WHEN ts2.is_booked = 0 AND ts2.is_locked = 0 THEN 1 ELSE 0 END) AS open_slots_count,
          COUNT(*) AS total_slots_count
        FROM dbo.time_slots ts2
        WHERE ts2.doctor_id = d.id
          AND ts2.work_date >= CAST(GETDATE() AS DATE)
      ) slot_stats
      ${where}
      ORDER BY d.id ASC
    `);

    return res.json({ success: true, data: result.recordset.map(mapDoctorRow) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/doctors/:id/slots — Lấy khung giờ 30 phút thực tế từ SQL Server
router.get('/doctors/:id/slots', async (req, res, next) => {
  try {
    const doctorId = Number(req.params.id);
    if (!doctorId) {
      return res.status(400).json({ success: false, message: 'Mã bác sĩ không hợp lệ.' });
    }
    const { date } = req.query;
    const pool = await getPool();
    const request = pool.request().input('doctorId', sql.BigInt, doctorId);

    let dateCondition = 'AND ts.work_date >= CAST(GETDATE() AS DATE)';
    if (date) {
      request.input('workDate', sql.Date, String(date));
      dateCondition = 'AND ts.work_date = @workDate';
    }

    const result = await request.query(`
      SELECT
        ts.id, ts.doctor_id, ts.work_date, ts.start_time, ts.end_time,
        ts.is_booked, ts.is_locked, ws.shift_type
      FROM dbo.time_slots ts
      INNER JOIN dbo.work_schedules ws ON ws.id = ts.schedule_id
      WHERE ts.doctor_id = @doctorId ${dateCondition}
      ORDER BY ts.work_date ASC, ts.start_time ASC
    `);

    const nowMs = Date.now();
    const slots = result.recordset.map((r) => {
      const workDate = formatDateISO(r.work_date);
      const startTime = formatTimeHHMM(r.start_time);
      const slotDt = new Date(`${workDate}T${startTime}:00`);
      const isPast = slotDt.getTime() - nowMs < 30 * 60 * 1000;
      return {
        id: Number(r.id),
        doctorId: Number(r.doctor_id),
        workDate,
        startTime,
        endTime: formatTimeHHMM(r.end_time),
        shift: r.shift_type,
        isBooked: Boolean(r.is_booked),
        isLocked: Boolean(r.is_locked),
        isPast,
      };
    });

    return res.json({ success: true, data: slots });
  } catch (err) {
    return next(err);
  }
});

export default router;

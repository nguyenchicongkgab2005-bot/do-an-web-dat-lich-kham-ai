import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getPool, sql } from '../config/db.js';
import { optionalAuth } from '../middleware/auth.js';
import { mapDoctorRow } from './public.routes.js';

const router = Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MEDICAL_DISCLAIMER =
  'Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn.';

// Nạp specialties_guide.json để phục vụ Backend Fallback Cấp 2 (G1.3 Mục 5.3)
let SPECIALTIES_GUIDE = {};
try {
  const guidePath = path.resolve(__dirname, '../../../ai-service/data/rag/specialties_guide.json');
  const raw = JSON.parse(fs.readFileSync(guidePath, 'utf8'));
  for (const s of raw.specialties || []) {
    SPECIALTIES_GUIDE[s.specialty_code] = s;
  }
} catch {
  SPECIALTIES_GUIDE = {};
}

const EMERGENCY_KEYWORDS = [
  'đau thắt ngực dữ dội',
  'đau ngực dữ dội',
  'khó thở dữ dội',
  'khó thở cấp',
  'đột quỵ',
  'liệt nửa người',
  'yếu liệt',
  'méo miệng',
  'nói ngọng đột ngột',
  'co giật',
  'ngất xỉu',
  'nôn ra máu',
  'ho ra máu nhiều',
  'chảy máu không cầm',
  'tím tái',
  'tự tử',
  'tự hại',
];

const FALLBACK_RULES = [
  { code: 'NHI_KHOA', keywords: ['bé ', 'trẻ ', 'con em', 'con trai', 'con gái', 'cháu ', 'sơ sinh', 'tháng tuổi', 'biếng ăn', 'tay chân miệng', 'chàm sữa', 'tiêm chủng', 'nhi khoa'] },
  { code: 'TAI_MUI_HONG', keywords: ['đau họng', 'rát họng', 'cổ họng', 'nghẹt mũi', 'sổ mũi', 'viêm xoang', 'xoang', 'amidan', 'ù tai', 'đau tai', 'viêm tai', 'khàn tiếng', 'mất giọng', 'hắt hơi', 'chảy máu cam', 'hóc xương'] },
  { code: 'TIEU_HOA', keywords: ['dạ dày', 'bao tử', 'thượng vị', 'ợ chua', 'ợ hơi', 'trào ngược', 'đầy hơi', 'chướng bụng', 'khó tiêu', 'đau bụng', 'tiêu chảy', 'táo bón', 'đại tràng', 'đi ngoài', 'hp', 'trĩ', 'buồn nôn', 'gan mật'] },
  { code: 'TIM_MACH', keywords: ['huyết áp', 'tim đập', 'đánh trống ngực', 'hồi hộp', 'tức ngực', 'nhói ngực', 'mạch vành', 'suy tim', 'van tim', 'điện tâm đồ', 'nhịp tim', 'giãn tĩnh mạch', 'stent'] },
  { code: 'DA_LIEU', keywords: ['mụn', 'mẩn đỏ', 'mề đay', 'ngứa', 'dị ứng mỹ phẩm', 'viêm da', 'nấm da', 'nấm móng', 'vảy nến', 'bong tróc', 'gàu', 'rụng tóc', 'zona', 'nám', 'tổ đỉa', 'lang ben', 'da mặt'] },
  { code: 'CO_XUONG_KHOP', keywords: ['khớp', 'đau lưng', 'thắt lưng', 'vai gáy', 'cột sống', 'thoát vị', 'đĩa đệm', 'khớp gối', 'đầu gối', 'bong gân', 'gout', 'loãng xương', 'viêm gân', 'cứng khớp', 'cổ tay', 'gót chân'] },
  { code: 'THAN_KINH', keywords: ['đau đầu', 'đau nửa đầu', 'migraine', 'chóng mặt', 'tiền đình', 'hoa mắt', 'mất ngủ', 'khó ngủ', 'tê bì', 'tê tay', 'tê chân', 'thần kinh tọa', 'ống cổ tay', 'hay quên', 'run tay'] },
  { code: 'NOI_TONG_QUAT', keywords: ['tổng quát', 'xét nghiệm máu', 'mệt mỏi', 'sụt cân', 'sốt nhẹ', 'cảm cúm', 'đường huyết', 'tiểu đường', 'mỡ máu', 'tuyến giáp', 'thiếu máu', 'tiểu đêm', 'khát nước', 'men gan'] },
];

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Bạn đã gửi quá 15 yêu cầu tư vấn AI/phút (NFR-AI-04). Vui lòng đợi ít phút hoặc chọn bác sĩ trực tiếp.',
  },
});

async function queryDoctorsBySpecialty(pool, specialtyCode) {
  const result = await pool
    .request()
    .input('code', sql.VarChar(50), specialtyCode)
    .query(`
      SELECT TOP (3)
        d.id, d.specialty_id, s.code AS specialty_code, s.name AS specialty_name,
        u.full_name, d.degree, d.experience_years, d.consultation_fee, d.room_number, d.bio,
        next_slot.work_date AS next_work_date,
        next_slot.start_time AS next_start_time
      FROM dbo.doctors d
      INNER JOIN dbo.users u ON u.id = d.user_id
      INNER JOIN dbo.specialties s ON s.id = d.specialty_id
      OUTER APPLY (
        SELECT TOP (1) ts.work_date, ts.start_time
        FROM dbo.time_slots ts
        WHERE ts.doctor_id = d.id
          AND ts.is_booked = 0
          AND ts.is_locked = 0
          AND ts.work_date >= CAST(GETDATE() AS DATE)
        ORDER BY ts.work_date ASC, ts.start_time ASC
      ) next_slot
      WHERE s.code = @code AND d.is_active = 1 AND u.is_active = 1
      ORDER BY d.experience_years DESC
    `);
  return result.recordset.map(mapDoctorRow);
}

function runBackendFallback(symptomText) {
  const text = symptomText.toLowerCase();
  const matchedEmergency = EMERGENCY_KEYWORDS.find((kw) => text.includes(kw));
  if (matchedEmergency) {
    return {
      isEmergency: true,
      specialtyCode: null,
      confidence: 1.0,
      fallbackLevel: 0,
      ragSources: ['clinic_info.md', 'faq_booking.json'],
      adviceText: `Phát hiện dấu hiệu nguy hiểm cấp tính ("${matchedEmergency}"). Đây là tình huống cần cấp cứu y tế khẩn cấp, KHÔNG phù hợp để chờ đặt lịch khám ngoại trú thông thường.`,
      emergencyActions: [
        'Gọi ngay tổng đài cấp cứu 115 hoặc nhờ người thân đưa đến khoa Cấp cứu bệnh viện gần nhất.',
        'Giữ người bệnh nằm/ngồi yên tại nơi thoáng khí, không tự lái xe.',
        'Hotline hỗ trợ khẩn phòng khám: 1900 6868.',
      ],
      preparationTips: [],
    };
  }

  const scored = FALLBACK_RULES.map((rule) => {
    let score = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw)) score += kw.length >= 8 ? 2.5 : 1.5;
    }
    return { code: rule.code, score };
  }).sort((a, b) => b.score - a.score);

  const top = scored[0];
  const chosenCode = top && top.score > 0 ? top.code : 'NOI_TONG_QUAT';
  const confidence = top && top.score > 0 ? Math.min(0.95, 0.74 + top.score * 0.05) : 0.44;
  const guide = SPECIALTIES_GUIDE[chosenCode];

  const specName = guide?.specialty_name || 'Nội tổng quát';
  const floor = guide?.floor || 'Tầng 1';
  const rooms = guide?.rooms?.join(', ') || 'P101, P102';
  const feeRange = guide?.fee_range_vnd || '200.000 - 250.000 VNĐ';

  return {
    isEmergency: false,
    specialtyCode: chosenCode,
    specialtyName: specName,
    confidence: Number(confidence.toFixed(2)),
    fallbackLevel: 2,
    ragSources: ['specialties_guide.json', 'clinic_info.md'],
    adviceText:
      `Dựa trên mô tả triệu chứng của bạn, chuyên khoa phù hợp nhất để thăm khám trực tiếp là **${specName}** ` +
      `(${floor}, phòng ${rooms}, chi phí dự kiến ${feeRange}). ` +
      `${guide?.scope || ''} Phòng khám làm việc Thứ 2 – Chủ Nhật (Sáng 08:00 – 11:30, Chiều 13:30 – 17:00).`,
    preparationTips: guide?.preparation_tips || [
      'Mang theo CCCD và đến sớm trước giờ hẹn 15 phút để làm thủ tục tiếp đón.',
    ],
  };
}

// POST /api/ai/consult — Cổng tư vấn AI tích hợp SQL Server + Fallback Cấp 2
router.post('/consult', aiLimiter, optionalAuth, async (req, res, next) => {
  const startedAt = Date.now();
  try {
    const { symptomText, sessionToken } = req.body || {};
    const trimmed = String(symptomText || '').trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập mô tả triệu chứng từ 5 đến 500 ký tự.',
      });
    }

    let aiPayload = null;
    const aiServiceUrl = process.env.AI_SERVICE_URL;

    // Ưu tiên gọi FastAPI AI Service nếu đã cấu hình & đang chạy (G3.2)
    if (aiServiceUrl) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      try {
        const resp = await fetch(`${aiServiceUrl.replace(/\/$/, '')}/internal/ai/consult`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Internal-API-Key': process.env.INTERNAL_API_KEY || '',
          },
          body: JSON.stringify({ symptom_text: trimmed }),
          signal: controller.signal,
        });
        if (resp.ok) {
          aiPayload = await resp.json();
        }
      } catch {
        aiPayload = null;
      } finally {
        clearTimeout(timer);
      }
    }

    // Nếu AI Service chưa bật hoặc timeout -> chạy Backend Fallback Cấp 2 (G1.3 Mục 5.3)
    const result = aiPayload || runBackendFallback(trimmed);
    const pool = await getPool();

    let recommendedDoctors = [];
    let predictedSpecialty = null;
    if (!result.isEmergency && result.specialtyCode) {
      recommendedDoctors = await queryDoctorsBySpecialty(pool, result.specialtyCode);
      const specRes = await pool
        .request()
        .input('code', sql.VarChar(50), result.specialtyCode)
        .query('SELECT id, code, name FROM dbo.specialties WHERE code = @code');
      if (specRes.recordset[0]) {
        predictedSpecialty = {
          id: Number(specRes.recordset[0].id),
          code: specRes.recordset[0].code,
          name: specRes.recordset[0].name,
        };
      }
    }

    // Lưu lịch sử phiên tư vấn vào SQL Server (chat_sessions & chat_logs)
    const tokenToUse = sessionToken || `sess-${crypto.randomUUID().slice(0, 16)}`;
    let sessionId = null;
    const existingSess = await pool
      .request()
      .input('token', sql.VarChar(64), tokenToUse)
      .query('SELECT id FROM dbo.chat_sessions WHERE session_token = @token');

    if (existingSess.recordset[0]) {
      sessionId = Number(existingSess.recordset[0].id);
      await pool
        .request()
        .input('id', sql.BigInt, sessionId)
        .query('UPDATE dbo.chat_sessions SET updated_at = SYSDATETIME() WHERE id = @id');
    } else {
      const createdSess = await pool
        .request()
        .input('token', sql.VarChar(64), tokenToUse)
        .input('userId', sql.BigInt, req.user?.userId || null)
        .input('title', sql.NVarChar(200), trimmed.slice(0, 180))
        .query(`
          INSERT INTO dbo.chat_sessions (session_token, user_id, title)
          OUTPUT INSERTED.id
          VALUES (@token, @userId, @title)
        `);
      sessionId = Number(createdSess.recordset[0].id);
    }

    const elapsedMs = Date.now() - startedAt;
    await pool
      .request()
      .input('sessionId', sql.BigInt, sessionId)
      .input('userId', sql.BigInt, req.user?.userId || null)
      .input('symptomInput', sql.NVarChar(sql.MAX), trimmed)
      .input('specId', sql.Int, predictedSpecialty?.id || null)
      .input('specCode', sql.VarChar(50), predictedSpecialty?.code || (result.isEmergency ? 'EMERGENCY_115' : null))
      .input('confidence', sql.Decimal(5, 4), result.confidence ?? null)
      .input('isEmergency', sql.Bit, result.isEmergency ? 1 : 0)
      .input('fallbackLevel', sql.TinyInt, result.fallbackLevel ?? 0)
      .input('ragJson', sql.NVarChar(sql.MAX), JSON.stringify(result.ragSources || []))
      .input('docIds', sql.NVarChar(sql.MAX), JSON.stringify(recommendedDoctors.map((d) => d.id)))
      .input('aiResp', sql.NVarChar(sql.MAX), result.adviceText)
      .input('disclaimer', sql.NVarChar(500), MEDICAL_DISCLAIMER)
      .input('elapsedMs', sql.Int, elapsedMs)
      .query(`
        INSERT INTO dbo.chat_logs (
          session_id, user_id, symptom_input,
          predicted_specialty_id, predicted_specialty_code, confidence_score,
          is_emergency, fallback_level, rag_sources_json, recommended_doctor_ids,
          ai_response, disclaimer_text, response_time_ms
        ) VALUES (
          @sessionId, @userId, @symptomInput,
          @specId, @specCode, @confidence,
          @isEmergency, @fallbackLevel, @ragJson, @docIds,
          @aiResp, @disclaimer, @elapsedMs
        )
      `);

    return res.json({
      success: true,
      sessionToken: tokenToUse,
      data: {
        isEmergency: Boolean(result.isEmergency),
        predictedSpecialty,
        confidence: result.confidence,
        fallbackLevel: result.fallbackLevel ?? 0,
        generationMode: result.generationMode || 'BACKEND_FALLBACK',
        cacheHit: Boolean(result.cacheHit),
        ragSources: result.ragSources || [],
        adviceText: result.adviceText,
        emergencyActions: result.emergencyActions || [],
        preparationTips: result.preparationTips || [],
        recommendedDoctors,
        disclaimer: MEDICAL_DISCLAIMER,
        timingsMs: result.timingsMs || null,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;

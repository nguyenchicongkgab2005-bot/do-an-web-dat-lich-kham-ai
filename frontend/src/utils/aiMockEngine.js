import { CLINIC_INFO, DOCTORS, MEDICAL_DISCLAIMER, SPECIALTIES } from '../data/mockData';

// Bộ giả lập phân loại chuyên khoa + RAG (đồng bộ 8 chuyên khoa & bộ tài liệu RAG)
// Ở mốc G3.1 sẽ thay hàm này bằng lệnh gọi POST /api/ai/consult tới Backend + FastAPI.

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

const SPECIALTY_RULES = [
  {
    code: 'NHI_KHOA',
    keywords: [
      'bé ',
      'trẻ ',
      'con em',
      'con trai',
      'con gái',
      'cháu ',
      'sơ sinh',
      'tháng tuổi',
      'tuổi bị',
      'biếng ăn',
      'chậm tăng cân',
      'tay chân miệng',
      'chàm sữa',
      'rôm sảy',
      'hăm tã',
      'tiêm chủng',
      'mọc răng',
      'quấy khóc',
      'nhi khoa',
    ],
  },
  {
    code: 'TAI_MUI_HONG',
    keywords: [
      'đau họng',
      'rát họng',
      'cổ họng',
      'nghẹt mũi',
      'sổ mũi',
      'chảy nước mũi',
      'viêm xoang',
      'xoang',
      'amidan',
      'ù tai',
      'đau tai',
      'viêm tai',
      'khàn tiếng',
      'mất giọng',
      'hắt hơi',
      'chảy máu cam',
      'hóc xương',
      'vướng họng',
      'tai mũi họng',
    ],
  },
  {
    code: 'TIEU_HOA',
    keywords: [
      'dạ dày',
      'bao tử',
      'thượng vị',
      'ợ chua',
      'ợ hơi',
      'trào ngược',
      'đầy hơi',
      'chướng bụng',
      'khó tiêu',
      'đau bụng',
      'tiêu chảy',
      'táo bón',
      'đại tràng',
      'đi ngoài',
      'vi khuẩn hp',
      'trĩ',
      'hậu môn',
      'buồn nôn',
      'gan mật',
      'sỏi mật',
      'tiêu hóa',
    ],
  },
  {
    code: 'TIM_MACH',
    keywords: [
      'huyết áp',
      'tim đập',
      'đánh trống ngực',
      'hồi hộp',
      'tức ngực',
      'nhói ngực',
      'mạch vành',
      'suy tim',
      'van tim',
      'điện tâm đồ',
      'siêu âm tim',
      'nhịp tim',
      'giãn tĩnh mạch',
      'stent',
      'hụt hơi',
      'tim mạch',
    ],
  },
  {
    code: 'DA_LIEU',
    keywords: [
      'mụn',
      'mẩn đỏ',
      'mề đay',
      'ngứa da',
      'ngứa',
      'dị ứng mỹ phẩm',
      'viêm da',
      'nấm da',
      'nấm móng',
      'vảy nến',
      'bong tróc',
      'gàu',
      'rụng tóc',
      'zona',
      'nám',
      'tổ đỉa',
      'lang ben',
      'sẹo',
      'da mặt',
      'da liễu',
    ],
  },
  {
    code: 'CO_XUONG_KHOP',
    keywords: [
      'khớp',
      'đau lưng',
      'thắt lưng',
      'vai gáy',
      'cột sống',
      'thoát vị',
      'đĩa đệm',
      'khớp gối',
      'đầu gối',
      'bong gân',
      'gout',
      'loãng xương',
      'viêm gân',
      'cứng khớp',
      'cổ tay',
      'gót chân',
      'căng cơ',
      'xương khớp',
    ],
  },
  {
    code: 'THAN_KINH',
    keywords: [
      'đau đầu',
      'đau nửa đầu',
      'migraine',
      'chóng mặt',
      'tiền đình',
      'hoa mắt',
      'mất ngủ',
      'khó ngủ',
      'tê bì',
      'tê tay',
      'tê chân',
      'thần kinh tọa',
      'ống cổ tay',
      'hay quên',
      'trí nhớ',
      'run tay',
      'giật mí mắt',
      'thần kinh',
    ],
  },
  {
    code: 'NOI_TONG_QUAT',
    keywords: [
      'tổng quát',
      'xét nghiệm máu',
      'mệt mỏi',
      'sụt cân',
      'sốt nhẹ',
      'cảm cúm',
      'cảm lạnh',
      'đường huyết',
      'tiểu đường',
      'mỡ máu',
      'tuyến giáp',
      'thiếu máu',
      'tiểu đêm',
      'khát nước',
      'suy nhược',
      'men gan',
      'nội tổng quát',
    ],
  },
];

export const QUICK_SYMPTOM_PROMPTS = [
  'Em bị đau rát cổ họng 3 ngày nay kèm nghẹt mũi và hơi khàn tiếng',
  'Tôi hay bị ợ chua buổi tối và đau âm ỉ vùng thượng vị sau khi ăn',
  'Da mặt nổi nhiều mụn viêm đỏ kèm ngứa rát sau khi đổi sữa rửa mặt',
  'Em bị đau nửa đầu, chóng mặt khi đổi tư thế và mất ngủ kéo dài',
  'Bé nhà em 4 tuổi bị sốt 38.5 độ từ tối qua kèm ho có đờm',
  'Đau thắt ngực dữ dội kèm khó thở cấp và vã mồ hôi lạnh',
];

function getNextAvailableSlotForDoctor(doctorId, allSlots) {
  const found = allSlots.find((s) => s.doctorId === doctorId && !s.isBooked && !s.isLocked);
  if (!found) return 'Liên hệ phòng khám';
  const [, mm, dd] = found.workDate.split('-');
  return `${found.startTime} ngày ${dd}/${mm}`;
}

export function simulateAIConsultation(rawInput, allSlots) {
  const text = rawInput.trim().toLowerCase();

  // 1. Sàng lọc dấu hiệu cấp cứu (Red-Flag 115)
  const matchedEmergency = EMERGENCY_KEYWORDS.find((kw) => text.includes(kw));
  if (matchedEmergency) {
    return {
      isEmergency: true,
      predictedSpecialty: null,
      confidence: 1.0,
      ragSources: ['clinic_info.md', 'faq_booking.json'],
      adviceText:
        `Phát hiện dấu hiệu nguy hiểm cấp tính ("${matchedEmergency}"). Đây là tình huống cần được cấp cứu y tế khẩn cấp, KHÔNG phù hợp để chờ đặt lịch khám ngoại trú thông thường.`,
      emergencyActions: [
        'Gọi ngay tổng đài cấp cứu 115 hoặc nhờ người thân đưa đến khoa Cấp cứu bệnh viện gần nhất.',
        'Giữ bệnh nhân nằm/ngồi yên tại nơi thoáng khí, không tự lái xe đến bệnh viện.',
        `Hotline hỗ trợ khẩn phòng khám: ${CLINIC_INFO.hotline}.`,
      ],
      recommendedDoctors: [],
      disclaimer: MEDICAL_DISCLAIMER,
    };
  }

  // 2. Xử lý câu hỏi thông tin phòng khám thuần túy (RAG FAQ)
  if (
    (text.includes('giờ làm việc') || text.includes('mấy giờ') || text.includes('chủ nhật')) &&
    !SPECIALTY_RULES.some((r) => r.keywords.some((kw) => text.includes(kw)))
  ) {
    return {
      isEmergency: false,
      predictedSpecialty: null,
      confidence: null,
      ragSources: ['clinic_info.md', 'faq_booking.json'],
      adviceText: `Phòng khám Đa khoa MedAI Clinic làm việc tất cả các ngày từ Thứ 2 đến Chủ Nhật (${CLINIC_INFO.morningShift} và ${CLINIC_INFO.afternoonShift}), mỗi khung giờ khám kéo dài 30 phút. Địa chỉ tại ${CLINIC_INFO.address}. Bạn có thể mô tả thêm triệu chứng cụ thể để mình gợi ý đúng chuyên khoa và bác sĩ nhé!`,
      preparationTips: ['Vui lòng đến trước giờ hẹn 15 phút và mang theo CCCD + mã lịch hẹn.'],
      recommendedDoctors: [],
      disclaimer: MEDICAL_DISCLAIMER,
    };
  }

  // 3. Phân loại triệu chứng vào 1 trong 8 chuyên khoa
  const scores = SPECIALTY_RULES.map((rule) => {
    let score = 0;
    const matchedKeywords = [];
    for (const kw of rule.keywords) {
      if (text.includes(kw)) {
        // Từ khóa dài và đặc trưng hơn được cộng điểm cao hơn
        score += kw.length >= 8 ? 2.5 : 1.5;
        matchedKeywords.push(kw.trim());
      }
    }
    return { code: rule.code, score, matchedKeywords };
  }).sort((a, b) => b.score - a.score);

  const top = scores[0];
  let chosenCode = 'NOI_TONG_QUAT';
  let confidence = 0.62;
  let lowConfidenceNote = '';

  if (top && top.score > 0) {
    chosenCode = top.code;
    confidence = Math.min(0.96, 0.74 + top.score * 0.05);
  } else {
    chosenCode = 'NOI_TONG_QUAT';
    confidence = 0.42;
    lowConfidenceNote =
      'Vì mô tả triệu chứng còn khá tổng quát, bạn nên bắt đầu với chuyên khoa Nội tổng quát để bác sĩ thăm khám sàng lọc ban đầu hoặc mô tả rõ hơn vị trí đau và thời gian kéo dài. ';
  }

  const specialty = SPECIALTIES.find((s) => s.code === chosenCode) || SPECIALTIES[0];
  const matchedDoctors = DOCTORS.filter((d) => d.specialtyCode === specialty.code).map((doc) => ({
    ...doc,
    nextAvailableSlot: getNextAvailableSlotForDoctor(doc.id, allSlots),
  }));

  // Nếu độ tin cậy thấp (<0.7), gợi ý thêm 1 bác sĩ Nội tổng quát làm phương án thứ 3
  const recommendedDoctors = [...matchedDoctors];
  if (confidence < 0.75 && specialty.code !== 'NOI_TONG_QUAT') {
    const generalDoc = DOCTORS.find((d) => d.id === 1);
    if (generalDoc) {
      recommendedDoctors.push({
        ...generalDoc,
        nextAvailableSlot: getNextAvailableSlotForDoctor(generalDoc.id, allSlots),
      });
    }
  }

  const adviceText =
    `${lowConfidenceNote}Dựa trên triệu chứng bạn vừa mô tả, chuyên khoa phù hợp nhất để thăm khám trực tiếp là **${specialty.name}** (${specialty.floor}, phòng ${specialty.rooms.join(', ')}). ` +
    `${specialty.description} ` +
    `Phòng khám làm việc ${CLINIC_INFO.workingDays} (Sáng ${CLINIC_INFO.morningShift}, Chiều ${CLINIC_INFO.afternoonShift}), chi phí khám chuyên khoa này từ ${specialty.feeRange}.`;

  return {
    isEmergency: false,
    predictedSpecialty: specialty,
    confidence: Number(confidence.toFixed(2)),
    ragSources: ['specialties_guide.json', 'clinic_info.md', 'faq_booking.json'],
    adviceText,
    preparationTips: specialty.preparationTips,
    recommendedDoctors,
    disclaimer: MEDICAL_DISCLAIMER,
  };
}

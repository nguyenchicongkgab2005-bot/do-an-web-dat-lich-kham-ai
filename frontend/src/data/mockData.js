// Dữ liệu giả (Mock Data) đồng bộ 100% với database/seed.sql và docs/G1.2_SRS.md
// Gồm đúng 8 chuyên khoa, 16 bác sĩ (2 BS/chuyên khoa), lịch 7 ngày tới (slot 30 phút) và lịch hẹn mẫu.

export const CLINIC_INFO = {
  name: 'Phòng khám Đa khoa MedAI Clinic',
  shortName: 'MedAI Clinic',
  address: '268 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh',
  hotline: '1900 6868',
  email: 'hotro@phongkhamai.vn',
  morningShift: '08:00 – 11:30',
  afternoonShift: '13:30 – 17:00',
  workingDays: 'Thứ 2 – Chủ Nhật (Cả tuần)',
};

export const MEDICAL_DISCLAIMER =
  'Thông tin từ trợ lý AI chỉ mang tính chất tham khảo và định hướng chuyên khoa, không thay thế chẩn đoán hay chỉ định điều trị của bác sĩ chuyên môn.';

export const SPECIALTIES = [
  {
    id: 1,
    code: 'NOI_TONG_QUAT',
    name: 'Nội tổng quát',
    floor: 'Tầng 1',
    rooms: ['P101', 'P102'],
    feeRange: '200.000 – 250.000đ',
    color: 'from-sky-500 to-blue-600',
    bgSoft: 'bg-sky-50 text-sky-700 border-sky-200',
    iconName: 'Stethoscope',
    description:
      'Khám sức khỏe định kỳ, sàng lọc bệnh lý nội khoa tổng quát, xử lý sốt kéo dài, mệt mỏi, rối loạn chuyển hóa.',
    preparationTips: [
      'Nếu dự định xét nghiệm đường huyết đói hoặc mỡ máu, nên nhịn ăn tối thiểu 8 giờ (chỉ uống nước lọc).',
      'Mang theo kết quả xét nghiệm máu, siêu âm gần nhất và danh sách thuốc đang dùng.',
    ],
  },
  {
    id: 2,
    code: 'TIM_MACH',
    name: 'Tim mạch',
    floor: 'Tầng 1',
    rooms: ['P103', 'P104'],
    feeRange: '300.000 – 450.000đ',
    color: 'from-rose-500 to-red-600',
    bgSoft: 'bg-rose-50 text-rose-700 border-rose-200',
    iconName: 'HeartPulse',
    description:
      'Chẩn đoán và theo dõi tăng huyết áp, rối loạn nhịp tim, đau thắt ngực, bệnh mạch vành và suy tim mạn tính.',
    preparationTips: [
      'Nghỉ ngơi thư giãn 10–15 phút trước khi đo huyết áp; tránh cà phê, trà đặc trước giờ khám 2 giờ.',
      'Mang theo sổ theo dõi huyết áp tại nhà, đơn thuốc tim mạch hiện tại và phim ECG cũ.',
    ],
  },
  {
    id: 3,
    code: 'TAI_MUI_HONG',
    name: 'Tai - Mũi - Họng',
    floor: 'Tầng 2',
    rooms: ['P201', 'P202'],
    feeRange: '220.000 – 280.000đ',
    color: 'from-cyan-500 to-teal-600',
    bgSoft: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    iconName: 'Ear',
    description:
      'Khám nội soi và điều trị viêm họng, viêm amidan, viêm xoang, viêm mũi dị ứng, ù tai, viêm tai giữa và thanh quản.',
    preparationTips: [
      'Không tự ý dùng bông tăm ngoáy sâu vào tai hoặc tự nhỏ thuốc tai khi chưa có chỉ định.',
      'Nếu dự kiến nội soi họng/thanh quản, tránh ăn quá no ngay trước giờ khám.',
    ],
  },
  {
    id: 4,
    code: 'DA_LIEU',
    name: 'Da liễu',
    floor: 'Tầng 2',
    rooms: ['P203', 'P204'],
    feeRange: '250.000 – 300.000đ',
    color: 'from-amber-500 to-orange-500',
    bgSoft: 'bg-amber-50 text-amber-700 border-amber-200',
    iconName: 'Sparkles',
    description:
      'Khám và điều trị mụn trứng cá, viêm da cơ địa, dị ứng, mề đay, nấm da, vảy nến và các bệnh lý tóc - móng.',
    preparationTips: [
      'Nếu khám da mặt, nên để mặt mộc (không trang điểm) để bác sĩ quan sát trực tiếp tổn thương da.',
      'Chụp lại ảnh các sản phẩm dưỡng da hoặc thuốc bôi đã dùng trong 1 tháng gần nhất.',
    ],
  },
  {
    id: 5,
    code: 'TIEU_HOA',
    name: 'Tiêu hóa',
    floor: 'Tầng 3',
    rooms: ['P301', 'P302'],
    feeRange: '250.000 – 350.000đ',
    color: 'from-emerald-500 to-green-600',
    bgSoft: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconName: 'Activity',
    description:
      'Thăm khám bệnh lý dạ dày - tá tràng, trào ngược dạ dày thực quản (GERD), hội chứng ruột kích thích và gan mật.',
    preparationTips: [
      'Nếu dự kiến nội soi dạ dày, test hơi thở HP hoặc siêu âm gan mật, cần nhịn ăn 6–8 giờ trước khi khám.',
      'Ghi chú lại thời điểm cơn đau thường xuất hiện và thuốc dạ dày/kháng sinh đã dùng gần đây.',
    ],
  },
  {
    id: 6,
    code: 'CO_XUONG_KHOP',
    name: 'Cơ xương khớp',
    floor: 'Tầng 3',
    rooms: ['P303', 'P304'],
    feeRange: '240.000 – 320.000đ',
    color: 'from-indigo-500 to-blue-700',
    bgSoft: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconName: 'Bone',
    description:
      'Chẩn đoán và điều trị thoái hóa khớp, thoát vị đĩa đệm, đau vai gáy, viêm khớp dạng thấp, Gout và loãng xương.',
    preparationTips: [
      'Mặc trang phục rộng rãi, dễ xắn ống quần/tay áo để bác sĩ thuận tiện đánh giá vận động khớp.',
      'Mang theo phim X-quang, MRI cột sống/khớp hoặc kết quả đo axit uric gần nhất (nếu có).',
    ],
  },
  {
    id: 7,
    code: 'THAN_KINH',
    name: 'Thần kinh',
    floor: 'Tầng 4',
    rooms: ['P401', 'P402'],
    feeRange: '280.000 – 380.000đ',
    color: 'from-violet-500 to-purple-600',
    bgSoft: 'bg-violet-50 text-violet-700 border-violet-200',
    iconName: 'Brain',
    description:
      'Khám đau nửa đầu, rối loạn tiền đình, mất ngủ kéo dài, tê bì tay chân, đau dây thần kinh tọa và suy giảm trí nhớ.',
    preparationTips: [
      'Ghi lại tần suất cơn đau đầu/chóng mặt và thời gian mất ngủ trong 1–2 tuần gần đây.',
      'Mang theo phim chụp CT/MRI sọ não (nếu có) và tên các thuốc giảm đau/an thần từng sử dụng.',
    ],
  },
  {
    id: 8,
    code: 'NHI_KHOA',
    name: 'Nhi khoa',
    floor: 'Tầng 4',
    rooms: ['P403', 'P404'],
    feeRange: '220.000 – 280.000đ',
    color: 'from-pink-500 to-rose-500',
    bgSoft: 'bg-pink-50 text-pink-700 border-pink-200',
    iconName: 'Baby',
    description:
      'Chăm sóc sức khỏe toàn diện cho trẻ từ sơ sinh đến 15 tuổi: hô hấp nhi, tiêu hóa nhi, dinh dưỡng và tiêm chủng.',
    preparationTips: [
      'Mang theo sổ tiêm chủng, sổ khám cũ của bé và ghi lại nhiệt độ sốt + liều thuốc hạ sốt gần nhất.',
      'Chuẩn bị thêm nước ấm, sữa hoặc đồ chơi nhỏ giúp bé thoải mái khi chờ khám.',
    ],
  },
];

export const DOCTORS = [
  {
    id: 1,
    specialtyId: 1,
    specialtyCode: 'NOI_TONG_QUAT',
    specialtyName: 'Nội tổng quát',
    fullName: 'Nguyễn Minh Anh',
    degree: 'BS.CKII',
    experienceYears: 16,
    consultationFee: 250000,
    roomNumber: 'P101',
    rating: 4.9,
    reviewCount: 184,
    featured: true,
    initials: 'MA',
    avatarBg: 'from-sky-500 to-blue-600',
    bio: 'Hơn 16 năm kinh nghiệm khám nội tổng quát, quản lý bệnh mạn tính (đái tháo đường, rối loạn mỡ máu) và tầm soát sức khỏe định kỳ.',
  },
  {
    id: 2,
    specialtyId: 1,
    specialtyCode: 'NOI_TONG_QUAT',
    specialtyName: 'Nội tổng quát',
    fullName: 'Trần Quốc Bảo',
    degree: 'ThS.BS',
    experienceYears: 10,
    consultationFee: 200000,
    roomNumber: 'P102',
    rating: 4.8,
    reviewCount: 112,
    featured: false,
    initials: 'QB',
    avatarBg: 'from-blue-500 to-indigo-600',
    bio: 'Tốt nghiệp Thạc sĩ Nội khoa tại Đại học Y Dược, chuyên sâu khám tổng quát, tư vấn dinh dưỡng và theo dõi sức khỏe người trưởng thành.',
  },
  {
    id: 3,
    specialtyId: 2,
    specialtyCode: 'TIM_MACH',
    specialtyName: 'Tim mạch',
    fullName: 'Lê Hoàng Nam',
    degree: 'PGS.TS.BS',
    experienceYears: 22,
    consultationFee: 450000,
    roomNumber: 'P103',
    rating: 5.0,
    reviewCount: 246,
    featured: true,
    initials: 'HN',
    avatarBg: 'from-rose-500 to-red-600',
    bio: 'Chuyên gia đầu ngành Tim mạch với 22 năm kinh nghiệm chẩn đoán và điều trị tăng huyết áp kháng trị, rối loạn nhịp tim và bệnh mạch vành.',
  },
  {
    id: 4,
    specialtyId: 2,
    specialtyCode: 'TIM_MACH',
    specialtyName: 'Tim mạch',
    fullName: 'Phạm Thị Thu Hà',
    degree: 'BS.CKI',
    experienceYears: 12,
    consultationFee: 300000,
    roomNumber: 'P104',
    rating: 4.8,
    reviewCount: 129,
    featured: false,
    initials: 'TH',
    avatarBg: 'from-pink-500 to-rose-600',
    bio: 'Bác sĩ Chuyên khoa I Tim mạch, giàu kinh nghiệm siêu âm tim, đọc điện tâm đồ và quản lý bệnh nhân tim mạch ngoại trú.',
  },
  {
    id: 5,
    specialtyId: 3,
    specialtyCode: 'TAI_MUI_HONG',
    specialtyName: 'Tai - Mũi - Họng',
    fullName: 'Võ Thành Công',
    degree: 'BS.CKII',
    experienceYears: 15,
    consultationFee: 280000,
    roomNumber: 'P201',
    rating: 4.9,
    reviewCount: 198,
    featured: true,
    initials: 'TC',
    avatarBg: 'from-cyan-500 to-teal-600',
    bio: 'Chuyên sâu nội soi Tai - Mũi - Họng, điều trị viêm xoang mạn tính, viêm amidan, ù tai và các rối loạn dây thanh quản.',
  },
  {
    id: 6,
    specialtyId: 3,
    specialtyCode: 'TAI_MUI_HONG',
    specialtyName: 'Tai - Mũi - Họng',
    fullName: 'Đặng Ngọc Linh',
    degree: 'ThS.BS',
    experienceYears: 9,
    consultationFee: 220000,
    roomNumber: 'P202',
    rating: 4.8,
    reviewCount: 95,
    featured: false,
    initials: 'NL',
    avatarBg: 'from-teal-500 to-emerald-600',
    bio: 'Kinh nghiệm điều trị viêm mũi dị ứng, viêm họng cấp - mạn tính và bệnh lý Tai - Mũi - Họng ở cả người lớn và trẻ nhỏ.',
  },
  {
    id: 7,
    specialtyId: 4,
    specialtyCode: 'DA_LIEU',
    specialtyName: 'Da liễu',
    fullName: 'Bùi Thị Mai Phương',
    degree: 'BS.CKII',
    experienceYears: 14,
    consultationFee: 300000,
    roomNumber: 'P203',
    rating: 4.9,
    reviewCount: 173,
    featured: true,
    initials: 'MP',
    avatarBg: 'from-amber-500 to-orange-500',
    bio: 'Chuyên gia Da liễu lâm sàng với 14 năm kinh nghiệm điều trị mụn trứng cá nặng, viêm da cơ địa, mề đay mạn tính và nấm da.',
  },
  {
    id: 8,
    specialtyId: 4,
    specialtyCode: 'DA_LIEU',
    specialtyName: 'Da liễu',
    fullName: 'Hoàng Đức Huy',
    degree: 'ThS.BS',
    experienceYears: 8,
    consultationFee: 250000,
    roomNumber: 'P204',
    rating: 4.7,
    reviewCount: 87,
    featured: false,
    initials: 'DH',
    avatarBg: 'from-orange-500 to-amber-600',
    bio: 'Tận tâm trong điều trị da nhạy cảm, dị ứng mỹ phẩm, viêm da tiếp xúc và chăm sóc phục hồi hàng rào bảo vệ da.',
  },
  {
    id: 9,
    specialtyId: 5,
    specialtyCode: 'TIEU_HOA',
    specialtyName: 'Tiêu hóa',
    fullName: 'Ngô Quang Dũng',
    degree: 'TS.BS',
    experienceYears: 18,
    consultationFee: 350000,
    roomNumber: 'P301',
    rating: 4.9,
    reviewCount: 215,
    featured: true,
    initials: 'QD',
    avatarBg: 'from-emerald-500 to-green-600',
    bio: 'Tiến sĩ chuyên ngành Tiêu hóa - Gan mật, thế mạnh điều trị viêm loét dạ dày HP, trào ngược dạ dày thực quản (GERD) và bệnh lý đại tràng.',
  },
  {
    id: 10,
    specialtyId: 5,
    specialtyCode: 'TIEU_HOA',
    specialtyName: 'Tiêu hóa',
    fullName: 'Đỗ Thị Khánh Vân',
    degree: 'BS.CKI',
    experienceYears: 11,
    consultationFee: 250000,
    roomNumber: 'P302',
    rating: 4.8,
    reviewCount: 119,
    featured: false,
    initials: 'KV',
    avatarBg: 'from-green-500 to-teal-600',
    bio: 'Kinh nghiệm thăm khám rối loạn tiêu hóa kéo dài, hội chứng ruột kích thích và tư vấn chế độ ăn cho bệnh nhân dạ dày.',
  },
  {
    id: 11,
    specialtyId: 6,
    specialtyCode: 'CO_XUONG_KHOP',
    specialtyName: 'Cơ xương khớp',
    fullName: 'Phan Văn Kiên',
    degree: 'BS.CKII',
    experienceYears: 17,
    consultationFee: 320000,
    roomNumber: 'P303',
    rating: 4.9,
    reviewCount: 164,
    featured: true,
    initials: 'VK',
    avatarBg: 'from-indigo-500 to-blue-700',
    bio: '17 năm công tác chuyên khoa Cơ xương khớp, điều trị hiệu quả thoái hóa khớp gối, thoát vị đĩa đệm cột sống và bệnh Gout.',
  },
  {
    id: 12,
    specialtyId: 6,
    specialtyCode: 'CO_XUONG_KHOP',
    specialtyName: 'Cơ xương khớp',
    fullName: 'Lý Thị Thanh Thảo',
    degree: 'ThS.BS',
    experienceYears: 9,
    consultationFee: 240000,
    roomNumber: 'P304',
    rating: 4.8,
    reviewCount: 103,
    featured: false,
    initials: 'TT',
    avatarBg: 'from-blue-600 to-sky-600',
    bio: 'Chuyên khám đau cổ vai gáy dân văn phòng, viêm khớp, loãng xương và phục hồi vận động sau chấn thương thể thao.',
  },
  {
    id: 13,
    specialtyId: 7,
    specialtyCode: 'THAN_KINH',
    specialtyName: 'Thần kinh',
    fullName: 'Vũ Đình Khôi',
    degree: 'TS.BS',
    experienceYears: 19,
    consultationFee: 380000,
    roomNumber: 'P401',
    rating: 4.9,
    reviewCount: 190,
    featured: true,
    initials: 'DK',
    avatarBg: 'from-violet-500 to-purple-600',
    bio: 'Chuyên sâu bệnh lý Thần kinh nội khoa: đau nửa đầu Migraine, rối loạn tiền đình, mất ngủ mạn tính và phòng ngừa đột quỵ.',
  },
  {
    id: 14,
    specialtyId: 7,
    specialtyCode: 'THAN_KINH',
    specialtyName: 'Thần kinh',
    fullName: 'Trương Thị Hồng Nhung',
    degree: 'BS.CKI',
    experienceYears: 11,
    consultationFee: 280000,
    roomNumber: 'P402',
    rating: 4.8,
    reviewCount: 114,
    featured: false,
    initials: 'HN',
    avatarBg: 'from-purple-500 to-indigo-600',
    bio: 'Giàu kinh nghiệm điều trị tê bì chân tay, đau dây thần kinh tọa, rối loạn lo âu kèm mất ngủ và suy giảm trí nhớ.',
  },
  {
    id: 15,
    specialtyId: 8,
    specialtyCode: 'NHI_KHOA',
    specialtyName: 'Nhi khoa',
    fullName: 'Huỳnh Tấn Phát',
    degree: 'BS.CKII',
    experienceYears: 16,
    consultationFee: 280000,
    roomNumber: 'P403',
    rating: 4.9,
    reviewCount: 208,
    featured: true,
    initials: 'TP',
    avatarBg: 'from-pink-500 to-rose-500',
    bio: '16 năm kinh nghiệm Nhi khoa tổng quát, điều trị bệnh hô hấp nhi (viêm phế quản, ho kéo dài), sốt siêu vi và tiêu hóa ở trẻ.',
  },
  {
    id: 16,
    specialtyId: 8,
    specialtyCode: 'NHI_KHOA',
    specialtyName: 'Nhi khoa',
    fullName: 'Nguyễn Thị Bích Ngọc',
    degree: 'ThS.BS',
    experienceYears: 10,
    consultationFee: 220000,
    roomNumber: 'P404',
    rating: 4.9,
    reviewCount: 142,
    featured: false,
    initials: 'BN',
    avatarBg: 'from-rose-400 to-pink-600',
    bio: 'Bác sĩ Nhi khoa nhẹ nhàng, thân thiện với trẻ nhỏ; chuyên khám dinh dưỡng, biếng ăn, phát ban và tư vấn lịch tiêm chủng.',
  },
];

export const DEMO_USERS = [
  {
    id: 18,
    fullName: 'Nguyễn Văn An',
    email: 'nguyenvanan@gmail.com',
    phone: '0912000001',
    role: 'PATIENT',
    roleLabel: 'Bệnh nhân',
    dateOfBirth: '1995-04-12',
    gender: 'Nam',
  },
  {
    id: 19,
    fullName: 'Trần Thị Bình',
    email: 'tranthibinh@gmail.com',
    phone: '0912000002',
    role: 'PATIENT',
    roleLabel: 'Bệnh nhân',
    dateOfBirth: '1998-09-25',
    gender: 'Nữ',
  },
  {
    id: 6,
    doctorId: 5,
    fullName: 'BS.CKII Võ Thành Công',
    email: 'bs.thanhcong@phongkhamai.vn',
    phone: '0902000005',
    role: 'DOCTOR',
    roleLabel: 'Bác sĩ Tai - Mũi - Họng',
  },
  {
    id: 1,
    fullName: 'Nguyễn Quản Trị',
    email: 'admin@phongkhamai.vn',
    phone: '0901000001',
    role: 'ADMIN',
    roleLabel: 'Quản trị viên',
  },
];

const MORNING_SLOTS = [
  { start: '08:00', end: '08:30', shift: 'MORNING' },
  { start: '08:30', end: '09:00', shift: 'MORNING' },
  { start: '09:00', end: '09:30', shift: 'MORNING' },
  { start: '09:30', end: '10:00', shift: 'MORNING' },
  { start: '10:00', end: '10:30', shift: 'MORNING' },
  { start: '10:30', end: '11:00', shift: 'MORNING' },
  { start: '11:00', end: '11:30', shift: 'MORNING' },
];

const AFTERNOON_SLOTS = [
  { start: '13:30', end: '14:00', shift: 'AFTERNOON' },
  { start: '14:00', end: '14:30', shift: 'AFTERNOON' },
  { start: '14:30', end: '15:00', shift: 'AFTERNOON' },
  { start: '15:00', end: '15:30', shift: 'AFTERNOON' },
  { start: '15:30', end: '16:00', shift: 'AFTERNOON' },
  { start: '16:00', end: '16:30', shift: 'AFTERNOON' },
  { start: '16:30', end: '17:00', shift: 'AFTERNOON' },
];

const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function getNext7Days() {
  const days = [];
  const base = new Date();
  for (let offset = 1; offset <= 7; offset += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    days.push({
      offset,
      iso,
      dayNum: dd,
      monthNum: mm,
      weekday: WEEKDAY_VI[d.getDay()],
      display: `${WEEKDAY_VI[d.getDay()]}, ${dd}/${mm}`,
      fullDisplay: `${dd}/${mm}/${yyyy}`,
    });
  }
  return days;
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

// Sinh lịch 30 phút cho 7 ngày tới giống hệt logic seed.sql
export function generateInitialSlots() {
  const days = getNext7Days();
  const slots = [];
  let slotId = 1;

  for (const doctor of DOCTORS) {
    for (const day of days) {
      const hasMorning = doctor.id % 2 === 1 || (doctor.id % 2 === 0 && day.offset % 2 === 0);
      const hasAfternoon = doctor.id % 2 === 0 || (doctor.id % 2 === 1 && day.offset % 2 === 1);

      if (hasMorning) {
        for (const s of MORNING_SLOTS) {
          slots.push({
            id: `slot-${slotId++}`,
            doctorId: doctor.id,
            workDate: day.iso,
            startTime: s.start,
            endTime: s.end,
            shift: s.shift,
            isBooked: false,
            isLocked: false,
          });
        }
      }
      if (hasAfternoon) {
        for (const s of AFTERNOON_SLOTS) {
          slots.push({
            id: `slot-${slotId++}`,
            doctorId: doctor.id,
            workDate: day.iso,
            startTime: s.start,
            endTime: s.end,
            shift: s.shift,
            isBooked: false,
            isLocked: false,
          });
        }
      }
    }
  }

  return slots;
}

export function generateInitialAppointments(slots) {
  const days = getNext7Days();
  const day1 = days[0].iso;
  const day2 = days[1].iso;
  const day3 = days[2].iso;

  const findSlot = (doctorId, workDate, startTime) =>
    slots.find((s) => s.doctorId === doctorId && s.workDate === workDate && s.startTime === startTime);

  const slot1 = findSlot(5, day1, '08:30');
  const slot2 = findSlot(9, day2, '09:00');
  const slot3 = findSlot(1, day3, '10:00');
  const slot4 = findSlot(3, day1, '09:30');
  const slot5 = findSlot(15, day2, '10:30');

  if (slot1) slot1.isBooked = true;
  if (slot2) slot2.isBooked = true;
  if (slot4) slot4.isBooked = true;
  if (slot5) slot5.isBooked = true;
  // slot3 là lịch đã hủy -> isBooked vẫn giữ false theo BR-05

  const compact = (iso) => iso.replaceAll('-', '');

  return [
    {
      id: 'apt-1',
      appointmentCode: `AP${compact(day1)}-0001`,
      patientId: 18,
      patientName: 'Nguyễn Văn An',
      patientPhone: '0912000001',
      doctorId: 5,
      doctorName: 'BS.CKII Võ Thành Công',
      specialtyCode: 'TAI_MUI_HONG',
      specialtyName: 'Tai - Mũi - Họng',
      roomNumber: 'P201',
      timeSlotId: slot1?.id || 'slot-1',
      workDate: day1,
      startTime: '08:30',
      endTime: '09:00',
      consultationFee: 280000,
      symptomsNote: 'Đau rát họng 3 ngày nay, kèm nghẹt mũi và hơi khàn tiếng vào buổi sáng.',
      status: 'CONFIRMED',
      source: 'DIRECT',
      doctorNote: 'Bệnh nhân vui lòng đến trước 15 phút để làm thủ tục nội soi Tai - Mũi - Họng.',
      cancelReason: null,
      createdAt: 'Hôm nay, 09:15',
    },
    {
      id: 'apt-2',
      appointmentCode: `AP${compact(day2)}-0002`,
      patientId: 19,
      patientName: 'Trần Thị Bình',
      patientPhone: '0912000002',
      doctorId: 9,
      doctorName: 'TS.BS Ngô Quang Dũng',
      specialtyCode: 'TIEU_HOA',
      specialtyName: 'Tiêu hóa',
      roomNumber: 'P301',
      timeSlotId: slot2?.id || 'slot-2',
      workDate: day2,
      startTime: '09:00',
      endTime: '09:30',
      consultationFee: 350000,
      symptomsNote: 'Đau âm ỉ vùng thượng vị sau ăn và thường xuyên bị ợ chua buổi tối khoảng 1 tuần nay.',
      status: 'PENDING',
      source: 'AI_SUGGESTION',
      doctorNote: null,
      cancelReason: null,
      createdAt: 'Hôm nay, 10:40',
    },
    {
      id: 'apt-3',
      appointmentCode: `AP${compact(day3)}-0003`,
      patientId: 18,
      patientName: 'Nguyễn Văn An',
      patientPhone: '0912000001',
      doctorId: 1,
      doctorName: 'BS.CKII Nguyễn Minh Anh',
      specialtyCode: 'NOI_TONG_QUAT',
      specialtyName: 'Nội tổng quát',
      roomNumber: 'P101',
      timeSlotId: slot3?.id || 'slot-3',
      workDate: day3,
      startTime: '10:00',
      endTime: '10:30',
      consultationFee: 250000,
      symptomsNote: 'Khám sức khỏe tổng quát định kỳ và xét nghiệm mỡ máu.',
      status: 'CANCELLED',
      source: 'DIRECT',
      doctorNote: null,
      cancelReason: 'Bận lịch công tác đột xuất, sẽ đặt lại vào cuối tuần.',
      createdAt: 'Hôm qua, 16:20',
    },
    {
      id: 'apt-4',
      appointmentCode: `AP${compact(day1)}-0004`,
      patientId: 18,
      patientName: 'Nguyễn Văn An',
      patientPhone: '0912000001',
      doctorId: 3,
      doctorName: 'PGS.TS.BS Lê Hoàng Nam',
      specialtyCode: 'TIM_MACH',
      specialtyName: 'Tim mạch',
      roomNumber: 'P103',
      timeSlotId: slot4?.id || 'slot-4',
      workDate: day1,
      startTime: '09:30',
      endTime: '10:00',
      consultationFee: 450000,
      symptomsNote: 'Đo huyết áp tại nhà vài ngày nay hơi cao 145/90 và hay hồi hộp nhẹ.',
      status: 'PENDING',
      source: 'AI_SUGGESTION',
      doctorNote: null,
      cancelReason: null,
      createdAt: 'Hôm nay, 11:05',
    },
    {
      id: 'apt-5',
      appointmentCode: `AP${compact(day2)}-0005`,
      patientId: 19,
      patientName: 'Trần Thị Bình',
      patientPhone: '0912000002',
      doctorId: 15,
      doctorName: 'BS.CKII Huỳnh Tấn Phát',
      specialtyCode: 'NHI_KHOA',
      specialtyName: 'Nhi khoa',
      roomNumber: 'P403',
      timeSlotId: slot5?.id || 'slot-5',
      workDate: day2,
      startTime: '10:30',
      endTime: '11:00',
      consultationFee: 280000,
      symptomsNote: 'Khám cho bé trai 4 tuổi bị sốt 38.5 độ từ tối qua kèm ho có đờm.',
      status: 'PENDING',
      source: 'AI_SUGGESTION',
      doctorNote: null,
      cancelReason: null,
      createdAt: 'Hôm nay, 13:10',
    },
  ];
}

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  MapPin,
  ShieldCheck,
  Star,
  Sun,
  Sunset,
  UserCheck,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatCurrency } from '../data/mockData';

export default function BookingPage() {
  const { doctorId: paramDoctorId } = useParams();
  const navigate = useNavigate();
  const {
    doctors,
    specialties,
    days,
    slots,
    currentUser,
    bookingDraft,
    setBookingDraft,
    bookAppointment,
  } = useClinic();

  const initialDocId = Number(paramDoctorId) || bookingDraft?.doctorId || 5;
  const [selectedDoctorId, setSelectedDoctorId] = useState(initialDocId);
  const [selectedDate, setSelectedDate] = useState(days[0]?.iso || '');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [patientName, setPatientName] = useState(currentUser?.fullName || 'Nguyễn Văn An');
  const [patientPhone, setPatientPhone] = useState(currentUser?.phone || '0912000001');
  const [symptomsNote, setSymptomsNote] = useState(bookingDraft?.symptomsNote || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [createdAppointment, setCreatedAppointment] = useState(null);

  useEffect(() => {
    if (paramDoctorId) {
      const numeric = Number(paramDoctorId);
      if (doctors.some((d) => d.id === numeric)) {
        setSelectedDoctorId(numeric);
      }
    }
  }, [paramDoctorId, doctors]);

  useEffect(() => {
    if (bookingDraft?.symptomsNote) {
      setSymptomsNote(bookingDraft.symptomsNote);
    }
  }, [bookingDraft]);

  useEffect(() => {
    if (currentUser?.role === 'PATIENT') {
      setPatientName(currentUser.fullName);
      setPatientPhone(currentUser.phone);
    }
  }, [currentUser]);

  const doctor = useMemo(
    () => doctors.find((d) => d.id === selectedDoctorId) || doctors[0],
    [doctors, selectedDoctorId]
  );
  const specialty = useMemo(
    () => specialties.find((s) => s.code === doctor.specialtyCode),
    [specialties, doctor]
  );

  const daySlots = useMemo(
    () => slots.filter((s) => s.doctorId === doctor.id && s.workDate === selectedDate),
    [slots, doctor.id, selectedDate]
  );

  const morningSlots = daySlots.filter((s) => s.shift === 'MORNING');
  const afternoonSlots = daySlots.filter((s) => s.shift === 'AFTERNOON');
  const selectedSlot = daySlots.find((s) => s.id === selectedSlotId) || null;

  const countAvailableByDate = (dateIso) =>
    slots.filter((s) => s.doctorId === doctor.id && s.workDate === dateIso && !s.isBooked && !s.isLocked).length;

  const handleDoctorSwitch = (newId) => {
    setSelectedDoctorId(Number(newId));
    setSelectedSlotId('');
    setErrorMsg('');
    setCreatedAppointment(null);
    navigate(`/booking/${newId}`, { replace: true });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedSlotId) {
      setErrorMsg('Vui lòng chọn 01 khung giờ 30 phút còn trống trước khi xác nhận.');
      return;
    }
    if (!symptomsNote.trim() || symptomsNote.trim().length < 5) {
      setErrorMsg('Vui lòng mô tả ngắn gọn lý do khám hoặc triệu chứng (tối thiểu 5 ký tự).');
      return;
    }

    const res = bookAppointment({
      doctorId: doctor.id,
      timeSlotId: selectedSlotId,
      symptomsNote,
      patientName,
      patientPhone,
      source: bookingDraft?.source === 'AI_SUGGESTION' && bookingDraft?.doctorId === doctor.id ? 'AI_SUGGESTION' : 'DIRECT',
    });

    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }

    setCreatedAppointment(res.appointment);
    setSelectedSlotId('');
    setBookingDraft({ doctorId: doctor.id, symptomsNote: '', source: 'DIRECT' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top breadcrumb & quick doctor selector */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-medical-600">
            <Link to="/" className="hover:underline">
              Trang chủ
            </Link>
            <span>/</span>
            <span>Chi tiết bác sĩ &amp; Đặt lịch khám</span>
          </div>
          <h1 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
            Đặt lịch khám trực tuyến (Khung giờ 30 phút)
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="doctor-select" className="text-xs font-semibold text-slate-500">
            Đổi nhanh bác sĩ:
          </label>
          <select
            id="doctor-select"
            value={doctor.id}
            onChange={(e) => handleDoctorSwitch(e.target.value)}
            className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-medical-500 focus:bg-white focus:outline-none"
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.degree} {d.fullName} — {d.specialtyName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Banner if came from AI Consultation */}
      {bookingDraft?.source === 'AI_SUGGESTION' && bookingDraft?.doctorId === doctor.id && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-900">
          <Bot className="h-5 w-5 shrink-0 text-cyan-700" />
          <span>
            Bạn đang đặt lịch nhanh từ gợi ý của <strong>Trợ lý AI Tư vấn</strong>. Thông tin bác sĩ chuyên khoa{' '}
            <strong>{doctor.specialtyName}</strong> và mô tả triệu chứng đã được tự động điền sẵn!
          </span>
        </div>
      )}

      {/* Booking Success Box */}
      {createdAppointment && (
        <div className="mb-6 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
              <div>
                <h2 className="text-lg font-extrabold text-emerald-900">
                  Đặt lịch khám thành công! Mã lịch hẹn: {createdAppointment.appointmentCode}
                </h2>
                <p className="mt-1 text-sm text-emerald-800">
                  Khung giờ <strong>{createdAppointment.startTime} – {createdAppointment.endTime}</strong> ngày{' '}
                  <strong>{createdAppointment.workDate}</strong> với <strong>{createdAppointment.doctorName}</strong>{' '}
                  (Phòng {createdAppointment.roomNumber}) đã được giữ riêng cho bạn.
                </p>
              </div>
            </div>
            <Link
              to="/appointments"
              className="shrink-0 rounded-xl bg-emerald-600 px-5 py-2.5 text-center text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              Xem Lịch hẹn của tôi
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Doctor Profile Card */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${doctor.avatarBg} text-2xl font-extrabold text-white shadow-md`}
              >
                {doctor.initials}
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded-full bg-medical-50 px-2.5 py-0.5 text-xs font-bold text-medical-700">
                  Chuyên khoa {doctor.specialtyName}
                </span>
                <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
                  {doctor.degree} {doctor.fullName}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {doctor.rating.toFixed(1)} ({doctor.reviewCount} đánh giá)
                  </span>
                  <span>·</span>
                  <span>{doctor.experienceYears} năm kinh nghiệm</span>
                </div>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-600">{doctor.bio}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Phí khám lâm sàng</p>
                <p className="mt-0.5 text-lg font-extrabold text-medical-700">
                  {formatCurrency(doctor.consultationFee)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Vị trí phòng khám</p>
                <p className="mt-0.5 flex items-center gap-1 font-bold text-slate-800">
                  <MapPin className="h-4 w-4 text-medical-600" />
                  Phòng {doctor.roomNumber} ({specialty?.floor})
                </p>
              </div>
            </div>

            {specialty?.preparationTips && (
              <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-900">
                  <Info className="h-4 w-4 text-medical-600" />
                  Lưu ý chuẩn bị trước khi khám ({specialty.name})
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
                  {specialty.preparationTips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Cam kết quy tắc đặt lịch (SRS BR-01 – BR-05)
            </h3>
            <ul className="mt-2.5 space-y-1.5">
              <li>• Mỗi khung giờ 30 phút chỉ nhận 01 bệnh nhân, tự động khóa chống đặt trùng.</li>
              <li>• Miễn phí hủy lịch trực tuyến trước giờ bắt đầu khám tối thiểu 02 giờ.</li>
              <li>• Thanh toán trực tiếp tại quầy khi đến làm thủ tục, không thu phí đặt cọc.</li>
            </ul>
          </div>
        </div>

        {/* Right: Date Picker + 30-min Slots + Confirmation Form */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Select Date */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Calendar className="h-5 w-5 text-medical-600" />
              Bước 1: Chọn ngày khám (7 ngày tới)
            </h3>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-7">
              {days.map((d) => {
                const avail = countAvailableByDate(d.iso);
                const active = selectedDate === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => {
                      setSelectedDate(d.iso);
                      setSelectedSlotId('');
                      setErrorMsg('');
                    }}
                    className={`flex flex-col items-center rounded-2xl border px-2 py-2.5 transition ${
                      active
                        ? 'border-medical-600 bg-medical-600 text-white shadow-md shadow-sky-200'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-medical-300 hover:bg-white'
                    }`}
                  >
                    <span className={`text-[11px] font-semibold ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                      {d.weekday}
                    </span>
                    <span className="mt-0.5 text-base font-extrabold">
                      {d.dayNum}/{d.monthNum}
                    </span>
                    <span
                      className={`mt-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {avail} trống
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Step 2: Select 30-min Slot */}
            <div className="mt-7 border-t border-slate-100 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Clock className="h-5 w-5 text-medical-600" />
                  Bước 2: Chọn khung giờ trống (30 phút/ca)
                </h3>
                <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="h-3 w-3 rounded border border-medical-300 bg-white" /> Trống
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-medical-600" /> Đang chọn
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-3 w-3 rounded bg-slate-200" /> Đã đặt
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-5">
                {morningSlots.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600">
                      <Sun className="h-4 w-4" />
                      Ca Sáng (08:00 – 11:30)
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {morningSlots.map((slot) => {
                        const isSelected = selectedSlotId === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={slot.isBooked || slot.isLocked}
                            onClick={() => {
                              setSelectedSlotId(slot.id);
                              setErrorMsg('');
                            }}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                              slot.isBooked || slot.isLocked
                                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                                : isSelected
                                  ? 'border-medical-600 bg-medical-600 text-white shadow-sm'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-medical-400 hover:bg-medical-50'
                            }`}
                          >
                            {slot.startTime} – {slot.endTime}
                            {slot.isBooked && <span className="block text-[10px] font-medium no-underline">Đã đặt</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {afternoonSlots.length > 0 && (
                  <div>
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700">
                      <Sunset className="h-4 w-4" />
                      Ca Chiều (13:30 – 17:00)
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {afternoonSlots.map((slot) => {
                        const isSelected = selectedSlotId === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={slot.isBooked || slot.isLocked}
                            onClick={() => {
                              setSelectedSlotId(slot.id);
                              setErrorMsg('');
                            }}
                            className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                              slot.isBooked || slot.isLocked
                                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through'
                                : isSelected
                                  ? 'border-medical-600 bg-medical-600 text-white shadow-sm'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-medical-400 hover:bg-medical-50'
                            }`}
                          >
                            {slot.startTime} – {slot.endTime}
                            {slot.isBooked && <span className="block text-[10px] font-medium no-underline">Đã đặt</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 3: Confirmation Form */}
          <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <UserCheck className="h-5 w-5 text-medical-600" />
              Bước 3: Thông tin đặt lịch &amp; Xác nhận
            </h3>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Họ tên bệnh nhân *</label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none focus:ring-2 focus:ring-medical-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Số điện thoại liên hệ *</label>
                <input
                  type="tel"
                  required
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none focus:ring-2 focus:ring-medical-100"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Triệu chứng / Lý do khám sơ bộ *
              </label>
              <textarea
                rows={3}
                required
                value={symptomsNote}
                onChange={(e) => setSymptomsNote(e.target.value)}
                placeholder="Mô tả triệu chứng hiện tại, thời gian khởi phát hoặc ghi chú nếu đặt cho người thân..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none focus:ring-2 focus:ring-medical-100"
              />
            </div>

            {/* Fee Summary */}
            <div className="mt-5 rounded-2xl border border-medical-100 bg-medical-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <CreditCard className="h-4 w-4 text-medical-600" />
                  Tóm tắt lịch hẹn:
                </span>
                <span className="font-bold text-slate-900">
                  {selectedSlot
                    ? `${selectedSlot.startTime} – ${selectedSlot.endTime} · Ngày ${selectedDate}`
                    : 'Chưa chọn khung giờ'}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-medical-200/70 pt-2">
                <span className="text-xs text-slate-600">Phí khám dự kiến (thanh toán tại quầy)</span>
                <span className="text-lg font-extrabold text-medical-700">
                  {formatCurrency(doctor.consultationFee)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-medical-600 py-3.5 text-sm font-bold text-white shadow-md shadow-sky-200 transition hover:bg-medical-700"
            >
              <CheckCircle2 className="h-5 w-5" />
              Xác nhận đặt lịch khám
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

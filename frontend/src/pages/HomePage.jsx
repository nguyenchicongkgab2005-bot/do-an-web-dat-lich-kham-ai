import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { CLINIC_INFO, formatCurrency } from '../data/mockData';
import SpecialtyIcon from '../components/SpecialtyIcon';

export default function HomePage() {
  const { specialties, doctors, loadingPublic, setIsAIChatOpen, setBookingDraft } = useClinic();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('ALL');
  const [sortBy, setSortBy] = useState('FEATURED');
  const doctorsSectionRef = useRef(null);
  const navigate = useNavigate();

  const getNextSlotLabel = (doc) => doc.nextAvailableSlot || 'Liên hệ phòng khám';

  const filteredDoctors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = doctors.filter((doc) => {
      const matchSpec = selectedSpecialty === 'ALL' || doc.specialtyCode === selectedSpecialty;
      const matchQuery =
        !q ||
        doc.fullName.toLowerCase().includes(q) ||
        doc.specialtyName.toLowerCase().includes(q) ||
        doc.degree.toLowerCase().includes(q) ||
        doc.bio.toLowerCase().includes(q);
      return matchSpec && matchQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'EXP_DESC') return b.experienceYears - a.experienceYears;
      if (sortBy === 'FEE_ASC') return a.consultationFee - b.consultationFee;
      if (sortBy === 'FEE_DESC') return b.consultationFee - a.consultationFee;
      return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
    });
  }, [doctors, searchTerm, selectedSpecialty, sortBy]);

  const handleSelectSpecialtyCard = (code) => {
    setSelectedSpecialty(code);
    doctorsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleQuickBook = (doctorId) => {
    setBookingDraft({ doctorId, symptomsNote: '', source: 'DIRECT' });
    navigate(`/booking/${doctorId}`);
  };

  return (
    <div className="space-y-14 pb-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-medical-900 via-medical-700 to-cyan-600 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur-sm">
                <Sparkles className="h-4 w-4 text-cyan-200" />
                <span>Hệ thống đặt lịch thông minh 24/7 · Không trùng khung giờ</span>
              </div>

              <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Đặt lịch khám bệnh trực tuyến{' '}
                <span className="text-cyan-200">tích hợp AI tư vấn</span> chuyên khoa
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-sky-100 sm:text-lg">
                Tra cứu minh bạch <strong>8 chuyên khoa</strong> và <strong>16 bác sĩ chuyên môn cao</strong>,
                chọn khung giờ 30 phút còn trống theo thời gian thực hoặc hỏi Trợ lý AI để định hướng đúng bác
                sĩ chỉ trong vài giây.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  doctorsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm bác sĩ, chuyên khoa (VD: Tim mạch, Tiêu hóa, Ngô Quang Dũng)..."
                    className="w-full rounded-xl py-3 pl-11 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-medical-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-medical-700"
                >
                  Tìm bác sĩ
                </button>
              </form>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAIChatOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-medical-700 shadow-md transition hover:bg-sky-50"
                >
                  <Bot className="h-5 w-5" />
                  Thử AI tư vấn triệu chứng ngay
                </button>
                <Link
                  to="/booking"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Đặt lịch khám ngay
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Right Stats Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-md">
                <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-200">
                  Phòng khám Đa khoa MedAI Clinic
                </h2>
                <p className="mt-1 text-sm text-sky-100">{CLINIC_INFO.address}</p>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="text-2xl font-extrabold">08</p>
                    <p className="text-xs text-sky-100">Chuyên khoa cốt lõi</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="text-2xl font-extrabold">16</p>
                    <p className="text-xs text-sky-100">Bác sĩ CKI / CKII / TS</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="text-2xl font-extrabold">30 phút</p>
                    <p className="text-xs text-sky-100">Mỗi khung giờ riêng biệt</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="text-2xl font-extrabold">AI + RAG</p>
                    <p className="text-xs text-sky-100">Gợi ý đúng chuyên khoa</p>
                  </div>
                </div>

                <div className="mt-5 space-y-2 border-t border-white/15 pt-4 text-xs text-sky-100">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-cyan-200" />
                    <span>
                      Sáng {CLINIC_INFO.morningShift} · Chiều {CLINIC_INFO.afternoonShift} ({CLINIC_INFO.workingDays})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-cyan-200" />
                    <span>Hủy lịch miễn phí trước giờ khám tối thiểu 2 giờ</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8 Specialties Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-medical-600">
              Danh mục chuyên khoa chuẩn SRS
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              8 Chuyên khoa khám chữa bệnh
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            Chọn một chuyên khoa để lọc nhanh các bác sĩ phụ trách và lịch trống
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {specialties.map((spec) => {
            const isSelected = selectedSpecialty === spec.code;
            const docCount = doctors.filter((d) => d.specialtyCode === spec.code).length;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => handleSelectSpecialtyCard(spec.code)}
                className={`group flex flex-col items-start rounded-2xl border p-5 text-left transition ${
                  isSelected
                    ? 'border-medical-500 bg-medical-50/70 ring-2 ring-medical-200'
                    : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-medical-300 hover:shadow-md'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${spec.color} text-white shadow-sm`}
                  >
                    <SpecialtyIcon name={spec.iconName} className="h-6 w-6" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    {docCount} bác sĩ
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-medical-700">
                  {spec.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{spec.description}</p>
                <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="font-medium text-slate-500">
                    {spec.floor} · {spec.rooms.join(', ')}
                  </span>
                  <span className="font-bold text-medical-700">{spec.feeRange}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Doctors List */}
      <section ref={doctorsSectionRef} className="mx-auto max-w-7xl scroll-mt-24 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-medical-600">
              Đội ngũ chuyên môn (Đồng bộ seed.sql)
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Danh sách Bác sĩ nổi bật ({filteredDoctors.length}/16)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSpecialty}
              onChange={(e) => setSelectedSpecialty(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:border-medical-500 focus:outline-none"
            >
              <option value="ALL">Tất cả 8 chuyên khoa</option>
              {specialties.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:border-medical-500 focus:outline-none"
            >
              <option value="FEATURED">Sắp xếp: Nổi bật</option>
              <option value="EXP_DESC">Kinh nghiệm cao nhất</option>
              <option value="FEE_ASC">Phí khám: Thấp → Cao</option>
              <option value="FEE_DESC">Phí khám: Cao → Thấp</option>
            </select>

            {(selectedSpecialty !== 'ALL' || searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSpecialty('ALL');
                  setSearchTerm('');
                }}
                className="rounded-xl bg-slate-200/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {loadingPublic ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-medium text-slate-500">
            Đang tải danh sách 16 bác sĩ từ SQL Server...
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Stethoscope className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-700">
              Không tìm thấy bác sĩ phù hợp với từ khóa "{searchTerm}"
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedSpecialty('ALL');
              }}
              className="mt-4 rounded-xl bg-medical-600 px-4 py-2 text-sm font-semibold text-white hover:bg-medical-700"
            >
              Xem lại tất cả 16 bác sĩ
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredDoctors.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-medical-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${doc.avatarBg} text-base font-extrabold text-white shadow-sm`}
                    >
                      {doc.initials}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {doc.rating.toFixed(1)}
                      </span>
                      {doc.featured && (
                        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase text-medical-700">
                          Nổi bật
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className="inline-block rounded-md bg-medical-50 px-2 py-0.5 text-[11px] font-semibold text-medical-700">
                      {doc.specialtyName}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">
                      {doc.degree} {doc.fullName}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">{doc.bio}</p>
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <CalendarCheck className="h-3.5 w-3.5 text-medical-600" />
                        Kinh nghiệm
                      </span>
                      <span className="font-semibold text-slate-800">{doc.experienceYears} năm</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-medical-600" />
                        Phòng khám
                      </span>
                      <span className="font-semibold text-slate-800">{doc.roomNumber}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-emerald-600" />
                        Trống gần nhất
                      </span>
                      <span className="font-semibold text-emerald-700">{getNextSlotLabel(doc)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400">Phí khám</p>
                    <p className="text-sm font-extrabold text-medical-700">
                      {formatCurrency(doc.consultationFee)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickBook(doc.id)}
                    className="rounded-xl bg-medical-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-medical-700"
                  >
                    Xem lịch &amp; Đặt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Banner CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-cyan-50 p-7 shadow-sm md:flex-row">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-medical-600 to-cyan-500 text-white shadow-md">
              <Bot className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Chưa biết triệu chứng của mình nên khám chuyên khoa nào?
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-slate-600">
                Nhập triệu chứng tiếng Việt cho Trợ lý AI — hệ thống tự động phân loại vào 1 trong 8 chuyên khoa,
                đính kèm lưu ý chuẩn bị khám từ RAG và gợi ý ngay bác sĩ có lịch trống gần nhất.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-3">
            <button
              type="button"
              onClick={() => setIsAIChatOpen(true)}
              className="rounded-xl bg-medical-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-medical-700"
            >
              Mở khung Chat AI
            </button>
            <Link
              to="/ai-consult"
              className="rounded-xl border border-medical-300 bg-white px-5 py-3 text-sm font-bold text-medical-700 transition hover:bg-medical-50"
            >
              Trang AI Tư vấn
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

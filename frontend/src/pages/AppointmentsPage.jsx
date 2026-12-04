import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Calendar,
  CalendarPlus,
  Clock,
  FileText,
  LogIn,
  MapPin,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatCurrency } from '../data/mockData';

const STATUS_META = {
  PENDING: { label: 'Chờ xác nhận', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  CONFIRMED: { label: 'Đã xác nhận', style: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  COMPLETED: { label: 'Đã hoàn thành', style: 'bg-sky-50 text-sky-700 border-sky-200' },
  CANCELLED: { label: 'Đã hủy', style: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'CONFIRMED', label: 'Đã xác nhận' },
  { key: 'COMPLETED', label: 'Đã hoàn thành' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

export default function AppointmentsPage() {
  const { currentUser, appointments, refreshMyAppointments, cancelAppointment, switchRoleQuick } = useClinic();
  const [activeTab, setActiveTab] = useState('ALL');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    if (currentUser) {
      refreshMyAppointments();
    }
  }, [currentUser, refreshMyAppointments]);

  const myAppointments = appointments;

  const filtered = useMemo(() => {
    if (activeTab === 'ALL') return myAppointments;
    return myAppointments.filter((a) => a.status === activeTab);
  }, [myAppointments, activeTab]);

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    await cancelAppointment(cancelTarget.id, cancelReason || 'Bệnh nhân chủ động thay đổi kế hoạch');
    setCancelTarget(null);
    setCancelReason('');
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <LogIn className="mx-auto h-12 w-12 text-medical-600" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Vui lòng đăng nhập</h1>
          <p className="mt-2 text-sm text-slate-600">
            Đăng nhập tài khoản Bệnh nhân để xem danh sách lịch hẹn đã đặt, theo dõi trạng thái xác nhận và hủy
            lịch trực tuyến.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => switchRoleQuick('nguyenvanan@gmail.com')}
              className="inline-flex items-center gap-2 rounded-xl bg-medical-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-medical-700"
            >
              Đăng nhập nhanh (Nguyễn Văn An)
            </button>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              <LogIn className="h-4 w-4" />
              Trang Đăng nhập / Đăng ký
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-medical-600">
            Cổng thông tin bệnh nhân
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Lịch hẹn khám của tôi</h1>
          <p className="mt-1 text-sm text-slate-500">
            Đang xem phiên của <strong className="text-slate-800">{currentUser.fullName}</strong> ({currentUser.email})
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/auth"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Đăng nhập / Đổi tài khoản
          </Link>
          <Link
            to="/booking"
            className="inline-flex items-center gap-1.5 rounded-xl bg-medical-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-medical-700"
          >
            <CalendarPlus className="h-4 w-4" />
            Đặt lịch mới
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const count =
            tab.key === 'ALL'
              ? myAppointments.length
              : myAppointments.filter((a) => a.status === tab.key).length;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-medical-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Appointment Cards */}
      <div className="mt-6 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Calendar className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-base font-semibold text-slate-700">Chưa có lịch hẹn nào ở mục này.</p>
            <Link
              to="/booking"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-medical-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-medical-700"
            >
              <CalendarPlus className="h-4 w-4" />
              Đặt lịch khám ngay
            </Link>
          </div>
        ) : (
          filtered.map((apt) => {
            const meta = STATUS_META[apt.status] || STATUS_META.PENDING;
            const canCancel = apt.status === 'PENDING' || apt.status === 'CONFIRMED';

            return (
              <div
                key={apt.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-medical-200"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
                      {apt.appointmentCode}
                    </span>
                    <span className={`rounded-full border px-3 py-0.5 text-xs font-bold ${meta.style}`}>
                      {meta.label}
                    </span>
                    {apt.source === 'AI_SUGGESTION' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 border border-cyan-200">
                        <Bot className="h-3 w-3" />
                        Đặt từ AI Tư vấn
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">Đặt lúc: {apt.createdAt}</p>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-12">
                  <div className="space-y-2 md:col-span-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Stethoscope className="h-4 w-4 text-medical-600" />
                      <span>{apt.doctorName}</span>
                    </div>
                    <p className="text-xs font-semibold text-medical-700">Chuyên khoa: {apt.specialtyName}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Ngày: <strong>{apt.workDate}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Giờ: <strong>{apt.startTime} – {apt.endTime}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        Phòng: <strong>{apt.roomNumber}</strong>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Phí khám: <strong className="text-emerald-700">{formatCurrency(apt.consultationFee)}</strong>
                    </p>
                  </div>

                  <div className="space-y-2 md:col-span-5">
                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="font-semibold text-slate-800">Triệu chứng / Lý do khám:</p>
                      <p className="mt-0.5 leading-relaxed">{apt.symptomsNote}</p>
                    </div>
                    {apt.doctorNote && (
                      <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                        <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <div>
                          <strong>Ghi chú bác sĩ:</strong> {apt.doctorNote}
                        </div>
                      </div>
                    )}
                    {apt.cancelReason && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                        <strong>Lý do hủy:</strong> {apt.cancelReason}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end md:col-span-2">
                    {canCancel ? (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(apt)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white"
                      >
                        <XCircle className="h-4 w-4" />
                        Hủy lịch hẹn
                      </button>
                    ) : (
                      <Link
                        to={`/booking/${apt.doctorId}`}
                        className="rounded-xl border border-medical-200 bg-medical-50 px-3.5 py-2 text-xs font-bold text-medical-700 hover:bg-medical-100"
                      >
                        Đặt lại
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleConfirmCancel}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-slate-900">Xác nhận hủy lịch hẹn</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Bạn muốn hủy lịch <strong>{cancelTarget.appointmentCode}</strong> ({cancelTarget.startTime} ngày{' '}
              {cancelTarget.workDate}) với <strong>{cancelTarget.doctorName}</strong>? Khung giờ này sẽ tự động mở
              lại cho bệnh nhân khác (BR-05).
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">Lý do hủy lịch</label>
              <textarea
                rows={3}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="VD: Bận việc đột xuất, muốn đổi sang khung giờ khác..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-rose-400 focus:outline-none"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCancelTarget(null);
                  setCancelReason('');
                }}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Giữ lại lịch
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Xác nhận hủy
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

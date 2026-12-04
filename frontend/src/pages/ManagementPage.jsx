import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  Search,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatCurrency } from '../data/mockData';

const STATUS_BADGE = {
  PENDING: { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  COMPLETED: { label: 'Đã khám xong', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  CANCELLED: { label: 'Đã từ chối / Hủy', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function ManagementPage() {
  const {
    manageAppointments,
    doctors,
    specialties,
    currentUser,
    refreshManageAppointments,
    updateAppointmentStatus,
    switchRoleQuick,
  } = useClinic();

  const [activeTab, setActiveTab] = useState('APPOINTMENTS');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionModal, setActionModal] = useState(null);
  const [noteInput, setNoteInput] = useState('');

  const isAuthorized = currentUser && ['DOCTOR', 'ADMIN'].includes(currentUser.role);

  useEffect(() => {
    if (isAuthorized) {
      refreshManageAppointments(currentUser);
    }
  }, [isAuthorized, currentUser, refreshManageAppointments]);

  const scopedAppointments = useMemo(() => {
    return manageAppointments.filter((apt) => {
      if (statusFilter !== 'ALL' && apt.status !== statusFilter) return false;
      if (specialtyFilter !== 'ALL' && apt.specialtyCode !== specialtyFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (
        q &&
        !apt.appointmentCode.toLowerCase().includes(q) &&
        !apt.patientName.toLowerCase().includes(q) &&
        !apt.doctorName.toLowerCase().includes(q) &&
        !apt.symptomsNote.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [manageAppointments, statusFilter, specialtyFilter, searchQuery]);

  const stats = useMemo(() => {
    const total = manageAppointments.length;
    const pending = manageAppointments.filter((a) => a.status === 'PENDING').length;
    const confirmed = manageAppointments.filter((a) => a.status === 'CONFIRMED').length;
    const aiCount = manageAppointments.filter((a) => a.source === 'AI_SUGGESTION').length;
    return { total, pending, confirmed, aiCount };
  }, [manageAppointments]);

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    await updateAppointmentStatus(actionModal.apt.id, actionModal.nextStatus, noteInput);
    setActionModal(null);
    setNoteInput('');
  };

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-sm">
          <Lock className="mx-auto h-12 w-12 text-medical-600" />
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Khu vực phân quyền Bác sĩ &amp; Quản trị viên (RBAC)
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Backend Express bảo vệ API <code>/api/appointments/manage</code> bằng JWT + phân quyền{' '}
            <code>DOCTOR</code> / <code>ADMIN</code>. Hãy đăng nhập nhanh bằng tài khoản mẫu từ SQL Server:
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => switchRoleQuick('admin@phongkhamai.vn')}
              className="rounded-xl bg-medical-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-medical-700"
            >
              Đăng nhập Quản trị viên (Admin)
            </button>
            <button
              type="button"
              onClick={() => switchRoleQuick('bs.thanhcong@phongkhamai.vn')}
              className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              Đăng nhập Bác sĩ (BS. Võ Thành Công)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-medical-600">
            <ShieldCheck className="h-4 w-4" />
            Dữ liệu trực tiếp từ SQL Server ({currentUser.role})
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {currentUser.role === 'ADMIN'
              ? 'Quản trị toàn bộ Lịch hẹn, 16 Bác sĩ & 8 Chuyên khoa'
              : `Lịch khám của ${currentUser.fullName}`}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => switchRoleQuick('admin@phongkhamai.vn')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              currentUser.role === 'ADMIN'
                ? 'bg-medical-600 text-white shadow-sm'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            Phiên Quản trị viên (Admin)
          </button>
          <button
            type="button"
            onClick={() => switchRoleQuick('bs.thanhcong@phongkhamai.vn')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              currentUser.role === 'DOCTOR'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            Phiên Bác sĩ (BS. Võ Thành Công)
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Tổng số lịch hẹn</span>
            <ClipboardList className="h-5 w-5 text-medical-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.total}</p>
          <p className="mt-1 text-xs text-slate-500">Truy vấn từ dbo.appointments</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">Chờ duyệt (PENDING)</span>
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">{stats.pending}</p>
          <p className="mt-1 text-xs text-amber-700">Cần xác nhận hoặc phản hồi</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Đã xác nhận (CONFIRMED)</span>
            <CalendarCheck2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">{stats.confirmed}</p>
          <p className="mt-1 text-xs text-emerald-700">Sẵn sàng tiếp đón đúng giờ</p>
        </div>

        <div className="rounded-2xl border border-cyan-200 bg-cyan-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-cyan-800">Đặt qua AI Tư vấn</span>
            <Bot className="h-5 w-5 text-cyan-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-cyan-700">{stats.aiCount}</p>
          <p className="mt-1 text-xs text-cyan-700">
            Chiếm {stats.total ? Math.round((stats.aiCount / stats.total) * 100) : 0}% tổng lượt đặt
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('APPOINTMENTS')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeTab === 'APPOINTMENTS'
              ? 'bg-medical-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Danh sách Lịch hẹn &amp; Duyệt
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('DOCTORS')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
            activeTab === 'DOCTORS'
              ? 'bg-medical-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Users className="h-4 w-4" />
          Quản trị 16 Bác sĩ &amp; Lịch trống 7 ngày
        </button>
      </div>

      {activeTab === 'APPOINTMENTS' ? (
        <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 p-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã lịch hẹn, tên bệnh nhân, bác sĩ hoặc triệu chứng..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-medical-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">Mọi trạng thái</option>
                <option value="PENDING">Chờ duyệt</option>
                <option value="CONFIRMED">Đã xác nhận</option>
                <option value="COMPLETED">Đã khám xong</option>
                <option value="CANCELLED">Đã từ chối / Hủy</option>
              </select>

              {currentUser.role === 'ADMIN' && (
                <select
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="ALL">Tất cả 8 chuyên khoa</option>
                  {specialties.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Mã lịch / Nguồn</th>
                  <th className="px-4 py-3.5">Bệnh nhân &amp; Triệu chứng</th>
                  <th className="px-4 py-3.5">Bác sĩ &amp; Chuyên khoa</th>
                  <th className="px-4 py-3.5">Thời gian (30p)</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác duyệt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {scopedAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-500">
                      Không có lịch hẹn nào khớp bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  scopedAppointments.map((apt) => {
                    const badge = STATUS_BADGE[apt.status] || STATUS_BADGE.PENDING;
                    return (
                      <tr key={apt.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <p className="font-mono text-xs font-bold text-slate-900">{apt.appointmentCode}</p>
                          <p className="mt-1 text-[11px] text-slate-400">{apt.createdAt}</p>
                          {apt.source === 'AI_SUGGESTION' && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-cyan-700">
                              <Bot className="h-3 w-3" />
                              AI gợi ý
                            </span>
                          )}
                        </td>

                        <td className="max-w-xs px-4 py-4 align-top">
                          <p className="font-bold text-slate-900">{apt.patientName}</p>
                          <p className="text-xs text-slate-500">{apt.patientPhone}</p>
                          <p className="mt-1.5 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">
                            {apt.symptomsNote}
                          </p>
                          {apt.cancelReason && (
                            <p className="mt-1 text-[11px] text-rose-600">Lý do hủy: {apt.cancelReason}</p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <p className="font-bold text-slate-900">{apt.doctorName}</p>
                          <p className="text-xs font-medium text-medical-700">{apt.specialtyName}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Phòng {apt.roomNumber} · {formatCurrency(apt.consultationFee)}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <p className="font-bold text-slate-900">{apt.workDate}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-medical-50 px-2 py-0.5 text-xs font-bold text-medical-700">
                            {apt.startTime} – {apt.endTime}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <span className={`inline-block rounded-full border px-2.5 py-1 text-xs font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4 text-right align-top">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {apt.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateAppointmentStatus(apt.id, 'CONFIRMED')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Duyệt
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionModal({ apt, nextStatus: 'CANCELLED' });
                                    setNoteInput('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Từ chối
                                </button>
                              </>
                            )}
                            {apt.status === 'CONFIRMED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionModal({ apt, nextStatus: 'COMPLETED' });
                                    setNoteInput('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-medical-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-medical-700"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Hoàn thành
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionModal({ apt, nextStatus: 'CANCELLED' });
                                    setNoteInput('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Hủy
                                </button>
                              </>
                            )}
                            {(apt.status === 'COMPLETED' || apt.status === 'CANCELLED') && (
                              <span className="text-xs italic text-slate-400">Đã đóng</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Bác sĩ</th>
                  <th className="px-4 py-3.5">Chuyên khoa</th>
                  <th className="px-4 py-3.5">Phòng</th>
                  <th className="px-4 py-3.5">Kinh nghiệm</th>
                  <th className="px-4 py-3.5">Phí khám</th>
                  <th className="px-4 py-3.5">Slot trống (SQL Server)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${doc.avatarBg} text-xs font-bold text-white`}
                        >
                          {doc.initials}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            {doc.degree} {doc.fullName}
                          </p>
                          <p className="text-[11px] text-slate-400">ID #{doc.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-medical-50 px-2.5 py-0.5 text-xs font-semibold text-medical-700">
                        <Stethoscope className="h-3 w-3" />
                        {doc.specialtyName}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-700">{doc.roomNumber}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{doc.experienceYears} năm</td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-emerald-700">
                      {formatCurrency(doc.consultationFee)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {doc.openSlotsCount ?? 0} / {doc.totalSlotsCount ?? 0} slot trống
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleConfirmAction} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              {actionModal.nextStatus === 'CANCELLED'
                ? 'Từ chối / Hủy lịch hẹn'
                : 'Hoàn thành buổi khám & Ghi chú bác sĩ'}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Lịch hẹn <strong>{actionModal.apt.appointmentCode}</strong> — Bệnh nhân{' '}
              <strong>{actionModal.apt.patientName}</strong> ({actionModal.apt.startTime}, {actionModal.apt.workDate})
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {actionModal.nextStatus === 'CANCELLED'
                  ? 'Lý do từ chối / hủy lịch *'
                  : 'Ghi chú dặn dò sau khám *'}
              </label>
              <textarea
                rows={3}
                required
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-medical-500 focus:outline-none"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="submit"
                className={`rounded-xl px-4 py-2 text-sm font-bold text-white ${
                  actionModal.nextStatus === 'CANCELLED'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-medical-600 hover:bg-medical-700'
                }`}
              >
                {actionModal.nextStatus === 'CANCELLED' ? 'Xác nhận từ chối' : 'Lưu & Hoàn thành'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

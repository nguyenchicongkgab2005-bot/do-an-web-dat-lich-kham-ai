import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CalendarCheck2,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Stethoscope,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client';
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
    specialties,
    currentUser,
    refreshPublicData,
    refreshManageAppointments,
    updateAppointmentStatus,
    switchRoleQuick,
    showToast,
  } = useClinic();

  const [activeTab, setActiveTab] = useState('APPOINTMENTS');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [specialtyFilter, setSpecialtyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionModal, setActionModal] = useState(null);
  const [noteInput, setNoteInput] = useState('');

  // Admin G3.3 States
  const [dashboard, setDashboard] = useState(null);
  const [adminDoctors, setAdminDoctors] = useState([]);
  const [adminSpecialties, setAdminSpecialties] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [reindexing, setReindexing] = useState(false);

  // Modals for Admin CRUD
  const [doctorModal, setDoctorModal] = useState(null); // { mode: 'create'|'edit', data }
  const [specModal, setSpecModal] = useState(null); // { mode: 'create'|'edit', data }

  // Schedule Form
  const tomorrowIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 8); // Mặc định ngày thứ 8 để test thêm ca mới không bị trùng 7 ngày seed
    return d.toISOString().slice(0, 10);
  }, []);
  const [schedDoctorId, setSchedDoctorId] = useState('1');
  const [schedDate, setSchedDate] = useState(tomorrowIso);
  const [schedShift, setSchedShift] = useState('MORNING');
  const [schedFilterDoc, setSchedFilterDoc] = useState('1');
  const [submittingForm, setSubmittingForm] = useState(false);

  const isAuthorized = currentUser && ['DOCTOR', 'ADMIN'].includes(currentUser.role);
  const isAdmin = currentUser?.role === 'ADMIN';

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [dashRes, docRes, specRes] = await Promise.all([
        api.adminGetDashboard(),
        api.adminGetDoctors(),
        api.adminGetSpecialties(),
      ]);
      setDashboard(dashRes.data);
      setAdminDoctors(docRes.data || []);
      setAdminSpecialties(specRes.data || []);
    } catch (err) {
      console.error('[Admin] Lỗi tải dữ liệu quản trị:', err.message);
    }
  }, [isAdmin]);

  const loadSchedules = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await api.adminGetSchedules(schedFilterDoc ? { doctorId: schedFilterDoc } : {});
      setSchedules(res.data || []);
    } catch (err) {
      console.error('[Admin] Lỗi tải lịch trực:', err.message);
    }
  }, [isAdmin, schedFilterDoc]);

  useEffect(() => {
    if (isAuthorized) {
      refreshManageAppointments(currentUser);
      if (isAdmin) loadAdminData();
    }
  }, [isAuthorized, isAdmin, currentUser, refreshManageAppointments, loadAdminData]);

  useEffect(() => {
    if (isAdmin && activeTab === 'SCHEDULES') {
      loadSchedules();
    }
  }, [isAdmin, activeTab, loadSchedules]);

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
    if (isAdmin) await loadAdminData();
    setActionModal(null);
    setNoteInput('');
  };

  const handleReindexRAG = async () => {
    setReindexing(true);
    try {
      const res = await api.adminReindexRAG();
      showToast(res.message || 'Đã đồng bộ lại kho tri thức RAG thành công!', 'success');
    } catch (err) {
      showToast(err.message, 'info');
    } finally {
      setReindexing(false);
    }
  };

  const handleSaveSpecialty = async (e) => {
    e.preventDefault();
    if (!specModal) return;
    setSubmittingForm(true);
    try {
      if (specModal.mode === 'create') {
        const res = await api.adminCreateSpecialty(specModal.data);
        showToast(res.message, 'success');
      } else {
        const res = await api.adminUpdateSpecialty(specModal.data.id, specModal.data);
        showToast(res.message, 'success');
      }
      setSpecModal(null);
      await Promise.all([loadAdminData(), refreshPublicData()]);
    } catch (err) {
      showToast(err.message, 'info');
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleToggleSpecialty = async (id) => {
    try {
      const res = await api.adminToggleSpecialty(id);
      showToast(res.message, 'info');
      await Promise.all([loadAdminData(), refreshPublicData()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    if (!doctorModal) return;
    setSubmittingForm(true);
    try {
      if (doctorModal.mode === 'create') {
        const res = await api.adminCreateDoctor(doctorModal.data);
        showToast(res.message, 'success');
      } else {
        const res = await api.adminUpdateDoctor(doctorModal.data.id, doctorModal.data);
        showToast(res.message, 'success');
      }
      setDoctorModal(null);
      await Promise.all([loadAdminData(), refreshPublicData()]);
    } catch (err) {
      showToast(err.message, 'info');
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleToggleDoctor = async (id) => {
    try {
      const res = await api.adminToggleDoctor(id);
      showToast(res.message, 'info');
      await Promise.all([loadAdminData(), refreshPublicData()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    setSubmittingForm(true);
    try {
      const res = await api.adminCreateSchedule({
        doctorId: Number(schedDoctorId),
        workDate: schedDate,
        shiftType: schedShift,
      });
      showToast(res.message, 'success');
      setSchedFilterDoc(schedDoctorId);
      await Promise.all([loadSchedules(), loadAdminData(), refreshPublicData()]);
    } catch (err) {
      showToast(err.message, 'info');
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleToggleSlotLock = async (slotId) => {
    try {
      const res = await api.adminToggleSlotLock(slotId);
      showToast(res.message, 'info');
      await Promise.all([loadSchedules(), loadAdminData()]);
    } catch (err) {
      showToast(err.message, 'info');
    }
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
            Backend Express bảo vệ các API quản trị bằng JWT + phân quyền <code>DOCTOR</code> / <code>ADMIN</code>.
            Chọn tài khoản mẫu từ SQL Server để đăng nhập nhanh:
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
            Quản trị hệ thống trực tiếp trên SQL Server ({currentUser.role})
          </span>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {isAdmin ? 'Trung tâm Quản trị Phòng khám MedAI Clinic' : `Lịch khám của ${currentUser.fullName}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              disabled={reindexing}
              onClick={handleReindexRAG}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-300 bg-cyan-50 px-3.5 py-2 text-xs font-bold text-cyan-800 transition hover:bg-cyan-100 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${reindexing ? 'animate-spin' : ''}`} />
              {reindexing ? 'Đang đồng bộ RAG...' : 'Đồng bộ tri thức RAG'}
            </button>
          )}
          <button
            type="button"
            onClick={() => switchRoleQuick('admin@phongkhamai.vn')}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              isAdmin
                ? 'bg-medical-600 text-white shadow-sm'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            Phiên Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('APPOINTMENTS');
              switchRoleQuick('bs.thanhcong@phongkhamai.vn');
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              !isAdmin
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
            }`}
          >
            Phiên Bác sĩ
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
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {isAdmin && dashboard ? dashboard.totalAppointments : stats.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isAdmin && dashboard
              ? `${dashboard.totalPatients} BN · ${dashboard.totalDoctors} BS · ${dashboard.totalSpecialties} khoa`
              : 'Lịch hẹn phụ trách'}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">Chờ duyệt (PENDING)</span>
            <Clock className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-700">
            {isAdmin && dashboard ? dashboard.pendingAppointments : stats.pending}
          </p>
          <p className="mt-1 text-xs text-amber-700">Cần xác nhận hoặc phản hồi</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Đã xác nhận / Hoàn thành</span>
            <CalendarCheck2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {isAdmin && dashboard
              ? dashboard.confirmedAppointments + dashboard.completedAppointments
              : stats.confirmed}
          </p>
          <p className="mt-1 text-xs text-emerald-700">Lịch khám hợp lệ trong hệ thống</p>
        </div>

        <div className="rounded-2xl border border-cyan-200 bg-cyan-50/40 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-cyan-800">Tư vấn AI / Đặt từ AI</span>
            <Bot className="h-5 w-5 text-cyan-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-cyan-700">
            {isAdmin && dashboard ? `${dashboard.totalAiConsults} / ${dashboard.aiAppointments}` : stats.aiCount}
          </p>
          <p className="mt-1 text-xs text-cyan-700">
            {isAdmin && dashboard
              ? `Cảnh báo cấp cứu 115: ${dashboard.emergencyAlerts} ca`
              : 'Lượt đặt chuyển đổi từ AI'}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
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
          Lịch hẹn &amp; Duyệt
        </button>

        {isAdmin && (
          <>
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
              Quản lý Bác sĩ ({adminDoctors.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('SPECIALTIES')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === 'SPECIALTIES'
                  ? 'bg-medical-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Layers className="h-4 w-4" />
              Quản lý Chuyên khoa ({adminSpecialties.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('SCHEDULES')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                activeTab === 'SCHEDULES'
                  ? 'bg-medical-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CalendarPlus className="h-4 w-4" />
              Phân ca &amp; Khung giờ 30p
            </button>
          </>
        )}
      </div>

      {/* TAB 1: APPOINTMENTS */}
      {activeTab === 'APPOINTMENTS' && (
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

              {isAdmin && (
                <select
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <option value="ALL">Tất cả chuyên khoa</option>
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
                          <p className="mt-1.5 rounded-lg bg-slate-50 p-2 text-xs text-slate-700">{apt.symptomsNote}</p>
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
                                  onClick={async () => {
                                    await updateAppointmentStatus(apt.id, 'CONFIRMED');
                                    if (isAdmin) await loadAdminData();
                                  }}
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
      )}

      {/* TAB 2: ADMIN DOCTORS CRUD (FR-ADM-03) */}
      {isAdmin && activeTab === 'DOCTORS' && (
        <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Quản lý Tài khoản &amp; Hồ sơ Bác sĩ</h2>
              <p className="text-xs text-slate-500">Thêm bác sĩ mới (mật khẩu mặc định: password), sửa phí khám hoặc khóa tài khoản</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setDoctorModal({
                  mode: 'create',
                  data: {
                    fullName: '',
                    email: '',
                    phone: '',
                    password: 'password',
                    specialtyId: adminSpecialties[0]?.id || 1,
                    degree: 'ThS.BS',
                    experienceYears: 7,
                    consultationFee: 250000,
                    roomNumber: 'P105',
                    bio: '',
                  },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-medical-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-medical-700"
            >
              <Plus className="h-4 w-4" />
              Thêm bác sĩ mới
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Bác sĩ / Email</th>
                  <th className="px-4 py-3.5">Chuyên khoa</th>
                  <th className="px-4 py-3.5">Phòng &amp; KN</th>
                  <th className="px-4 py-3.5">Phí khám</th>
                  <th className="px-4 py-3.5">Slot trống</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminDoctors.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-slate-900">
                        {doc.degree} {doc.fullName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {doc.email} · {doc.phone}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-medical-50 px-2.5 py-0.5 text-xs font-semibold text-medical-700">
                        <Stethoscope className="h-3 w-3" />
                        {doc.specialtyName}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                      <strong>{doc.roomNumber}</strong> · {doc.experienceYears} năm
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-emerald-700">
                      {formatCurrency(doc.consultationFee)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-bold text-slate-700">
                      {doc.openSlotsCount} / {doc.totalSlotsCount}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          doc.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {doc.isActive ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDoctorModal({ mode: 'edit', data: { ...doc } })}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleDoctor(doc.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                            doc.isActive
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {doc.isActive ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                          {doc.isActive ? 'Khóa' : 'Mở'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ADMIN SPECIALTIES CRUD (FR-ADM-02) */}
      {isAdmin && activeTab === 'SPECIALTIES' && (
        <div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Danh mục Chuyên khoa (FR-ADM-02)</h2>
              <p className="text-xs text-slate-500">Không xóa cứng chuyên khoa đang có bác sĩ; dùng chế độ Ẩn/Hiện an toàn</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSpecModal({
                  mode: 'create',
                  data: { code: '', name: '', description: '' },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-medical-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-medical-700"
            >
              <Plus className="h-4 w-4" />
              Thêm chuyên khoa
            </button>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            {adminSpecialties.map((s) => (
              <div
                key={s.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 ${
                  s.isActive ? 'border-slate-200 bg-white' : 'border-rose-200 bg-rose-50/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                      {s.code}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {s.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-extrabold text-slate-900">{s.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-semibold text-slate-600">{s.doctorCount} bác sĩ trực thuộc</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSpecModal({ mode: 'edit', data: { ...s } })}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSpecialty(s.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                        s.isActive ? 'bg-amber-50 text-amber-800 hover:bg-amber-100' : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {s.isActive ? 'Ẩn' : 'Hiện'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SCHEDULES & 30-MIN SLOTS GENERATOR (FR-ADM-04 / UC-18) */}
      {isAdmin && activeTab === 'SCHEDULES' && (
        <div className="mt-4 grid gap-6 lg:grid-cols-12">
          {/* Left: Create Schedule Form */}
          <form
            onSubmit={handleCreateSchedule}
            className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-4"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <CalendarPlus className="h-5 w-5 text-medical-600" />
              Phân ca trực &amp; Sinh 7 slot 30 phút
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tự động sinh 7 khung giờ chuẩn 30 phút (Ca Sáng 08:00–11:30 hoặc Ca Chiều 13:30–17:00) vào SQL Server.
            </p>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Chọn Bác sĩ *</label>
                <select
                  value={schedDoctorId}
                  onChange={(e) => setSchedDoctorId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {adminDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.degree} {d.fullName} ({d.specialtyName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Ngày làm việc *</label>
                <input
                  type="date"
                  required
                  value={schedDate}
                  onChange={(e) => setSchedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Ca trực *</label>
                <select
                  value={schedShift}
                  onChange={(e) => setSchedShift(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="MORNING">Ca Sáng (08:00 – 11:30 · 7 slot 30p)</option>
                  <option value="AFTERNOON">Ca Chiều (13:30 – 17:00 · 7 slot 30p)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={submittingForm}
                className="w-full rounded-xl bg-medical-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-medical-700 disabled:opacity-50"
              >
                {submittingForm ? 'Đang sinh khung giờ...' : 'Tạo ca trực & Sinh 7 slot'}
              </button>
            </div>
          </form>

          {/* Right: Existing Schedules & Individual Slot Lock/Unlock */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Lịch trực &amp; Khóa/Mở khung giờ lẻ</h2>
                <p className="text-xs text-slate-500">
                  Nhấn vào ô khung giờ trống để khóa khi bác sĩ nghỉ đột xuất (ô đã có người đặt sẽ được bảo vệ)
                </p>
              </div>
              <select
                value={schedFilterDoc}
                onChange={(e) => setSchedFilterDoc(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {adminDoctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.degree} {d.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 max-h-[540px] space-y-4 overflow-y-auto pr-1 thin-scrollbar">
              {schedules.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">Bác sĩ này chưa có lịch trực sắp tới.</p>
              ) : (
                schedules.map((ws) => (
                  <div key={ws.id} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        Ngày {ws.workDate} ·{' '}
                        <span className="text-medical-700">
                          {ws.shiftType === 'MORNING' ? 'Ca Sáng (08:00–11:30)' : 'Ca Chiều (13:30–17:00)'}
                        </span>
                      </p>
                      <span className="text-xs font-semibold text-slate-500">Phòng {ws.roomNumber}</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                      {ws.slots.map((slot) => (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => handleToggleSlotLock(slot.id)}
                          title={
                            slot.isBooked
                              ? 'Đã có bệnh nhân đặt'
                              : slot.isLocked
                                ? 'Nhấn để mở lại slot'
                                : 'Nhấn để khóa slot'
                          }
                          className={`rounded-xl border px-2 py-2 text-center text-[11px] font-bold transition ${
                            slot.isBooked
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                              : slot.isLocked
                                ? 'border-rose-300 bg-rose-50 text-rose-700 line-through'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400 hover:bg-amber-50'
                          }`}
                        >
                          {slot.startTime}
                          <span className="block text-[9px] font-semibold no-underline">
                            {slot.isBooked ? 'Đã đặt' : slot.isLocked ? 'Đã khóa' : 'Trống'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Reject / Complete Appointment */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleConfirmAction} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              {actionModal.nextStatus === 'CANCELLED'
                ? 'Từ chối / Hủy lịch hẹn'
                : 'Hoàn thành buổi khám & Ghi chú bác sĩ'}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Lịch hẹn <strong>{actionModal.apt.appointmentCode}</strong> — {actionModal.apt.patientName}
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {actionModal.nextStatus === 'CANCELLED' ? 'Lý do từ chối / hủy *' : 'Ghi chú dặn dò sau khám *'}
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
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Đóng
              </button>
              <button
                type="submit"
                className={`rounded-xl px-4 py-2 text-sm font-bold text-white ${
                  actionModal.nextStatus === 'CANCELLED' ? 'bg-rose-600' : 'bg-medical-600'
                }`}
              >
                Xác nhận
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create/Edit Specialty */}
      {specModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSaveSpecialty} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">
              {specModal.mode === 'create' ? 'Thêm chuyên khoa mới' : 'Chỉnh sửa chuyên khoa'}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Mã chuyên khoa *</label>
                <input
                  type="text"
                  required
                  disabled={specModal.mode === 'edit'}
                  value={specModal.data.code}
                  onChange={(e) => setSpecModal({ ...specModal, data: { ...specModal.data, code: e.target.value } })}
                  placeholder="VD: RANG_HAM_MAT"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm uppercase disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tên chuyên khoa *</label>
                <input
                  type="text"
                  required
                  value={specModal.data.name}
                  onChange={(e) => setSpecModal({ ...specModal, data: { ...specModal.data, name: e.target.value } })}
                  placeholder="VD: Răng - Hàm - Mặt"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Mô tả phạm vi khám</label>
                <textarea
                  rows={3}
                  value={specModal.data.description}
                  onChange={(e) =>
                    setSpecModal({ ...specModal, data: { ...specModal.data, description: e.target.value } })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSpecModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submittingForm}
                className="rounded-xl bg-medical-600 px-4 py-2 text-sm font-bold text-white"
              >
                {submittingForm ? 'Đang lưu...' : 'Lưu chuyên khoa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Create/Edit Doctor */}
      {doctorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveDoctor}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-extrabold text-slate-900">
              {doctorModal.mode === 'create' ? 'Tạo tài khoản & Hồ sơ Bác sĩ mới' : 'Chỉnh sửa hồ sơ Bác sĩ'}
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Họ và tên bác sĩ *</label>
                <input
                  type="text"
                  required
                  value={doctorModal.data.fullName}
                  onChange={(e) =>
                    setDoctorModal({ ...doctorModal, data: { ...doctorModal.data, fullName: e.target.value } })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {doctorModal.mode === 'create' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email đăng nhập *</label>
                  <input
                    type="email"
                    required
                    value={doctorModal.data.email}
                    onChange={(e) =>
                      setDoctorModal({ ...doctorModal, data: { ...doctorModal.data, email: e.target.value } })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Số điện thoại *</label>
                <input
                  type="tel"
                  required
                  value={doctorModal.data.phone}
                  onChange={(e) =>
                    setDoctorModal({ ...doctorModal, data: { ...doctorModal.data, phone: e.target.value } })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Chuyên khoa *</label>
                <select
                  value={doctorModal.data.specialtyId}
                  onChange={(e) =>
                    setDoctorModal({
                      ...doctorModal,
                      data: { ...doctorModal.data, specialtyId: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {adminSpecialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Học vị / Học hàm *</label>
                <input
                  type="text"
                  required
                  value={doctorModal.data.degree}
                  onChange={(e) =>
                    setDoctorModal({ ...doctorModal, data: { ...doctorModal.data, degree: e.target.value } })
                  }
                  placeholder="BS.CKI / BS.CKII / ThS.BS / TS.BS"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Số năm kinh nghiệm *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={doctorModal.data.experienceYears}
                  onChange={(e) =>
                    setDoctorModal({
                      ...doctorModal,
                      data: { ...doctorModal.data, experienceYears: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phí khám (VNĐ) *</label>
                <input
                  type="number"
                  step={10000}
                  min={0}
                  required
                  value={doctorModal.data.consultationFee}
                  onChange={(e) =>
                    setDoctorModal({
                      ...doctorModal,
                      data: { ...doctorModal.data, consultationFee: Number(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phòng khám *</label>
                <input
                  type="text"
                  required
                  value={doctorModal.data.roomNumber}
                  onChange={(e) =>
                    setDoctorModal({ ...doctorModal, data: { ...doctorModal.data, roomNumber: e.target.value } })
                  }
                  placeholder="P105"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Tiểu sử chuyên môn</label>
                <textarea
                  rows={3}
                  value={doctorModal.data.bio}
                  onChange={(e) =>
                    setDoctorModal({ ...doctorModal, data: { ...doctorModal.data, bio: e.target.value } })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDoctorModal(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submittingForm}
                className="rounded-xl bg-medical-600 px-4 py-2 text-sm font-bold text-white"
              >
                {submittingForm ? 'Đang lưu...' : 'Lưu hồ sơ bác sĩ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

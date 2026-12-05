import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../api/client';
import { DEMO_USERS, getNext7Days } from '../data/mockData';

const ClinicContext = createContext(null);

export function ClinicProvider({ children }) {
  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [manageAppointments, setManageAppointments] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [bookingDraft, setBookingDraft] = useState({
    doctorId: 5,
    symptomsNote: '',
    source: 'DIRECT',
  });
  const [toast, setToast] = useState(null);
  const currentUserRef = useRef(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const days = useMemo(() => getNext7Days(), []);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
    }, 3400);
  }, []);

  const refreshPublicData = useCallback(async () => {
    try {
      const [specRes, docRes] = await Promise.all([api.getSpecialties(), api.getDoctors()]);
      setSpecialties(specRes.data || []);
      setDoctors(docRes.data || []);
      setBackendConnected(true);
    } catch (err) {
      setBackendConnected(false);
      console.error('[Frontend] Không tải được dữ liệu công khai từ Backend:', err.message);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const refreshMyAppointments = useCallback(async () => {
    if (!getStoredToken()) {
      setAppointments([]);
      return;
    }
    try {
      const res = await api.getMyAppointments();
      setAppointments(res.data || []);
    } catch {
      setAppointments([]);
    }
  }, []);

  const refreshManageAppointments = useCallback(async (userObj) => {
    const activeUser = userObj || currentUserRef.current;
    if (!getStoredToken() || !activeUser || !['DOCTOR', 'ADMIN'].includes(activeUser.role)) {
      setManageAppointments([]);
      return;
    }
    try {
      const res = await api.getManageAppointments();
      setManageAppointments(res.data || []);
    } catch {
      setManageAppointments([]);
    }
  }, []);

  // Khởi tạo dữ liệu thật từ Backend + SQL Server (chỉ chạy đúng 1 lần khi mount)
  useEffect(() => {
    refreshPublicData();
    const restoreSession = async () => {
      if (!getStoredToken()) return;
      try {
        const res = await api.getMe();
        currentUserRef.current = res.user;
        setCurrentUser(res.user);
        await refreshMyAppointments();
        if (['DOCTOR', 'ADMIN'].includes(res.user?.role)) {
          await refreshManageAppointments(res.user);
        }
      } catch {
        setStoredToken('');
        currentUserRef.current = null;
        setCurrentUser(null);
      }
    };
    restoreSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDoctorSlots = useCallback(async (doctorId, date) => {
    const res = await api.getDoctorSlots(doctorId, date);
    return res.data || [];
  }, []);

  const loginDemoUser = async (email, password) => {
    try {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      setCurrentUser(res.user);
      await refreshMyAppointments();
      if (['DOCTOR', 'ADMIN'].includes(res.user.role)) {
        await refreshManageAppointments(res.user);
      } else {
        setManageAppointments([]);
      }
      showToast(`Đăng nhập thành công: ${res.user.fullName} (${res.user.roleLabel})`, 'success');
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  // Chuyển nhanh tài khoản demo bằng cách gọi thật POST /api/auth/login lên SQL Server!
  const switchRoleQuick = async (email) => {
    const res = await loginDemoUser(email, 'password');
    if (!res.ok) {
      showToast(res.error || 'Không thể đăng nhập tài khoản mẫu.', 'info');
    }
    return res;
  };

  const registerPatient = async ({ fullName, email, phone, password, dateOfBirth, gender }) => {
    try {
      const res = await api.register({ fullName, email, phone, password, dateOfBirth, gender });
      setStoredToken(res.token);
      setCurrentUser(res.user);
      await refreshMyAppointments();
      showToast(`Đăng ký thành công! Chào mừng ${res.user.fullName}.`, 'success');
      return { ok: true, user: res.user };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const logout = () => {
    setStoredToken('');
    setCurrentUser(null);
    setAppointments([]);
    setManageAppointments([]);
    showToast('Bạn đã đăng xuất khỏi hệ thống.', 'info');
  };

  const bookAppointment = async ({ doctorId, timeSlotId, symptomsNote, source = 'DIRECT' }) => {
    try {
      const res = await api.createAppointment({
        doctorId: Number(doctorId),
        timeSlotId: Number(timeSlotId),
        symptomsNote,
        source,
      });
      await Promise.all([refreshMyAppointments(), refreshPublicData()]);
      if (currentUser && ['DOCTOR', 'ADMIN'].includes(currentUser.role)) {
        await refreshManageAppointments(currentUser);
      }
      showToast(res.message || `Đặt lịch thành công: ${res.data?.appointmentCode}`, 'success');
      return { ok: true, appointment: res.data };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const cancelAppointment = async (appointmentId, reason) => {
    try {
      const res = await api.cancelAppointment(appointmentId, reason);
      await Promise.all([refreshMyAppointments(), refreshPublicData()]);
      if (currentUser && ['DOCTOR', 'ADMIN'].includes(currentUser.role)) {
        await refreshManageAppointments(currentUser);
      }
      showToast(res.message || 'Đã hủy lịch hẹn và mở lại khung giờ.', 'info');
      return { ok: true };
    } catch (err) {
      showToast(err.message, 'info');
      return { ok: false, error: err.message };
    }
  };

  const updateAppointmentStatus = async (appointmentId, nextStatus, noteOrReason = '') => {
    try {
      const payload =
        nextStatus === 'CANCELLED'
          ? { status: nextStatus, cancelReason: noteOrReason }
          : { status: nextStatus, doctorNote: noteOrReason };
      const res = await api.updateAppointmentStatus(appointmentId, payload);
      await Promise.all([refreshManageAppointments(currentUser), refreshMyAppointments(), refreshPublicData()]);
      showToast(res.message || 'Đã cập nhật trạng thái lịch hẹn.', nextStatus === 'CANCELLED' ? 'info' : 'success');
      return { ok: true };
    } catch (err) {
      showToast(err.message, 'info');
      return { ok: false, error: err.message };
    }
  };

  const consultAI = async (symptomText, sessionToken) => {
    const res = await api.consultAI(symptomText, sessionToken);
    return res;
  };

  const value = {
    specialties,
    doctors,
    days,
    appointments,
    manageAppointments,
    users: DEMO_USERS,
    currentUser,
    loadingPublic,
    backendConnected,
    isAIChatOpen,
    setIsAIChatOpen,
    bookingDraft,
    setBookingDraft,
    toast,
    showToast,
    fetchDoctorSlots,
    refreshPublicData,
    refreshMyAppointments,
    refreshManageAppointments,
    bookAppointment,
    cancelAppointment,
    updateAppointmentStatus,
    loginDemoUser,
    switchRoleQuick,
    registerPatient,
    logout,
    consultAI,
  };

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
}

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}

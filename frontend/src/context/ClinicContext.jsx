import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  DEMO_USERS,
  DOCTORS,
  SPECIALTIES,
  generateInitialAppointments,
  generateInitialSlots,
  getNext7Days,
} from '../data/mockData';

const ClinicContext = createContext(null);

export function ClinicProvider({ children }) {
  const initialData = useMemo(() => {
    const slots = generateInitialSlots();
    const appointments = generateInitialAppointments(slots);
    return { slots, appointments };
  }, []);

  const [slots, setSlots] = useState(initialData.slots);
  const [appointments, setAppointments] = useState(initialData.appointments);
  const [users, setUsers] = useState(DEMO_USERS);
  const [currentUser, setCurrentUser] = useState(DEMO_USERS[0]); // Mặc định đăng nhập Bệnh nhân Nguyễn Văn An để test mượt
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [bookingDraft, setBookingDraft] = useState({
    doctorId: 5,
    symptomsNote: '',
    source: 'DIRECT',
  });
  const [toast, setToast] = useState(null);

  const days = useMemo(() => getNext7Days(), []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3200 ? null : prev));
    }, 3400);
  };

  // Đặt lịch khám bệnh (mô phỏng BR-01, BR-02 và khóa khung giờ 30 phút)
  const bookAppointment = ({ doctorId, timeSlotId, symptomsNote, patientName, patientPhone, source = 'DIRECT' }) => {
    const targetSlot = slots.find((s) => s.id === timeSlotId);
    if (!targetSlot) {
      return { ok: false, error: 'Không tìm thấy khung giờ khám.' };
    }
    if (targetSlot.isBooked || targetSlot.isLocked) {
      return { ok: false, error: 'Khung giờ này vừa có người đặt (BR-01). Vui lòng chọn khung giờ trống khác.' };
    }

    const activePatientId = currentUser?.role === 'PATIENT' ? currentUser.id : 18;
    const duplicatePersonal = appointments.find(
      (apt) =>
        apt.patientId === activePatientId &&
        apt.workDate === targetSlot.workDate &&
        apt.startTime === targetSlot.startTime &&
        (apt.status === 'PENDING' || apt.status === 'CONFIRMED')
    );
    if (duplicatePersonal) {
      return {
        ok: false,
        error: `Bạn đã có lịch hẹn ${duplicatePersonal.appointmentCode} trùng khung giờ ${targetSlot.startTime} ngày ${targetSlot.workDate} (BR-02).`,
      };
    }

    const doctor = DOCTORS.find((d) => d.id === Number(doctorId));
    if (!doctor) {
      return { ok: false, error: 'Không tìm thấy thông tin bác sĩ.' };
    }

    const compactDate = targetSlot.workDate.replaceAll('-', '');
    const seq = String(appointments.length + 1).padStart(4, '0');
    const newApt = {
      id: `apt-${Date.now()}`,
      appointmentCode: `AP${compactDate}-${seq}`,
      patientId: activePatientId,
      patientName: patientName?.trim() || currentUser?.fullName || 'Nguyễn Văn An',
      patientPhone: patientPhone?.trim() || currentUser?.phone || '0912000001',
      doctorId: doctor.id,
      doctorName: `${doctor.degree} ${doctor.fullName}`,
      specialtyCode: doctor.specialtyCode,
      specialtyName: doctor.specialtyName,
      roomNumber: doctor.roomNumber,
      timeSlotId: targetSlot.id,
      workDate: targetSlot.workDate,
      startTime: targetSlot.startTime,
      endTime: targetSlot.endTime,
      consultationFee: doctor.consultationFee,
      symptomsNote: symptomsNote.trim(),
      status: 'PENDING',
      source,
      doctorNote: null,
      cancelReason: null,
      createdAt: 'Vừa xong',
    };

    setSlots((prev) => prev.map((s) => (s.id === targetSlot.id ? { ...s, isBooked: true } : s)));
    setAppointments((prev) => [newApt, ...prev]);
    showToast(`Đặt lịch thành công! Mã lịch hẹn: ${newApt.appointmentCode}`, 'success');
    return { ok: true, appointment: newApt };
  };

  // Hủy lịch hẹn (BR-05: tự động giải phóng khung giờ 30 phút)
  const cancelAppointment = (appointmentId, reason) => {
    const target = appointments.find((a) => a.id === appointmentId);
    if (!target) return;

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              status: 'CANCELLED',
              cancelReason: reason?.trim() || 'Người dùng chủ động hủy lịch',
            }
          : a
      )
    );
    setSlots((prev) => prev.map((s) => (s.id === target.timeSlotId ? { ...s, isBooked: false } : s)));
    showToast(`Đã hủy lịch ${target.appointmentCode} và giải phóng khung giờ ${target.startTime}.`, 'info');
  };

  // Bác sĩ / Quản trị viên duyệt, hoàn thành hoặc từ chối lịch hẹn
  const updateAppointmentStatus = (appointmentId, nextStatus, noteOrReason = '') => {
    const target = appointments.find((a) => a.id === appointmentId);
    if (!target) return;

    setAppointments((prev) =>
      prev.map((a) => {
        if (a.id !== appointmentId) return a;
        if (nextStatus === 'CANCELLED') {
          return {
            ...a,
            status: 'CANCELLED',
            cancelReason: noteOrReason.trim() || 'Từ chối / Hủy bởi phòng khám',
          };
        }
        if (nextStatus === 'COMPLETED') {
          return {
            ...a,
            status: 'COMPLETED',
            doctorNote: noteOrReason.trim() || 'Đã hoàn thành buổi khám. Hẹn tái khám sau 2 tuần nếu còn triệu chứng.',
          };
        }
        return {
          ...a,
          status: nextStatus,
          doctorNote: noteOrReason.trim() || a.doctorNote || 'Lịch hẹn đã được phòng khám xác nhận.',
        };
      })
    );

    if (nextStatus === 'CANCELLED') {
      setSlots((prev) => prev.map((s) => (s.id === target.timeSlotId ? { ...s, isBooked: false } : s)));
    }

    const labelMap = {
      CONFIRMED: 'Đã duyệt xác nhận lịch hẹn',
      COMPLETED: 'Đã đánh dấu hoàn thành buổi khám',
      CANCELLED: 'Đã từ chối lịch hẹn và mở lại khung giờ',
    };
    showToast(`${labelMap[nextStatus] || 'Đã cập nhật'} (${target.appointmentCode}).`, nextStatus === 'CANCELLED' ? 'info' : 'success');
  };

  const loginDemoUser = (email, password) => {
    const found = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { ok: false, error: 'Email không tồn tại trong danh sách tài khoản mẫu.' };
    }
    if (!password || password.length < 4) {
      return { ok: false, error: 'Vui lòng nhập mật khẩu (tài khoản mẫu dùng mật khẩu: password).' };
    }
    setCurrentUser(found);
    showToast(`Đăng nhập thành công với vai trò ${found.roleLabel} (${found.fullName}).`, 'success');
    return { ok: true, user: found };
  };

  const switchRoleQuick = (userId) => {
    const found = users.find((u) => u.id === userId);
    if (found) {
      setCurrentUser(found);
      showToast(`Đã chuyển phiên sang: ${found.fullName} (${found.roleLabel})`, 'info');
    }
  };

  const registerPatient = ({ fullName, email, phone, dateOfBirth, gender }) => {
    const exists = users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase() || u.phone === phone.trim());
    if (exists) {
      return { ok: false, error: 'Email hoặc số điện thoại này đã được đăng ký.' };
    }
    const newUser = {
      id: Date.now(),
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role: 'PATIENT',
      roleLabel: 'Bệnh nhân',
      dateOfBirth: dateOfBirth || '2000-01-01',
      gender: gender || 'Nam',
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    showToast(`Đăng ký thành công! Chào mừng ${newUser.fullName}.`, 'success');
    return { ok: true, user: newUser };
  };

  const logout = () => {
    setCurrentUser(null);
    showToast('Bạn đã đăng xuất khỏi hệ thống.', 'info');
  };

  const value = {
    specialties: SPECIALTIES,
    doctors: DOCTORS,
    days,
    slots,
    appointments,
    users,
    currentUser,
    isAIChatOpen,
    setIsAIChatOpen,
    bookingDraft,
    setBookingDraft,
    toast,
    showToast,
    bookAppointment,
    cancelAppointment,
    updateAppointmentStatus,
    loginDemoUser,
    switchRoleQuick,
    registerPatient,
    logout,
  };

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
}

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}

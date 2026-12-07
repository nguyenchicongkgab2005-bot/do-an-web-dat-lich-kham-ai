const TOKEN_KEY = 'medai_clinic_jwt';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let payload = {};
  try {
    payload = await res.json();
  } catch {
    payload = {};
  }

  if (!res.ok) {
    const err = new Error(payload.message || `Lỗi máy chủ (HTTP ${res.status})`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

export const api = {
  health: () => request('/health'),
  getSpecialties: () => request('/specialties'),
  getDoctors: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/doctors${qs ? `?${qs}` : ''}`);
  },
  getDoctorSlots: (doctorId, date) => {
    const qs = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/doctors/${doctorId}/slots${qs}`);
  },
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (body) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getMe: () => request('/auth/me'),
  updateProfile: (body) =>
    request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  changePassword: (body) =>
    request('/auth/change-password', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  createAppointment: (body) =>
    request('/appointments', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getMyAppointments: () => request('/appointments/my'),
  getManageAppointments: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/appointments/manage${qs ? `?${qs}` : ''}`);
  },
  cancelAppointment: (id, reason) =>
    request(`/appointments/${id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),
  updateAppointmentStatus: (id, body) =>
    request(`/appointments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  consultAI: (symptomText, sessionToken) =>
    request('/ai/consult', {
      method: 'POST',
      body: JSON.stringify({ symptomText, sessionToken }),
    }),

  // Admin G3.3 endpoints
  adminGetDashboard: () => request('/admin/dashboard'),
  adminGetSpecialties: () => request('/admin/specialties'),
  adminCreateSpecialty: (body) =>
    request('/admin/specialties', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateSpecialty: (id, body) =>
    request(`/admin/specialties/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminToggleSpecialty: (id) =>
    request(`/admin/specialties/${id}/toggle`, { method: 'PATCH' }),
  adminGetDoctors: () => request('/admin/doctors'),
  adminCreateDoctor: (body) =>
    request('/admin/doctors', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateDoctor: (id, body) =>
    request(`/admin/doctors/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminToggleDoctor: (id) =>
    request(`/admin/doctors/${id}/toggle`, { method: 'PATCH' }),
  adminGetSchedules: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/schedules${qs ? `?${qs}` : ''}`);
  },
  adminCreateSchedule: (body) =>
    request('/admin/schedules', { method: 'POST', body: JSON.stringify(body) }),
  adminToggleSlotLock: (slotId) =>
    request(`/admin/slots/${slotId}/toggle-lock`, { method: 'PATCH' }),
  adminReindexRAG: () => request('/admin/ai/reindex', { method: 'POST' }),
};

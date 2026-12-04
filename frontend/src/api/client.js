const TOKEN_KEY = 'medai_clinic_jwt';
const API_BASE = '/api';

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
};

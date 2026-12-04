import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export default function AuthPage() {
  const { users, loginDemoUser, registerPatient, switchRoleQuick } = useClinic();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('nguyenvanan@gmail.com');
  const [password, setPassword] = useState('password');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1999-05-15');
  const [gender, setGender] = useState('Nam');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await loginDemoUser(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.user.role === 'DOCTOR' || res.user.role === 'ADMIN') {
      navigate('/manage');
    } else {
      navigate('/appointments');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await registerPatient({ fullName, email, phone, password, dateOfBirth, gender });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/appointments');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Login / Register Form */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="flex rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                mode === 'login' ? 'bg-white text-medical-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                mode === 'register' ? 'bg-white text-medical-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Đăng ký Bệnh nhân
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email đăng nhập</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none focus:ring-2 focus:ring-medical-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none focus:ring-2 focus:ring-medical-100"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-medical-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-medical-700 disabled:opacity-50"
              >
                {submitting ? 'Đang xác thực SQL Server...' : 'Đăng nhập hệ thống (JWT + bcrypt)'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Minh Tuấn"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="minhtuan@gmail.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Số điện thoại *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912345678"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Ngày sinh</label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Giới tính</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Mật khẩu *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-medical-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-medical-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-medical-700"
              >
                Tạo tài khoản Bệnh nhân (PATIENT)
              </button>
            </form>
          )}
        </div>

        {/* Right: Demo Accounts from seed.sql */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-sky-200 bg-sky-50/70 p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <KeyRound className="h-5 w-5 text-medical-600" />
              Tài khoản mẫu đồng bộ seed.sql
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Mật khẩu kiểm thử chung: <code className="rounded bg-white px-1.5 py-0.5 font-bold">password</code>.
              Nhấn 1 chạm để đăng nhập ngay theo vai trò:
            </p>

            <div className="mt-4 space-y-2.5">
              {users.slice(0, 4).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={async () => {
                    setError('');
                    const res = await switchRoleQuick(u.email);
                    if (res?.ok) {
                      navigate(u.role === 'PATIENT' ? '/appointments' : '/manage');
                    } else if (res?.error) {
                      setError(res.error);
                    }
                  }}
                  className="flex w-full items-center justify-between rounded-2xl border border-sky-200/80 bg-white p-3.5 text-left shadow-sm transition hover:border-medical-400 hover:bg-medical-50/50"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <span className="rounded-lg bg-medical-50 px-2.5 py-1 text-[11px] font-bold text-medical-700">
                    {u.role}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
            <p className="flex items-center gap-1.5 font-bold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Bảo mật xác thực (SRS NFR-SEC-01 &amp; 02)
            </p>
            <p className="mt-1.5 leading-relaxed">
              Ở giai đoạn tích hợp Backend (G3.1), mật khẩu sẽ được băm một chiều bằng <code>bcrypt</code> và cấp
              phát <code>JWT Bearer Token</code> phân quyền 3 vai trò <code>PATIENT</code>, <code>DOCTOR</code>,{' '}
              <code>ADMIN</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

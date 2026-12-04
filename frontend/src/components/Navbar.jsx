import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bot,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  Home,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Stethoscope,
  UserCircle2,
  UserCog,
  X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import ProfileModal from './ProfileModal';

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', icon: Home, end: true },
  { to: '/booking', label: 'Đặt lịch khám', icon: CalendarClock },
  { to: '/appointments', label: 'Lịch hẹn của tôi', icon: CalendarCheck },
  { to: '/manage', label: 'Quản lý BS / Admin', icon: ShieldCheck },
  { to: '/ai-consult', label: 'AI Tư vấn', icon: Bot },
];

export default function Navbar() {
  const { currentUser, users, switchRoleQuick, logout, manageAppointments } = useClinic();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const pendingCount = manageAppointments.filter((a) => a.status === 'PENDING').length;

  const roleBadgeColor = {
    PATIENT: 'bg-sky-100 text-sky-700',
    DOCTOR: 'bg-emerald-100 text-emerald-700',
    ADMIN: 'bg-indigo-100 text-indigo-700',
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-medical-600 to-cyan-500 text-white shadow-sm shadow-sky-200 transition-transform group-hover:scale-105">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">MedAI</span>
              <span className="rounded-md bg-medical-50 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-medical-700">
                Clinic
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">Đặt lịch khám &amp; AI tư vấn</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-medical-50 text-medical-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              {to === '/manage' && pendingCount > 0 && (
                <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right User / Auth controls */}
        <div className="hidden items-center gap-2 lg:flex">
          {currentUser ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left transition hover:border-medical-300 hover:bg-white"
              >
                <UserCircle2 className="h-5 w-5 text-medical-600" />
                <div className="leading-tight">
                  <p className="max-w-[140px] truncate text-xs font-semibold text-slate-800">
                    {currentUser.fullName}
                  </p>
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      roleBadgeColor[currentUser.role] || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {currentUser.roleLabel}
                  </span>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {roleMenuOpen && (
                <div
                  onMouseLeave={() => setRoleMenuOpen(false)}
                  className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
                >
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Chuyển nhanh vai trò Mockup
                    </p>
                  </div>
                  <div className="mt-1 space-y-1">
                    {users.slice(0, 4).map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={async () => {
                          setRoleMenuOpen(false);
                          const res = await switchRoleQuick(u.email);
                          if (res?.ok && (u.role === 'DOCTOR' || u.role === 'ADMIN')) navigate('/manage');
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition ${
                          currentUser.id === u.id
                            ? 'bg-medical-50 font-semibold text-medical-700'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div>
                          <p className="font-semibold">{u.fullName}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </div>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            roleBadgeColor[u.role]
                          }`}
                        >
                          {u.role}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 space-y-1.5 px-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRoleMenuOpen(false);
                        setProfileOpen(true);
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-medical-50 px-2.5 py-1.5 text-xs font-semibold text-medical-700 hover:bg-medical-100"
                    >
                      <UserCog className="h-3.5 w-3.5" />
                      Hồ sơ cá nhân &amp; Đổi mật khẩu
                    </button>
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to="/auth"
                        onClick={() => setRoleMenuOpen(false)}
                        className="flex-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-center text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        Trang Đăng nhập / ĐK
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setRoleMenuOpen(false);
                        }}
                        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Thoát
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="flex items-center gap-1.5 rounded-xl bg-medical-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-medical-700"
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập / Đăng ký
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Mở menu điều hướng"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 lg:hidden">
          <div className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-medical-50 text-medical-700' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                {to === '/manage' && pendingCount > 0 && (
                  <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3">
            {currentUser ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{currentUser.fullName}</p>
                  <p className="text-xs text-slate-500">{currentUser.roleLabel}</p>
                </div>
                <div className="flex gap-2">
                  <Link
                    to="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-medical-50 px-3 py-1.5 text-xs font-semibold text-medical-700"
                  >
                    Đổi tài khoản
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600"
                  >
                    Thoát
                  </button>
                </div>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-xl bg-medical-600 py-2.5 text-center text-sm font-semibold text-white"
              >
                Đăng nhập / Đăng ký
              </Link>
            )}
          </div>
        </div>
      )}
      {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} />}
    </header>
  );
}

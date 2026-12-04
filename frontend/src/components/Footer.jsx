import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, ShieldAlert, Stethoscope } from 'lucide-react';
import { CLINIC_INFO, MEDICAL_DISCLAIMER } from '../data/mockData';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-medical-600 text-white">
                <Stethoscope className="h-5 w-5" />
              </div>
              <span className="text-lg font-extrabold text-slate-900">{CLINIC_INFO.name}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Hệ thống đặt lịch khám ngoại trú trực tuyến 24/7 tích hợp Trợ lý AI phân loại 8 chuyên khoa &amp;
              gợi ý bác sĩ theo khung giờ thực tế.
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{MEDICAL_DISCLAIMER}</span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900">Thông tin liên hệ</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-medical-600" />
                <span>{CLINIC_INFO.address}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-medical-600" />
                <span>
                  Hotline: <strong className="text-slate-800">{CLINIC_INFO.hotline}</strong> (Cấp cứu: 115)
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-medical-600" />
                <span>{CLINIC_INFO.email}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-medical-600" />
                <span>
                  {CLINIC_INFO.workingDays}: Sáng {CLINIC_INFO.morningShift} | Chiều {CLINIC_INFO.afternoonShift}
                </span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900">Điều hướng nhanh</h4>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <Link to="/" className="text-slate-600 hover:text-medical-600">
                Trang chủ &amp; 8 Chuyên khoa
              </Link>
              <Link to="/booking" className="text-slate-600 hover:text-medical-600">
                Đặt lịch khám bệnh
              </Link>
              <Link to="/appointments" className="text-slate-600 hover:text-medical-600">
                Lịch hẹn của tôi
              </Link>
              <Link to="/manage" className="text-slate-600 hover:text-medical-600">
                Quản lý Bác sĩ / Admin
              </Link>
              <Link to="/ai-consult" className="text-slate-600 hover:text-medical-600">
                Trợ lý AI tư vấn
              </Link>
              <Link to="/auth" className="text-slate-600 hover:text-medical-600">
                Đăng nhập / Đăng ký
              </Link>
            </div>
            <p className="mt-5 text-xs text-slate-400">
              Đồ án Cơ sở 2 — Mốc G2.2 Mockup tương tác (React + Vite + Tailwind CSS).
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

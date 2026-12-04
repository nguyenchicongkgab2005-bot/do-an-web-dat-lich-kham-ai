import React from 'react';
import { Bot, Cpu, Database, FileSearch, ShieldAlert } from 'lucide-react';
import AIChatPanel from '../components/AIChatPanel';
import { useClinic } from '../context/ClinicContext';

export default function AIConsultPage() {
  const { specialties } = useClinic();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Full Chat Panel */}
        <div className="flex h-[78vh] min-h-[600px] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
          <div className="flex items-center justify-between bg-gradient-to-r from-medical-700 to-cyan-600 px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <Bot className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-base font-extrabold sm:text-lg">
                  Trợ lý AI Tư vấn Triệu chứng &amp; Định hướng Chuyên khoa
                </h1>
                <p className="text-xs text-sky-100">
                  Mô phỏng luồng Hybrid AI: Red-Flag 115 → Scikit-learn (8 khoa) → RAG → Gemini API
                </p>
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1">
            <AIChatPanel compact={false} />
          </div>
        </div>

        {/* Right Architecture & Specialties Info */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              Quy trình xử lý AI (SRS Mục 3)
            </h2>
            <ol className="mt-4 space-y-3 text-xs text-slate-600">
              <li className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <ShieldAlert className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-bold text-slate-800">1. Sàng lọc cấp cứu (Red-Flag 115)</p>
                  <p className="mt-0.5">Phát hiện đau ngực dữ dội, khó thở cấp, đột quỵ, co giật để cảnh báo gọi 115 ngay.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-medical-600">
                  <Cpu className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-bold text-slate-800">2. Phân loại Scikit-learn (8 chuyên khoa)</p>
                  <p className="mt-0.5">Mô hình TF-IDF huấn luyện trên bộ 392 mẫu triệu chứng tiếng Việt đã làm sạch.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                  <FileSearch className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-bold text-slate-800">3. Truy xuất RAG + Gemini API</p>
                  <p className="mt-0.5">Trích xuất ngữ cảnh từ <code>clinic_info.md</code>, <code>specialties_guide.json</code>, <code>faq_booking.json</code>.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Database className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-bold text-slate-800">4. Gợi ý bác sĩ có lịch trống thực tế</p>
                  <p className="mt-0.5">Hiển thị bác sĩ thuộc chuyên khoa dự đoán kèm nút &quot;Đặt lịch ngay&quot; điền sẵn triệu chứng.</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
              8 Chuyên khoa AI hỗ trợ phân loại
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {specialties.map((s) => (
                <span
                  key={s.code}
                  className={`rounded-xl border px-2.5 py-1 text-xs font-semibold ${s.bgSoft}`}
                >
                  {s.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

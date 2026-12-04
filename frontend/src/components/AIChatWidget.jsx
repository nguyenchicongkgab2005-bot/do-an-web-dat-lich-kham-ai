import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bot, Maximize2, Sparkles, X } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import AIChatPanel from './AIChatPanel';

export default function AIChatWidget() {
  const { isAIChatOpen, setIsAIChatOpen } = useClinic();
  const location = useLocation();

  // Ẩn nút nổi khi đang ở trang toàn màn hình /ai-consult
  if (location.pathname === '/ai-consult') return null;

  return (
    <>
      {/* Floating Chat Drawer */}
      {isAIChatOpen && (
        <div className="fixed bottom-20 right-4 z-50 flex h-[76vh] max-h-[640px] w-[calc(100vw-2rem)] max-w-[440px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:right-6">
          <div className="flex items-center justify-between bg-gradient-to-r from-medical-700 to-cyan-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">Trợ lý AI Tư vấn Triệu chứng</h3>
                <p className="text-[11px] text-sky-100">Phân loại 8 chuyên khoa &amp; Gợi ý bác sĩ</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/ai-consult"
                onClick={() => setIsAIChatOpen(false)}
                title="Mở toàn màn hình"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setIsAIChatOpen(false)}
                title="Đóng khung chat"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1">
            <AIChatPanel compact />
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsAIChatOpen((v) => !v)}
        className="fixed bottom-5 right-4 z-50 flex items-center gap-2.5 rounded-full bg-gradient-to-r from-medical-600 to-cyan-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition hover:scale-105 hover:from-medical-700 hover:to-cyan-700 sm:right-6"
      >
        <span className="relative flex h-6 w-6 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/50 opacity-75" />
          <Sparkles className="relative h-5 w-5" />
        </span>
        <span>{isAIChatOpen ? 'Đóng AI Tư vấn' : 'AI Tư vấn triệu chứng'}</span>
      </button>
    </>
  );
}

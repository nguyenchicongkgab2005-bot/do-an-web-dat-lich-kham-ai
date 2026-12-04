import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  PhoneCall,
  Send,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { formatCurrency } from '../data/mockData';
import { QUICK_SYMPTOM_PROMPTS } from '../utils/aiMockEngine';

const WELCOME_MESSAGE = {
  id: 'welcome',
  sender: 'ai',
  isWelcome: true,
  text: 'Xin chào! Tôi là Trợ lý AI của MedAI Clinic. Hãy mô tả triệu chứng của bạn bằng tiếng Việt (ví dụ: đau họng kèm nghẹt mũi, ợ chua đau thượng vị, đau nửa đầu mất ngủ...), tôi sẽ giúp định hướng đúng 1 trong 8 chuyên khoa và gợi ý bác sĩ có lịch trống gần nhất.',
};

export default function AIChatPanel({ compact = false, onNavigateBooking }) {
  const { consultAI, setBookingDraft, setIsAIChatOpen } = useClinic();
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sessionToken, setSessionToken] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (customText) => {
    const query = (customText ?? input).trim();
    if (!query || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await consultAI(query, sessionToken);
      if (res.sessionToken) setSessionToken(res.sessionToken);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          querySource: query,
          result: res.data,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          isWelcome: true,
          text: `Không thể kết nối máy chủ AI/Backend: ${err.message}. Bạn vẫn có thể chọn bác sĩ trực tiếp ở mục Đặt lịch khám.`,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleBookNow = (doctor, symptomText) => {
    setBookingDraft({
      doctorId: doctor.id,
      symptomsNote: symptomText || '',
      source: 'AI_SUGGESTION',
    });
    setIsAIChatOpen(false);
    if (onNavigateBooking) onNavigateBooking();
    navigate(`/booking/${doctor.id}`);
  };

  return (
    <div className="flex h-full flex-col bg-slate-50/70">
      {/* Quick prompts bar */}
      <div className="border-b border-slate-200 bg-white px-4 py-2.5">
        <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-medical-600" />
          Triệu chứng thử nhanh (Mockup AI)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_SYMPTOM_PROMPTS.slice(0, compact ? 4 : 6).map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              className="rounded-full border border-sky-200 bg-sky-50/80 px-2.5 py-1 text-left text-xs font-medium text-sky-800 transition hover:border-medical-400 hover:bg-sky-100"
            >
              {prompt.length > (compact ? 42 : 54) ? `${prompt.slice(0, compact ? 42 : 54)}...` : prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Messages area */}
      <div className="thin-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((msg) => {
          if (msg.sender === 'user') {
            return (
              <div key={msg.id} className="flex justify-end gap-2">
                <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-medical-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">
                  {msg.text}
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                  <User className="h-4 w-4" />
                </div>
              </div>
            );
          }

          if (msg.isWelcome) {
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-medical-600 to-cyan-500 text-white shadow-sm">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-700 shadow-sm">
                  {msg.text}
                </div>
              </div>
            );
          }

          const { result } = msg;

          // Emergency 115 Card
          if (result.isEmergency) {
            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div className="max-w-[92%] space-y-3 rounded-2xl rounded-tl-sm border-2 border-rose-300 bg-rose-50 p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-rose-700">
                    <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold uppercase text-white">
                      Cảnh báo cấp cứu 115
                    </span>
                    <span className="text-xs font-semibold">Red-Flag Safety Filter</span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-rose-900">{result.adviceText}</p>
                  <ul className="space-y-1.5 text-xs text-rose-800">
                    {result.emergencyActions.map((act) => (
                      <li key={act} className="flex items-start gap-1.5">
                        <PhoneCall className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href="tel:115"
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
                  >
                    <PhoneCall className="h-4 w-4" />
                    Gọi cấp cứu 115 ngay
                  </a>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-medical-600 to-cyan-500 text-white shadow-sm">
                <Bot className="h-4 w-4" />
              </div>

              <div className="max-w-[92%] flex-1 space-y-3 rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 shadow-sm">
                {/* Classification & RAG metadata badges */}
                <div className="flex flex-wrap items-center gap-2">
                  {result.predictedSpecialty && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-medical-50 px-2.5 py-1 text-xs font-bold text-medical-700 border border-medical-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Gợi ý chuyên khoa: {result.predictedSpecialty.name}
                    </span>
                  )}
                  {result.confidence && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Độ tin cậy ML: {Math.round(result.confidence * 100)}%
                    </span>
                  )}
                  {result.ragSources?.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      <FileText className="h-3 w-3" />
                      RAG: {result.ragSources.slice(0, 2).join(', ')}
                    </span>
                  )}
                </div>

                {/* Main advice text */}
                <p className="text-sm leading-relaxed text-slate-700">
                  {result.adviceText.split('**').map((part, idx) =>
                    idx % 2 === 1 ? (
                      <strong key={idx} className="font-semibold text-slate-900">
                        {part}
                      </strong>
                    ) : (
                      part
                    )
                  )}
                </p>

                {/* Preparation tips */}
                {result.preparationTips?.length > 0 && (
                  <div className="rounded-xl bg-sky-50/70 p-3 text-xs text-slate-700">
                    <p className="mb-1 font-semibold text-sky-900">Lưu ý chuẩn bị trước khi đi khám:</p>
                    <ul className="list-disc space-y-1 pl-4">
                      {result.preparationTips.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recommended Doctors Cards */}
                {result.recommendedDoctors?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Bác sĩ đúng chuyên khoa đang có lịch trống ({result.recommendedDoctors.length})
                    </p>
                    <div className={`grid gap-2.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
                      {result.recommendedDoctors.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-medical-300 hover:bg-white"
                        >
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${doc.avatarBg} text-xs font-bold text-white`}
                            >
                              {doc.initials}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-slate-900">
                                {doc.degree} {doc.fullName}
                              </p>
                              <p className="text-xs font-medium text-medical-700">
                                {doc.specialtyName} · {doc.experienceYears} năm KN · {doc.roomNumber}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600">
                                <span className="font-semibold text-emerald-700">
                                  {formatCurrency(doc.consultationFee)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <Clock className="h-3 w-3" />
                                  Gần nhất: {doc.nextAvailableSlot}
                                </span>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleBookNow(doc, msg.querySource)}
                            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-medical-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-medical-700"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            Đặt lịch ngay
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mandatory Medical Disclaimer */}
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    <strong>Miễn trừ trách nhiệm y tế:</strong> {result.disclaimer}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-medical-600 to-cyan-500 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-500 shadow-sm">
              AI đang phân loại chuyên khoa (Scikit-learn) &amp; truy xuất RAG...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-slate-200 bg-white p-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập triệu chứng của bạn (VD: đau họng, ợ chua, đau lưng...)"
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-medical-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-medical-100"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="flex items-center gap-1.5 rounded-xl bg-medical-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-medical-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </div>
      </form>
    </div>
  );
}

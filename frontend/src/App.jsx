import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AIChatWidget from './components/AIChatWidget';
import HomePage from './pages/HomePage';
import BookingPage from './pages/BookingPage';
import AppointmentsPage from './pages/AppointmentsPage';
import AuthPage from './pages/AuthPage';
import ManagementPage from './pages/ManagementPage';
import AIConsultPage from './pages/AIConsultPage';
import { useClinic } from './context/ClinicContext';

export default function App() {
  const { toast } = useClinic();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      {/* Global Toast Notification */}
      {toast && (
        <div className="fixed right-4 top-20 z-50 flex max-w-md items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xl">
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <Info className="h-5 w-5 shrink-0 text-medical-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <main className="flex-1 pb-16">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/booking" element={<BookingPage />} />
          <Route path="/booking/:doctorId" element={<BookingPage />} />
          <Route path="/appointments" element={<AppointmentsPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/manage" element={<ManagementPage />} />
          <Route path="/ai-consult" element={<AIConsultPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <Footer />
      <AIChatWidget />
    </div>
  );
}

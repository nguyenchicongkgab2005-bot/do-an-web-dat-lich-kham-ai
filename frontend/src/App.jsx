import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AIChatWidget from './components/AIChatWidget';
import { useClinic } from './context/ClinicContext';

// Code Splitting theo từng màn hình (G4.2 - Tối ưu tốc độ tải trang NFR-PERF-01)
const HomePage = lazy(() => import('./pages/HomePage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const AppointmentsPage = lazy(() => import('./pages/AppointmentsPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const ManagementPage = lazy(() => import('./pages/ManagementPage'));
const AIConsultPage = lazy(() => import('./pages/AIConsultPage'));

function PageLoader() {
  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-20">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 shadow-sm">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-medical-600 border-t-transparent" />
        <span>Đang tải màn hình...</span>
      </div>
    </div>
  );
}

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
        <Suspense fallback={<PageLoader />}>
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
        </Suspense>
      </main>

      <Footer />
      <AIChatWidget />
    </div>
  );
}

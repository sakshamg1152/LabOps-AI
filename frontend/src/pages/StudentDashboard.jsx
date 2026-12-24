import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  AlertCircle,
  Building2,
  GraduationCap,
  Loader2,
  LogOut,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatRoleLabel } from '../utils/rolePaths';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { user, membership, college, logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setLogoutError('');
    setIsLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setLogoutError(
        !err?.response
          ? 'Unable to connect to the server to end your session. Your session may still be active.'
          : err?.response?.data?.message ||
              err?.message ||
              'Logout failed on the server. Your session may still be active.'
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
      <div className="pointer-events-none fixed -top-28 left-1/4 h-80 w-80 rounded-full bg-[#14B8A6]/10 blur-[120px]" />

      <header className="relative z-20 border-b border-slate-800/80 bg-[#080F1C]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#F1F5F9]">
            LabOps <span className="text-[#22D3EE]">AI</span>
          </Link>

          <Motion.button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            whileHover={isLoggingOut ? undefined : { scale: 1.02 }}
            whileTap={isLoggingOut ? undefined : { scale: 0.98 }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#EF4444]/60 hover:text-[#FCA5A5] disabled:opacity-65"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing Out...
              </>
            ) : (
              <>
                <LogOut className="h-4 w-4" />
                Log Out
              </>
            )}
          </Motion.button>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <Motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-xl rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl"
        >
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/12">
            <GraduationCap className="h-6 w-6 text-[#14B8A6]" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
            Student Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Student dashboard functionalities will be implemented in subsequent phases.
          </p>

          <div className="mt-6 space-y-3 rounded-xl border border-slate-800 bg-[#080F1C]/85 p-4 text-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <span className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <UserCheck className="h-4 w-4 text-[#14B8A6]" />
                Authenticated User
              </span>
              <span className="font-semibold text-[#F1F5F9]">{user?.fullName || '—'}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
              <span className="text-xs text-[#94A3B8]">Membership Role</span>
              <span className="rounded-md border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-2.5 py-0.5 text-xs font-medium text-[#14B8A6]">
                {formatRoleLabel(membership?.role)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <Building2 className="h-4 w-4 text-[#22D3EE]" />
                College
              </span>
              <span className="font-medium text-[#F1F5F9] text-right">
                {college?.name || '—'}
              </span>
            </div>
          </div>

          <AnimatePresence>
            {logoutError && (
              <Motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                <span>{logoutError}</span>
              </Motion.div>
            )}
          </AnimatePresence>
        </Motion.div>
      </main>
    </div>
  );
}

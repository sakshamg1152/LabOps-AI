import { useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { AlertTriangle, Loader2, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatRoleLabel, getDashboardPathByRole } from '../utils/rolePaths';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, membership, isAuthenticated, isLoading, error, refreshUser, logout } = useAuth();

  const [isRetrying, setIsRetrying] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleRetrySession = async () => {
    if (isRetrying) return;
    setIsRetrying(true);
    try {
      await refreshUser();
    } finally {
      setIsRetrying(false);
    }
  };

  const handleUnknownRoleLogout = async () => {
    if (isLoggingOut) return;
    setLogoutError('');
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setLogoutError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to sign out right now. Please try again.'
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#080F1C] px-4 text-[#F1F5F9]">
        <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
        <Motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative z-10 w-full max-w-sm rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-8 text-center shadow-2xl backdrop-blur-xl"
        >
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#22D3EE]" />
          <h1 className="mt-4 font-display text-lg font-semibold text-[#F1F5F9]">
            Restoring Session
          </h1>
          <p className="mt-1.5 text-xs text-[#94A3B8]">
            Verifying your LabOps AI workspace credentials...
          </p>
        </Motion.div>
      </div>
    );
  }

  if (!isAuthenticated && (error?.type === 'network' || error?.type === 'server')) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#080F1C] px-4 text-[#F1F5F9]">
        <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-7 text-center shadow-2xl backdrop-blur-xl"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/15">
            <AlertTriangle className="h-7 w-7 text-[#F59E0B]" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#F1F5F9]">
            {error.type === 'network' ? 'Unable to Reach Server' : 'Session Check Failed'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{error.message}</p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Motion.button
              type="button"
              onClick={handleRetrySession}
              disabled={isRetrying}
              whileTap={isRetrying ? undefined : { scale: 0.98 }}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2.5 text-sm font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8] disabled:opacity-70"
            >
              {isRetrying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Retrying...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Retry Session
                </>
              )}
            </Motion.button>
            <Link
              to="/login"
              className="flex flex-1 items-center justify-center rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
            >
              Go to Login
            </Link>
          </div>
        </Motion.div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          sessionExpired: error?.type === 'auth' && error?.status === 401,
        }}
        replace
      />
    );
  }

  const userRole = membership?.role;
  const userDashboardPath = getDashboardPathByRole(userRole);

  // Guard against unknown or missing roles without creating a redirect loop
  if (!userDashboardPath) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-[#080F1C] px-4 text-[#F1F5F9]">
        <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-7 text-center shadow-2xl backdrop-blur-xl"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EF4444]/40 bg-[#EF4444]/15">
            <ShieldAlert className="h-7 w-7 text-[#EF4444]" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#F1F5F9]">
            Workspace Role Unavailable
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Signed in as <span className="font-semibold text-[#F1F5F9]">{user?.fullName}</span>,
            but your role ({formatRoleLabel(userRole)}) does not match an available dashboard.
          </p>

          {logoutError && (
            <p role="alert" className="mt-3 text-xs text-[#FCA5A5]">
              {logoutError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleUnknownRoleLogout}
              disabled={isLoggingOut}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/90 px-4 py-2.5 text-sm font-semibold text-[#F1F5F9] transition-colors hover:border-[#EF4444]/60 hover:text-[#FCA5A5] disabled:opacity-70"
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
            </button>
            <Link
              to="/"
              className="flex flex-1 items-center justify-center rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2.5 text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              Back to Home
            </Link>
          </div>
        </Motion.div>
      </div>
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
    return <Navigate to={userDashboardPath} replace />;
  }

  return children ?? <Outlet />;
}

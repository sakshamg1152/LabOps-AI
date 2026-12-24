import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Boxes,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Microscope,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatRoleLabel,
  getDashboardPathByRole,
  getSafeScanRedirectPath,
} from '../utils/rolePaths';

/* -------------------------------------------------------------------------- */
/* Animation Variants                                                         */
/* -------------------------------------------------------------------------- */

const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

const formContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.08,
    },
  },
};

const formItemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

const BRAND_BENEFITS = [
  'Intelligent maintenance',
  'Smart resource allocation',
  'AI-powered coordination',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function buildLoginErrorNotice(err) {
  if (!err?.response) {
    return {
      type: 'error',
      title: 'Connection Error',
      message: 'Unable to connect to the server. Please check your network and try again.',
      requiresVerification: false,
    };
  }

  const status = err.response.status;
  const responseData = err.response.data;
  const backendMessage = responseData?.message || err.message || '';

  if (status === 401) {
    return {
      type: 'error',
      title: 'Authentication Failed',
      message: backendMessage || 'Invalid email or password.',
      requiresVerification: false,
    };
  }

  if (status === 403) {
    const requiresVerification =
      responseData?.data?.requiresEmailVerification === true ||
      responseData?.code === 'EMAIL_NOT_VERIFIED' ||
      responseData?.code === 'EMAIL_VERIFICATION_REQUIRED' ||
      /verif(y|ication)/i.test(backendMessage);

    return {
      type: 'error',
      title: requiresVerification ? 'Email Verification Required' : 'Access Restricted',
      message:
        backendMessage ||
        'Your account cannot sign in right now. Please check verification or approval status.',
      requiresVerification,
    };
  }

  if (status === 409) {
    return {
      type: 'error',
      title: 'College Selection Required',
      message:
        backendMessage ||
        'Multiple college memberships were found for this account. College selection is required.',
      requiresVerification: false,
    };
  }

  if (status === 429) {
    return {
      type: 'error',
      title: 'Too Many Attempts',
      message:
        backendMessage || 'Too many login requests. Please wait a moment and try again.',
      requiresVerification: false,
    };
  }

  return {
    type: 'error',
    title: 'Sign-In Error',
    message:
      backendMessage || 'An unexpected server error occurred while signing in. Please try again.',
    requiresVerification: false,
  };
}

/* -------------------------------------------------------------------------- */
/* Brand Mark SVG (Matches LandingPage.jsx)                                   */
/* -------------------------------------------------------------------------- */

function LabOpsLogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill="#111C2E"
        stroke="url(#labops-login-logo-stroke)"
        strokeWidth="1.5"
      />
      <path
        d="M16 10H24M17.5 10V16.2L12.4 25.4C11.7 26.7 12.6 28.3 14.1 28.3H25.9C27.4 28.3 28.3 26.7 27.6 25.4L22.5 16.2V10"
        stroke="#22D3EE"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 23.5H25.5"
        stroke="#14B8A6"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
      <circle cx="20" cy="20" r="2.1" fill="#8B5CF6" />
      <circle cx="16.5" cy="25.5" r="1.2" fill="#22D3EE" />
      <circle cx="23.5" cy="25.5" r="1.2" fill="#22D3EE" />
      <defs>
        <linearGradient
          id="labops-login-logo-stroke"
          x1="2"
          y1="2"
          x2="38"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#22D3EE" stopOpacity="0.8" />
          <stop offset="1" stopColor="#8B5CF6" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Animated AI Core Brand Visualization (Left Section)                        */
/* -------------------------------------------------------------------------- */

function LoginCoreVisualization() {
  const satelliteNodes = [
    {
      id: 'equipment',
      label: 'Equipment',
      icon: Microscope,
      color: '#22D3EE',
      position: 'top-3 left-1/2 -translate-x-1/2',
    },
    {
      id: 'scheduling',
      label: 'Scheduling',
      icon: CalendarCheck,
      color: '#14B8A6',
      position: 'right-2 sm:right-4 top-1/2 -translate-y-1/2',
    },
    {
      id: 'inventory',
      label: 'Inventory',
      icon: Boxes,
      color: '#14B8A6',
      position: 'bottom-3 left-1/2 -translate-x-1/2',
    },
    {
      id: 'maintenance',
      label: 'Maintenance',
      icon: Wrench,
      color: '#8B5CF6',
      position: 'left-2 sm:left-4 top-1/2 -translate-y-1/2',
    },
  ];

  // SVG conduits from center (200, 175) to Top, Right, Bottom, Left nodes
  const svgConduits = [
    { id: 'top', d: 'M 200 175 L 200 44', color: '#22D3EE', dur: 2.5, delay: 0 },
    { id: 'right', d: 'M 200 175 L 338 175', color: '#14B8A6', dur: 2.8, delay: 0.4 },
    { id: 'bottom', d: 'M 200 175 L 200 306', color: '#14B8A6', dur: 2.6, delay: 0.8 },
    { id: 'left', d: 'M 200 175 L 62 175', color: '#8B5CF6', dur: 2.9, delay: 1.2 },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[440px] rounded-2xl border border-slate-800/90 bg-[#0B1424]/85 p-4 sm:p-5 overflow-hidden shadow-xl shadow-cyan-950/20">
      <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-55" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.12),transparent_62%)]" />

      {/* Floating Telemetry Micro-Header */}
      <Motion.div
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2.5 text-[10px] font-mono-tech text-[#94A3B8]"
      >
        <span className="flex items-center gap-1.5 text-[#F1F5F9]">
          <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
          LABOPS_CORE // AUTH GATEWAY
        </span>
        <span className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-2 py-0.5 text-[#C4B5FD]">
          MULTI-ROLE SYNC
        </span>
      </Motion.div>

      {/* Concentric AI Core + Cardinal Nodes */}
      <div className="relative h-[270px] sm:h-[330px] w-full">
        {/* Orbital Rings */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-[236px] w-[236px] sm:h-[292px] sm:w-[292px] rounded-full border border-slate-700/60" />
          <Motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            className="absolute h-[194px] w-[194px] sm:h-[238px] sm:w-[238px] rounded-full border border-dashed border-[#22D3EE]/35"
          />
          <Motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            className="absolute h-[144px] w-[144px] sm:h-[172px] sm:w-[172px] rounded-full border border-[#8B5CF6]/30"
          />
        </div>

        {/* SVG Connections & Moving Data Particles */}
        <svg
          viewBox="0 0 400 350"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {svgConduits.map((c) => (
            <g key={c.id}>
              <path d={c.d} stroke="#1E293B" strokeWidth="2" fill="none" />
              <Motion.path
                d={c.d}
                stroke={c.color}
                strokeWidth="1.6"
                strokeOpacity="0.7"
                strokeDasharray="5 6"
                fill="none"
                initial={{ strokeDashoffset: 0 }}
                animate={{ strokeDashoffset: -44 }}
                transition={{ duration: c.dur, repeat: Infinity, ease: 'linear' }}
              />
              <circle r="3.6" fill={c.color}>
                <animateMotion
                  dur={`${c.dur}s`}
                  repeatCount="indefinite"
                  begin={`${c.delay}s`}
                  path={c.d}
                />
              </circle>
              <circle r="2.4" fill="#F1F5F9" opacity="0.85">
                <animateMotion
                  dur={`${c.dur + 0.8}s`}
                  repeatCount="indefinite"
                  begin={`${c.delay + 0.5}s`}
                  keyPoints="1;0"
                  keyTimes="0;1"
                  calcMode="linear"
                  path={c.d}
                />
              </circle>
            </g>
          ))}
        </svg>

        {/* Central AI Core */}
        <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <Motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.45, 0.15, 0.45] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -inset-2 rounded-full border border-[#22D3EE]/50"
          />
          <Motion.div
            animate={{ scale: [1, 1.03, 1] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            className="relative flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border border-[#22D3EE]/70 bg-[#111C2E]/95 shadow-[0_0_28px_rgba(34,211,238,0.18)] text-center"
          >
            <Cpu className="mb-1 h-4 w-4 text-[#22D3EE]" />
            <span className="font-display text-sm sm:text-base font-bold text-[#22D3EE]">AI</span>
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#94A3B8]">
              CORE
            </span>
          </Motion.div>
        </div>

        {/* 4 Satellite Nodes */}
        {satelliteNodes.map((node, index) => {
          const Icon = node.icon;
          return (
            <Motion.div
              key={node.id}
              animate={{ y: [0, index % 2 === 0 ? -3 : 3, 0] }}
              transition={{
                duration: 3.8 + index * 0.4,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: index * 0.25,
              }}
              className={`absolute ${node.position} z-20 flex items-center gap-1.5 rounded-xl border border-slate-700/85 bg-[#111C2E]/95 px-2.5 py-2 shadow-lg backdrop-blur-md`}
            >
              <div
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                style={{
                  borderColor: `${node.color}50`,
                  backgroundColor: `${node.color}18`,
                }}
              >
                <Icon className="h-3.5 w-3.5" style={{ color: node.color }} />
              </div>
              <span className="text-[11px] font-semibold text-[#F1F5F9] whitespace-nowrap">
                {node.label}
              </span>
            </Motion.div>
          );
        })}

        {/* Floating Interface Micro-Element (Desktop/Tablet) */}
        <Motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="hidden sm:flex absolute bottom-2 right-2 z-30 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#080F1C]/90 px-2.5 py-1 text-[10px] font-mono-tech text-[#22D3EE]"
        >
          <Sparkles className="h-3 w-3 text-[#8B5CF6]" />
          RAG Index Ready
        </Motion.div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Login Page Component                                                       */
/* -------------------------------------------------------------------------- */

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, membership, isAuthenticated, isLoading, error, login, logout, clearError } =
    useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [statusNotice, setStatusNotice] = useState(null);
  const [dismissedSessionNotice, setDismissedSessionNotice] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  // Redirect already authenticated users once session restoration completes
  const roleDashboardPath = getDashboardPathByRole(membership?.role);
  const safeScanRedirectPath = getSafeScanRedirectPath(location.state?.from);

  if (!isLoading && isAuthenticated && (safeScanRedirectPath || roleDashboardPath)) {
    return <Navigate to={safeScanRedirectPath || roleDashboardPath} replace />;
  }

  const sessionExpiredNotice =
    !dismissedSessionNotice &&
    !statusNotice &&
    (location.state?.sessionExpired || (error?.type === 'auth' && error?.status === 401))
      ? {
          type: 'info',
          title: 'Session Expired',
          message:
            error?.message ||
            'Your session has expired or is no longer valid. Please sign in again.',
          requiresVerification: false,
        }
      : null;

  const activeNotice = statusNotice || sessionExpiredNotice;

  const validateForm = () => {
    const nextErrors = { email: '', password: '' };
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Institutional email is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid institutional email address.';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setErrors(nextErrors);
    return !nextErrors.email && !nextErrors.password;
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (errors.email) {
      const trimmed = value.trim();
      if (trimmed && EMAIL_REGEX.test(trimmed)) {
        setErrors((prev) => ({ ...prev, email: '' }));
      }
    }
    if (statusNotice) setStatusNotice(null);
    if (!dismissedSessionNotice) setDismissedSessionNotice(true);
    if (error) clearError();
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    if (errors.password && value) {
      setErrors((prev) => ({ ...prev, password: '' }));
    }
    if (statusNotice) setStatusNotice(null);
    if (!dismissedSessionNotice) setDismissedSessionNotice(true);
    if (error) clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setStatusNotice(null);
    setDismissedSessionNotice(true);
    setLogoutError('');

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const responseBody = await login({
        email: email.trim(),
        password,
      });

      setPassword('');
      setErrors({ email: '', password: '' });

      const targetPath =
        safeScanRedirectPath || getDashboardPathByRole(responseBody?.data?.membership?.role);
      if (targetPath) {
        navigate(targetPath, { replace: true });
      }
    } catch (err) {
      setStatusNotice(buildLoginErrorNotice(err));
    } finally {
      setIsSubmitting(false);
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
          'Unable to sign out right now. Your session may still be active.'
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleGoToCheckEmail = () => {
    navigate('/check-email', {
      state: {
        email: email.trim(),
        verificationEmailSent: true,
      },
    });
  };

  return (
    <Motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      className="relative min-h-screen flex flex-col bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden"
    >
      {/* Subtle Background Grid & Ambient Radial Lighting */}
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
      <div className="pointer-events-none fixed -top-32 left-1/4 h-80 w-80 rounded-full bg-[#22D3EE]/10 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#8B5CF6]/10 blur-[120px]" />

      {/* Top Navigation Bar */}
      <header className="relative z-20 border-b border-slate-800/80 bg-[#080F1C]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <LabOpsLogoMark className="h-9 w-9 shrink-0" />
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-[#F1F5F9]">
                LabOps <span className="text-[#22D3EE]">AI</span>
              </span>
              <span className="block text-[10px] font-mono-tech uppercase tracking-widest text-[#94A3B8]">
                Lab Intelligence
              </span>
            </div>
          </Link>

          <Motion.div whileHover={{ x: -2 }} whileTap={{ scale: 0.98 }}>
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#111C2E]/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#94A3B8] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Motion.div>
        </div>
      </header>

      {/* Split-Screen Main Content */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-12 lg:px-8">
          {/* RIGHT SECTION (Login Form or Session Restore Loader) */}
          <section
            aria-label="Login Form"
            className="order-1 lg:order-2 lg:col-span-6 flex justify-center"
          >
            <Motion.div
              variants={formContainerVariants}
              initial="hidden"
              animate="visible"
              className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#111C2E]/88 p-6 sm:p-8 shadow-2xl shadow-black/40 backdrop-blur-xl"
            >
              <AnimatePresence mode="wait">
                {isLoading ? (
                  <Motion.div
                    key="session-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-12 text-center"
                  >
                    <Loader2 className="h-8 w-8 animate-spin text-[#22D3EE]" />
                    <p className="mt-4 font-display text-base font-semibold text-[#F1F5F9]">
                      Checking Session Status
                    </p>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      Restoring your active LabOps AI workspace session...
                    </p>
                  </Motion.div>
                ) : isAuthenticated && !roleDashboardPath ? (
                  /* Safe fallback if authenticated user has an unrecognized role */
                  <Motion.div
                    key="unknown-role"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4 text-center"
                  >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15">
                      <ShieldAlert className="h-6 w-6 text-[#EF4444]" />
                    </div>
                    <h1 className="font-display text-xl font-bold text-[#F1F5F9]">
                      Workspace Role Unavailable
                    </h1>
                    <p className="text-xs leading-relaxed text-[#94A3B8]">
                      Signed in as{' '}
                      <span className="font-semibold text-[#F1F5F9]">{user?.fullName}</span>, but
                      role ({formatRoleLabel(membership?.role)}) has no configured dashboard route.
                    </p>
                    {logoutError && (
                      <p role="alert" className="text-xs text-[#FCA5A5]">
                        {logoutError}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={handleUnknownRoleLogout}
                      disabled={isLoggingOut}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/90 px-4 py-2.5 text-sm font-semibold text-[#F1F5F9] transition-colors hover:border-[#EF4444]/60 hover:text-[#FCA5A5] disabled:opacity-70"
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
                  </Motion.div>
                ) : (
                  <Motion.div
                    key="login-form-view"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    {/* Card Header */}
                    <Motion.div variants={formItemVariants}>
                      <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10">
                        <ShieldCheck className="h-5 w-5 text-[#22D3EE]" />
                      </div>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
                        Welcome Back
                      </h1>
                      <p className="mt-1.5 text-sm text-[#94A3B8]">
                        Sign in to your LabOps AI workspace.
                      </p>
                    </Motion.div>

                    {/* Status / Error Notice Banner */}
                    <AnimatePresence mode="wait">
                      {activeNotice && (
                        <Motion.div
                          key={activeNotice.title + activeNotice.message}
                          initial={{ opacity: 0, y: -8, height: 0 }}
                          animate={{ opacity: 1, y: 0, height: 'auto' }}
                          exit={{ opacity: 0, y: -8, height: 0 }}
                          transition={{ duration: 0.25 }}
                          role={activeNotice.type === 'error' ? 'alert' : 'status'}
                          aria-live="polite"
                          className={`mt-5 overflow-hidden rounded-xl border p-3.5 text-xs ${
                            activeNotice.type === 'error'
                              ? 'border-[#EF4444]/45 bg-[#EF4444]/10 text-[#FCA5A5]'
                              : 'border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#BAE6FD]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            {activeNotice.type === 'error' ? (
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                            ) : (
                              <Info className="mt-0.5 h-4 w-4 shrink-0" />
                            )}
                            <div className="flex-1">
                              <p className="font-semibold text-[#F1F5F9]">{activeNotice.title}</p>
                              <p className="mt-1 leading-relaxed">{activeNotice.message}</p>
                              {activeNotice.requiresVerification && (
                                <button
                                  type="button"
                                  onClick={handleGoToCheckEmail}
                                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/50 bg-[#080F1C]/80 px-3 py-1.5 text-xs font-semibold text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/15"
                                >
                                  Go to Email Verification
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </Motion.div>
                      )}
                    </AnimatePresence>

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                      {/* Institutional Email */}
                      <Motion.div variants={formItemVariants}>
                        <label
                          htmlFor="login-email"
                          className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                        >
                          Institutional Email
                        </label>
                        <div
                          className={`mt-2 relative flex items-center rounded-xl border bg-[#080F1C]/90 transition-all duration-200 ${
                            errors.email
                              ? 'border-[#EF4444] ring-2 ring-[#EF4444]/20'
                              : focusedField === 'email'
                              ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/20'
                              : 'border-slate-700/80 hover:border-slate-600'
                          }`}
                        >
                          <Mail
                            className={`ml-3.5 h-4 w-4 shrink-0 transition-colors ${
                              errors.email
                                ? 'text-[#EF4444]'
                                : focusedField === 'email'
                                ? 'text-[#22D3EE]'
                                : 'text-[#94A3B8]'
                            }`}
                            aria-hidden="true"
                          />
                          <input
                            id="login-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={handleEmailChange}
                            onFocus={() => setFocusedField('email')}
                            onBlur={() => setFocusedField(null)}
                            placeholder="you@university.edu"
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? 'login-email-error' : undefined}
                            className="w-full bg-transparent px-3 py-3 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none"
                          />
                        </div>

                        <AnimatePresence>
                          {errors.email && (
                            <Motion.p
                              id="login-email-error"
                              role="alert"
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.2 }}
                              className="mt-1.5 flex items-center gap-1.5 text-xs text-[#EF4444]"
                            >
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              {errors.email}
                            </Motion.p>
                          )}
                        </AnimatePresence>
                      </Motion.div>

                      {/* Password */}
                      <Motion.div variants={formItemVariants}>
                        <label
                          htmlFor="login-password"
                          className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                        >
                          Password
                        </label>
                        <div
                          className={`mt-2 relative flex items-center rounded-xl border bg-[#080F1C]/90 transition-all duration-200 ${
                            errors.password
                              ? 'border-[#EF4444] ring-2 ring-[#EF4444]/20'
                              : focusedField === 'password'
                              ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/20'
                              : 'border-slate-700/80 hover:border-slate-600'
                          }`}
                        >
                          <Lock
                            className={`ml-3.5 h-4 w-4 shrink-0 transition-colors ${
                              errors.password
                                ? 'text-[#EF4444]'
                                : focusedField === 'password'
                                ? 'text-[#22D3EE]'
                                : 'text-[#94A3B8]'
                            }`}
                            aria-hidden="true"
                          />
                          <input
                            id="login-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={handlePasswordChange}
                            onFocus={() => setFocusedField('password')}
                            onBlur={() => setFocusedField(null)}
                            placeholder="Enter your password"
                            aria-invalid={Boolean(errors.password)}
                            aria-describedby={errors.password ? 'login-password-error' : undefined}
                            className="w-full bg-transparent px-3 py-3 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showPassword}
                            className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-slate-800/80 hover:text-[#22D3EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              <Motion.span
                                key={showPassword ? 'hide' : 'show'}
                                initial={{ opacity: 0, scale: 0.85 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.85 }}
                                transition={{ duration: 0.15 }}
                                className="flex items-center justify-center"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </Motion.span>
                            </AnimatePresence>
                          </button>
                        </div>

                        <AnimatePresence>
                          {errors.password && (
                            <Motion.p
                              id="login-password-error"
                              role="alert"
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.2 }}
                              className="mt-1.5 flex items-center gap-1.5 text-xs text-[#EF4444]"
                            >
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              {errors.password}
                            </Motion.p>
                          )}
                        </AnimatePresence>
                      </Motion.div>

                      {/* Submit Button */}
                      <Motion.div variants={formItemVariants}>
                        <Motion.button
                          type="submit"
                          disabled={isSubmitting}
                          whileHover={isSubmitting ? undefined : { scale: 1.015, y: -1 }}
                          whileTap={isSubmitting ? undefined : { scale: 0.985 }}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3.5 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111C2E]"
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {isSubmitting ? (
                              <Motion.span
                                key="loading"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.15 }}
                                className="flex items-center gap-2"
                              >
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Signing In...
                              </Motion.span>
                            ) : (
                              <Motion.span
                                key="idle"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.15 }}
                                className="flex items-center gap-2"
                              >
                                Sign In
                                <ArrowRight className="h-4 w-4" />
                              </Motion.span>
                            )}
                          </AnimatePresence>
                        </Motion.button>
                      </Motion.div>
                    </form>

                    {/* Create an Account & Unified Role Note */}
                    <Motion.div
                      variants={formItemVariants}
                      className="mt-6 border-t border-slate-800/80 pt-5 text-center"
                    >
                      <p className="text-xs text-[#94A3B8]">
                        New to LabOps AI?{' '}
                        <Link
                          to="/register"
                          className="font-semibold text-[#22D3EE] transition-colors hover:text-[#38BDF8] focus:outline-none focus-visible:underline"
                        >
                          Create an Account
                        </Link>
                      </p>
                      <p className="mt-3 font-mono-tech text-[10px] leading-relaxed text-[#94A3B8]/80">
                        Unified sign-in for Administrators, Faculty, Lab Assistants, Technicians
                        &amp; Students.
                      </p>
                    </Motion.div>
                  </Motion.div>
                )}
              </AnimatePresence>
            </Motion.div>
          </section>

          {/* LEFT SECTION (Animated Brand Visualization) — Below form on mobile, left on lg+ */}
          <section
            aria-label="LabOps AI Overview"
            className="order-2 lg:order-1 lg:col-span-6 space-y-6"
          >
            <Motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="text-center lg:text-left"
            >
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#111C2E]/90 px-3 py-1 text-[11px] font-mono-tech text-[#22D3EE]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE] animate-pulse" />
                UNIFIED LABORATORY ACCESS
              </div>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F1F5F9]">
                Intelligence Meets{' '}
                <span className="bg-gradient-to-r from-[#22D3EE] via-[#14B8A6] to-[#8B5CF6] bg-clip-text text-transparent">
                  Laboratory Operations.
                </span>
              </h2>
              <p className="mt-3 max-w-xl mx-auto lg:mx-0 text-sm sm:text-base leading-relaxed text-[#94A3B8]">
                One intelligent platform for every campus laboratory — coordinating equipment
                health, automated maintenance, inventory readiness, and conflict-free scheduling.
              </p>
            </Motion.div>

            {/* Animated AI Core Visualization */}
            <Motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            >
              <LoginCoreVisualization />
            </Motion.div>

            {/* Three Concise Platform Benefits */}
            <Motion.ul
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22 }}
              className="mx-auto lg:mx-0 grid max-w-[440px] grid-cols-1 gap-2.5 sm:grid-cols-3 lg:max-w-none"
            >
              {BRAND_BENEFITS.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-[#111C2E]/65 px-3 py-2.5 text-xs font-medium text-[#F1F5F9]/90"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#14B8A6]" />
                  <span>{benefit}</span>
                </li>
              ))}
            </Motion.ul>
          </section>
        </div>
      </main>

      {/* Subtle Page Footer */}
      <footer className="relative z-10 border-t border-slate-800/70 py-4 text-center text-xs text-[#94A3B8]">
        LabOps AI — Intelligent Laboratory Operations
      </footer>
    </Motion.div>
  );
}

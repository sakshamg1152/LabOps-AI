import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { verifyEmail } from '../services/auth.service';

const TOKEN_HEX_REGEX = /^[0-9a-f]{64}$/;

const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

function getUtf8ByteLength(value) {
  return new TextEncoder().encode(value).length;
}

function getVerificationSuccessDetails(data, fallbackMessage) {
  const role = data?.role || '';
  const membershipStatus = data?.membershipStatus || '';

  if (role === 'administrator' && membershipStatus === 'pending') {
    return {
      headline: 'Institution Pending Platform Approval',
      message:
        'Email verified successfully. Your institution and administrator membership are awaiting platform approval.',
      badgeColor: '#F59E0B',
    };
  }

  if (role === 'student' && membershipStatus === 'pending') {
    return {
      headline: 'Membership Pending College Approval',
      message:
        'Email verified successfully. Your membership is awaiting approval from your college administrator.',
      badgeColor: '#14B8A6',
    };
  }

  if (membershipStatus === 'active') {
    return {
      headline: 'Email Verified & Account Active',
      message: 'Email verified successfully. Your account is active. You can now log in.',
      badgeColor: '#22C55E',
    };
  }

  return {
    headline: 'Email Verified Successfully',
    message: fallbackMessage || 'Email verified successfully.',
    badgeColor: '#22D3EE',
  };
}

function formatRoleLabel(role) {
  if (!role) return 'Member';
  return role
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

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
        stroke="url(#labops-verify-email-stroke)"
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
          id="labops-verify-email-stroke"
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

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawToken = searchParams.get('token') || '';
  const hasToken = Boolean(rawToken);
  const isTokenValidFormat = TOKEN_HEX_REGEX.test(rawToken);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);

  const handlePasswordChange = (e) => {
    const val = e.target.value;
    setPassword(val);
    if (passwordError && val && getUtf8ByteLength(val) <= 72) {
      setPasswordError('');
    }
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !hasToken || !isTokenValidFormat) return;

    if (!password) {
      setPasswordError('Please enter your registration password.');
      return;
    }
    if (getUtf8ByteLength(password) > 72) {
      setPasswordError('Password must not exceed 72 UTF-8 bytes.');
      return;
    }

    setPasswordError('');
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const responseBody = await verifyEmail({
        token: rawToken,
        password,
      });

      const data = responseBody?.data || {};
      const summary = getVerificationSuccessDetails(data, responseBody?.message);

      setPassword('');
      setVerificationResult({
        ...summary,
        role: data.role || '',
        membershipStatus: data.membershipStatus || '',
      });

      // Remove sensitive verification token from the browser URL while preserving success view
      navigate('/verify-email', { replace: true });
    } catch (err) {
      const backendMessage =
        err?.response?.data?.message ||
        err?.message ||
        'Email verification failed. Your link may have expired or already been used.';
      setSubmitError(backendMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderContent = () => {
    if (verificationResult) {
      return (
        <Motion.div
          key="verify-success"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-center"
        >
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#22C55E]/45 bg-[#22C55E]/15">
            <CheckCircle2 className="h-8 w-8 text-[#22C55E]" />
          </div>

          <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#22C55E]">
            Verification Complete
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
            {verificationResult.headline}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
            {verificationResult.message}
          </p>

          {(verificationResult.role || verificationResult.membershipStatus) && (
            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-left text-xs">
              <div>
                <span className="font-mono-tech text-[10px] uppercase text-[#94A3B8]">
                  Assigned Role
                </span>
                <p className="mt-1 font-semibold text-[#F1F5F9]">
                  {formatRoleLabel(verificationResult.role)}
                </p>
              </div>
              <div>
                <span className="font-mono-tech text-[10px] uppercase text-[#94A3B8]">
                  Membership Status
                </span>
                <p
                  className="mt-1 font-semibold capitalize"
                  style={{ color: verificationResult.badgeColor }}
                >
                  {verificationResult.membershipStatus || 'Verified'}
                </p>
              </div>
            </div>
          )}

          <div className="mt-7">
            <Motion.div whileHover={{ scale: 1.015, y: -1 }} whileTap={{ scale: 0.985 }}>
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3.5 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
              >
                Proceed to Login
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Motion.div>
          </div>
        </Motion.div>
      );
    }

    if (!hasToken || !isTokenValidFormat) {
      return (
        <Motion.div
          key="verify-invalid-token"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="text-center"
        >
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#EF4444]/45 bg-[#EF4444]/15">
            <ShieldAlert className="h-8 w-8 text-[#EF4444]" />
          </div>

          <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#EF4444]">
            Verification Link Error
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
            {!hasToken ? 'Missing Verification Token' : 'Invalid Verification Link'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
            {!hasToken
              ? 'This verification link is missing its security token. Please open the full link from your email or request a new verification email.'
              : 'The verification token in this URL does not match the expected security format. Please request a fresh verification email.'}
          </p>

          <div className="mt-7 space-y-3">
            <Motion.div whileHover={{ scale: 1.015, y: -1 }} whileTap={{ scale: 0.985 }}>
              <Link
                to="/check-email"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
              >
                Request New Verification Email
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Motion.div>

            <Link
              to="/login"
              className="flex w-full items-center justify-center rounded-xl border border-slate-700 bg-[#080F1C]/80 px-5 py-3 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
            >
              Back to Login
            </Link>
          </div>
        </Motion.div>
      );
    }

    return (
      <Motion.div
        key="verify-form"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22D3EE]/45 bg-[#22D3EE]/12">
            <ShieldCheck className="h-7 w-7 text-[#22D3EE]" />
          </div>
          <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#22D3EE]">
            Confirm Account Ownership
          </span>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
            Verify Your Email
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            Enter the password you used during registration to complete email verification.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {submitError && (
            <Motion.div
              key={submitError}
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              transition={{ duration: 0.25 }}
              role="alert"
              className="mt-5 overflow-hidden rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-3.5 text-xs text-[#FCA5A5]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                <div>
                  <p className="font-semibold text-[#F1F5F9]">Verification Failed</p>
                  <p className="mt-1 leading-relaxed">{submitError}</p>
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="verify-password"
              className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
            >
              Registration Password
            </label>
            <div
              className={`mt-2 relative flex items-center rounded-xl border bg-[#080F1C]/90 transition-all duration-200 ${
                passwordError
                  ? 'border-[#EF4444] ring-2 ring-[#EF4444]/20'
                  : isFocused
                  ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/20'
                  : 'border-slate-700/80 hover:border-slate-600'
              }`}
            >
              <Lock
                className={`ml-3.5 h-4 w-4 shrink-0 transition-colors ${
                  passwordError
                    ? 'text-[#EF4444]'
                    : isFocused
                    ? 'text-[#22D3EE]'
                    : 'text-[#94A3B8]'
                }`}
                aria-hidden="true"
              />
              <input
                id="verify-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={handlePasswordChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                placeholder="Enter your registration password"
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? 'verify-password-error' : undefined}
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
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Motion.span>
                </AnimatePresence>
              </button>
            </div>

            <AnimatePresence>
              {passwordError && (
                <Motion.p
                  id="verify-password-error"
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="mt-1.5 flex items-center gap-1.5 text-xs text-[#EF4444]"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {passwordError}
                </Motion.p>
              )}
            </AnimatePresence>
          </div>

          <Motion.button
            type="submit"
            disabled={isSubmitting}
            whileHover={isSubmitting ? undefined : { scale: 1.015, y: -1 }}
            whileTap={isSubmitting ? undefined : { scale: 0.985 }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3.5 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <AnimatePresence mode="wait" initial={false}>
              {isSubmitting ? (
                <Motion.span
                  key="verifying"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-2"
                >
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying Email...
                </Motion.span>
              ) : (
                <Motion.span
                  key="verify-idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-2"
                >
                  Confirm &amp; Verify Email
                  <ArrowRight className="h-4 w-4" />
                </Motion.span>
              )}
            </AnimatePresence>
          </Motion.button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-5 text-xs text-[#94A3B8]">
          <Link
            to="/check-email"
            className="font-medium text-[#22D3EE] transition-colors hover:text-[#38BDF8]"
          >
            Need a new link?
          </Link>
          <Link
            to="/login"
            className="font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
          >
            Back to Login
          </Link>
        </div>
      </Motion.div>
    );
  };

  return (
    <Motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      className="relative min-h-screen flex flex-col bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden"
    >
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
      <div className="pointer-events-none fixed -top-28 left-1/4 h-80 w-80 rounded-full bg-[#22D3EE]/10 blur-[120px]" />
      <div className="pointer-events-none fixed bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#8B5CF6]/10 blur-[120px]" />

      {/* Header */}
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

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <Motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-6 sm:p-8 shadow-2xl shadow-black/40 backdrop-blur-xl"
        >
          <AnimatePresence mode="wait">{renderContent()}</AnimatePresence>
        </Motion.div>
      </main>

      <footer className="relative z-10 border-t border-slate-800/70 py-4 text-center text-xs text-[#94A3B8]">
        LabOps AI — Intelligent Laboratory Operations
      </footer>
    </Motion.div>
  );
}

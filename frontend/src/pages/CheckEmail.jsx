import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Info,
  Loader2,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { resendVerification } from '../services/auth.service';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;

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
        stroke="url(#labops-check-email-stroke)"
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
          id="labops-check-email-stroke"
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

export default function CheckEmail() {
  const location = useLocation();
  const stateEmail =
    typeof location.state?.email === 'string' ? location.state.email.trim() : '';
  const hasStateEmail = Boolean(stateEmail);
  const initialEmailSentFlag =
    typeof location.state?.verificationEmailSent === 'boolean'
      ? location.state.verificationEmailSent
      : true;

  const [emailInput, setEmailInput] = useState(stateEmail);
  const [emailError, setEmailError] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [feedbackNotice, setFeedbackNotice] = useState(
    hasStateEmail && !initialEmailSentFlag
      ? {
          type: 'warning',
          title: 'Verification Email Delivery Issue',
          message:
            'Your registration was recorded, but the initial verification email could not be sent automatically. Please use the resend button below.',
        }
      : null
  );

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined;
    const timerId = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timerId);
  }, [cooldownSeconds]);

  const handleEmailChange = (e) => {
    const val = e.target.value;
    setEmailInput(val);
    if (emailError && val.trim() && EMAIL_REGEX.test(val.trim())) {
      setEmailError('');
    }
    if (feedbackNotice?.type === 'error') {
      setFeedbackNotice(null);
    }
  };

  const handleResend = async (e) => {
    e.preventDefault();
    if (isResending || cooldownSeconds > 0) return;

    const targetEmail = (hasStateEmail ? stateEmail : emailInput).trim().toLowerCase();

    if (!targetEmail) {
      setEmailError('Institutional email is required.');
      return;
    }
    if (!EMAIL_REGEX.test(targetEmail)) {
      setEmailError('Please enter a valid institutional email address.');
      return;
    }

    setEmailError('');
    setIsResending(true);
    setFeedbackNotice(null);

    try {
      const responseBody = await resendVerification({ email: targetEmail });
      setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
      setFeedbackNotice({
        type: 'info',
        title: 'Verification Request Submitted',
        message:
          responseBody?.message ||
          'If an unverified account matches this email, a verification link has been queued.',
      });
    } catch (err) {
      const backendMessage =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to request a verification email right now. Please try again.';
      setFeedbackNotice({
        type: 'error',
        title: 'Resend Failed',
        message: backendMessage,
      });
    } finally {
      setIsResending(false);
    }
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

      {/* Top Navigation */}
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
          className="w-full max-w-lg rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-6 sm:p-8 shadow-2xl shadow-black/40 backdrop-blur-xl"
        >
          {/* Animated Mail Icon */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-5 flex h-16 w-16 items-center justify-center">
              <Motion.div
                animate={{ scale: [1, 1.16, 1], opacity: [0.45, 0.15, 0.45] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-2xl border border-[#22D3EE]/50 bg-[#22D3EE]/10"
              />
              <Motion.div
                animate={{ y: [0, -3, 0] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22D3EE]/50 bg-[#080F1C]"
              >
                <Mail className="h-7 w-7 text-[#22D3EE]" />
              </Motion.div>
            </div>

            <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#22D3EE]">
              Email Verification Required
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
              Check Your Email
            </h1>

            {hasStateEmail ? (
              <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                {initialEmailSentFlag
                  ? 'We sent a verification link to '
                  : 'Your account was registered with '}
                <span className="font-semibold text-[#F1F5F9] break-all">{stateEmail}</span>.
              </p>
            ) : (
              <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
                Enter the institutional email address you registered with to request a new
                verification link.
              </p>
            )}
          </div>

          {/* Feedback / Warning / Error Banner */}
          <AnimatePresence mode="wait">
            {feedbackNotice && (
              <Motion.div
                key={feedbackNotice.title}
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.25 }}
                role="status"
                aria-live="polite"
                className={`mt-5 overflow-hidden rounded-xl border p-3.5 text-xs ${
                  feedbackNotice.type === 'error'
                    ? 'border-[#EF4444]/45 bg-[#EF4444]/10 text-[#FCA5A5]'
                    : feedbackNotice.type === 'warning'
                    ? 'border-[#F59E0B]/45 bg-[#F59E0B]/10 text-[#FDE68A]'
                    : 'border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#BAE6FD]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {feedbackNotice.type === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <div>
                    <p className="font-semibold text-[#F1F5F9]">{feedbackNotice.title}</p>
                    <p className="mt-1 leading-relaxed">{feedbackNotice.message}</p>
                  </div>
                </div>
              </Motion.div>
            )}
          </AnimatePresence>

          {/* Guidance Checklist */}
          <div className="mt-6 space-y-2.5 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs text-[#94A3B8]">
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" />
              <p>
                Check both your <span className="font-medium text-[#F1F5F9]">inbox</span> and{' '}
                <span className="font-medium text-[#F1F5F9]">spam or junk</span> folders if you do
                not see the message within a minute.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
              <p>
                For security, the verification link expires after{' '}
                <span className="font-medium text-[#F1F5F9]">30 minutes</span>.
              </p>
            </div>
          </div>

          {/* Resend Form */}
          <form onSubmit={handleResend} noValidate className="mt-6 space-y-4">
            {!hasStateEmail && (
              <div>
                <label
                  htmlFor="resend-email"
                  className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                >
                  Institutional Email
                </label>
                <div
                  className={`mt-1.5 relative flex items-center rounded-xl border bg-[#080F1C]/90 transition-all duration-200 ${
                    emailError
                      ? 'border-[#EF4444] ring-2 ring-[#EF4444]/20'
                      : isFocused
                      ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/20'
                      : 'border-slate-700/80 hover:border-slate-600'
                  }`}
                >
                  <Mail
                    className={`ml-3.5 h-4 w-4 shrink-0 ${
                      emailError
                        ? 'text-[#EF4444]'
                        : isFocused
                        ? 'text-[#22D3EE]'
                        : 'text-[#94A3B8]'
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    id="resend-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={emailInput}
                    onChange={handleEmailChange}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="you@university.edu"
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={emailError ? 'resend-email-error' : undefined}
                    className="w-full bg-transparent px-3 py-3 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:outline-none"
                  />
                </div>
                <AnimatePresence>
                  {emailError && (
                    <Motion.p
                      id="resend-email-error"
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="mt-1.5 flex items-center gap-1.5 text-xs text-[#EF4444]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {emailError}
                    </Motion.p>
                  )}
                </AnimatePresence>
              </div>
            )}

            <Motion.button
              type="submit"
              disabled={isResending || cooldownSeconds > 0}
              whileHover={isResending || cooldownSeconds > 0 ? undefined : { scale: 1.015, y: -1 }}
              whileTap={isResending || cooldownSeconds > 0 ? undefined : { scale: 0.985 }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
            >
              {isResending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending Request...
                </>
              ) : cooldownSeconds > 0 ? (
                <>
                  <Clock className="h-4 w-4" />
                  Resend available in {cooldownSeconds}s
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Resend Verification
                </>
              )}
            </Motion.button>
          </form>

          {/* Back to Login */}
          <div className="mt-5 border-t border-slate-800/80 pt-5 text-center">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-[#22D3EE] transition-colors hover:text-[#38BDF8] focus:outline-none focus-visible:underline"
            >
              Back to Login
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Motion.div>
      </main>

      <footer className="relative z-10 border-t border-slate-800/70 py-4 text-center text-xs text-[#94A3B8]">
        LabOps AI — Intelligent Laboratory Operations
      </footer>
    </Motion.div>
  );
}

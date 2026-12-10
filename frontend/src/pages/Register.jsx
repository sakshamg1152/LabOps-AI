import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Constants & Validation Helpers                                             */
/* -------------------------------------------------------------------------- */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COLLEGE_CODE_REGEX = /^[A-Za-z0-9-]+$/;
const DOMAIN_REGEX = /^(?!-)[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

const INITIAL_INSTITUTION_DATA = {
  collegeName: '',
  collegeCode: '',
  website: '',
  emailDomain: '',
  city: '',
  state: '',
  fullName: '',
  email: '',
  designation: '',
  password: '',
  confirmPassword: '',
};

const INITIAL_STUDENT_DATA = {
  fullName: '',
  email: '',
  collegeCode: '',
  enrollmentNumber: '',
  department: '',
  graduationYear: '',
  password: '',
  confirmPassword: '',
};

const INITIAL_INVITATION_DATA = {
  token: '',
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const REGISTRATION_METHODS = [
  {
    id: 'institution',
    title: 'Register an Institution',
    description: 'Set up LabOps AI for your college or university campus.',
    icon: Building2,
    accent: '#22D3EE',
    steps: ['Account type', 'Institution details', 'Administrator details'],
  },
  {
    id: 'student',
    title: 'Join as a Student',
    description: 'Join an existing registered college with your enrollment ID.',
    icon: GraduationCap,
    accent: '#14B8A6',
    steps: ['Account type', 'Student details', 'Account security'],
  },
  {
    id: 'invitation',
    title: 'Accept an Invitation',
    description: 'For faculty, lab assistants and technicians invited by an admin.',
    icon: Mail,
    accent: '#8B5CF6',
    steps: ['Account type', 'Invitation details', 'Account security'],
  },
];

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

const cardListVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
  },
};

const fieldListVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.04 },
  },
};

const fieldItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
};

const stepTransitionVariants = {
  enter: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? 22 : -22,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (direction) => ({
    opacity: 0,
    x: direction >= 0 ? -22 : 22,
    transition: { duration: 0.2, ease: 'easeIn' },
  }),
};

/* -------------------------------------------------------------------------- */
/* Utility Functions                                                          */
/* -------------------------------------------------------------------------- */

function isValidWebsiteUrl(value) {
  try {
    const parsed = new URL(value.trim());
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.hostname.includes('.')
    );
  } catch {
    return false;
  }
}

function isValidGraduationYear(value) {
  if (!/^\d{4}$/.test(value.trim())) return false;
  const year = Number(value.trim());
  const currentYear = new Date().getFullYear();
  return year >= currentYear - 1 && year <= currentYear + 8;
}

function evaluatePasswordStrength(password) {
  if (!password) {
    return { score: 0, label: 'Enter at least 8 characters', color: '#475569', percent: 0 };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) {
    return { score: 1, label: 'Too short (minimum 8 characters)', color: '#EF4444', percent: 25 };
  }
  if (score <= 2) {
    return { score: 2, label: 'Fair — longer passwords are stronger', color: '#F59E0B', percent: 55 };
  }
  if (score === 3) {
    return { score: 3, label: 'Good', color: '#22D3EE', percent: 80 };
  }
  return { score: 4, label: 'Strong', color: '#22C55E', percent: 100 };
}

/* -------------------------------------------------------------------------- */
/* Brand Mark SVG                                                             */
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
        stroke="url(#labops-register-logo-stroke)"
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
          id="labops-register-logo-stroke"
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
/* Animated AI Branding Panel (Left Side on Desktop, Below Form on Mobile)    */
/* -------------------------------------------------------------------------- */

function RegisterBrandingPanel({ selectedMethod }) {
  const onboardingNodes = [
    { id: 'inst', label: 'Institution', icon: Building2, color: '#22D3EE', pos: 'top-3 left-1/2 -translate-x-1/2' },
    { id: 'faculty', label: 'Faculty & Staff', icon: Users, color: '#8B5CF6', pos: 'right-2 sm:right-3 top-1/2 -translate-y-1/2' },
    { id: 'student', label: 'Students', icon: GraduationCap, color: '#14B8A6', pos: 'bottom-3 left-1/2 -translate-x-1/2' },
    { id: 'tech', label: 'Technicians', icon: Wrench, color: '#F59E0B', pos: 'left-2 sm:left-3 top-1/2 -translate-y-1/2' },
  ];

  const conduits = [
    { id: 'r1', d: 'M 190 155 L 190 40', color: '#22D3EE', dur: 2.6, delay: 0 },
    { id: 'r2', d: 'M 190 155 L 316 155', color: '#8B5CF6', dur: 2.9, delay: 0.4 },
    { id: 'r3', d: 'M 190 155 L 190 270', color: '#14B8A6', dur: 2.7, delay: 0.8 },
    { id: 'r4', d: 'M 190 155 L 64 155', color: '#F59E0B', dur: 3.0, delay: 1.1 },
  ];

  return (
    <div className="space-y-6">
      <div className="text-center lg:text-left">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#111C2E]/90 px-3 py-1 text-[11px] font-mono-tech text-[#22D3EE]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE] animate-pulse" />
          CONTROLLED INSTITUTIONAL ONBOARDING
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
          Built for Verified{' '}
          <span className="bg-gradient-to-r from-[#22D3EE] via-[#14B8A6] to-[#8B5CF6] bg-clip-text text-transparent">
            Campus Operations.
          </span>
        </h2>
        <p className="mt-3 max-w-lg mx-auto lg:mx-0 text-sm leading-relaxed text-[#94A3B8]">
          Onboard your institution, join as a student, or accept an administrator invitation. Role
          permissions are enforced securely at the institutional level.
        </p>
      </div>

      {/* Animated Topology Box (Compact on mobile, rich on tablet/desktop) */}
      <div className="relative mx-auto w-full max-w-[420px] lg:mx-0 rounded-2xl border border-slate-800/90 bg-[#0B1424]/88 p-4 overflow-hidden shadow-xl shadow-cyan-950/20">
        <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-55" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.12),transparent_62%)]" />

        <Motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative z-10 mb-2 flex items-center justify-between border-b border-slate-800/80 pb-2 text-[10px] font-mono-tech text-[#94A3B8]"
        >
          <span className="flex items-center gap-1.5 text-[#F1F5F9]">
            <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
            ONBOARDING_HUB // {selectedMethod.toUpperCase()}
          </span>
          <span className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-2 py-0.5 text-[#C4B5FD]">
            VERIFIED ACCESS
          </span>
        </Motion.div>

        <div className="relative h-[230px] sm:h-[300px] w-full">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
              className="h-[186px] w-[186px] sm:h-[234px] sm:w-[234px] rounded-full border border-dashed border-[#22D3EE]/35"
            />
            <Motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              className="absolute h-[132px] w-[132px] sm:h-[164px] sm:w-[164px] rounded-full border border-[#8B5CF6]/35"
            />
          </div>

          <svg
            viewBox="0 0 380 310"
            className="pointer-events-none absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {conduits.map((c) => (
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
                <circle r="3.4" fill={c.color}>
                  <animateMotion
                    dur={`${c.dur}s`}
                    repeatCount="indefinite"
                    begin={`${c.delay}s`}
                    path={c.d}
                  />
                </circle>
              </g>
            ))}
          </svg>

          {/* Center Core */}
          <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
            <Motion.div
              animate={{ scale: [1, 1.1, 1], opacity: [0.45, 0.15, 0.45] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-2 rounded-full border border-[#22D3EE]/50"
            />
            <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-full border border-[#22D3EE]/70 bg-[#111C2E]/95 text-center shadow-[0_0_24px_rgba(34,211,238,0.18)]">
              <Cpu className="mb-0.5 h-4 w-4 text-[#22D3EE]" />
              <span className="font-display text-xs sm:text-sm font-bold text-[#F1F5F9]">
                LabOps
              </span>
              <span className="font-mono-tech text-[9px] uppercase tracking-wider text-[#22D3EE]">
                Identity
              </span>
            </div>
          </div>

          {/* 4 Role Nodes */}
          {onboardingNodes.map((node, idx) => {
            const Icon = node.icon;
            return (
              <Motion.div
                key={node.id}
                animate={{ y: [0, idx % 2 === 0 ? -3 : 3, 0] }}
                transition={{
                  duration: 3.8 + idx * 0.35,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: idx * 0.25,
                }}
                className={`absolute ${node.pos} z-20 flex items-center gap-1.5 rounded-xl border border-slate-700/85 bg-[#111C2E]/95 px-2.5 py-1.5 shadow-lg`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: node.color }} />
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#F1F5F9] whitespace-nowrap">
                  {node.label}
                </span>
              </Motion.div>
            );
          })}

          <Motion.div
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden sm:flex absolute bottom-2 right-2 z-30 items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#080F1C]/90 px-2.5 py-1 text-[10px] font-mono-tech text-[#22D3EE]"
          >
            <Sparkles className="h-3 w-3 text-[#8B5CF6]" />
            Invite-Gated Roles
          </Motion.div>
        </div>
      </div>

      {/* Onboarding Policy Highlights */}
      <div className="mx-auto lg:mx-0 max-w-[420px] space-y-2.5 text-xs text-[#94A3B8]">
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-[#111C2E]/65 p-3">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
          <p>
            <span className="font-semibold text-[#F1F5F9]">Zero self-assigned privileges:</span>{' '}
            Faculty, Lab Assistant and Technician roles require an administrator invitation.
          </p>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-[#111C2E]/65 p-3">
          <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" />
          <p>
            <span className="font-semibold text-[#F1F5F9]">Institutional verification:</span>{' '}
            Campus onboarding and student memberships undergo backend verification prior to
            activation.
          </p>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reusable Form Field Helper (Inside Register.jsx)                           */
/* -------------------------------------------------------------------------- */

function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  helperText,
  focusedField,
  setFocusedField,
  fieldKey,
  autoComplete,
  icon: Icon,
  isPassword = false,
  showPassword = false,
  onTogglePassword,
}) {
  const isFocused = focusedField === id;
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <Motion.div variants={fieldItemVariants}>
      <label
        htmlFor={id}
        className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
      >
        {label}
      </label>
      <div
        className={`mt-1.5 relative flex items-center rounded-xl border bg-[#080F1C]/90 transition-all duration-200 ${
          error
            ? 'border-[#EF4444] ring-2 ring-[#EF4444]/20'
            : isFocused
            ? 'border-[#22D3EE] ring-2 ring-[#22D3EE]/20'
            : 'border-slate-700/80 hover:border-slate-600'
        }`}
      >
        {Icon && (
          <Icon
            className={`ml-3.5 h-4 w-4 shrink-0 transition-colors ${
              error ? 'text-[#EF4444]' : isFocused ? 'text-[#22D3EE]' : 'text-[#94A3B8]'
            }`}
            aria-hidden="true"
          />
        )}
        <input
          data-field={fieldKey || id}
          id={id}
          name={id}
          type={inputType}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          onFocus={() => setFocusedField(id)}
          onBlur={() => setFocusedField(null)}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : helperText ? `${id}-help` : undefined
          }
          className={`w-full bg-transparent py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
            Icon ? 'pl-2.5' : 'pl-3.5'
          } ${isPassword ? 'pr-2' : 'pr-3.5'}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={onTogglePassword}
            aria-label={showPassword ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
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
        )}
      </div>

      {helperText && !error && (
        <p id={`${id}-help`} className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
          {helperText}
        </p>
      )}

      <AnimatePresence>
        {error && (
          <Motion.p
            id={`${id}-error`}
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="mt-1.5 flex items-center gap-1.5 text-xs text-[#EF4444]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </Motion.p>
        )}
      </AnimatePresence>
    </Motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Password Strength Indicator Component                                      */
/* -------------------------------------------------------------------------- */

function PasswordStrengthMeter({ password }) {
  const strength = evaluatePasswordStrength(password);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#080F1C]/75 p-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono-tech uppercase tracking-wider text-[#94A3B8]">
          Password Strength
        </span>
        <span className="font-medium" style={{ color: strength.color }}>
          {strength.label}
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <Motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${strength.percent}%`, backgroundColor: strength.color }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-[#94A3B8]">
        Minimum 8 characters. Mix uppercase, numbers, or symbols for stronger protection.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Register Page Component                                               */
/* -------------------------------------------------------------------------- */

export default function Register() {
  const [searchParams] = useSearchParams();
  const initialQueryToken = searchParams.get('token') || searchParams.get('invite') || '';

  const [selectedMethod, setSelectedMethod] = useState(
    initialQueryToken ? 'invitation' : 'institution'
  );
  const [currentStep, setCurrentStep] = useState(1);
  const [stepDirection, setStepDirection] = useState(1);

  const [institutionData, setInstitutionData] = useState(INITIAL_INSTITUTION_DATA);
  const [studentData, setStudentData] = useState(INITIAL_STUDENT_DATA);
  const [invitationData, setInvitationData] = useState({
    ...INITIAL_INVITATION_DATA,
    token: initialQueryToken,
  });

  const [errors, setErrors] = useState({});
  const [focusedField, setFocusedField] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionNotice, setSubmissionNotice] = useState(null);

  const formRef = useRef(null);

  const activeMethodConfig =
    REGISTRATION_METHODS.find((m) => m.id === selectedMethod) || REGISTRATION_METHODS[0];
  const stepLabels = activeMethodConfig.steps;

  // Switch registration method and clear irrelevant data from other flows
  const handleSelectMethod = (methodId) => {
    if (methodId === selectedMethod) return;
    setSelectedMethod(methodId);
    setErrors({});
    setSubmissionNotice(null);
    setShowPassword(false);
    setShowConfirmPassword(false);

    if (methodId !== 'institution') setInstitutionData(INITIAL_INSTITUTION_DATA);
    if (methodId !== 'student') setStudentData(INITIAL_STUDENT_DATA);
    if (methodId !== 'invitation') {
      setInvitationData(INITIAL_INVITATION_DATA);
    } else if (initialQueryToken && !invitationData.token) {
      setInvitationData((prev) => ({ ...prev, token: initialQueryToken }));
    }
  };

  // Generic field updater that clears inline error as soon as corrected
  const updateField = (setter, field, value, validatorFn) => {
    setter((prev) => {
      const updated = { ...prev, [field]: value };
      if (errors[field]) {
        const stillInvalid = validatorFn ? validatorFn(value, updated) : !value.trim();
        if (!stillInvalid) {
          setErrors((prevErr) => {
            const copy = { ...prevErr };
            delete copy[field];
            return copy;
          });
        }
      }
      if (field === 'password' && errors.confirmPassword && updated.confirmPassword === value) {
        setErrors((prevErr) => {
          const copy = { ...prevErr };
          delete copy.confirmPassword;
          return copy;
        });
      }
      return updated;
    });
    if (submissionNotice) setSubmissionNotice(null);
  };

  const focusFirstError = (nextErrors) => {
    const firstKey = Object.keys(nextErrors)[0];
    if (!firstKey || !formRef.current) return;
    const targetEl = formRef.current.querySelector(`[data-field="${firstKey}"]`);
    if (targetEl) {
      targetEl.focus({ preventScroll: true });
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Validate current step fields for the active method
  const validateStep = (step) => {
    const nextErrors = {};

    if (step === 2 && selectedMethod === 'institution') {
      if (!institutionData.collegeName.trim()) {
        nextErrors.collegeName = 'College name is required.';
      }
      const code = institutionData.collegeCode.trim();
      if (!code) {
        nextErrors.collegeCode = 'College code is required.';
      } else if (!COLLEGE_CODE_REGEX.test(code) || code.length < 2) {
        nextErrors.collegeCode = 'Use 2+ letters, numbers, or hyphens (e.g., MIT-ENG-01).';
      }
      if (!institutionData.website.trim()) {
        nextErrors.website = 'Official website URL is required.';
      } else if (!isValidWebsiteUrl(institutionData.website)) {
        nextErrors.website = 'Enter a valid URL starting with https:// or http://.';
      }
      const domain = institutionData.emailDomain.trim();
      if (!domain) {
        nextErrors.emailDomain = 'Institutional email domain is required.';
      } else if (!DOMAIN_REGEX.test(domain)) {
        nextErrors.emailDomain = 'Enter a valid domain (e.g., university.edu).';
      }
      if (!institutionData.city.trim()) {
        nextErrors.city = 'City is required.';
      }
      if (!institutionData.state.trim()) {
        nextErrors.state = 'State is required.';
      }
    }

    if (step === 3 && selectedMethod === 'institution') {
      if (!institutionData.fullName.trim()) {
        nextErrors.fullName = 'Full name is required.';
      }
      const email = institutionData.email.trim();
      if (!email) {
        nextErrors.email = 'Institutional email is required.';
      } else if (!EMAIL_REGEX.test(email)) {
        nextErrors.email = 'Enter a valid institutional email address.';
      }
      if (!institutionData.designation.trim()) {
        nextErrors.designation = 'Designation is required.';
      }
      if (!institutionData.password) {
        nextErrors.password = 'Password is required.';
      } else if (institutionData.password.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters.';
      }
      if (!institutionData.confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.';
      } else if (institutionData.confirmPassword !== institutionData.password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    if (step === 2 && selectedMethod === 'student') {
      if (!studentData.fullName.trim()) {
        nextErrors.fullName = 'Full name is required.';
      }
      const email = studentData.email.trim();
      if (!email) {
        nextErrors.email = 'Institutional email is required.';
      } else if (!EMAIL_REGEX.test(email)) {
        nextErrors.email = 'Enter a valid institutional email address.';
      }
      const code = studentData.collegeCode.trim();
      if (!code) {
        nextErrors.collegeCode = 'College code is required.';
      } else if (!COLLEGE_CODE_REGEX.test(code) || code.length < 2) {
        nextErrors.collegeCode = 'Use letters, numbers, or hyphens only (e.g., MIT-ENG-01).';
      }
      if (!studentData.enrollmentNumber.trim()) {
        nextErrors.enrollmentNumber = 'Enrollment number is required.';
      }
      if (!studentData.department.trim()) {
        nextErrors.department = 'Department is required.';
      }
      if (!studentData.graduationYear.trim()) {
        nextErrors.graduationYear = 'Graduation year is required.';
      } else if (!isValidGraduationYear(studentData.graduationYear)) {
        nextErrors.graduationYear = 'Enter a valid 4-digit graduation year.';
      }
    }

    if (step === 3 && selectedMethod === 'student') {
      if (!studentData.password) {
        nextErrors.password = 'Password is required.';
      } else if (studentData.password.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters.';
      }
      if (!studentData.confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.';
      } else if (studentData.confirmPassword !== studentData.password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    if (step === 2 && selectedMethod === 'invitation') {
      if (!invitationData.token.trim()) {
        nextErrors.token = 'Invitation token is required.';
      } else if (invitationData.token.trim().length < 6) {
        nextErrors.token = 'Please enter a valid invitation token.';
      }
      if (!invitationData.fullName.trim()) {
        nextErrors.fullName = 'Full name is required.';
      }
      const email = invitationData.email.trim();
      if (!email) {
        nextErrors.email = 'Institutional email is required.';
      } else if (!EMAIL_REGEX.test(email)) {
        nextErrors.email = 'Enter a valid institutional email address.';
      }
    }

    if (step === 3 && selectedMethod === 'invitation') {
      if (!invitationData.password) {
        nextErrors.password = 'Password is required.';
      } else if (invitationData.password.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters.';
      }
      if (!invitationData.confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.';
      } else if (invitationData.confirmPassword !== invitationData.password) {
        nextErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setTimeout(() => focusFirstError(nextErrors), 30);
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    setSubmissionNotice(null);
    if (currentStep === 1) {
      setErrors({});
      setStepDirection(1);
      setCurrentStep(2);
      return;
    }
    if (validateStep(currentStep)) {
      setStepDirection(1);
      setCurrentStep((prev) => Math.min(3, prev + 1));
    }
  };

  const handlePrevStep = () => {
    setErrors({});
    setSubmissionNotice(null);
    setStepDirection(-1);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  // Separate payload builders for future REST API integration
  const buildInstitutionPayload = () => ({
    registrationType: 'institution',
    institution: {
      collegeName: institutionData.collegeName.trim(),
      collegeCode: institutionData.collegeCode.trim().toUpperCase(),
      website: institutionData.website.trim(),
      emailDomain: institutionData.emailDomain.trim().toLowerCase(),
      city: institutionData.city.trim(),
      state: institutionData.state.trim(),
    },
    administrator: {
      fullName: institutionData.fullName.trim(),
      email: institutionData.email.trim().toLowerCase(),
      designation: institutionData.designation.trim(),
      password: institutionData.password,
    },
  });

  const buildStudentPayload = () => ({
    registrationType: 'student',
    fullName: studentData.fullName.trim(),
    email: studentData.email.trim().toLowerCase(),
    collegeCode: studentData.collegeCode.trim().toUpperCase(),
    enrollmentNumber: studentData.enrollmentNumber.trim(),
    department: studentData.department.trim(),
    graduationYear: Number(studentData.graduationYear.trim()),
    password: studentData.password,
  });

  const buildInvitationPayload = () => ({
    registrationType: 'invitation',
    invitationToken: invitationData.token.trim(),
    fullName: invitationData.fullName.trim(),
    email: invitationData.email.trim().toLowerCase(),
    password: invitationData.password,
  });

  // Method-specific submission handlers prepared for Axios integration
  const submitInstitutionRegistration = async () => {
    const payload = buildInstitutionPayload();
    // Future REST API call: await axios.post('/api/auth/register/institution', payload);
    void payload;
    await new Promise((resolve) => setTimeout(resolve, 700));
  };

  const submitStudentRegistration = async () => {
    const payload = buildStudentPayload();
    // Future REST API call: await axios.post('/api/auth/register/student', payload);
    void payload;
    await new Promise((resolve) => setTimeout(resolve, 700));
  };

  const submitInvitationRegistration = async () => {
    const payload = buildInvitationPayload();
    // Future REST API call: await axios.post('/api/auth/register/invitation', payload);
    void payload;
    await new Promise((resolve) => setTimeout(resolve, 700));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (currentStep < 3) {
      handleNextStep();
      return;
    }

    if (!validateStep(3)) {
      return;
    }

    setIsSubmitting(true);
    setSubmissionNotice(null);

    try {
      if (selectedMethod === 'institution') {
        await submitInstitutionRegistration();
      } else if (selectedMethod === 'student') {
        await submitStudentRegistration();
      } else {
        await submitInvitationRegistration();
      }

      setSubmissionNotice({
        type: 'pending',
        title: 'Backend Registration Integration Pending',
        message:
          selectedMethod === 'institution'
            ? 'Institution & administrator fields validated on the frontend. No account was created yet — backend API and institutional verification will handle submission once connected.'
            : selectedMethod === 'student'
            ? 'Student details validated on the frontend. No account was created yet — backend API and institutional verification will handle membership once connected.'
            : 'Invitation registration details validated on the frontend. No account was created yet — your institution and role will be resolved on the backend upon token verification.',
      });
    } catch {
      setSubmissionNotice({
        type: 'error',
        title: 'Submission Unavailable',
        message: 'Unable to prepare registration request right now. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Motion.div
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      className="relative min-h-screen flex flex-col bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden"
    >
      {/* Background Technical Grid & Subtle Glows */}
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

      {/* Main Split-Screen Workspace */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
          {/* RIGHT: MULTI-STEP REGISTRATION FORM (First on Mobile via order-1) */}
          <section
            aria-label="Registration Form"
            className="order-1 lg:order-2 lg:col-span-7 flex justify-center lg:justify-end"
          >
            <div className="w-full max-w-2xl rounded-2xl border border-slate-800/90 bg-[#111C2E]/88 p-5 sm:p-8 shadow-2xl shadow-black/40 backdrop-blur-xl">
              {/* Form Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
                    Create your account
                  </h1>
                  <p className="mt-1 text-sm text-[#94A3B8]">
                    Start your journey towards intelligent laboratory operations.
                  </p>
                </div>
                <span className="rounded-full border border-slate-700/80 bg-[#080F1C]/80 px-3 py-1 font-mono-tech text-[11px] text-[#22D3EE]">
                  Step {currentStep} of 3
                </span>
              </div>

              {/* Animated Step Progress Indicator */}
              <div className="mt-6" aria-label="Registration progress">
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                  {stepLabels.map((label, idx) => {
                    const stepNum = idx + 1;
                    const isCurrent = stepNum === currentStep;
                    const isCompleted = stepNum < currentStep;
                    return (
                      <div key={label} className="min-w-0">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <Motion.div
                            className="h-full rounded-full"
                            initial={false}
                            animate={{
                              width: isCompleted || isCurrent ? '100%' : '0%',
                              backgroundColor: isCompleted
                                ? '#14B8A6'
                                : isCurrent
                                ? '#22D3EE'
                                : '#1E293B',
                            }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          />
                        </div>
                        <p
                          className={`mt-2 truncate text-[11px] sm:text-xs font-medium transition-colors ${
                            isCurrent
                              ? 'text-[#22D3EE]'
                              : isCompleted
                              ? 'text-[#14B8A6]'
                              : 'text-[#94A3B8]/80'
                          }`}
                        >
                          {stepNum}. {label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Submission Pending / Error Notice */}
              <AnimatePresence mode="wait">
                {submissionNotice && (
                  <Motion.div
                    key={submissionNotice.title}
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={{ duration: 0.25 }}
                    role="status"
                    aria-live="polite"
                    className={`mt-5 overflow-hidden rounded-xl border p-3.5 text-xs ${
                      submissionNotice.type === 'error'
                        ? 'border-[#EF4444]/45 bg-[#EF4444]/10 text-[#FCA5A5]'
                        : 'border-[#F59E0B]/45 bg-[#F59E0B]/10 text-[#FDE68A]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#F1F5F9]">{submissionNotice.title}</p>
                        <p className="mt-1 leading-relaxed text-[#94A3B8] sm:text-current/90">
                          {submissionNotice.message}
                        </p>
                      </div>
                    </div>
                  </Motion.div>
                )}
              </AnimatePresence>

              {/* Step Form Body */}
              <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6">
                <AnimatePresence mode="wait" custom={stepDirection}>
                  {/* ======================================================== */}
                  {/* STEP 1: CHOOSE REGISTRATION METHOD                       */}
                  {/* ======================================================== */}
                  {currentStep === 1 && (
                    <Motion.div
                      key="step-1"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      className="space-y-4"
                    >
                      <h2 className="font-display text-base sm:text-lg font-semibold text-[#F1F5F9]">
                        How would you like to get started?
                      </h2>

                      <Motion.div
                        variants={cardListVariants}
                        initial="hidden"
                        animate="visible"
                        role="radiogroup"
                        aria-label="Registration method"
                        className="space-y-3"
                      >
                        {REGISTRATION_METHODS.map((method) => {
                          const Icon = method.icon;
                          const isSelected = selectedMethod === method.id;
                          return (
                            <Motion.button
                              key={method.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              variants={cardItemVariants}
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.99 }}
                              onClick={() => handleSelectMethod(method.id)}
                              className={`relative flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] ${
                                isSelected
                                  ? 'border-[#22D3EE] bg-[#080F1C]/95 shadow-lg shadow-[#22D3EE]/10'
                                  : 'border-slate-700/80 bg-[#080F1C]/55 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-start gap-3.5">
                                <div
                                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors"
                                  style={{
                                    borderColor: isSelected
                                      ? `${method.accent}70`
                                      : 'rgba(51, 65, 85, 0.8)',
                                    backgroundColor: isSelected
                                      ? `${method.accent}1A`
                                      : 'rgba(17, 28, 46, 0.8)',
                                  }}
                                >
                                  <Icon
                                    className="h-5 w-5"
                                    style={{ color: isSelected ? method.accent : '#94A3B8' }}
                                  />
                                </div>
                                <div>
                                  <p className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                    {method.title}
                                  </p>
                                  <p className="mt-0.5 text-xs sm:text-sm text-[#94A3B8]">
                                    {method.description}
                                  </p>
                                </div>
                              </div>

                              <div
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                  isSelected
                                    ? 'border-[#22D3EE] bg-[#22D3EE] text-[#080F1C]'
                                    : 'border-slate-600 bg-transparent'
                                }`}
                              >
                                {isSelected && <Check className="h-3.5 w-3.5 stroke-[2.75]" />}
                              </div>
                            </Motion.button>
                          );
                        })}
                      </Motion.div>
                    </Motion.div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 2A: INSTITUTION DETAILS (ADMIN FLOW)                */}
                  {/* ======================================================== */}
                  {currentStep === 2 && selectedMethod === 'institution' && (
                    <Motion.div
                      key="step-2-institution"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <Motion.div
                        variants={fieldListVariants}
                        initial="hidden"
                        animate="visible"
                        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                      >
                        <div className="sm:col-span-2">
                          <FormField
                            id="collegeName"
                            label="College Name"
                            value={institutionData.collegeName}
                            onChange={(e) =>
                              updateField(setInstitutionData, 'collegeName', e.target.value)
                            }
                            placeholder="e.g., National Institute of Engineering"
                            error={errors.collegeName}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('collegeName')}
                            icon={Building2}
                          />
                        </div>

                        <FormField
                          id="collegeCode"
                          label="College Code"
                          value={institutionData.collegeCode}
                          onChange={(e) =>
                            updateField(
                              setInstitutionData,
                              'collegeCode',
                              e.target.value,
                              (v) => !COLLEGE_CODE_REGEX.test(v.trim()) || v.trim().length < 2
                            )
                          }
                          placeholder="e.g., NIE-TECH-01"
                          helperText="Unique campus code students enter when joining your institution."
                          error={errors.collegeCode}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('collegeCode')}
                        />

                        <FormField
                          id="emailDomain"
                          label="Institutional Email Domain"
                          value={institutionData.emailDomain}
                          onChange={(e) =>
                            updateField(
                              setInstitutionData,
                              'emailDomain',
                              e.target.value,
                              (v) => !DOMAIN_REGEX.test(v.trim())
                            )
                          }
                          placeholder="e.g., nie.edu"
                          helperText="Used to recognize and verify official campus email addresses."
                          error={errors.emailDomain}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('emailDomain')}
                          icon={Mail}
                        />

                        <div className="sm:col-span-2">
                          <FormField
                            id="website"
                            label="Official Website"
                            type="url"
                            value={institutionData.website}
                            onChange={(e) =>
                              updateField(
                                setInstitutionData,
                                'website',
                                e.target.value,
                                (v) => !isValidWebsiteUrl(v)
                              )
                            }
                            placeholder="https://www.university.edu"
                            error={errors.website}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('website')}
                          />
                        </div>

                        <FormField
                          id="city"
                          label="City"
                          value={institutionData.city}
                          onChange={(e) => updateField(setInstitutionData, 'city', e.target.value)}
                          placeholder="e.g., Bengaluru"
                          error={errors.city}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('city')}
                        />

                        <FormField
                          id="state"
                          label="State"
                          value={institutionData.state}
                          onChange={(e) => updateField(setInstitutionData, 'state', e.target.value)}
                          placeholder="e.g., Karnataka"
                          error={errors.state}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('state')}
                        />
                      </Motion.div>
                    </Motion.div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 3A: ADMINISTRATOR DETAILS                           */}
                  {/* ======================================================== */}
                  {currentStep === 3 && selectedMethod === 'institution' && (
                    <Motion.div
                      key="step-3-institution"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <Motion.div
                        variants={fieldListVariants}
                        initial="hidden"
                        animate="visible"
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <FormField
                            id="adminFullName"
                            label="Full Name"
                            value={institutionData.fullName}
                            onChange={(e) =>
                              updateField(setInstitutionData, 'fullName', e.target.value)
                            }
                            placeholder="Dr. Ananya Sharma"
                            error={errors.fullName}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('fullName')}
                            autoComplete="name"
                          />

                          <FormField
                            id="designation"
                            label="Designation"
                            value={institutionData.designation}
                            onChange={(e) =>
                              updateField(setInstitutionData, 'designation', e.target.value)
                            }
                            placeholder="e.g., Dean of Laboratories"
                            error={errors.designation}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('designation')}
                          />
                        </div>

                        <FormField
                          id="adminEmail"
                          label="Institutional Email"
                          type="email"
                          value={institutionData.email}
                          onChange={(e) =>
                            updateField(
                              setInstitutionData,
                              'email',
                              e.target.value,
                              (v) => !EMAIL_REGEX.test(v.trim())
                            )
                          }
                          placeholder="director@university.edu"
                          error={errors.email}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('email')}
                          autoComplete="email"
                          icon={Mail}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <FormField
                            id="adminPassword"
                            label="Password"
                            value={institutionData.password}
                            onChange={(e) =>
                              updateField(
                                setInstitutionData,
                                'password',
                                e.target.value,
                                (v) => v.length < 8
                              )
                            }
                            placeholder="Minimum 8 characters"
                            error={errors.password}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('password')}
                            autoComplete="new-password"
                            icon={Lock}
                            isPassword
                            showPassword={showPassword}
                            onTogglePassword={() => setShowPassword((prev) => !prev)}
                          />

                          <FormField
                            id="adminConfirmPassword"
                            label="Confirm Password"
                            value={institutionData.confirmPassword}
                            onChange={(e) =>
                              updateField(
                                setInstitutionData,
                                'confirmPassword',
                                e.target.value,
                                (v, updated) => v !== updated.password
                              )
                            }
                            placeholder="Re-enter password"
                            error={errors.confirmPassword}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('confirmPassword')}
                            autoComplete="new-password"
                            icon={Lock}
                            isPassword
                            showPassword={showConfirmPassword}
                            onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
                          />
                        </div>

                        <PasswordStrengthMeter password={institutionData.password} />

                        <div className="flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/10 p-3 text-xs text-[#BAE6FD]">
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                          <p className="leading-relaxed">
                            Institutional verification will be required before administrative access
                            is granted to your campus workspace.
                          </p>
                        </div>
                      </Motion.div>
                    </Motion.div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 2B: STUDENT DETAILS                                 */}
                  {/* ======================================================== */}
                  {currentStep === 2 && selectedMethod === 'student' && (
                    <Motion.div
                      key="step-2-student"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <Motion.div
                        variants={fieldListVariants}
                        initial="hidden"
                        animate="visible"
                        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                      >
                        <FormField
                          id="studentFullName"
                          label="Full Name"
                          value={studentData.fullName}
                          onChange={(e) => updateField(setStudentData, 'fullName', e.target.value)}
                          placeholder="Rohan Kulkarni"
                          error={errors.fullName}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('fullName')}
                          autoComplete="name"
                        />

                        <FormField
                          id="studentEmail"
                          label="Institutional Email"
                          type="email"
                          value={studentData.email}
                          onChange={(e) =>
                            updateField(
                              setStudentData,
                              'email',
                              e.target.value,
                              (v) => !EMAIL_REGEX.test(v.trim())
                            )
                          }
                          placeholder="student@university.edu"
                          error={errors.email}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('email')}
                          autoComplete="email"
                          icon={Mail}
                        />

                        <FormField
                          id="studentCollegeCode"
                          label="College Code"
                          value={studentData.collegeCode}
                          onChange={(e) =>
                            updateField(
                              setStudentData,
                              'collegeCode',
                              e.target.value,
                              (v) => !COLLEGE_CODE_REGEX.test(v.trim()) || v.trim().length < 2
                            )
                          }
                          placeholder="e.g., NIE-TECH-01"
                          error={errors.collegeCode}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('collegeCode')}
                        />

                        <FormField
                          id="enrollmentNumber"
                          label="Enrollment Number"
                          value={studentData.enrollmentNumber}
                          onChange={(e) =>
                            updateField(setStudentData, 'enrollmentNumber', e.target.value)
                          }
                          placeholder="e.g., 2024BTCS042"
                          error={errors.enrollmentNumber}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('enrollmentNumber')}
                        />

                        <FormField
                          id="department"
                          label="Department"
                          value={studentData.department}
                          onChange={(e) =>
                            updateField(setStudentData, 'department', e.target.value)
                          }
                          placeholder="e.g., Electronics & Instrumentation"
                          helperText="Enter your academic department name."
                          error={errors.department}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('department')}
                        />

                        <FormField
                          id="graduationYear"
                          label="Graduation Year"
                          value={studentData.graduationYear}
                          onChange={(e) =>
                            updateField(
                              setStudentData,
                              'graduationYear',
                              e.target.value,
                              (v) => !isValidGraduationYear(v)
                            )
                          }
                          placeholder="e.g., 2028"
                          error={errors.graduationYear}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('graduationYear')}
                        />
                      </Motion.div>
                    </Motion.div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 3B: STUDENT ACCOUNT SECURITY                        */}
                  {/* ======================================================== */}
                  {currentStep === 3 && selectedMethod === 'student' && (
                    <Motion.div
                      key="step-3-student"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <Motion.div
                        variants={fieldListVariants}
                        initial="hidden"
                        animate="visible"
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <FormField
                            id="studentPassword"
                            label="Password"
                            value={studentData.password}
                            onChange={(e) =>
                              updateField(
                                setStudentData,
                                'password',
                                e.target.value,
                                (v) => v.length < 8
                              )
                            }
                            placeholder="Minimum 8 characters"
                            error={errors.password}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('password')}
                            autoComplete="new-password"
                            icon={Lock}
                            isPassword
                            showPassword={showPassword}
                            onTogglePassword={() => setShowPassword((prev) => !prev)}
                          />

                          <FormField
                            id="studentConfirmPassword"
                            label="Confirm Password"
                            value={studentData.confirmPassword}
                            onChange={(e) =>
                              updateField(
                                setStudentData,
                                'confirmPassword',
                                e.target.value,
                                (v, updated) => v !== updated.password
                              )
                            }
                            placeholder="Re-enter password"
                            error={errors.confirmPassword}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('confirmPassword')}
                            autoComplete="new-password"
                            icon={Lock}
                            isPassword
                            showPassword={showConfirmPassword}
                            onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
                          />
                        </div>

                        <PasswordStrengthMeter password={studentData.password} />

                        <div className="flex items-start gap-2.5 rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 p-3 text-xs text-[#CCFBF1]">
                          <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#14B8A6]" />
                          <p className="leading-relaxed">
                            Student membership and laboratory booking access are subject to
                            institutional verification against your college code.
                          </p>
                        </div>
                      </Motion.div>
                    </Motion.div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 2C: INVITATION DETAILS                              */}
                  {/* ======================================================== */}
                  {currentStep === 2 && selectedMethod === 'invitation' && (
                    <Motion.div
                      key="step-2-invitation"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <Motion.div
                        variants={fieldListVariants}
                        initial="hidden"
                        animate="visible"
                        className="space-y-4"
                      >
                        <FormField
                          id="invitationToken"
                          label="Invitation Token"
                          value={invitationData.token}
                          onChange={(e) =>
                            updateField(
                              setInvitationData,
                              'token',
                              e.target.value,
                              (v) => v.trim().length < 6
                            )
                          }
                          placeholder="Paste your administrator-issued invitation token"
                          helperText="Automatically populated if opened from an invite link, or enter manually."
                          error={errors.token}
                          focusedField={focusedField}
                          setFocusedField={setFocusedField}
                          fieldKey={('token')}
                          icon={KeyRound}
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <FormField
                            id="inviteFullName"
                            label="Full Name"
                            value={invitationData.fullName}
                            onChange={(e) =>
                              updateField(setInvitationData, 'fullName', e.target.value)
                            }
                            placeholder="Dr. Vikram Nair"
                            error={errors.fullName}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('fullName')}
                            autoComplete="name"
                          />

                          <FormField
                            id="inviteEmail"
                            label="Institutional Email"
                            type="email"
                            value={invitationData.email}
                            onChange={(e) =>
                              updateField(
                                setInvitationData,
                                'email',
                                e.target.value,
                                (v) => !EMAIL_REGEX.test(v.trim())
                              )
                            }
                            placeholder="staff@university.edu"
                            error={errors.email}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('email')}
                            autoComplete="email"
                            icon={Mail}
                          />
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 p-3 text-xs text-[#DDD6FE]">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                          <p className="leading-relaxed">
                            Your assigned institution and role (Faculty, Lab Assistant, or
                            Technician) are resolved strictly from the verified invitation on the
                            server.
                          </p>
                        </div>
                      </Motion.div>
                    </Motion.div>
                  )}

                  {/* ======================================================== */}
                  {/* STEP 3C: INVITATION ACCOUNT SECURITY                     */}
                  {/* ======================================================== */}
                  {currentStep === 3 && selectedMethod === 'invitation' && (
                    <Motion.div
                      key="step-3-invitation"
                      custom={stepDirection}
                      variants={stepTransitionVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                    >
                      <Motion.div
                        variants={fieldListVariants}
                        initial="hidden"
                        animate="visible"
                        className="space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <FormField
                            id="invitePassword"
                            label="Password"
                            value={invitationData.password}
                            onChange={(e) =>
                              updateField(
                                setInvitationData,
                                'password',
                                e.target.value,
                                (v) => v.length < 8
                              )
                            }
                            placeholder="Minimum 8 characters"
                            error={errors.password}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('password')}
                            autoComplete="new-password"
                            icon={Lock}
                            isPassword
                            showPassword={showPassword}
                            onTogglePassword={() => setShowPassword((prev) => !prev)}
                          />

                          <FormField
                            id="inviteConfirmPassword"
                            label="Confirm Password"
                            value={invitationData.confirmPassword}
                            onChange={(e) =>
                              updateField(
                                setInvitationData,
                                'confirmPassword',
                                e.target.value,
                                (v, updated) => v !== updated.password
                              )
                            }
                            placeholder="Re-enter password"
                            error={errors.confirmPassword}
                            focusedField={focusedField}
                            setFocusedField={setFocusedField}
                            fieldKey={('confirmPassword')}
                            autoComplete="new-password"
                            icon={Lock}
                            isPassword
                            showPassword={showConfirmPassword}
                            onTogglePassword={() => setShowConfirmPassword((prev) => !prev)}
                          />
                        </div>

                        <PasswordStrengthMeter password={invitationData.password} />

                        <div className="flex items-start gap-2.5 rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 p-3 text-xs text-[#DDD6FE]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                          <p className="leading-relaxed">
                            Your institution and role will be determined by the verified invitation
                            when submitted to the backend.
                          </p>
                        </div>
                      </Motion.div>
                    </Motion.div>
                  )}
                </AnimatePresence>

                {/* Step Action Controls */}
                <div className="mt-7 flex items-center gap-3">
                  {currentStep > 1 && (
                    <Motion.button
                      type="button"
                      onClick={handlePrevStep}
                      disabled={isSubmitting}
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.985 }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-5 py-3 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Motion.button>
                  )}

                  {currentStep < 3 ? (
                    <Motion.button
                      type="button"
                      onClick={handleNextStep}
                      whileHover={{ scale: 1.015, y: -1 }}
                      whileTap={{ scale: 0.985 }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                    >
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </Motion.button>
                  ) : (
                    <Motion.button
                      type="submit"
                      disabled={isSubmitting}
                      whileHover={isSubmitting ? undefined : { scale: 1.015, y: -1 }}
                      whileTap={isSubmitting ? undefined : { scale: 0.985 }}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-3 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {isSubmitting ? (
                          <Motion.span
                            key="submitting"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="flex items-center gap-2"
                          >
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Preparing Submission...
                          </Motion.span>
                        ) : (
                          <Motion.span
                            key="ready"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="flex items-center gap-2"
                          >
                            Complete Registration
                            <ArrowRight className="h-4 w-4" />
                          </Motion.span>
                        )}
                      </AnimatePresence>
                    </Motion.button>
                  )}
                </div>
              </form>

              {/* Sign In Footer */}
              <div className="mt-6 border-t border-slate-800/80 pt-5 text-center">
                <p className="text-xs text-[#94A3B8]">
                  Already have an account?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-[#22D3EE] transition-colors hover:text-[#38BDF8] focus:outline-none focus-visible:underline"
                  >
                    Sign In
                  </Link>
                </p>
              </div>
            </div>
          </section>

          {/* LEFT: ANIMATED BRANDING PANEL (Below form on mobile via order-2) */}
          <section
            aria-label="LabOps AI Onboarding Overview"
            className="order-2 lg:order-1 lg:col-span-5"
          >
            <Motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <RegisterBrandingPanel selectedMethod={selectedMethod} />
            </Motion.div>
          </section>
        </div>
      </main>

      <footer className="relative z-10 border-t border-slate-800/70 py-4 text-center text-xs text-[#94A3B8]">
        LabOps AI — Intelligent Laboratory Operations
      </footer>
    </Motion.div>
  );
}

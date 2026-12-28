import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Cpu,
  FileText,
  FlaskConical,
  Info,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
  Send,
  ShieldAlert,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getEquipmentByQR } from '../services/equipment.service';
import { createFaultReport } from '../services/faultReport.service';
import { formatRoleLabel, getDashboardPathByRole } from '../utils/rolePaths';

const QR_TOKEN_REGEX = /^[0-9a-f]{32}$/;

const CATEGORY_LABELS = {
  computer: 'Computer',
  monitor: 'Monitor',
  keyboard: 'Keyboard',
  mouse: 'Mouse',
  printer: 'Printer',
  router: 'Router',
  switch: 'Switch',
  projector: 'Projector',
  ups: 'UPS',
  other: 'Other',
};

const FAULT_CATEGORIES = [
  { value: 'hardware', label: 'Hardware' },
  { value: 'software', label: 'Software' },
  { value: 'network', label: 'Network' },
  { value: 'power', label: 'Power' },
  { value: 'peripheral', label: 'Peripheral' },
  { value: 'other', label: 'Other' },
];

const FAULT_SEVERITIES = [
  {
    value: 'low',
    label: 'Low',
    activeClass: 'border-slate-500 bg-slate-700/45 text-[#F1F5F9]',
    inactiveClass: 'border-slate-800 bg-[#080F1C]/80 text-[#94A3B8] hover:border-slate-600',
  },
  {
    value: 'medium',
    label: 'Medium',
    activeClass: 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]',
    inactiveClass: 'border-slate-800 bg-[#080F1C]/80 text-[#FBBF24]/80 hover:border-[#F59E0B]/50',
  },
  {
    value: 'high',
    label: 'High',
    activeClass: 'border-[#F97316] bg-[#F97316]/15 text-[#FB923C]',
    inactiveClass: 'border-slate-800 bg-[#080F1C]/80 text-[#FB923C]/80 hover:border-[#F97316]/50',
  },
  {
    value: 'critical',
    label: 'Critical',
    activeClass: 'border-[#EF4444] bg-[#EF4444]/15 text-[#F87171]',
    inactiveClass: 'border-slate-800 bg-[#080F1C]/80 text-[#F87171]/80 hover:border-[#EF4444]/50',
  },
];

const FAULT_STATUS_META = {
  pending: {
    label: 'Pending',
    className: 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]',
  },
  verified: {
    label: 'Verified',
    className: 'border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]',
  },
  in_progress: {
    label: 'In Progress',
    className: 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#A78BFA]',
  },
  resolved: {
    label: 'Resolved',
    className: 'border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]',
  },
};

const STATUS_CONFIG = {
  operational: {
    label: 'Operational',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.4)',
  },
  faulty: {
    label: 'Faulty',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.4)',
  },
  under_maintenance: {
    label: 'Under Maintenance',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.4)',
  },
  retired: {
    label: 'Retired',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.35)',
  },
};

const CONDITION_LABELS = {
  excellent: 'Excellent',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

const INITIAL_FAULT_FORM = {
  title: '',
  category: '',
  reportedSeverity: 'medium',
  description: '',
};

function validateStudentFaultForm(form) {
  const errors = {};
  const trimmedTitle = form.title.trim();
  const trimmedDescription = form.description.trim();

  if (!trimmedTitle) {
    errors.title = 'Fault title is required.';
  } else if (trimmedTitle.length < 5 || trimmedTitle.length > 150) {
    errors.title = 'Fault title must be between 5 and 150 characters.';
  }

  if (!FAULT_CATEGORIES.some((item) => item.value === form.category)) {
    errors.category = 'Please select a fault category.';
  }

  if (!FAULT_SEVERITIES.some((item) => item.value === form.reportedSeverity)) {
    errors.reportedSeverity = 'Please select a valid severity level.';
  }

  if (!trimmedDescription) {
    errors.description = 'Fault description is required.';
  } else if (trimmedDescription.length < 10 || trimmedDescription.length > 2000) {
    errors.description = 'Fault description must be between 10 and 2000 characters.';
  }

  return errors;
}

function LabOpsLogoMark({ className = 'h-8 w-8' }) {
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
        stroke="url(#labops-scan-logo-stroke)"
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
          id="labops-scan-logo-stroke"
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

export default function EquipmentScan() {
  const { qrToken = '' } = useParams();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, membership, college } = useAuth();

  const isTokenValid = QR_TOKEN_REGEX.test(qrToken);
  const dashboardPath = getDashboardPathByRole(membership?.role) || '/login';
  const canReportByRole =
    membership?.role === 'student' || membership?.role === 'faculty';
  const myFaultsDashboardPath = `${dashboardPath}?section=myFaults`;

  const [equipment, setEquipment] = useState(null);
  const [isLoading, setIsLoading] = useState(isTokenValid);
  const [errorState, setErrorState] = useState(null);
  const lookupReqRef = useRef(0);

  // Student fault reporting state
  const [faultModalOpen, setFaultModalOpen] = useState(false);
  const [faultForm, setFaultForm] = useState(INITIAL_FAULT_FORM);
  const [faultFormErrors, setFaultFormErrors] = useState({});
  const [faultSubmitError, setFaultSubmitError] = useState('');
  const [isSubmittingFault, setIsSubmittingFault] = useState(false);
  const [faultSubmitSuccess, setFaultSubmitSuccess] = useState(null);

  const loadEquipment = useCallback(async () => {
    const reqVersion = ++lookupReqRef.current;

    if (!QR_TOKEN_REGEX.test(qrToken)) {
      setIsLoading(false);
      setEquipment(null);
      setErrorState({
        type: 'invalid_token',
        title: 'Invalid QR Code Format',
        message:
          'This equipment QR token is malformed or incomplete. Please verify the 32-character lowercase hexadecimal token or rescan the label.',
      });
      return;
    }

    setIsLoading(true);
    setErrorState(null);

    try {
      const responseBody = await getEquipmentByQR(qrToken);
      if (reqVersion !== lookupReqRef.current) return;
      setEquipment(responseBody?.data || null);
    } catch (err) {
      if (reqVersion !== lookupReqRef.current) return;

      const status = err?.response?.status;
      const backendMessage = err?.response?.data?.message || err?.message || '';

      if (!err?.response) {
        setErrorState({
          type: 'network',
          title: 'Unable to Reach Server',
          message: 'A network error prevented loading this equipment record. Please try again.',
        });
      } else if (status === 404) {
        setErrorState({
          type: 'not_found',
          title: 'Equipment Not Found',
          message:
            backendMessage ||
            'No equipment matching this QR code was found in your institution.',
        });
      } else if (status === 403) {
        setErrorState({
          type: 'forbidden',
          title: 'Access Denied',
          message:
            backendMessage ||
            'You do not have permission to view this equipment record.',
        });
      } else if (status === 400) {
        setErrorState({
          type: 'invalid_token',
          title: 'Invalid QR Token',
          message: backendMessage || 'The provided QR token could not be validated.',
        });
      } else {
        setErrorState({
          type: 'server',
          title: 'Unable to Load Equipment',
          message:
            backendMessage || 'An unexpected server error occurred while looking up this asset.',
        });
      }
    } finally {
      if (reqVersion === lookupReqRef.current) {
        setIsLoading(false);
      }
    }
  }, [qrToken]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        setFaultModalOpen(false);
        setFaultForm(INITIAL_FAULT_FORM);
        setFaultFormErrors({});
        setFaultSubmitError('');
        setFaultSubmitSuccess(null);
        loadEquipment();
      }
    });
    return () => {
      active = false;
    };
  }, [loadEquipment]);

  const statusMeta = equipment ? STATUS_CONFIG[equipment.status] || STATUS_CONFIG.retired : null;
  const specEntries =
    equipment?.specifications && typeof equipment.specifications === 'object'
      ? Object.entries(equipment.specifications)
      : [];
  const labInfo =
    equipment?.laboratoryId && typeof equipment.laboratoryId === 'object'
      ? equipment.laboratoryId
      : null;

  const isEquipmentRetired = equipment?.status === 'retired';
  const isEquipmentAllocated = Boolean(labInfo && equipment?.laboratoryId);
  const isAssignedLabActive = Boolean(labInfo && labInfo.isActive === true);
  const canUserReportFault = Boolean(
    equipment &&
      canReportByRole &&
      !isEquipmentRetired &&
      isEquipmentAllocated &&
      isAssignedLabActive
  );

  const reportUnavailableReason = !equipment || !canReportByRole
    ? ''
    : isEquipmentRetired
    ? 'Fault reporting is unavailable because this equipment has been retired from active service.'
    : !isEquipmentAllocated
    ? 'Fault reporting is unavailable because this equipment is not currently allocated to a campus laboratory.'
    : !isAssignedLabActive
    ? `Fault reporting is unavailable because the assigned laboratory (${labInfo?.name || 'Laboratory'}) is currently inactive.`
    : '';

  const openFaultModal = () => {
    if (!canUserReportFault) return;
    setFaultForm(INITIAL_FAULT_FORM);
    setFaultFormErrors({});
    setFaultSubmitError('');
    setFaultSubmitSuccess(null);
    setFaultModalOpen(true);
  };

  const closeFaultModal = () => {
    if (isSubmittingFault) return;
    setFaultModalOpen(false);
  };

  const handleFaultFieldChange = (field, value) => {
    setFaultForm((prev) => ({ ...prev, [field]: value }));
    if (faultFormErrors[field]) {
      setFaultFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (faultSubmitError) {
      setFaultSubmitError('');
    }
  };

  const handleSubmitFaultReport = async (e) => {
    e.preventDefault();
    if (isSubmittingFault || !equipment?._id) return;

    const errors = validateStudentFaultForm(faultForm);
    if (Object.keys(errors).length > 0) {
      setFaultFormErrors(errors);
      return;
    }

    setIsSubmittingFault(true);
    setFaultSubmitError('');

    try {
      const payload = {
        equipmentId: equipment._id,
        title: faultForm.title.trim(),
        description: faultForm.description.trim(),
        category: faultForm.category,
        reportedSeverity: faultForm.reportedSeverity,
      };
      const responseBody = await createFaultReport(payload);
      setFaultSubmitSuccess({
        message: responseBody?.message || 'Fault report submitted successfully.',
        report: responseBody?.data || null,
      });
    } catch (err) {
      const status = err?.response?.status;
      const backendMessage = err?.response?.data?.message || err?.message;

      if (!err?.response) {
        setFaultSubmitError(
          'Unable to connect to the server while submitting your report. Please try again.'
        );
      } else if (status === 409) {
        setFaultSubmitError(
          backendMessage ||
            'This equipment can no longer accept fault reports because its status or laboratory allocation changed.'
        );
        // Refresh equipment state to reflect retired/unallocated/inactive lab changes
        loadEquipment();
      } else {
        setFaultSubmitError(
          backendMessage || 'Unable to submit your fault report. Please review and try again.'
        );
      }
    } finally {
      setIsSubmittingFault(false);
    }
  };

  const handleViewMyFaultReports = () => {
    setFaultModalOpen(false);
    navigate(myFaultsDashboardPath, {
      state: { section: 'myFaults', refreshFaults: true },
    });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-45" />
      <div className="pointer-events-none fixed -top-28 left-1/4 h-72 w-72 rounded-full bg-[#22D3EE]/10 blur-[110px]" />

      {/* Mobile-First Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#080F1C]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <LabOpsLogoMark className="h-8 w-8 shrink-0" />
            <div className="min-w-0">
              <span className="block truncate font-display text-base font-bold text-[#F1F5F9]">
                LabOps <span className="text-[#22D3EE]">AI</span>
              </span>
              <span className="block truncate font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                QR Asset Scan
              </span>
            </div>
          </div>

          <Link
            to={dashboardPath}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#111C2E] px-3 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Dashboard
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 px-4 py-6 sm:py-8">
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Active Session Context Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-[#111C2E]/75 px-4 py-2.5 text-xs text-[#94A3B8]">
            <span className="truncate">
              Signed in as <strong className="text-[#F1F5F9]">{user?.fullName || 'Member'}</strong>{' '}
              ({formatRoleLabel(membership?.role)})
            </span>
            <span className="flex items-center gap-1.5 truncate text-[#22D3EE]">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              {college?.name || 'Campus Workspace'}
            </span>
          </div>

          {isLoading ? (
            <div
              aria-busy="true"
              className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-6 sm:p-8 shadow-xl space-y-5"
            >
              <div className="flex items-center justify-center gap-3 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#22D3EE]" />
                <div className="text-left">
                  <p className="font-display text-base font-semibold text-[#F1F5F9]">
                    Looking Up Equipment Record
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    Verifying asset QR identification within your institution...
                  </p>
                </div>
              </div>
              <div className="animate-pulse space-y-3 border-t border-slate-800 pt-5">
                <div className="h-5 w-48 rounded bg-slate-800" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="h-14 rounded-xl bg-slate-800/80" />
                  <div className="h-14 rounded-xl bg-slate-800/80" />
                </div>
                <div className="h-20 rounded-xl bg-slate-800/70" />
              </div>
            </div>
          ) : errorState ? (
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-7 text-center shadow-xl"
            >
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
                  errorState.type === 'network'
                    ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]'
                    : 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#EF4444]'
                }`}
              >
                {errorState.type === 'forbidden' ? (
                  <ShieldAlert className="h-7 w-7" />
                ) : errorState.type === 'network' ? (
                  <AlertTriangle className="h-7 w-7" />
                ) : (
                  <AlertCircle className="h-7 w-7" />
                )}
              </div>

              <h1 className="mt-4 font-display text-xl font-bold text-[#F1F5F9]">
                {errorState.title}
              </h1>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#94A3B8]">
                {errorState.message}
              </p>

              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                {(errorState.type === 'network' || errorState.type === 'server') && (
                  <button
                    type="button"
                    onClick={loadEquipment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retry Lookup
                  </button>
                )}
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-5 py-2.5 text-sm font-medium text-[#F1F5F9] hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Return to Dashboard
                </Link>
              </div>
            </Motion.div>
          ) : !equipment ? (
            <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-7 text-center">
              <p className="text-sm text-[#94A3B8]">Equipment details are unavailable.</p>
            </div>
          ) : (
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
              className="space-y-4"
            >
              {/* Status Alerts: Retired / Unallocated / Inactive Lab */}
              {equipment.status === 'retired' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-700 bg-slate-800/70 p-3.5 text-xs text-[#E2E8F0]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                  <div>
                    <p className="font-semibold">Retired Equipment</p>
                    <p className="mt-0.5 text-[#94A3B8]">
                      This asset has been retired from active service and is preserved for
                      identification records only.
                    </p>
                  </div>
                </div>
              )}

              {!labInfo ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 p-3.5 text-xs text-[#BAE6FD]">
                  <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                  <div>
                    <p className="font-semibold text-[#F1F5F9]">Unallocated Equipment</p>
                    <p className="mt-0.5 text-[#94A3B8]">
                      This equipment item is not currently assigned to any campus laboratory.
                    </p>
                  </div>
                </div>
              ) : (
                labInfo.isActive === false && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs text-[#FDE68A]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                    <div>
                      <p className="font-semibold text-[#F1F5F9]">Assigned to Inactive Laboratory</p>
                      <p className="mt-0.5">
                        The assigned laboratory ({labInfo.name}) is currently inactive.
                      </p>
                    </div>
                  </div>
                )
              )}

              {/* Primary Equipment Card */}
              <div className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:p-6 shadow-2xl space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech text-xs text-[#22D3EE]">
                        {equipment.assetCode}
                      </span>
                      <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[10px] font-medium text-[#DDD6FE]">
                        {CATEGORY_LABELS[equipment.category] || formatRoleLabel(equipment.category)}
                      </span>
                    </div>
                    <h1 className="mt-1.5 font-display text-2xl font-bold text-[#F1F5F9]">
                      {equipment.name}
                    </h1>
                  </div>

                  <div className="flex items-center gap-2">
                    {statusMeta && (
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                        style={{
                          color: statusMeta.color,
                          backgroundColor: statusMeta.bg,
                          borderColor: statusMeta.border,
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: statusMeta.color }}
                        />
                        {statusMeta.label}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={loadEquipment}
                      title="Refresh equipment details"
                      aria-label="Refresh equipment details"
                      className="rounded-lg border border-slate-700 bg-[#080F1C]/80 p-1.5 text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Core Properties Grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                    <span className="flex items-center gap-1.5 text-[#94A3B8]">
                      <Tag className="h-3.5 w-3.5 text-[#22D3EE]" />
                      Manufacturer &amp; Model
                    </span>
                    <p className="mt-1 font-medium text-[#F1F5F9]">
                      {[equipment.manufacturer, equipment.modelNumber].filter(Boolean).join(' • ') ||
                        '—'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                    <span className="flex items-center gap-1.5 text-[#94A3B8]">
                      <Wrench className="h-3.5 w-3.5 text-[#14B8A6]" />
                      Physical Condition
                    </span>
                    <p className="mt-1 font-medium text-[#F1F5F9]">
                      {CONDITION_LABELS[equipment.condition] || equipment.condition || '—'}
                    </p>
                  </div>
                </div>

                {/* Description */}
                {equipment.description && (
                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs">
                    <span className="text-[#94A3B8]">Description</span>
                    <p className="mt-1 leading-relaxed text-[#F1F5F9]">{equipment.description}</p>
                  </div>
                )}

                {/* Laboratory Assignment Card */}
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                      <FlaskConical className="h-3.5 w-3.5 text-[#22D3EE]" />
                      Assigned Laboratory
                    </span>
                    {labInfo && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          labInfo.isActive
                            ? 'border-[#22C55E]/40 bg-[#22C55E]/12 text-[#22C55E]'
                            : 'border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#FCD34D]'
                        }`}
                      >
                        {labInfo.isActive ? 'Active Lab' : 'Inactive Lab'}
                      </span>
                    )}
                  </div>

                  {labInfo ? (
                    <div className="mt-2.5 space-y-1">
                      <p className="text-sm font-semibold text-[#F1F5F9]">
                        {labInfo.name || 'Laboratory'}{' '}
                        {labInfo.code && (
                          <span className="font-mono-tech text-xs text-[#22D3EE]">
                            ({labInfo.code})
                          </span>
                        )}
                      </p>
                      <p className="flex items-center gap-1.5 text-[#94A3B8]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
                        {[labInfo.department, labInfo.location].filter(Boolean).join(' • ') ||
                          'Location unavailable'}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-[#94A3B8]">
                      Unallocated — not assigned to a laboratory.
                    </p>
                  )}
                </div>

                {/* Technical Specifications */}
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs">
                  <span className="flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    <Cpu className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    Technical Specifications
                  </span>

                  {specEntries.length === 0 ? (
                    <p className="mt-2 text-[#94A3B8]">No technical specifications recorded.</p>
                  ) : (
                    <dl className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {specEntries.map(([specKey, specVal]) => (
                        <div
                          key={specKey}
                          className="rounded-lg border border-slate-800/90 bg-[#111C2E]/70 px-3 py-2"
                        >
                          <dt className="text-[11px] capitalize text-[#94A3B8]">{specKey}</dt>
                          <dd className="mt-0.5 font-medium text-[#F1F5F9] break-words">
                            {String(specVal)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </div>

              {/* Student & Faculty Fault Reporting Action Card */}
              {canReportByRole && (
                <Motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.25, delay: 0.05 }}
                  className={`rounded-2xl border p-5 shadow-xl ${
                    canUserReportFault
                      ? 'border-[#22D3EE]/35 bg-[#111C2E]/95'
                      : 'border-slate-800 bg-[#111C2E]/85'
                  }`}
                >
                  {canUserReportFault ? (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-[#22D3EE]" />
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Observed an Issue with This Equipment?
                          </h2>
                        </div>
                        <p className="text-xs leading-relaxed text-[#94A3B8]">
                          Submit a fault report directly for Lab Assistant verification. No active
                          laboratory booking is required to report an issue.
                        </p>
                        {(equipment.status === 'faulty' ||
                          equipment.status === 'under_maintenance') && (
                          <p className="text-[11px] text-[#FBBF24]">
                            This asset is currently marked as{' '}
                            {statusMeta?.label || equipment.status}; you can still submit additional
                            or newly observed fault details.
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        <Link
                          to={myFaultsDashboardPath}
                          state={{ section: 'myFaults' }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          My Fault Reports
                        </Link>
                        <Motion.button
                          type="button"
                          onClick={openFaultModal}
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2.5 text-xs font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/15 hover:bg-[#38BDF8]"
                        >
                          <AlertTriangle className="h-4 w-4" />
                          Report a Fault
                        </Motion.button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 text-[#94A3B8]">
                        <Info className="h-5 w-5" />
                      </div>
                      <div className="space-y-1">
                        <h2 className="font-display text-sm font-bold text-[#F1F5F9]">
                          Fault Reporting Unavailable
                        </h2>
                        <p className="text-xs leading-relaxed text-[#94A3B8]">
                          {reportUnavailableReason}
                        </p>
                      </div>
                    </div>
                  )}
                </Motion.div>
              )}
            </Motion.div>
          )}
        </div>
      </main>

      {/* ==================================================================== */}
      {/* Student Fault Submission Modal                                       */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {faultModalOpen && equipment && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeFaultModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/85 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-report-fault-title"
              className="my-auto w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#111C2E] p-5 sm:p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/12 text-[#22D3EE]">
                    <AlertTriangle className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2
                      id="student-report-fault-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      {faultSubmitSuccess ? 'Fault Report Submitted' : 'Report Equipment Fault'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      QR-verified asset fault submission
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeFaultModal}
                  disabled={isSubmittingFault}
                  aria-label="Close fault report dialog"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {faultSubmitSuccess ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-[#14B8A6]/45 bg-[#14B8A6]/10 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2DD4BF]" />
                      <div className="space-y-1 text-xs">
                        <p className="font-display text-sm font-bold text-[#F1F5F9]">
                          {faultSubmitSuccess.message}
                        </p>
                        <p className="leading-relaxed text-[#94A3B8]">
                          The assigned Lab Assistant will review your report and verify its severity
                          before any equipment status changes are made.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#94A3B8]">Equipment</span>
                      <span className="font-semibold text-[#F1F5F9]">
                        {equipment.name}{' '}
                        <span className="font-mono-tech text-[#22D3EE]">
                          ({equipment.assetCode})
                        </span>
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[#94A3B8]">Report Title</span>
                      <span className="text-right font-semibold text-[#F1F5F9]">
                        {faultSubmitSuccess.report?.title || faultForm.title.trim()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#94A3B8]">Returned Status</span>
                      {(() => {
                        const returnedStatus = faultSubmitSuccess.report?.status || 'pending';
                        const badge = FAULT_STATUS_META[returnedStatus] || {
                          label: returnedStatus,
                          className: 'border-slate-600 bg-slate-700/40 text-[#F1F5F9]',
                        };
                        return (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setFaultModalOpen(false)}
                      className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500"
                    >
                      Back to Equipment
                    </button>
                    <Motion.button
                      type="button"
                      onClick={handleViewMyFaultReports}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2.5 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      View My Fault Reports
                    </Motion.button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitFaultReport} className="mt-4 space-y-4">
                  {/* Read-only Equipment Summary */}
                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1">
                    <p className="font-display text-sm font-bold text-[#F1F5F9]">
                      {equipment.name}
                    </p>
                    <p className="font-mono-tech text-[11px] text-[#22D3EE]">
                      Asset: {equipment.assetCode}
                    </p>
                    <p className="text-[#94A3B8]">
                      {labInfo?.name || 'Assigned Laboratory'}
                      {labInfo?.code ? ` (${labInfo.code})` : ''}
                    </p>
                    {statusMeta && (
                      <span
                        className="inline-flex items-center gap-1.5 pt-0.5 text-[11px] font-medium"
                        style={{ color: statusMeta.color }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: statusMeta.color }}
                        />
                        {statusMeta.label}
                      </span>
                    )}
                  </div>

                  {faultSubmitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
                      <span>{faultSubmitError}</span>
                    </div>
                  )}

                  {/* Fault Title */}
                  <div>
                    <label
                      htmlFor="student-fault-title"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Fault title <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="student-fault-title"
                      type="text"
                      value={faultForm.title}
                      onChange={(e) => handleFaultFieldChange('title', e.target.value)}
                      placeholder="Example: Computer not starting"
                      disabled={isSubmittingFault}
                      className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                        faultFormErrors.title
                          ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                          : 'border-slate-700 focus:border-[#22D3EE]'
                      }`}
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#F87171]">{faultFormErrors.title || ''}</span>
                      <span
                        className={`font-mono-tech ${
                          faultForm.title.trim().length > 150
                            ? 'text-[#F87171]'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {faultForm.title.trim().length}/150 characters
                      </span>
                    </div>
                  </div>

                  {/* Fault Category */}
                  <div>
                    <label
                      htmlFor="student-fault-category"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Fault category <span className="text-[#F87171]">*</span>
                    </label>
                    <select
                      id="student-fault-category"
                      value={faultForm.category}
                      onChange={(e) => handleFaultFieldChange('category', e.target.value)}
                      disabled={isSubmittingFault}
                      className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:outline-none ${
                        faultFormErrors.category
                          ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                          : 'border-slate-700 focus:border-[#22D3EE]'
                      }`}
                    >
                      <option value="">Select category</option>
                      {FAULT_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    {faultFormErrors.category && (
                      <p className="mt-1 text-[11px] text-[#F87171]">{faultFormErrors.category}</p>
                    )}
                  </div>

                  {/* Reported Severity */}
                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#F1F5F9]">
                      Reported severity <span className="text-[#F87171]">*</span>
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Reported severity"
                      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                    >
                      {FAULT_SEVERITIES.map((sev) => {
                        const isSelected = faultForm.reportedSeverity === sev.value;
                        return (
                          <button
                            key={sev.value}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            disabled={isSubmittingFault}
                            onClick={() =>
                              handleFaultFieldChange('reportedSeverity', sev.value)
                            }
                            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                              isSelected ? sev.activeClass : sev.inactiveClass
                            }`}
                          >
                            {sev.label}
                          </button>
                        );
                      })}
                    </div>
                    {faultFormErrors.reportedSeverity && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {faultFormErrors.reportedSeverity}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <div>
                    <label
                      htmlFor="student-fault-description"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Describe the issue <span className="text-[#F87171]">*</span>
                    </label>
                    <textarea
                      id="student-fault-description"
                      rows={4}
                      value={faultForm.description}
                      onChange={(e) => handleFaultFieldChange('description', e.target.value)}
                      placeholder="Explain what problem you observed..."
                      disabled={isSubmittingFault}
                      className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                        faultFormErrors.description
                          ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                          : 'border-slate-700 focus:border-[#22D3EE]'
                      }`}
                    />
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#F87171]">{faultFormErrors.description || ''}</span>
                      <span
                        className={`font-mono-tech ${
                          faultForm.description.trim().length > 2000
                            ? 'text-[#F87171]'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {faultForm.description.trim().length}/2000 characters
                      </span>
                    </div>
                  </div>

                  {/* Lab Assistant Review Notice */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/30 bg-[#080F1C]/75 p-3 text-xs text-[#E2E8F0]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                    <span>
                      Your report will be reviewed by the Lab Assistant before any equipment status
                      changes are made.
                    </span>
                  </div>

                  <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={closeFaultModal}
                      disabled={isSubmittingFault}
                      className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <Motion.button
                      type="submit"
                      disabled={isSubmittingFault}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                    >
                      {isSubmittingFault ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      {isSubmittingFault ? 'Submitting Report...' : 'Submit Fault Report'}
                    </Motion.button>
                  </div>
                </form>
              )}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

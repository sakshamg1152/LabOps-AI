import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  Info,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Monitor,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getFacultyDashboard } from '../services/dashboard.service';
import {
  cancelBooking,
  createBooking,
  getBookableLaboratories,
  getBookingAvailability,
  getMyBookings,
} from '../services/booking.service';
import { getMyFaultReports } from '../services/faultReport.service';
import { formatRoleLabel } from '../utils/rolePaths';
import {
  buildTimezoneDateBounds,
  formatBookingWindowInTimezone,
  formatDurationBetweenIso,
  formatTimestampInTimezone,
  getTodayYmdInTimezone,
  zonedDateTimeToUtcIso,
} from '../utils/timezone';

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const SIDEBAR_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'explore', label: 'Explore Laboratories', icon: Compass },
  { id: 'reserve', label: 'Reserve Laboratory', icon: CalendarPlus },
  { id: 'reservations', label: 'My Reservations', icon: CalendarCheck },
  { id: 'reportFault', label: 'Report a Fault', icon: AlertTriangle },
  { id: 'myFaults', label: 'My Fault Reports', icon: FileText },
];

const VALID_SECTION_IDS = new Set(SIDEBAR_SECTIONS.map((item) => item.id));
const QR_TOKEN_REGEX = /^[0-9a-f]{32}$/;

const BOOKING_TYPES = [
  { value: 'individual', label: 'Individual Seat' },
  { value: 'full_lab', label: 'Full Laboratory' },
];

const BOOKING_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' },
];

const BOOKING_STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  },
  approved: {
    label: 'Approved',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
  },
  completed: {
    label: 'Completed',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
  },
};

const FAULT_CATEGORIES = [
  { value: 'hardware', label: 'Hardware' },
  { value: 'software', label: 'Software' },
  { value: 'network', label: 'Network' },
  { value: 'power', label: 'Power' },
  { value: 'peripheral', label: 'Peripheral' },
  { value: 'other', label: 'Other' },
];

const FAULT_CATEGORY_LABELS = {
  hardware: 'Hardware',
  software: 'Software',
  network: 'Network',
  power: 'Power',
  peripheral: 'Peripheral',
  other: 'Other',
};

const EQUIPMENT_CATEGORY_LABELS = {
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

const FAULT_SEVERITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const FAULT_STATUS_TABS = [
  { id: 'all', label: 'All Reports' },
  { id: 'pending', label: 'Pending' },
  { id: 'verified', label: 'Verified' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'rejected', label: 'Rejected' },
];

const FAULT_STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  },
  verified: {
    label: 'Verified',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/40',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
};

const FAULT_SEVERITY_BADGE_MAP = {
  low: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
  medium: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  high: 'bg-[#F97316]/15 text-[#FB923C] border-[#F97316]/40',
  critical: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
};

const FAULT_STATUS_HELPER_TEXT = {
  pending: 'Awaiting Lab Assistant review',
  verified: 'Fault confirmed by Lab Assistant',
  in_progress: 'Investigation or maintenance in progress',
  resolved: 'Resolution recorded by Lab Assistant',
  rejected: 'Closed during verification — see review notes',
};

function formatLabTypeLabel(type) {
  if (type === 'computer') return 'Computer Lab';
  if (type === 'other') return 'Specialized / Other Lab';
  if (!type) return '—';
  return String(type).charAt(0).toUpperCase() + String(type).slice(1);
}

function formatBookingTypeLabel(type) {
  if (type === 'full_lab') return 'Full Laboratory';
  if (type === 'individual') return 'Individual Seat';
  return type || '—';
}

function getBookingLabInfo(booking) {
  const lab = booking?.laboratoryId;
  if (!lab) {
    return { id: null, name: 'Laboratory Unavailable', code: '', department: '', location: '' };
  }
  if (typeof lab !== 'object') {
    return { id: String(lab), name: 'Laboratory', code: '', department: '', location: '' };
  }
  return {
    id: lab._id || null,
    name: lab.name || 'Laboratory',
    code: lab.code || '',
    department: lab.department || '',
    location: lab.location || '',
  };
}

function getActorName(actor) {
  if (!actor || typeof actor !== 'object') return null;
  if (actor.fullName && typeof actor.fullName === 'string') return actor.fullName;
  const userObj = actor.userId && typeof actor.userId === 'object' ? actor.userId : null;
  return userObj?.fullName || null;
}

function extractErrorMessage(err, fallback) {
  if (!err?.response) {
    return 'Unable to connect to the server. Please check your network and try again.';
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function getTrustedScanOrigins() {
  const origins = new Set([window.location.origin]);
  const envUrl = import.meta.env?.VITE_APP_URL;
  if (envUrl) {
    try {
      origins.add(new URL(envUrl).origin);
    } catch {
      // Ignore malformed env URL
    }
  }
  return origins;
}

function parseEquipmentQrInput(rawValue, mode) {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        mode === 'token'
          ? 'Enter the 32-character equipment QR token.'
          : 'Paste an equipment QR scan link.',
    };
  }

  if (mode === 'token') {
    if (!QR_TOKEN_REGEX.test(trimmed)) {
      return {
        ok: false,
        error:
          'QR token must contain exactly 32 lowercase hexadecimal characters (0–9 and a–f).',
      };
    }
    return { ok: true, token: trimmed };
  }

  let pathname = '';
  if (trimmed.startsWith('/') || trimmed.startsWith('equipment/scan/')) {
    const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    try {
      const dummyParsed = new URL(normalizedPath, window.location.origin);
      if (dummyParsed.origin !== window.location.origin) {
        return { ok: false, error: 'Only trusted LabOps AI equipment scan paths are allowed.' };
      }
      pathname = dummyParsed.pathname;
    } catch {
      return { ok: false, error: 'Invalid equipment scan path.' };
    }
  } else {
    let parsedUrl;
    try {
      parsedUrl = new URL(trimmed);
    } catch {
      return {
        ok: false,
        error:
          'Enter a valid LabOps AI equipment scan URL (for example, /equipment/scan/<token>) or switch to manual token entry.',
      };
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return { ok: false, error: 'Unsupported URL protocol. Only LabOps AI links are allowed.' };
    }

    const trustedOrigins = getTrustedScanOrigins();
    if (!trustedOrigins.has(parsedUrl.origin)) {
      return {
        ok: false,
        error: 'Untrusted external URL rejected. Only LabOps AI application links are allowed.',
      };
    }
    pathname = parsedUrl.pathname;
  }

  const scanMatch = pathname.match(/^\/equipment\/scan\/([^/?#]+)\/?$/);
  if (!scanMatch) {
    return {
      ok: false,
      error: 'This link does not match the LabOps AI equipment scan path (/equipment/scan/:token).',
    };
  }

  const extractedToken = scanMatch[1];
  if (!QR_TOKEN_REGEX.test(extractedToken)) {
    return {
      ok: false,
      error:
        'The QR token inside this link must be exactly 32 lowercase hexadecimal characters.',
    };
  }

  return { ok: true, token: extractedToken };
}

function getFaultEquipmentInfo(report) {
  const eq = report?.equipmentId;
  if (!eq || typeof eq !== 'object') {
    return {
      id: typeof eq === 'string' ? eq : null,
      name: 'Equipment Unavailable',
      assetCode: '',
      category: '',
      status: '',
      labObj: null,
    };
  }
  return {
    id: eq._id || null,
    name: eq.name || 'Equipment',
    assetCode: eq.assetCode || '',
    category: eq.category || '',
    status: eq.status || '',
    labObj: eq.laboratoryId && typeof eq.laboratoryId === 'object' ? eq.laboratoryId : null,
  };
}

function getFaultLabInfo(report) {
  const directLab = report?.laboratoryId;
  const nestedLab =
    report?.equipmentId && typeof report.equipmentId === 'object'
      ? report.equipmentId.laboratoryId
      : null;
  const lab =
    directLab && typeof directLab === 'object'
      ? directLab
      : nestedLab && typeof nestedLab === 'object'
      ? nestedLab
      : null;

  if (!lab) {
    return { id: null, name: 'Laboratory Unavailable', code: '', location: '', department: '' };
  }
  return {
    id: lab._id || null,
    name: lab.name || 'Laboratory',
    code: lab.code || '',
    location: lab.location || '',
    department: lab.department || '',
  };
}

function buildFacultyFaultTimeline(report) {
  if (!report) return { sequence: [], rejectedOutcome: null };

  const sequence = [];
  if (report.createdAt) {
    sequence.push({
      id: 'submitted',
      label: 'Fault Report Submitted',
      timestamp: report.createdAt,
      detail: report.reportedSeverity
        ? `Reported severity: ${String(report.reportedSeverity).toUpperCase()}`
        : null,
      accent: '#22D3EE',
    });
  }

  if (report.status === 'rejected') {
    const reviewerName = getActorName(report.reviewedBy);
    return {
      sequence,
      rejectedOutcome: {
        label: 'Report Rejected',
        timestamp: report.reviewedAt || null,
        actor: reviewerName,
        notes: report.reviewNotes || 'Report was rejected during Lab Assistant review.',
      },
    };
  }

  if (
    report.reviewedAt ||
    report.status === 'verified' ||
    report.status === 'in_progress' ||
    report.status === 'resolved'
  ) {
    const reviewerName = getActorName(report.reviewedBy);
    sequence.push({
      id: 'verified',
      label: 'Verified by Lab Assistant',
      timestamp: report.reviewedAt || null,
      actor: reviewerName,
      detail: report.verifiedSeverity
        ? `Verified severity: ${String(report.verifiedSeverity).toUpperCase()}`
        : report.reviewNotes || null,
      accent: '#22D3EE',
    });
  }

  if (report.status === 'in_progress') {
    sequence.push({
      id: 'in_progress',
      label: 'In Progress',
      timestamp: null,
      detail: 'Active investigation or maintenance is currently underway.',
      accent: '#8B5CF6',
      isCurrentStageOnly: true,
    });
  }

  if (report.status === 'resolved' || report.resolvedAt) {
    const resolverName = getActorName(report.resolvedBy);
    sequence.push({
      id: 'resolved',
      label: 'Fault Resolved',
      timestamp: report.resolvedAt || null,
      actor: resolverName,
      detail: report.resolutionNotes || null,
      accent: '#14B8A6',
    });
  }

  return { sequence, rejectedOutcome: null };
}

/* -------------------------------------------------------------------------- */
/* Internal Visual Sub-Components                                             */
/* -------------------------------------------------------------------------- */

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
        stroke="url(#labops-faculty-logo-grad)"
        strokeWidth="1.5"
      />
      <path
        d="M16 11H24M18 11V17.2L12.6 26.2C11.9 27.4 12.7 29 14.1 29H25.9C27.3 29 28.1 27.4 27.4 26.2L22 17.2V11"
        stroke="#22D3EE"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 24.5H25.5"
        stroke="#14B8A6"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="1.8" fill="#8B5CF6" />
      <defs>
        <linearGradient
          id="labops-faculty-logo-grad"
          x1="2"
          y1="2"
          x2="38"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#22D3EE" stopOpacity="0.85" />
          <stop offset="1" stopColor="#8B5CF6" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function AnimatedNumber({ value }) {
  const prefersReducedMotion = useReducedMotion();
  const numericTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [displayValue, setDisplayValue] = useState(() =>
    prefersReducedMotion ? numericTarget : 0
  );
  const prevValueRef = useRef(prefersReducedMotion ? numericTarget : 0);

  useEffect(() => {
    const startVal = prevValueRef.current;
    prevValueRef.current = numericTarget;

    if (prefersReducedMotion || startVal === numericTarget) {
      const frame = requestAnimationFrame(() => setDisplayValue(numericTarget));
      return () => cancelAnimationFrame(frame);
    }

    const durationMs = 550;
    let startTime = null;
    let rafId = null;

    const tick = (timestamp) => {
      if (startTime === null) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (numericTarget - startVal) * eased);
      setDisplayValue(nextVal);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [numericTarget, prefersReducedMotion]);

  return <>{displayValue.toLocaleString()}</>;
}

function DistributionChartTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-[#080F1C]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 font-semibold text-[#F1F5F9]">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: entry.color }}
        />
        <span>{entry.label}</span>
      </div>
      <p className="mt-1 font-mono-tech text-[11px] text-[#22D3EE]">
        Count: {entry.count}
      </p>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading faculty dashboard">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6">
        <div className="h-5 w-56 rounded bg-slate-800" />
        <div className="mt-2 h-3.5 w-80 rounded bg-slate-800/80" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5"
          >
            <div className="h-3.5 w-32 rounded bg-slate-800" />
            <div className="mt-3 h-8 w-16 rounded bg-slate-700/80" />
            <div className="mt-3 h-3 w-40 rounded bg-slate-800/80" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
      </div>
    </div>
  );
}

function LaboratoriesSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
      aria-busy="true"
      aria-label="Loading laboratories"
    >
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="h-4 w-44 rounded bg-slate-800" />
              <div className="h-3 w-24 rounded bg-slate-800/80" />
            </div>
            <div className="h-6 w-20 rounded-full bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-12 rounded-xl bg-slate-800/70" />
            <div className="h-12 rounded-xl bg-slate-800/70" />
          </div>
          <div className="h-9 rounded-xl bg-slate-800" />
        </div>
      ))}
    </div>
  );
}

function ReservationsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading your reservations">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-20 rounded-xl bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}

function FaultReportsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading fault reports">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-4"
          >
            <div className="h-3 w-16 rounded bg-slate-800" />
            <div className="mt-2 h-6 w-10 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-24 rounded-xl bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main FacultyDashboard Component                                            */
/* -------------------------------------------------------------------------- */

export default function FacultyDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const prefersReducedMotion = useReducedMotion();
  const { user, membership, college, logout } = useAuth();

  // Navigation & layout state
  const [activeSection, setActiveSection] = useState(() => {
    const requested = location.state?.section || searchParams.get('section');
    return requested && VALID_SECTION_IDS.has(requested) ? requested : 'overview';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState([]);
  const toastCounterRef = useRef(0);

  // Overview state
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardStale, setDashboardStale] = useState(false);
  const [hasFetchedDashboard, setHasFetchedDashboard] = useState(false);

  // Explore Laboratories state
  const [bookableLabs, setBookableLabs] = useState([]);
  const [labsTimezone, setLabsTimezone] = useState('');
  const [policyInfo, setPolicyInfo] = useState({
    bookingApprovalRequired: null,
  });
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);
  const [isRefreshingLabs, setIsRefreshingLabs] = useState(false);
  const [labsError, setLabsError] = useState('');
  const [hasFetchedLabs, setHasFetchedLabs] = useState(false);
  const [labSearch, setLabSearch] = useState('');
  const [labDepartmentFilter, setLabDepartmentFilter] = useState('all');
  const [labTypeFilter, setLabTypeFilter] = useState('all');

  // Reserve Laboratory state
  const [reservationType, setReservationType] = useState('full_lab'); // 'individual' | 'full_lab'
  const [reserveLabId, setReserveLabId] = useState('');
  const [reserveStartDateYmd, setReserveStartDateYmd] = useState('');
  const [reserveStartTime, setReserveStartTime] = useState('10:00');
  const [reserveEndDateYmd, setReserveEndDateYmd] = useState('');
  const [reserveEndTime, setReserveEndTime] = useState('12:00');
  const [reservePurpose, setReservePurpose] = useState('');
  const [reserveFormErrors, setReserveFormErrors] = useState({});
  const [reserveSubmitError, setReserveSubmitError] = useState('');
  const [availabilityState, setAvailabilityState] = useState(null);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const availabilityReqRef = useRef(0);
  const [confirmReserveModalOpen, setConfirmReserveModalOpen] = useState(false);
  const [isCreatingReservation, setIsCreatingReservation] = useState(false);
  const [createdReservationResult, setCreatedReservationResult] = useState(null);

  // My Reservations state
  const [reservationsTab, setReservationsTab] = useState('all'); // 'all' | 'upcoming' | 'pending' | 'full_lab' | 'individual' | 'history'
  const [reservationStatusFilter, setReservationStatusFilter] = useState('all');
  const [reservationTypeFilter, setReservationTypeFilter] = useState('all');
  const [reservationFromDate, setReservationFromDate] = useState('');
  const [reservationToDate, setReservationToDate] = useState('');
  const [reservationSearch, setReservationSearch] = useState('');
  const [myReservations, setMyReservations] = useState([]);
  const [isLoadingReservations, setIsLoadingReservations] = useState(false);
  const [isRefreshingReservations, setIsRefreshingReservations] = useState(false);
  const [reservationsError, setReservationsError] = useState('');
  const [hasFetchedReservations, setHasFetchedReservations] = useState(false);
  const reservationsReqRef = useRef(0);
  const [reservationClockMs, setReservationClockMs] = useState(() => Date.now());

  // Reservation Details & Cancel modals
  const [detailReservation, setDetailReservation] = useState(null);
  const [cancelModalReservation, setCancelModalReservation] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [isCancellingReservation, setIsCancellingReservation] = useState(false);

  // Report a Fault (QR) state
  const [qrInputMode, setQrInputMode] = useState('link'); // 'link' | 'token'
  const [qrInputValue, setQrInputValue] = useState('');
  const [qrInputError, setQrInputError] = useState('');

  // My Fault Reports state
  const [myFaultsTab, setMyFaultsTab] = useState('all');
  const [myFaultCategoryFilter, setMyFaultCategoryFilter] = useState('all');
  const [myFaultSeverityFilter, setMyFaultSeverityFilter] = useState('all');
  const [myFaultSearch, setMyFaultSearch] = useState('');
  const [myFaultReports, setMyFaultReports] = useState([]);
  const [unfilteredFaultSummary, setUnfilteredFaultSummary] = useState(null);
  const [isLoadingMyFaults, setIsLoadingMyFaults] = useState(false);
  const [isRefreshingMyFaults, setIsRefreshingMyFaults] = useState(false);
  const [myFaultsError, setMyFaultsError] = useState('');
  const [hasFetchedMyFaults, setHasFetchedMyFaults] = useState(false);
  const myFaultsReqRef = useRef(0);
  const [detailFaultReport, setDetailFaultReport] = useState(null);

  const collegeTimezone = dashboardData?.timezone || labsTimezone || '';
  const effectiveApprovalRequired =
    policyInfo.bookingApprovalRequired !== null
      ? policyInfo.bookingApprovalRequired
      : dashboardData?.bookingPolicies?.bookingApprovalRequired ?? true;

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (type, title, message) => {
      const id = ++toastCounterRef.current;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 5000);
    },
    [dismissToast]
  );

  /* ------------------------------------------------------------------------ */
  /* Data Fetchers                                                            */
  /* ------------------------------------------------------------------------ */

  const applyDashboardSuccess = useCallback((responseBody) => {
    const data = responseBody?.data || null;
    setDashboardData(data);
    setHasFetchedDashboard(true);
    setDashboardError('');
    setDashboardStale(false);
    setReservationClockMs(Date.now());
    if (data?.timezone) {
      const today = getTodayYmdInTimezone(data.timezone);
      setReserveStartDateYmd((prev) => prev || today);
      setReserveEndDateYmd((prev) => prev || today);
    }
    if (data?.bookingPolicies && typeof data.bookingPolicies.bookingApprovalRequired === 'boolean') {
      setPolicyInfo((prev) => ({
        bookingApprovalRequired:
          prev.bookingApprovalRequired !== null
            ? prev.bookingApprovalRequired
            : data.bookingPolicies.bookingApprovalRequired,
      }));
    }
  }, []);

  const applyDashboardError = useCallback((err, hadExisting) => {
    const msg = extractErrorMessage(err, 'Failed to load faculty dashboard statistics.');
    setDashboardError(msg);
    if (hadExisting) {
      setDashboardStale(true);
    }
    return msg;
  }, []);

  const fetchFacultyDashboard = useCallback(
    async ({ isRefresh = false, showErrorToast = false } = {}) => {
      const hadExisting = Boolean(dashboardData);
      if (isRefresh || hadExisting) {
        setIsRefreshingDashboard(true);
      } else {
        setIsLoadingDashboard(true);
      }
      setDashboardError('');

      try {
        const responseBody = await getFacultyDashboard();
        applyDashboardSuccess(responseBody);
        return { ok: true };
      } catch (err) {
        const msg = applyDashboardError(err, hadExisting);
        if (hadExisting && showErrorToast) {
          addToast('error', 'Overview Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        setIsLoadingDashboard(false);
        setIsRefreshingDashboard(false);
      }
    },
    [addToast, applyDashboardError, applyDashboardSuccess, dashboardData]
  );

  // Initial Overview fetch on mount
  useEffect(() => {
    let active = true;
    getFacultyDashboard()
      .then((responseBody) => {
        if (active) applyDashboardSuccess(responseBody);
      })
      .catch((err) => {
        if (active) applyDashboardError(err, false);
      })
      .finally(() => {
        if (active) setIsLoadingDashboard(false);
      });

    return () => {
      active = false;
    };
  }, [applyDashboardError, applyDashboardSuccess]);

  const fetchBookableLaboratoriesList = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (isRefresh) {
        setIsRefreshingLabs(true);
      } else {
        setIsLoadingLabs(true);
      }
      setLabsError('');

      try {
        const responseBody = await getBookableLaboratories();
        const payload = responseBody?.data || {};
        const labs = Array.isArray(payload.laboratories) ? payload.laboratories : [];
        setBookableLabs(labs);
        setHasFetchedLabs(true);
        if (payload.timezone) {
          setLabsTimezone(payload.timezone);
          const today = getTodayYmdInTimezone(payload.timezone);
          setReserveStartDateYmd((prev) => prev || today);
          setReserveEndDateYmd((prev) => prev || today);
        }
        if (typeof payload.bookingApprovalRequired === 'boolean') {
          setPolicyInfo({ bookingApprovalRequired: payload.bookingApprovalRequired });
        }
        return { ok: true, labs };
      } catch (err) {
        const msg = extractErrorMessage(err, 'Failed to load campus laboratories.');
        setLabsError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        setIsLoadingLabs(false);
        setIsRefreshingLabs(false);
      }
    },
    [addToast]
  );

  const fetchMyReservationsList = useCallback(
    async (filters, { isRefresh = false } = {}) => {
      const reqVersion = ++reservationsReqRef.current;

      if (isRefresh) {
        setIsRefreshingReservations(true);
      } else {
        setIsLoadingReservations(true);
      }
      setReservationsError('');

      try {
        const responseBody = await getMyBookings(filters);
        if (reqVersion !== reservationsReqRef.current) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setMyReservations(list);
        setHasFetchedReservations(true);
        setReservationClockMs(Date.now());
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== reservationsReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load your reservations.');
        setReservationsError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === reservationsReqRef.current) {
          setIsLoadingReservations(false);
          setIsRefreshingReservations(false);
        }
      }
    },
    [addToast]
  );

  const getCurrentReservationBackendFilters = useCallback(() => {
    const effectiveStatus =
      reservationsTab === 'upcoming'
        ? 'approved'
        : reservationsTab === 'pending'
        ? 'pending'
        : reservationsTab === 'all' ||
          reservationsTab === 'full_lab' ||
          reservationsTab === 'individual'
        ? reservationStatusFilter
        : 'all';

    const effectiveType =
      reservationsTab === 'full_lab'
        ? 'full_lab'
        : reservationsTab === 'individual'
        ? 'individual'
        : reservationTypeFilter;

    const { from, to } = buildTimezoneDateBounds(
      reservationFromDate,
      reservationToDate,
      collegeTimezone
    );

    return {
      status: effectiveStatus,
      bookingType: effectiveType,
      from,
      to,
    };
  }, [
    collegeTimezone,
    reservationFromDate,
    reservationStatusFilter,
    reservationToDate,
    reservationTypeFilter,
    reservationsTab,
  ]);

  // Sync My Reservations whenever section or backend filters change
  useEffect(() => {
    if (activeSection !== 'reservations') return;

    const filters = getCurrentReservationBackendFilters();
    const timer = setTimeout(() => {
      fetchMyReservationsList(filters);
    }, 0);

    return () => clearTimeout(timer);
  }, [activeSection, fetchMyReservationsList, getCurrentReservationBackendFilters]);

  const fetchMyFaultReportsList = useCallback(
    async (filters, { isRefresh = false, isUnfilteredSnapshot = false } = {}) => {
      const reqVersion = ++myFaultsReqRef.current;

      if (isRefresh) {
        setIsRefreshingMyFaults(true);
      } else {
        setIsLoadingMyFaults(true);
      }
      setMyFaultsError('');

      try {
        const responseBody = await getMyFaultReports(filters);
        if (reqVersion !== myFaultsReqRef.current) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setMyFaultReports(list);
        setHasFetchedMyFaults(true);

        if (isUnfilteredSnapshot) {
          const summary = {
            total: list.length,
            pending: 0,
            verified: 0,
            inProgress: 0,
            resolved: 0,
            rejected: 0,
          };
          list.forEach((item) => {
            if (item.status === 'pending') summary.pending += 1;
            else if (item.status === 'verified') summary.verified += 1;
            else if (item.status === 'in_progress') summary.inProgress += 1;
            else if (item.status === 'resolved') summary.resolved += 1;
            else if (item.status === 'rejected') summary.rejected += 1;
          });
          setUnfilteredFaultSummary(summary);
        }

        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== myFaultsReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load your fault reports.');
        setMyFaultsError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === myFaultsReqRef.current) {
          setIsLoadingMyFaults(false);
          setIsRefreshingMyFaults(false);
        }
      }
    },
    [addToast]
  );

  // Sync URL query/state section requests (e.g., returning from EquipmentScan.jsx)
  useEffect(() => {
    const requested = location.state?.section || searchParams.get('section');
    if (!requested || !VALID_SECTION_IDS.has(requested)) return;

    const timer = setTimeout(() => {
      setActiveSection(requested);
      if (requested === 'myFaults' && hasFetchedDashboard) {
        fetchFacultyDashboard({ isRefresh: true });
      }
      if (searchParams.get('section')) {
        setSearchParams({}, { replace: true });
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    fetchFacultyDashboard,
    hasFetchedDashboard,
    location.state,
    searchParams,
    setSearchParams,
  ]);

  // Sync My Fault Reports whenever the section or backend filters change
  useEffect(() => {
    if (activeSection !== 'myFaults') return;

    const isUnfiltered =
      myFaultsTab === 'all' &&
      myFaultCategoryFilter === 'all' &&
      myFaultSeverityFilter === 'all';

    const timer = setTimeout(() => {
      fetchMyFaultReportsList(
        {
          status: myFaultsTab,
          category: myFaultCategoryFilter,
          severity: myFaultSeverityFilter,
        },
        { isUnfilteredSnapshot: isUnfiltered }
      );
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    myFaultsTab,
    myFaultCategoryFilter,
    myFaultSeverityFilter,
    fetchMyFaultReportsList,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Navigation & Reservation Handlers                                        */
  /* ------------------------------------------------------------------------ */

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'overview') {
      if (!hasFetchedDashboard && !isLoadingDashboard) {
        fetchFacultyDashboard();
      } else if (hasFetchedDashboard && !isLoadingDashboard && !isRefreshingDashboard) {
        fetchFacultyDashboard({ isRefresh: true });
      }
    } else if (sectionId === 'explore' || sectionId === 'reserve') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchBookableLaboratoriesList();
      }
      if (sectionId === 'reserve') {
        const today = getTodayYmdInTimezone(collegeTimezone);
        if (!reserveStartDateYmd) setReserveStartDateYmd(today);
        if (!reserveEndDateYmd) setReserveEndDateYmd(today);
      }
    }
  };

  const navigateToReserve = (type = 'full_lab', labId = '') => {
    setCreatedReservationResult(null);
    setReserveSubmitError('');
    setAvailabilityError('');
    setAvailabilityState(null);
    availabilityReqRef.current += 1;
    setReservationType(type === 'individual' ? 'individual' : 'full_lab');
    if (labId) {
      setReserveLabId(labId);
    }
    const today = getTodayYmdInTimezone(collegeTimezone);
    if (!reserveStartDateYmd) setReserveStartDateYmd(today);
    if (!reserveEndDateYmd) setReserveEndDateYmd(today);
    setReserveFormErrors({});
    handleSelectSection('reserve');
  };

  const navigateToReservationsTab = (tabId, statusOverride = null) => {
    setReservationsTab(tabId);
    if (statusOverride !== null) {
      setReservationStatusFilter(statusOverride);
    } else if (tabId === 'all' || tabId === 'full_lab' || tabId === 'individual') {
      setReservationStatusFilter('all');
    }
    if (tabId === 'all') {
      setReservationTypeFilter('all');
    }
    handleSelectSection('reservations');
  };

  const invalidateAvailability = useCallback(() => {
    availabilityReqRef.current += 1;
    setAvailabilityState(null);
    setAvailabilityError('');
    setIsCheckingAvailability(false);
  }, []);

  const handleReserveFieldChange = (field, value) => {
    if (field === 'bookingType') {
      setReservationType(value);
      invalidateAvailability();
    } else if (field === 'laboratoryId') {
      setReserveLabId(value);
      invalidateAvailability();
    } else if (field === 'startDate') {
      setReserveStartDateYmd(value);
      if (!reserveEndDateYmd || value > reserveEndDateYmd || reserveEndDateYmd === reserveStartDateYmd) {
        setReserveEndDateYmd(value);
      }
      invalidateAvailability();
    } else if (field === 'startTime') {
      setReserveStartTime(value);
      invalidateAvailability();
    } else if (field === 'endDate') {
      setReserveEndDateYmd(value);
      invalidateAvailability();
    } else if (field === 'endTime') {
      setReserveEndTime(value);
      invalidateAvailability();
    } else if (field === 'purpose') {
      setReservePurpose(value);
    }

    if (reserveFormErrors[field] || (field === 'startDate' && reserveFormErrors.endDate)) {
      setReserveFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        if (field === 'startDate' || field === 'endDate' || field === 'startTime' || field === 'endTime') {
          delete next.endTime;
          delete next.endDate;
          delete next.startTime;
        }
        return next;
      });
    }
    if (reserveSubmitError) {
      setReserveSubmitError('');
    }
  };

  const computeReservationIntervalUtc = useCallback(
    ({ checkFuture = true } = {}) => {
      const errors = {};
      if (!reserveLabId) {
        errors.laboratoryId = 'Please select a laboratory.';
      }
      if (reservationType !== 'individual' && reservationType !== 'full_lab') {
        errors.bookingType = 'Please select a reservation type.';
      }

      const startConv = zonedDateTimeToUtcIso(
        reserveStartDateYmd,
        reserveStartTime,
        collegeTimezone
      );
      if (!startConv.ok) {
        errors.startTime = startConv.error;
      }

      const endConv = zonedDateTimeToUtcIso(
        reserveEndDateYmd,
        reserveEndTime,
        collegeTimezone
      );
      if (!endConv.ok) {
        errors.endTime = endConv.error;
      }

      if (startConv.ok && checkFuture && startConv.ms <= Date.now()) {
        errors.startTime = 'Start time must be in the future (using the college timezone).';
      }

      if (startConv.ok && endConv.ok && endConv.ms <= startConv.ms) {
        errors.endTime = 'End date and time must be later than start date and time.';
      }

      return { errors, startConv, endConv };
    },
    [
      collegeTimezone,
      reservationType,
      reserveEndDateYmd,
      reserveEndTime,
      reserveLabId,
      reserveStartDateYmd,
      reserveStartTime,
    ]
  );

  const handleCheckAvailability = async () => {
    setReserveSubmitError('');
    setAvailabilityError('');

    const { errors, startConv, endConv } = computeReservationIntervalUtc({ checkFuture: true });
    if (Object.keys(errors).length > 0) {
      setReserveFormErrors((prev) => ({ ...prev, ...errors }));
      return;
    }

    const reqVersion = ++availabilityReqRef.current;
    setIsCheckingAvailability(true);

    try {
      const responseBody = await getBookingAvailability({
        laboratoryId: reserveLabId,
        bookingType: reservationType,
        startTime: startConv.iso,
        endTime: endConv.iso,
      });

      if (reqVersion !== availabilityReqRef.current) return;

      const data = responseBody?.data || null;
      setAvailabilityState(data);
    } catch (err) {
      if (reqVersion !== availabilityReqRef.current) return;
      const msg = extractErrorMessage(err, 'Failed to check laboratory availability.');
      setAvailabilityError(msg);
      setAvailabilityState(null);
    } finally {
      if (reqVersion === availabilityReqRef.current) {
        setIsCheckingAvailability(false);
      }
    }
  };

  const handleOpenReserveConfirm = (e) => {
    e.preventDefault();
    setReserveSubmitError('');
    setCreatedReservationResult(null);

    const { errors } = computeReservationIntervalUtc({ checkFuture: true });
    const trimmedPurpose = reservePurpose.trim();
    if (!trimmedPurpose) {
      errors.purpose = 'Reservation purpose is required.';
    } else if (trimmedPurpose.length < 5 || trimmedPurpose.length > 500) {
      errors.purpose = 'Purpose must be between 5 and 500 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setReserveFormErrors(errors);
      return;
    }

    setReserveFormErrors({});
    setConfirmReserveModalOpen(true);
  };

  const handleConfirmCreateReservation = async () => {
    if (isCreatingReservation) return;

    const { errors, startConv, endConv } = computeReservationIntervalUtc({ checkFuture: true });
    const trimmedPurpose = reservePurpose.trim();
    if (trimmedPurpose.length < 5 || trimmedPurpose.length > 500) {
      errors.purpose = 'Purpose must be between 5 and 500 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setConfirmReserveModalOpen(false);
      setReserveFormErrors(errors);
      return;
    }

    setIsCreatingReservation(true);
    setReserveSubmitError('');

    try {
      const responseBody = await createBooking({
        laboratoryId: reserveLabId,
        bookingType: reservationType,
        purpose: trimmedPurpose,
        startTime: startConv.iso,
        endTime: endConv.iso,
      });

      const created = responseBody?.data || null;
      setConfirmReserveModalOpen(false);
      setCreatedReservationResult({
        booking: created,
        message: responseBody?.message || 'Reservation request submitted.',
      });
      setReservePurpose('');
      invalidateAvailability();

      addToast(
        'success',
        created?.status === 'approved' ? 'Reservation Confirmed' : 'Reservation Submitted',
        responseBody?.message || 'Your laboratory reservation request was processed.'
      );

      // Refresh dashboard & reservation history if loaded
      fetchFacultyDashboard({ isRefresh: true });
      if (hasFetchedReservations) {
        fetchMyReservationsList(getCurrentReservationBackendFilters(), { isRefresh: true });
      }
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to submit reservation request.');
      setConfirmReserveModalOpen(false);
      setReserveSubmitError(msg);
      addToast('error', 'Reservation Failed', msg);

      if (status === 409 || status === 403) {
        invalidateAvailability();
        fetchBookableLaboratoriesList({ isRefresh: true });
        fetchFacultyDashboard({ isRefresh: true });
      }
    } finally {
      setIsCreatingReservation(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Cancel Reservation Handlers                                              */
  /* ------------------------------------------------------------------------ */

  const openCancelReservationModal = useCallback((booking) => {
    setCancelModalReservation(booking);
    setCancellationReason('');
    setCancelError('');
  }, []);

  const handleConfirmCancelReservation = async (e) => {
    e.preventDefault();
    if (!cancelModalReservation?._id || isCancellingReservation) return;

    const trimmedReason = cancellationReason.trim();
    if (trimmedReason.length > 500) {
      setCancelError('Cancellation reason cannot exceed 500 characters.');
      return;
    }

    setIsCancellingReservation(true);
    setCancelError('');

    try {
      const payload = trimmedReason ? { cancellationReason: trimmedReason } : {};
      const responseBody = await cancelBooking(cancelModalReservation._id, payload);
      setCancelModalReservation(null);
      addToast(
        'success',
        'Reservation Cancelled',
        responseBody?.message || 'Your laboratory reservation has been cancelled.'
      );

      await Promise.all([
        fetchMyReservationsList(getCurrentReservationBackendFilters(), { isRefresh: true }),
        fetchFacultyDashboard({ isRefresh: true }),
      ]);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to cancel reservation.');
      setCancelError(msg);
      if (status === 409) {
        fetchMyReservationsList(getCurrentReservationBackendFilters(), { isRefresh: true });
        fetchFacultyDashboard({ isRefresh: true });
      }
    } finally {
      setIsCancellingReservation(false);
    }
  };

  const handleOpenEquipmentByQr = (e) => {
    e.preventDefault();
    const parsed = parseEquipmentQrInput(qrInputValue, qrInputMode);
    if (!parsed.ok) {
      setQrInputError(parsed.error);
      return;
    }
    setQrInputError('');
    navigate(`/equipment/scan/${parsed.token}`);
  };

  /* ------------------------------------------------------------------------ */
  /* Logout Handler                                                           */
  /* ------------------------------------------------------------------------ */

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      addToast(
        'error',
        'Logout Failed',
        extractErrorMessage(
          err,
          'Unable to end your session cleanly. Your session may still be active.'
        )
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Derived Data & Filters                                                   */
  /* ------------------------------------------------------------------------ */

  const bookingDistributionChartData = useMemo(() => {
    const b = dashboardData?.bookings;
    if (!b) return [];
    return [
      { key: 'pending', label: 'Pending', count: b.pending ?? 0, color: '#F59E0B' },
      { key: 'approved', label: 'Approved', count: b.approved ?? 0, color: '#14B8A6' },
      { key: 'completed', label: 'Completed', count: b.completed ?? 0, color: '#22D3EE' },
      { key: 'rejected', label: 'Rejected', count: b.rejected ?? 0, color: '#EF4444' },
      { key: 'cancelled', label: 'Cancelled', count: b.cancelled ?? 0, color: '#94A3B8' },
    ];
  }, [dashboardData]);

  const bookingTypeChartData = useMemo(() => {
    const b = dashboardData?.bookings;
    if (!b) return [];
    return [
      { key: 'full_lab', label: 'Full Laboratory', count: b.fullLab ?? 0, color: '#8B5CF6' },
      { key: 'individual', label: 'Individual Seat', count: b.individual ?? 0, color: '#22D3EE' },
    ];
  }, [dashboardData]);

  const faultDistributionChartData = useMemo(() => {
    const f = dashboardData?.faults;
    if (!f) return [];
    return [
      { key: 'pending', label: 'Pending', count: f.pending ?? 0, color: '#F59E0B' },
      { key: 'verified', label: 'Verified', count: f.verified ?? 0, color: '#22D3EE' },
      { key: 'inProgress', label: 'In Progress', count: f.inProgress ?? 0, color: '#8B5CF6' },
      { key: 'resolved', label: 'Resolved', count: f.resolved ?? 0, color: '#14B8A6' },
      { key: 'rejected', label: 'Rejected', count: f.rejected ?? 0, color: '#EF4444' },
    ];
  }, [dashboardData]);

  const availableDepartments = useMemo(() => {
    const set = new Set();
    bookableLabs.forEach((lab) => {
      if (lab.department) set.add(lab.department);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bookableLabs]);

  const filteredLabs = useMemo(() => {
    const query = labSearch.trim().toLowerCase();
    return bookableLabs.filter((lab) => {
      if (labDepartmentFilter !== 'all' && lab.department !== labDepartmentFilter) return false;
      if (labTypeFilter !== 'all' && lab.type !== labTypeFilter) return false;
      if (!query) return true;
      return (
        String(lab.name || '').toLowerCase().includes(query) ||
        String(lab.code || '').toLowerCase().includes(query) ||
        String(lab.department || '').toLowerCase().includes(query) ||
        String(lab.location || '').toLowerCase().includes(query)
      );
    });
  }, [bookableLabs, labDepartmentFilter, labSearch, labTypeFilter]);

  const hasLabFilters =
    labSearch.trim() !== '' || labDepartmentFilter !== 'all' || labTypeFilter !== 'all';

  const clearLabFilters = () => {
    setLabSearch('');
    setLabDepartmentFilter('all');
    setLabTypeFilter('all');
  };

  const selectedReserveLab = useMemo(
    () => bookableLabs.find((lab) => lab._id === reserveLabId) || null,
    [bookableLabs, reserveLabId]
  );

  const reservePreviewSummary = useMemo(() => {
    const startConv = zonedDateTimeToUtcIso(
      reserveStartDateYmd,
      reserveStartTime,
      collegeTimezone
    );
    const endConv = zonedDateTimeToUtcIso(reserveEndDateYmd, reserveEndTime, collegeTimezone);
    if (!startConv.ok || !endConv.ok || endConv.ms <= startConv.ms) {
      return null;
    }
    return {
      windowLabel: formatBookingWindowInTimezone(startConv.iso, endConv.iso, collegeTimezone),
      durationLabel: formatDurationBetweenIso(startConv.iso, endConv.iso),
    };
  }, [
    collegeTimezone,
    reserveEndDateYmd,
    reserveEndTime,
    reserveStartDateYmd,
    reserveStartTime,
  ]);

  const displayedReservations = useMemo(() => {
    const query = reservationSearch.trim().toLowerCase();

    return myReservations.filter((booking) => {
      const startMs = new Date(booking.startTime).getTime();
      const endMs = new Date(booking.endTime).getTime();

      if (reservationsTab === 'upcoming') {
        if (
          booking.status !== 'approved' ||
          !Number.isFinite(startMs) ||
          startMs <= reservationClockMs
        ) {
          return false;
        }
      } else if (reservationsTab === 'pending') {
        if (booking.status !== 'pending') {
          return false;
        }
      } else if (reservationsTab === 'full_lab') {
        if (booking.bookingType !== 'full_lab') {
          return false;
        }
      } else if (reservationsTab === 'individual') {
        if (booking.bookingType !== 'individual') {
          return false;
        }
      } else if (reservationsTab === 'history') {
        const isTerminalStatus =
          booking.status === 'completed' ||
          booking.status === 'rejected' ||
          booking.status === 'cancelled';
        const isPastNonTerminal =
          (booking.status === 'approved' &&
            Number.isFinite(endMs) &&
            endMs <= reservationClockMs) ||
          (booking.status === 'pending' &&
            Number.isFinite(startMs) &&
            startMs <= reservationClockMs);
        if (!isTerminalStatus && !isPastNonTerminal) {
          return false;
        }
      }

      if (!query) return true;
      const lab = getBookingLabInfo(booking);
      return (
        String(lab.name || '').toLowerCase().includes(query) ||
        String(lab.code || '').toLowerCase().includes(query) ||
        String(booking.purpose || '').toLowerCase().includes(query)
      );
    });
  }, [myReservations, reservationClockMs, reservationSearch, reservationsTab]);

  const hasReservationFilters =
    ((reservationsTab === 'all' ||
      reservationsTab === 'full_lab' ||
      reservationsTab === 'individual') &&
      reservationStatusFilter !== 'all') ||
    ((reservationsTab === 'all' ||
      reservationsTab === 'upcoming' ||
      reservationsTab === 'pending' ||
      reservationsTab === 'history') &&
      reservationTypeFilter !== 'all') ||
    reservationFromDate !== '' ||
    reservationToDate !== '' ||
    reservationSearch.trim() !== '';

  const clearReservationFilters = () => {
    if (
      reservationsTab === 'all' ||
      reservationsTab === 'full_lab' ||
      reservationsTab === 'individual'
    ) {
      setReservationStatusFilter('all');
    }
    if (
      reservationsTab === 'all' ||
      reservationsTab === 'upcoming' ||
      reservationsTab === 'pending' ||
      reservationsTab === 'history'
    ) {
      setReservationTypeFilter('all');
    }
    setReservationFromDate('');
    setReservationToDate('');
    setReservationSearch('');
  };

  const qrParsedPreview = useMemo(() => {
    if (!qrInputValue.trim()) return null;
    return parseEquipmentQrInput(qrInputValue, qrInputMode);
  }, [qrInputMode, qrInputValue]);

  const filteredMyFaultReports = useMemo(() => {
    const query = myFaultSearch.trim().toLowerCase();
    if (!query) return myFaultReports;

    return myFaultReports.filter((report) => {
      const eq = getFaultEquipmentInfo(report);
      return (
        String(report.title || '').toLowerCase().includes(query) ||
        String(eq.name || '').toLowerCase().includes(query) ||
        String(eq.assetCode || '').toLowerCase().includes(query)
      );
    });
  }, [myFaultReports, myFaultSearch]);

  const faultSummaryCounts = useMemo(() => {
    if (unfilteredFaultSummary) return unfilteredFaultSummary;
    const stats = dashboardData?.faults;
    if (stats) {
      return {
        total: stats.total ?? 0,
        pending: stats.pending ?? 0,
        verified: stats.verified ?? 0,
        inProgress: stats.inProgress ?? 0,
        resolved: stats.resolved ?? 0,
        rejected: stats.rejected ?? 0,
      };
    }
    return {
      total: myFaultReports.length,
      pending: 0,
      verified: 0,
      inProgress: 0,
      resolved: 0,
      rejected: 0,
    };
  }, [dashboardData, myFaultReports.length, unfilteredFaultSummary]);

  const hasMyFaultFilters =
    myFaultsTab !== 'all' ||
    myFaultCategoryFilter !== 'all' ||
    myFaultSeverityFilter !== 'all' ||
    myFaultSearch.trim() !== '';

  const clearMyFaultFilters = () => {
    setMyFaultsTab('all');
    setMyFaultCategoryFilter('all');
    setMyFaultSeverityFilter('all');
    setMyFaultSearch('');
  };

  const activeSectionMeta =
    SIDEBAR_SECTIONS.find((item) => item.id === activeSection) || SIDEBAR_SECTIONS[0];

  /* ------------------------------------------------------------------------ */
  /* Sidebar Renderer                                                         */
  /* ------------------------------------------------------------------------ */

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-4">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <LabOpsLogoMark className="h-8 w-8 shrink-0" />
            {(!sidebarCollapsed || isMobile) && (
              <div className="min-w-0">
                <span className="block truncate font-display text-base font-bold text-[#F1F5F9]">
                  LabOps <span className="text-[#22D3EE]">AI</span>
                </span>
                <span className="block truncate font-mono-tech text-[10px] uppercase tracking-wider text-[#8B5CF6]">
                  Faculty Portal
                </span>
              </div>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation drawer"
              className="rounded-lg border border-slate-700 p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex rounded-lg border border-slate-800 bg-[#080F1C]/80 p-1.5 text-[#94A3B8] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <nav className="space-y-1 p-3" aria-label="Faculty Dashboard Sections">
          {SIDEBAR_SECTIONS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <Motion.button
                key={item.id}
                type="button"
                whileHover={prefersReducedMotion ? undefined : { x: 2 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                onClick={() => {
                  handleSelectSection(item.id);
                  if (isMobile) setMobileSidebarOpen(false);
                }}
                title={sidebarCollapsed && !isMobile ? item.label : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-[#22D3EE]/35 bg-[#22D3EE]/12 text-[#22D3EE]'
                    : 'border border-transparent text-[#94A3B8] hover:bg-slate-800/60 hover:text-[#F1F5F9]'
                } ${sidebarCollapsed && !isMobile ? 'justify-center px-2' : ''}`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>
              </Motion.button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800/80 p-3 space-y-2.5">
        {(!sidebarCollapsed || isMobile) && (
          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
            <p className="truncate font-semibold text-[#F1F5F9]">
              {user?.fullName || 'Faculty Member'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#A78BFA]">
              {formatRoleLabel(membership?.role || 'faculty')}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
              {college?.name || 'Institution'}
            </p>
          </div>
        )}

        <Motion.button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          whileTap={isLoggingOut || prefersReducedMotion ? undefined : { scale: 0.98 }}
          title={sidebarCollapsed && !isMobile ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3 py-2.5 text-sm font-medium text-[#94A3B8] transition-colors hover:border-[#EF4444]/50 hover:text-[#FCA5A5] disabled:opacity-60 ${
            sidebarCollapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
        >
          {isLoggingOut ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4 shrink-0" />
          )}
          {(!sidebarCollapsed || isMobile) && (
            <span>{isLoggingOut ? 'Signing Out...' : 'Logout'}</span>
          )}
        </Motion.button>
      </div>
    </div>
  );

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="relative min-h-screen flex bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-40" />
      <div className="pointer-events-none fixed -top-32 right-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/10 blur-[130px]" />

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 border-r border-slate-800/80 bg-[#080F1C]/90 backdrop-blur-xl transition-all duration-300 z-20 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#080F1C]/80 backdrop-blur-sm lg:hidden"
          >
            <Motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-64 border-r border-slate-800 bg-[#080F1C]"
            >
              {renderSidebarNav(true)}
            </Motion.aside>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#080F1C]/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-slate-800 bg-[#111C2E] p-2 text-[#94A3B8] hover:text-[#F1F5F9] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-sm sm:text-base font-bold text-[#F1F5F9]">
                    {activeSectionMeta.label}
                  </span>
                  <span className="hidden sm:inline-flex items-center rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 font-mono-tech text-[10px] uppercase text-[#C4B5FD]">
                    {formatRoleLabel(membership?.role || 'faculty')}
                  </span>
                </div>
                <p className="truncate text-xs text-[#94A3B8]">
                  {college?.name || 'Campus Workspace'}
                  {college?.code ? ` (${college.code})` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-800 bg-[#111C2E]/90 px-3 py-1.5 text-xs">
                <GraduationCap className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span className="font-medium text-[#F1F5F9]">
                  {user?.fullName || 'Faculty Member'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            {/* ============================================================== */}
            {/* SECTION 1: OVERVIEW                                            */}
            {/* ============================================================== */}
            {activeSection === 'overview' ? (
              <Motion.div
                key="overview"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Welcome Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:p-6 shadow-xl">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#8B5CF6]" />
                      <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#22D3EE]">
                        Faculty Operations Overview
                      </span>
                    </div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      Welcome, {user?.fullName || 'Faculty Member'}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#94A3B8]">
                      {college?.name || 'Your institution'}
                      {college?.code ? ` (${college.code})` : ''} • Coordinate academic lab
                      sessions, individual seat bookings, and equipment fault reports.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {dashboardData?.generatedAt && (
                      <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                        Last updated:{' '}
                        {formatTimestampInTimezone(
                          dashboardData.generatedAt,
                          dashboardData.timezone
                        )}
                      </span>
                    )}
                    <Motion.button
                      type="button"
                      onClick={() =>
                        fetchFacultyDashboard({ isRefresh: true, showErrorToast: true })
                      }
                      disabled={isLoadingDashboard || isRefreshingDashboard}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshingDashboard ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </Motion.button>
                  </div>
                </div>

                {dashboardStale && dashboardError && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FDE68A]">
                    <span>Showing previously loaded statistics. Refresh error: {dashboardError}</span>
                    <button
                      type="button"
                      onClick={() => fetchFacultyDashboard({ isRefresh: true })}
                      className="font-semibold underline hover:text-[#F1F5F9]"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {isLoadingDashboard && !hasFetchedDashboard ? (
                  <OverviewSkeleton />
                ) : dashboardError && !dashboardData ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center shadow-xl">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Faculty Overview
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      {dashboardError}
                    </p>
                    <button
                      type="button"
                      onClick={() => fetchFacultyDashboard()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                ) : dashboardData ? (
                  <>
                    {/* Policy Banner */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/85 px-5 py-3.5 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-[#8B5CF6]" />
                        <span className="font-medium text-[#F1F5F9]">
                          Institutional Faculty Booking Policy:
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            dashboardData.bookingPolicies?.bookingApprovalRequired
                              ? 'border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#FBBF24]'
                              : 'border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#2DD4BF]'
                          }`}
                        >
                          {dashboardData.bookingPolicies?.bookingApprovalRequired
                            ? 'Lab Assistant Approval Required'
                            : 'Instant Approval When Available'}
                        </span>
                      </div>
                      <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                        Timezone: {dashboardData.timezone || 'Institution Local'}
                      </span>
                    </div>

                    {/* 6 Primary Summary Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {[
                        {
                          key: 'activeLabs',
                          label: 'Active Laboratories',
                          value: dashboardData.laboratories?.active ?? 0,
                          icon: FlaskConical,
                          accent: '#22D3EE',
                          subtext: 'Active campus laboratories available for scheduling',
                          targetSection: 'explore',
                        },
                        {
                          key: 'upcomingReservations',
                          label: 'Upcoming Reservations',
                          value: dashboardData.bookings?.upcoming ?? 0,
                          icon: CalendarCheck,
                          accent: '#14B8A6',
                          subtext: 'Approved upcoming full lab and individual bookings',
                          targetReservationsTab: 'upcoming',
                        },
                        {
                          key: 'upcomingFullLab',
                          label: 'Upcoming Full Lab Reservations',
                          value: dashboardData.bookings?.upcomingFullLab ?? 0,
                          icon: Users,
                          accent: '#8B5CF6',
                          subtext: 'Exclusive full-laboratory sessions ahead of start time',
                          targetReservationsTab: 'full_lab',
                          targetStatusOverride: 'approved',
                        },
                        {
                          key: 'upcomingIndividual',
                          label: 'Upcoming Individual Reservations',
                          value: dashboardData.bookings?.upcomingIndividual ?? 0,
                          icon: Monitor,
                          accent: '#38BDF8',
                          subtext: 'Individual seat reservations ahead of start time',
                          targetReservationsTab: 'individual',
                          targetStatusOverride: 'approved',
                        },
                        {
                          key: 'pendingUpcoming',
                          label: 'Upcoming Pending Requests',
                          value: dashboardData.bookings?.pendingUpcoming ?? 0,
                          icon: Clock,
                          accent: '#F59E0B',
                          subtext: `All pending requests: ${dashboardData.bookings?.pending ?? 0}`,
                          targetReservationsTab: 'pending',
                        },
                        {
                          key: 'myFaults',
                          label: 'My Fault Reports',
                          value: dashboardData.faults?.total ?? 0,
                          icon: AlertTriangle,
                          accent: '#F97316',
                          subtext: `Active / open: ${
                            (dashboardData.faults?.pending ?? 0) +
                            (dashboardData.faults?.verified ?? 0) +
                            (dashboardData.faults?.inProgress ?? 0)
                          }`,
                          targetSection: 'myFaults',
                        },
                      ].map((card, idx) => {
                        const CardIcon = card.icon;
                        return (
                          <Motion.button
                            key={card.key}
                            type="button"
                            onClick={() =>
                              card.targetReservationsTab
                                ? navigateToReservationsTab(
                                    card.targetReservationsTab,
                                    card.targetStatusOverride ?? null
                                  )
                                : handleSelectSection(card.targetSection)
                            }
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.28,
                              delay: prefersReducedMotion ? 0 : idx * 0.04,
                            }}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 text-left transition-colors hover:border-[#22D3EE]/45"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-[#94A3B8]">
                                {card.label}
                              </span>
                              <div
                                className="flex h-8 w-8 items-center justify-center rounded-lg border"
                                style={{
                                  borderColor: `${card.accent}40`,
                                  backgroundColor: `${card.accent}15`,
                                  color: card.accent,
                                }}
                              >
                                <CardIcon className="h-4 w-4" />
                              </div>
                            </div>
                            <p className="mt-3 font-display text-3xl font-bold text-[#F1F5F9]">
                              <AnimatedNumber value={card.value} />
                            </p>
                            <p className="mt-2 text-[11px] text-[#94A3B8]">{card.subtext}</p>
                          </Motion.button>
                        );
                      })}
                    </div>

                    {/* 5 Quick Actions */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                      {[
                        {
                          key: 'qa-full',
                          title: 'Reserve Full Laboratory',
                          subtitle: 'Exclusive academic session',
                          icon: Users,
                          accent: '#8B5CF6',
                          actionType: 'reserveFull',
                        },
                        {
                          key: 'qa-ind',
                          title: 'Book Individual Seat',
                          subtitle: 'Reserve 1 seat only',
                          icon: CalendarPlus,
                          accent: '#14B8A6',
                          actionType: 'reserveIndividual',
                        },
                        {
                          key: 'qa-explore',
                          title: 'Explore Laboratories',
                          subtitle: 'Browse labs & capacities',
                          icon: Compass,
                          accent: '#22D3EE',
                          actionType: 'explore',
                        },
                        {
                          key: 'qa-history',
                          title: 'My Reservations',
                          subtitle: 'Manage & review bookings',
                          icon: CalendarCheck,
                          accent: '#38BDF8',
                          actionType: 'reservations',
                        },
                        {
                          key: 'qa-fault',
                          title: 'Report Equipment Fault',
                          subtitle: 'Open asset via QR code',
                          icon: QrCode,
                          accent: '#F59E0B',
                          actionType: 'reportFault',
                        },
                      ].map((qa) => {
                        const QaIcon = qa.icon;
                        return (
                          <Motion.button
                            key={qa.key}
                            type="button"
                            onClick={() => {
                              if (qa.actionType === 'reserveFull') {
                                navigateToReserve('full_lab');
                              } else if (qa.actionType === 'reserveIndividual') {
                                navigateToReserve('individual');
                              } else if (qa.actionType === 'explore') {
                                handleSelectSection('explore');
                              } else if (qa.actionType === 'reservations') {
                                navigateToReservationsTab('all');
                              } else if (qa.actionType === 'reportFault') {
                                handleSelectSection('reportFault');
                              }
                            }}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 text-left transition-colors hover:border-[#22D3EE]/45"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                                style={{
                                  borderColor: `${qa.accent}45`,
                                  backgroundColor: `${qa.accent}15`,
                                  color: qa.accent,
                                }}
                              >
                                <QaIcon className="h-5 w-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs sm:text-sm font-semibold text-[#F1F5F9]">
                                  {qa.title}
                                </p>
                                <p className="truncate text-[11px] text-[#94A3B8]">
                                  {qa.subtitle}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
                          </Motion.button>
                        );
                      })}
                    </div>

                    {/* 3 Charts: Booking Status, Booking Type, Fault Status */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                      {/* Booking Status Distribution */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.08 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Booking Status Distribution
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Total reservations: {dashboardData.bookings?.total ?? 0}
                          </p>
                        </div>

                        {(dashboardData.bookings?.total ?? 0) === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Calendar className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Reservations Recorded Yet
                            </p>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              Create a full-lab or individual reservation to view breakdown.
                            </p>
                          </div>
                        ) : (
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={bookingDistributionChartData}
                                margin={{ top: 8, right: 8, left: -16, bottom: 4 }}
                              >
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  stroke="rgba(148,163,184,0.12)"
                                  vertical={false}
                                />
                                <XAxis
                                  dataKey="label"
                                  stroke="#94A3B8"
                                  fontSize={10}
                                  tickLine={false}
                                />
                                <YAxis
                                  allowDecimals={false}
                                  stroke="#94A3B8"
                                  fontSize={10}
                                  tickLine={false}
                                />
                                <Tooltip
                                  cursor={{ fill: 'rgba(34, 211, 238, 0.08)' }}
                                  content={<DistributionChartTooltip />}
                                />
                                <Bar
                                  dataKey="count"
                                  radius={[6, 6, 0, 0]}
                                  barSize={24}
                                  isAnimationActive={!prefersReducedMotion}
                                >
                                  {bookingDistributionChartData.map((entry) => (
                                    <Cell key={entry.key} fill={entry.color} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </Motion.div>

                      {/* Booking Type Distribution (Individual vs Full Laboratory — All Statuses) */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.12 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Reservation Type Distribution
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Includes all booking statuses across your history.
                          </p>
                        </div>

                        {(dashboardData.bookings?.fullLab ?? 0) +
                          (dashboardData.bookings?.individual ?? 0) ===
                        0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Users className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Reservation Type Data
                            </p>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              Full laboratory and individual bookings will appear here.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {/* Proportional Bar */}
                            {(() => {
                              const fullCount = dashboardData.bookings?.fullLab ?? 0;
                              const indCount = dashboardData.bookings?.individual ?? 0;
                              const sum = Math.max(fullCount + indCount, 1);
                              const fullPct = (fullCount / sum) * 100;
                              const indPct = (indCount / sum) * 100;
                              return (
                                <div className="space-y-2.5">
                                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
                                    {fullCount > 0 && (
                                      <div
                                        className="h-full bg-[#8B5CF6] transition-all duration-500"
                                        style={{ width: `${fullPct}%` }}
                                      />
                                    )}
                                    {indCount > 0 && (
                                      <div
                                        className="h-full bg-[#22D3EE] transition-all duration-500"
                                        style={{ width: `${indPct}%` }}
                                      />
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="inline-flex items-center gap-1.5 text-[#F1F5F9]">
                                      <span className="h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
                                      Full laboratory: <strong>{fullCount}</strong>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-[#F1F5F9]">
                                      <span className="h-2.5 w-2.5 rounded-full bg-[#22D3EE]" />
                                      Individual: <strong>{indCount}</strong>
                                    </span>
                                  </div>
                                </div>
                              );
                            })()}

                            <div className="h-40 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                  data={bookingTypeChartData}
                                  margin={{ top: 8, right: 8, left: -16, bottom: 4 }}
                                >
                                  <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="rgba(148,163,184,0.12)"
                                    vertical={false}
                                  />
                                  <XAxis
                                    dataKey="label"
                                    stroke="#94A3B8"
                                    fontSize={10}
                                    tickLine={false}
                                  />
                                  <YAxis
                                    allowDecimals={false}
                                    stroke="#94A3B8"
                                    fontSize={10}
                                    tickLine={false}
                                  />
                                  <Tooltip
                                    cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                                    content={<DistributionChartTooltip />}
                                  />
                                  <Bar
                                    dataKey="count"
                                    radius={[6, 6, 0, 0]}
                                    barSize={36}
                                    isAnimationActive={!prefersReducedMotion}
                                  >
                                    {bookingTypeChartData.map((entry) => (
                                      <Cell key={entry.key} fill={entry.color} />
                                    ))}
                                  </Bar>
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}
                      </Motion.div>

                      {/* Fault Report Status Distribution */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.16 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Fault Report Distribution
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Total fault reports: {dashboardData.faults?.total ?? 0}
                          </p>
                        </div>

                        {(dashboardData.faults?.total ?? 0) === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center">
                            <AlertTriangle className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Fault Reports Submitted
                            </p>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              Scan an equipment QR label to report an issue.
                            </p>
                            <button
                              type="button"
                              onClick={() => handleSelectSection('reportFault')}
                              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-3 py-1.5 text-xs font-semibold text-[#22D3EE]"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              Report a Fault
                            </button>
                          </div>
                        ) : (
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={faultDistributionChartData}
                                margin={{ top: 8, right: 8, left: -16, bottom: 4 }}
                              >
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  stroke="rgba(148,163,184,0.12)"
                                  vertical={false}
                                />
                                <XAxis
                                  dataKey="label"
                                  stroke="#94A3B8"
                                  fontSize={10}
                                  tickLine={false}
                                />
                                <YAxis
                                  allowDecimals={false}
                                  stroke="#94A3B8"
                                  fontSize={10}
                                  tickLine={false}
                                />
                                <Tooltip
                                  cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                                  content={<DistributionChartTooltip />}
                                />
                                <Bar
                                  dataKey="count"
                                  radius={[6, 6, 0, 0]}
                                  barSize={24}
                                  isAnimationActive={!prefersReducedMotion}
                                >
                                  {faultDistributionChartData.map((entry) => (
                                    <Cell key={entry.key} fill={entry.color} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </Motion.div>
                    </div>

                    {/* Upcoming Academic Sessions (Full Lab) & Upcoming Reservations */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Upcoming Academic Sessions (Full Laboratory) */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.18 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Upcoming Academic Sessions
                            </h3>
                            <p className="text-xs text-[#94A3B8]">
                              Approved exclusive full-laboratory reservations (reserved capacity,
                              not attendance).
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateToReservationsTab('full_lab', 'approved')}
                            className="shrink-0 text-xs font-semibold text-[#A78BFA] hover:underline"
                          >
                            View Full Labs
                          </button>
                        </div>

                        {!Array.isArray(dashboardData.upcomingFullLabBookings) ||
                        dashboardData.upcomingFullLabBookings.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                            No upcoming approved full-laboratory sessions scheduled.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboardData.upcomingFullLabBookings.map((booking) => {
                              const lab = getBookingLabInfo(booking);
                              return (
                                <button
                                  key={booking._id}
                                  type="button"
                                  onClick={() => setDetailReservation(booking)}
                                  className="w-full rounded-xl border border-[#8B5CF6]/25 bg-[#080F1C]/75 p-3.5 text-left text-xs space-y-1.5 transition-colors hover:border-[#8B5CF6]/55"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {booking.purpose || 'Academic Lab Session'}
                                    </span>
                                    <span className="shrink-0 rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2 py-0.5 text-[10px] font-medium text-[#2DD4BF]">
                                      Approved
                                    </span>
                                  </div>
                                  <p className="text-[#94A3B8]">
                                    {lab.name}
                                    {lab.code ? ` (${lab.code})` : ''} •{' '}
                                    <span className="text-[#C4B5FD]">
                                      {booking.seatsRequired ?? '—'} reserved seats (exclusive room)
                                    </span>
                                  </p>
                                  <p className="font-mono-tech text-[11px] text-[#22D3EE]">
                                    {formatBookingWindowInTimezone(
                                      booking.startTime,
                                      booking.endTime,
                                      dashboardData.timezone
                                    )}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </Motion.div>

                      {/* Upcoming Reservations (All Approved Types) */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.2 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Upcoming Reservations
                            </h3>
                            <p className="text-xs text-[#94A3B8]">
                              All approved upcoming reservations ahead of start time.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateToReservationsTab('upcoming')}
                            className="shrink-0 text-xs font-semibold text-[#22D3EE] hover:underline"
                          >
                            View All
                          </button>
                        </div>

                        {!Array.isArray(dashboardData.upcomingBookings) ||
                        dashboardData.upcomingBookings.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                            No upcoming approved reservations scheduled.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboardData.upcomingBookings.map((booking) => {
                              const lab = getBookingLabInfo(booking);
                              return (
                                <button
                                  key={booking._id}
                                  type="button"
                                  onClick={() => setDetailReservation(booking)}
                                  className="w-full rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3.5 text-left text-xs space-y-1.5 transition-colors hover:border-[#22D3EE]/45"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {lab.name}
                                      {lab.code ? ` (${lab.code})` : ''}
                                    </span>
                                    <span
                                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                        booking.bookingType === 'full_lab'
                                          ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
                                          : 'border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]'
                                      }`}
                                    >
                                      {formatBookingTypeLabel(booking.bookingType)}
                                    </span>
                                  </div>
                                  <p className="text-[#94A3B8] line-clamp-1">
                                    {booking.purpose || '—'}
                                  </p>
                                  <p className="font-mono-tech text-[11px] text-[#22D3EE]">
                                    {formatBookingWindowInTimezone(
                                      booking.startTime,
                                      booking.endTime,
                                      dashboardData.timezone
                                    )}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </Motion.div>
                    </div>

                    {/* Recent Fault Reports */}
                    <Motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.22 }}
                      className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                            Recent Fault Reports
                          </h3>
                          <p className="text-xs text-[#94A3B8]">
                            Latest equipment fault reports you submitted via QR scan.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectSection('myFaults')}
                          className="text-xs font-semibold text-[#22D3EE] hover:underline"
                        >
                          View All
                        </button>
                      </div>

                      {!Array.isArray(dashboardData.recentFaultReports) ||
                      dashboardData.recentFaultReports.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                          No recent fault reports found.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          {dashboardData.recentFaultReports.map((report) => {
                            const eq = getFaultEquipmentInfo(report);
                            const statusBadge = FAULT_STATUS_BADGE_MAP[report.status] || {
                              label: report.status || 'Unknown',
                              className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                            };
                            const sevClass =
                              FAULT_SEVERITY_BADGE_MAP[report.reportedSeverity] ||
                              'bg-slate-700/40 text-[#94A3B8] border-slate-600/50';
                            return (
                              <button
                                key={report._id}
                                type="button"
                                onClick={() => setDetailFaultReport(report)}
                                className="w-full rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3.5 text-left text-xs space-y-1.5 transition-colors hover:border-[#22D3EE]/45"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-semibold text-[#F1F5F9]">
                                    {report.title || 'Equipment Fault Report'}
                                  </span>
                                  <span
                                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadge.className}`}
                                  >
                                    {statusBadge.label}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                                  <span>
                                    {eq.name}
                                    {eq.assetCode ? ` (${eq.assetCode})` : ''}
                                  </span>
                                  {report.reportedSeverity && (
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${sevClass}`}
                                    >
                                      {report.reportedSeverity}
                                    </span>
                                  )}
                                  <span className="ml-auto inline-flex items-center gap-1 text-[#22D3EE]">
                                    {formatTimestampInTimezone(
                                      report.createdAt,
                                      dashboardData.timezone
                                    )}
                                    <ChevronRight className="h-3 w-3" />
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </Motion.div>
                  </>
                ) : null}
              </Motion.div>
            ) : activeSection === 'explore' ? (
              /* ============================================================ */
              /* SECTION 2: EXPLORE LABORATORIES                              */
              /* ============================================================ */
              <Motion.div
                key="explore"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      Explore Laboratories
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      Browse active campus laboratories and reserve a full lab or an individual seat.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchBookableLaboratoriesList({ isRefresh: true })}
                    disabled={isLoadingLabs || isRefreshingLabs}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRefreshingLabs ? 'animate-spin' : ''}`}
                    />
                    Refresh
                  </button>
                </div>

                {/* Search & Filters */}
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-6">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        type="text"
                        value={labSearch}
                        onChange={(e) => setLabSearch(e.target.value)}
                        placeholder="Search by laboratory name, code, department, or location..."
                        aria-label="Search laboratories"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2.5 pl-9 pr-3 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <select
                        aria-label="Filter by department"
                        value={labDepartmentFilter}
                        onChange={(e) => setLabDepartmentFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2.5 text-xs sm:text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Departments</option>
                        {availableDepartments.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <select
                        aria-label="Filter by laboratory type"
                        value={labTypeFilter}
                        onChange={(e) => setLabTypeFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2.5 text-xs sm:text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Laboratory Types</option>
                        <option value="computer">Computer Lab</option>
                        <option value="other">Specialized / Other Lab</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                    <span>
                      Showing <strong className="text-[#F1F5F9]">{filteredLabs.length}</strong> of{' '}
                      <strong className="text-[#F1F5F9]">{bookableLabs.length}</strong> active
                      laboratories
                    </span>
                    {hasLabFilters && (
                      <button
                        type="button"
                        onClick={clearLabFilters}
                        className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>

                {isLoadingLabs && !hasFetchedLabs ? (
                  <LaboratoriesSkeleton />
                ) : labsError && bookableLabs.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">{labsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchBookableLaboratoriesList()}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                ) : filteredLabs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                    <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      {hasLabFilters
                        ? 'No Laboratories Match Your Filters'
                        : 'No Active Laboratories Found'}
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      {hasLabFilters
                        ? 'Adjust or clear your search and filter criteria.'
                        : 'Your institution has not activated any laboratories yet.'}
                    </p>
                    {hasLabFilters && (
                      <button
                        type="button"
                        onClick={clearLabFilters}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filteredLabs.map((lab, idx) => (
                      <Motion.div
                        key={lab._id}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.25,
                          delay: prefersReducedMotion ? 0 : Math.min(idx * 0.04, 0.25),
                        }}
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 shadow-lg transition-colors hover:border-[#22D3EE]/40 space-y-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="font-mono-tech text-xs text-[#22D3EE]">
                                {lab.code || 'LAB'}
                              </span>
                              <h2 className="mt-0.5 font-display text-lg font-bold text-[#F1F5F9]">
                                {lab.name}
                              </h2>
                            </div>
                            <span className="shrink-0 rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#DDD6FE]">
                              {formatLabTypeLabel(lab.type)}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                            <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 px-3 py-2.5">
                              <span className="flex items-center gap-1.5 text-[#94A3B8]">
                                <Building2 className="h-3.5 w-3.5 text-[#22D3EE]" />
                                Department
                              </span>
                              <p className="mt-0.5 font-medium text-[#F1F5F9]">
                                {lab.department || '—'}
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 px-3 py-2.5">
                              <span className="flex items-center gap-1.5 text-[#94A3B8]">
                                <Users className="h-3.5 w-3.5 text-[#14B8A6]" />
                                Total Seating Capacity
                              </span>
                              <p className="mt-0.5 font-medium text-[#F1F5F9]">
                                {lab.capacity ?? '—'} seats
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
                            <span>{lab.location || 'Location not specified'}</span>
                          </div>

                          {lab.description && (
                            <p className="line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                              {lab.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800/80 pt-3">
                          <Motion.button
                            type="button"
                            onClick={() => navigateToReserve('individual', lab._id)}
                            whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/45 bg-[#22D3EE]/12 px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            Book Individual Seat
                          </Motion.button>

                          <Motion.button
                            type="button"
                            onClick={() => navigateToReserve('full_lab', lab._id)}
                            whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#8B5CF6] px-3.5 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#7C3AED]"
                          >
                            <Users className="h-3.5 w-3.5" />
                            Reserve Full Laboratory
                          </Motion.button>
                        </div>
                      </Motion.div>
                    ))}
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'reserve' ? (
              /* ============================================================ */
              /* SECTION 3: RESERVE LABORATORY                                */
              /* ============================================================ */
              <Motion.div
                key="reserve"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      Reserve Laboratory
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      Schedule an exclusive full-laboratory academic session or book a single seat.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3.5 py-2 text-xs font-medium text-[#22D3EE]">
                    <Globe className="h-4 w-4" />
                    <span>
                      College Timezone:{' '}
                      <strong className="font-mono-tech">
                        {collegeTimezone || 'Loading...'}
                      </strong>
                    </span>
                  </div>
                </div>

                {createdReservationResult && (
                  <div className="rounded-2xl border border-[#14B8A6]/45 bg-[#14B8A6]/10 p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2DD4BF]" />
                        <div className="space-y-1">
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            {createdReservationResult.booking?.status === 'approved'
                              ? 'Reservation Confirmed'
                              : 'Reservation Request Submitted'}
                          </h2>
                          <p className="text-xs leading-relaxed text-[#94A3B8]">
                            {createdReservationResult.booking?.status === 'approved'
                              ? `Your ${formatBookingTypeLabel(
                                  createdReservationResult.booking?.bookingType
                                ).toLowerCase()} reservation was automatically approved. Actual reserved seats: ${
                                  createdReservationResult.booking?.seatsRequired ?? '—'
                                }.`
                              : 'Your reservation is pending Lab Assistant approval. Capacity is not reserved until the request is approved.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCreatedReservationResult(null)}
                        aria-label="Dismiss confirmation"
                        className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          navigateToReservationsTab(
                            createdReservationResult.booking?.status === 'approved'
                              ? 'upcoming'
                              : 'pending'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" />
                        View My Reservations
                      </button>
                    </div>
                  </div>
                )}

                {isLoadingLabs && !hasFetchedLabs ? (
                  <LaboratoriesSkeleton />
                ) : labsError && bookableLabs.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">{labsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchBookableLaboratoriesList()}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left Reservation Form */}
                    <form
                      onSubmit={handleOpenReserveConfirm}
                      className="lg:col-span-2 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-5 shadow-xl"
                    >
                      {reserveSubmitError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
                          <span>{reserveSubmitError}</span>
                        </div>
                      )}

                      {/* Booking Type Selector */}
                      <div className="space-y-2">
                        <span className="block text-xs font-medium text-[#F1F5F9]">
                          Reservation Type <span className="text-[#F87171]">*</span>
                        </span>
                        <div
                          role="radiogroup"
                          aria-label="Reservation type"
                          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                        >
                          <button
                            type="button"
                            role="radio"
                            aria-checked={reservationType === 'full_lab'}
                            onClick={() => handleReserveFieldChange('bookingType', 'full_lab')}
                            className={`rounded-xl border p-4 text-left transition-colors ${
                              reservationType === 'full_lab'
                                ? 'border-[#8B5CF6] bg-[#8B5CF6]/15'
                                : 'border-slate-800 bg-[#080F1C]/80 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#F1F5F9]">
                                <Users className="h-4 w-4 text-[#A78BFA]" />
                                Full Laboratory
                              </span>
                              <span className="rounded-md border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2 py-0.5 font-mono-tech text-[10px] text-[#DDD6FE]">
                                Exclusive
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                              Exclusively reserves the entire laboratory capacity (set by backend)
                              when approved. Requires no overlapping approved reservations.
                            </p>
                          </button>

                          <button
                            type="button"
                            role="radio"
                            aria-checked={reservationType === 'individual'}
                            onClick={() => handleReserveFieldChange('bookingType', 'individual')}
                            className={`rounded-xl border p-4 text-left transition-colors ${
                              reservationType === 'individual'
                                ? 'border-[#22D3EE] bg-[#22D3EE]/12'
                                : 'border-slate-800 bg-[#080F1C]/80 hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-2 text-sm font-bold text-[#F1F5F9]">
                                <Monitor className="h-4 w-4 text-[#22D3EE]" />
                                Individual Seat
                              </span>
                              <span className="rounded-md border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-2 py-0.5 font-mono-tech text-[10px] text-[#22D3EE]">
                                1 Seat
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                              Reserves 1 seat in the selected laboratory. Does not reserve a
                              specific computer or workstation.
                            </p>
                          </button>
                        </div>
                      </div>

                      {/* Laboratory Select */}
                      <div>
                        <label
                          htmlFor="faculty-reserve-lab"
                          className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                        >
                          Select Laboratory <span className="text-[#F87171]">*</span>
                        </label>
                        <select
                          id="faculty-reserve-lab"
                          value={reserveLabId}
                          onChange={(e) =>
                            handleReserveFieldChange('laboratoryId', e.target.value)
                          }
                          className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:outline-none ${
                            reserveFormErrors.laboratoryId
                              ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                              : 'border-slate-700 focus:border-[#22D3EE]'
                          }`}
                        >
                          <option value="">Choose an active laboratory...</option>
                          {bookableLabs.map((lab) => (
                            <option key={lab._id} value={lab._id}>
                              {lab.name} ({lab.code}) — {lab.department} • Capacity {lab.capacity}
                            </option>
                          ))}
                        </select>
                        {reserveFormErrors.laboratoryId && (
                          <p className="mt-1 text-xs text-[#F87171]">
                            {reserveFormErrors.laboratoryId}
                          </p>
                        )}
                      </div>

                      {/* Start Date & Time, End Date & Time */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-3 rounded-xl border border-slate-800 bg-[#080F1C]/65 p-3.5">
                          <span className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#22D3EE]">
                            Start (College Time)
                          </span>
                          <div>
                            <label
                              htmlFor="faculty-start-date"
                              className="mb-1 block text-xs font-medium text-[#F1F5F9]"
                            >
                              Start Date <span className="text-[#F87171]">*</span>
                            </label>
                            <input
                              id="faculty-start-date"
                              type="date"
                              value={reserveStartDateYmd}
                              min={getTodayYmdInTimezone(collegeTimezone)}
                              onChange={(e) =>
                                handleReserveFieldChange('startDate', e.target.value)
                              }
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2 text-xs sm:text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="faculty-start-time"
                              className="mb-1 block text-xs font-medium text-[#F1F5F9]"
                            >
                              Start Time <span className="text-[#F87171]">*</span>
                            </label>
                            <input
                              id="faculty-start-time"
                              type="time"
                              value={reserveStartTime}
                              onChange={(e) =>
                                handleReserveFieldChange('startTime', e.target.value)
                              }
                              className={`w-full rounded-xl border bg-[#080F1C]/85 px-3 py-2 text-xs sm:text-sm text-[#F1F5F9] focus:outline-none ${
                                reserveFormErrors.startTime
                                  ? 'border-[#EF4444]/70'
                                  : 'border-slate-700 focus:border-[#22D3EE]'
                              }`}
                            />
                            {reserveFormErrors.startTime && (
                              <p className="mt-1 text-xs text-[#F87171]">
                                {reserveFormErrors.startTime}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-3 rounded-xl border border-slate-800 bg-[#080F1C]/65 p-3.5">
                          <span className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#14B8A6]">
                            End (College Time)
                          </span>
                          <div>
                            <label
                              htmlFor="faculty-end-date"
                              className="mb-1 block text-xs font-medium text-[#F1F5F9]"
                            >
                              End Date <span className="text-[#F87171]">*</span>
                            </label>
                            <input
                              id="faculty-end-date"
                              type="date"
                              value={reserveEndDateYmd}
                              min={
                                reserveStartDateYmd || getTodayYmdInTimezone(collegeTimezone)
                              }
                              onChange={(e) =>
                                handleReserveFieldChange('endDate', e.target.value)
                              }
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2 text-xs sm:text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="faculty-end-time"
                              className="mb-1 block text-xs font-medium text-[#F1F5F9]"
                            >
                              End Time <span className="text-[#F87171]">*</span>
                            </label>
                            <input
                              id="faculty-end-time"
                              type="time"
                              value={reserveEndTime}
                              onChange={(e) =>
                                handleReserveFieldChange('endTime', e.target.value)
                              }
                              className={`w-full rounded-xl border bg-[#080F1C]/85 px-3 py-2 text-xs sm:text-sm text-[#F1F5F9] focus:outline-none ${
                                reserveFormErrors.endTime
                                  ? 'border-[#EF4444]/70'
                                  : 'border-slate-700 focus:border-[#22D3EE]'
                              }`}
                            />
                            {reserveFormErrors.endTime && (
                              <p className="mt-1 text-xs text-[#F87171]">
                                {reserveFormErrors.endTime}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Advisory Availability Check */}
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[#F1F5F9]">
                              Advisory Availability Check
                            </p>
                            <p className="text-[11px] text-[#94A3B8]">
                              {reservationType === 'full_lab'
                                ? 'Any overlapping approved reservation prevents exclusive full-laboratory booking. Checking does not reserve capacity.'
                                : 'Verifies capacity before submitting. Checking does not reserve a seat.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleCheckAvailability}
                            disabled={isCheckingAvailability}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/45 bg-[#22D3EE]/12 px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20 disabled:opacity-60"
                          >
                            {isCheckingAvailability ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3.5 w-3.5" />
                            )}
                            {isCheckingAvailability ? 'Checking...' : 'Check Availability'}
                          </button>
                        </div>

                        {availabilityError && (
                          <div className="flex items-start gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-2.5 text-xs text-[#F87171]">
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{availabilityError}</span>
                          </div>
                        )}

                        {availabilityState && (
                          <div
                            className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                              availabilityState.isAvailable
                                ? 'border-[#14B8A6]/45 bg-[#14B8A6]/10 text-[#E2E8F0]'
                                : 'border-[#EF4444]/45 bg-[#EF4444]/10 text-[#FCA5A5]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold flex items-center gap-1.5">
                                {availabilityState.isAvailable ? (
                                  <>
                                    <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" />
                                    Available for{' '}
                                    {formatBookingTypeLabel(availabilityState.bookingType)}
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="h-4 w-4 text-[#F87171]" />
                                    Unavailable for Selected Interval
                                  </>
                                )}
                              </span>
                              <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                                Capacity: {availabilityState.capacity} • Required:{' '}
                                {availabilityState.seatsRequired}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#94A3B8]">
                              {availabilityState.isAvailable
                                ? 'Advisory status only — backend revalidates conflicts and policies upon submission.'
                                : availabilityState.bookingType === 'full_lab'
                                ? 'An existing approved reservation overlaps this window, preventing an exclusive full-laboratory booking.'
                                : 'Laboratory capacity is full for the selected time window.'}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Purpose */}
                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <label
                            htmlFor="faculty-reserve-purpose"
                            className="text-xs font-medium text-[#F1F5F9]"
                          >
                            Purpose / Session Description <span className="text-[#F87171]">*</span>
                          </label>
                          <span
                            className={`font-mono-tech text-[11px] ${
                              reservePurpose.trim().length > 500
                                ? 'text-[#F87171]'
                                : 'text-[#94A3B8]'
                            }`}
                          >
                            {reservePurpose.trim().length}/500 characters
                          </span>
                        </div>
                        <textarea
                          id="faculty-reserve-purpose"
                          rows={3}
                          value={reservePurpose}
                          onChange={(e) =>
                            handleReserveFieldChange('purpose', e.target.value)
                          }
                          placeholder="Example: Data Structures & Algorithms Practical Batch A (5–500 characters)..."
                          className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                            reserveFormErrors.purpose
                              ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                              : 'border-slate-700 focus:border-[#22D3EE]'
                          }`}
                        />
                        {reserveFormErrors.purpose && (
                          <p className="mt-1 text-xs text-[#F87171]">
                            {reserveFormErrors.purpose}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
                        <button
                          type="button"
                          onClick={() => handleSelectSection('explore')}
                          className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-slate-500"
                        >
                          Browse Laboratories
                        </button>
                        <Motion.button
                          type="submit"
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-xs font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/15 hover:bg-[#38BDF8]"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Review &amp; Submit Reservation
                        </Motion.button>
                      </div>
                    </form>

                    {/* Right Reservation Summary Panel */}
                    <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4 h-fit">
                      <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                        Reservation Summary
                      </h2>

                      <div className="space-y-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs">
                        <div>
                          <span className="text-[#94A3B8]">Laboratory</span>
                          <p className="mt-0.5 font-semibold text-[#F1F5F9]">
                            {selectedReserveLab
                              ? `${selectedReserveLab.name} (${selectedReserveLab.code})`
                              : 'Not selected'}
                          </p>
                          {selectedReserveLab?.location && (
                            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                              {selectedReserveLab.location}
                            </p>
                          )}
                        </div>

                        <div className="border-t border-slate-800/80 pt-2.5">
                          <span className="text-[#94A3B8]">Reservation Type</span>
                          <p className="mt-0.5 font-semibold text-[#F1F5F9]">
                            {formatBookingTypeLabel(reservationType)}
                          </p>
                        </div>

                        <div className="border-t border-slate-800/80 pt-2.5">
                          <span className="text-[#94A3B8]">Expected Reserved Capacity</span>
                          <p className="mt-0.5 font-semibold text-[#22D3EE]">
                            {reservationType === 'individual'
                              ? '1 seat (non-specific workstation)'
                              : selectedReserveLab
                              ? `${selectedReserveLab.capacity} seats (full room, backend-enforced)`
                              : 'Laboratory capacity (backend-enforced)'}
                          </p>
                        </div>

                        <div className="border-t border-slate-800/80 pt-2.5">
                          <span className="text-[#94A3B8]">Scheduled Window</span>
                          <p className="mt-0.5 font-mono-tech text-[#F1F5F9]">
                            {reservePreviewSummary?.windowLabel || 'Select valid start & end'}
                          </p>
                          {reservePreviewSummary?.durationLabel && (
                            <p className="mt-0.5 text-[11px] text-[#14B8A6]">
                              Duration: {reservePreviewSummary.durationLabel}
                            </p>
                          )}
                        </div>

                        <div className="border-t border-slate-800/80 pt-2.5">
                          <span className="text-[#94A3B8]">Approval Policy</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {effectiveApprovalRequired
                              ? 'Requires Lab Assistant approval before capacity is reserved'
                              : 'Auto-approved immediately if available'}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/65 p-3.5 text-[11px] leading-relaxed text-[#94A3B8]">
                        <Info className="mb-1 h-4 w-4 text-[#8B5CF6]" />
                        {reservationType === 'full_lab'
                          ? 'Full-laboratory reservations are exclusive and automatically lock the room capacity upon approval. Any overlapping approved booking blocks exclusive reservation.'
                          : 'Individual reservations occupy 1 seat and can share the laboratory with other individual bookings when capacity allows.'}
                      </div>
                    </div>
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'reservations' ? (
              /* ============================================================ */
              /* SECTION 4: MY RESERVATIONS                                   */
              /* ============================================================ */
              <Motion.div
                key="reservations"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      My Reservations
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      Track your full-laboratory sessions and individual seat reservations.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        fetchMyReservationsList(getCurrentReservationBackendFilters(), {
                          isRefresh: true,
                        })
                      }
                      disabled={isLoadingReservations || isRefreshingReservations}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshingReservations ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToReserve('full_lab')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      New Reservation
                    </button>
                  </div>
                </div>

                {/* Tabs + Backend Filters + List */}
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4">
                  {/* Tabs */}
                  <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
                    {[
                      { id: 'all', label: 'All Reservations' },
                      { id: 'upcoming', label: 'Upcoming' },
                      { id: 'pending', label: 'Pending' },
                      { id: 'full_lab', label: 'Full Laboratory' },
                      { id: 'individual', label: 'Individual' },
                      { id: 'history', label: 'History' },
                    ].map((tab) => {
                      const isTabActive = reservationsTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setReservationsTab(tab.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                            isTabActive
                              ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/40'
                              : 'bg-[#080F1C]/70 text-[#94A3B8] border border-slate-800 hover:text-[#F1F5F9]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Filters Row */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-4">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        type="text"
                        value={reservationSearch}
                        onChange={(e) => setReservationSearch(e.target.value)}
                        placeholder="Search by lab name, code, or purpose..."
                        aria-label="Search reservations"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    {(reservationsTab === 'all' ||
                      reservationsTab === 'full_lab' ||
                      reservationsTab === 'individual') && (
                      <div className="md:col-span-2">
                        <select
                          aria-label="Filter by reservation status"
                          value={reservationStatusFilter}
                          onChange={(e) => setReservationStatusFilter(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Statuses</option>
                          {BOOKING_STATUSES.map((st) => (
                            <option key={st.value} value={st.value}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {(reservationsTab === 'all' ||
                      reservationsTab === 'upcoming' ||
                      reservationsTab === 'pending' ||
                      reservationsTab === 'history') && (
                      <div className="md:col-span-2">
                        <select
                          aria-label="Filter by booking type"
                          value={reservationTypeFilter}
                          onChange={(e) => setReservationTypeFilter(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Types</option>
                          {BOOKING_TYPES.map((bt) => (
                            <option key={bt.value} value={bt.value}>
                              {bt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="md:col-span-2">
                      <input
                        type="date"
                        aria-label="From date"
                        value={reservationFromDate}
                        onChange={(e) => setReservationFromDate(e.target.value)}
                        title="From date (college timezone)"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-2.5 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <input
                        type="date"
                        aria-label="To date"
                        value={reservationToDate}
                        onChange={(e) => setReservationToDate(e.target.value)}
                        title="Through date (inclusive in UI; sent as exclusive next-day UTC boundary)"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-2.5 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                    <span>
                      Showing <strong className="text-[#F1F5F9]">{displayedReservations.length}</strong>{' '}
                      {displayedReservations.length === 1 ? 'reservation' : 'reservations'}
                    </span>
                    {hasReservationFilters && (
                      <button
                        type="button"
                        onClick={clearReservationFilters}
                        className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Clear filters
                      </button>
                    )}
                  </div>

                  {reservationsError && !isLoadingReservations && (
                    <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{reservationsError}</span>
                    </div>
                  )}

                  {isLoadingReservations && !hasFetchedReservations ? (
                    <ReservationsSkeleton />
                  ) : isLoadingReservations || isRefreshingReservations ? (
                    <div className="space-y-3 py-2" aria-busy="true">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-24 animate-pulse rounded-xl border border-slate-800 bg-[#080F1C]/70"
                        />
                      ))}
                    </div>
                  ) : displayedReservations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                      <CalendarCheck className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                      <p className="mt-3 text-sm font-semibold text-[#F1F5F9]">
                        No Reservations Found
                      </p>
                      <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                        {hasReservationFilters
                          ? 'No reservations match your active filters.'
                          : 'You have not submitted any laboratory reservations in this view yet.'}
                      </p>
                      <div className="mt-4">
                        {hasReservationFilters ? (
                          <button
                            type="button"
                            onClick={clearReservationFilters}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Clear Filters
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigateToReserve('full_lab')}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                            Reserve Laboratory
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {displayedReservations.map((booking) => {
                        const lab = getBookingLabInfo(booking);
                        const statusBadge = BOOKING_STATUS_BADGE_MAP[booking.status] || {
                          label: booking.status || 'Unknown',
                          className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
                        };
                        const startMs = new Date(booking.startTime).getTime();
                        const endMs = new Date(booking.endTime).getTime();
                        const isFutureStart =
                          Number.isFinite(startMs) && startMs > reservationClockMs;
                        const isOngoingApproved =
                          booking.status === 'approved' &&
                          Number.isFinite(startMs) &&
                          Number.isFinite(endMs) &&
                          startMs <= reservationClockMs &&
                          endMs > reservationClockMs;
                        const isPastWindow =
                          Number.isFinite(endMs) &&
                          endMs <= reservationClockMs &&
                          booking.status === 'approved';
                        const canCancel =
                          (booking.status === 'pending' || booking.status === 'approved') &&
                          isFutureStart;

                        return (
                          <div
                            key={booking._id}
                            className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3 transition-colors hover:border-slate-700"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                                    {lab.name}
                                  </h3>
                                  {lab.code && (
                                    <span className="font-mono-tech text-xs text-[#22D3EE]">
                                      {lab.code}
                                    </span>
                                  )}
                                  <span
                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                                      booking.bookingType === 'full_lab'
                                        ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#C4B5FD]'
                                        : 'border-[#22D3EE]/35 bg-[#22D3EE]/12 text-[#22D3EE]'
                                    }`}
                                  >
                                    {formatBookingTypeLabel(booking.bookingType)}
                                  </span>
                                </div>
                                <p className="text-xs text-[#94A3B8]">
                                  {booking.purpose || '—'}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {isFutureStart && booking.status === 'approved' && (
                                  <span className="rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-2 py-0.5 text-[10px] font-medium text-[#22D3EE]">
                                    Upcoming
                                  </span>
                                )}
                                {isOngoingApproved && (
                                  <span className="rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2 py-0.5 text-[10px] font-medium text-[#2DD4BF]">
                                    Ongoing Session
                                  </span>
                                )}
                                {isPastWindow && (
                                  <span className="rounded-full border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[10px] font-medium text-[#94A3B8]">
                                    Past Session
                                  </span>
                                )}
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                >
                                  {statusBadge.label}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
                              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[#22D3EE]">
                                <Clock className="h-3.5 w-3.5" />
                                {formatBookingWindowInTimezone(
                                  booking.startTime,
                                  booking.endTime,
                                  collegeTimezone
                                )}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5 text-[#14B8A6]" />
                                {booking.seatsRequired ?? 1}{' '}
                                {(booking.seatsRequired ?? 1) === 1 ? 'seat' : 'seats'}
                              </span>
                            </div>

                            {(booking.reviewNotes || booking.cancellationReason) && (
                              <div className="rounded-lg border border-slate-800/80 bg-[#111C2E]/65 px-3 py-2 text-xs space-y-1">
                                {booking.reviewNotes && (
                                  <p className="text-[#94A3B8]">
                                    <span className="font-medium text-[#F1F5F9]">
                                      Review Notes:{' '}
                                    </span>
                                    {booking.reviewNotes}
                                  </p>
                                )}
                                {booking.cancellationReason && (
                                  <p className="text-[#94A3B8]">
                                    <span className="font-medium text-[#F1F5F9]">
                                      Cancellation Reason:{' '}
                                    </span>
                                    {booking.cancellationReason}
                                  </p>
                                )}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                              <button
                                type="button"
                                onClick={() => setDetailReservation(booking)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Details
                              </button>

                              {canCancel && (
                                <button
                                  type="button"
                                  onClick={() => openCancelReservationModal(booking)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1.5 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Cancel Reservation
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Motion.div>
            ) : activeSection === 'reportFault' ? (
              /* ============================================================ */
              /* SECTION 5: REPORT A FAULT (QR WORKFLOW)                      */
              /* ============================================================ */
              <Motion.div
                key="reportFault"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      Report an Equipment Fault
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      Identify equipment using its campus QR label to submit a fault report for Lab
                      Assistant verification.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectSection('myFaults')}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    My Fault Reports
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                  <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-5 shadow-xl">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]">
                        <Smartphone className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                          Phone Camera QR Scan
                        </h2>
                        <p className="text-xs text-[#94A3B8]">Recommended in the laboratory</p>
                      </div>
                    </div>

                    <ol className="space-y-3 text-xs text-[#94A3B8]">
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 font-mono-tech text-[11px] font-bold text-[#22D3EE]">
                          1
                        </span>
                        <span className="leading-relaxed">
                          Scan the LabOps AI QR sticker attached to the equipment using your phone
                          camera.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 font-mono-tech text-[11px] font-bold text-[#22D3EE]">
                          2
                        </span>
                        <span className="leading-relaxed">
                          Open the link directly on mobile or paste the scanned LabOps AI URL or
                          32-character QR token on the right.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 font-mono-tech text-[11px] font-bold text-[#22D3EE]">
                          3
                        </span>
                        <span className="leading-relaxed">
                          Verify the displayed asset and click{' '}
                          <strong className="text-[#F1F5F9]">Report a Fault</strong> to notify the
                          assigned Lab Assistant.
                        </span>
                      </li>
                    </ol>

                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1.5">
                      <p className="flex items-center gap-1.5 font-semibold text-[#F1F5F9]">
                        <Info className="h-3.5 w-3.5 text-[#14B8A6]" />
                        Faculty Fault Reporting
                      </p>
                      <p className="leading-relaxed text-[#94A3B8]">
                        No active laboratory reservation is required to submit a fault report on
                        active allocated equipment.
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 shadow-xl">
                    <form onSubmit={handleOpenEquipmentByQr} className="space-y-5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/12 text-[#A78BFA]">
                          <QrCode className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Open Equipment by QR
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Enter a trusted LabOps AI scan URL or 32-character hex token
                          </p>
                        </div>
                      </div>

                      <div
                        role="tablist"
                        aria-label="QR input method"
                        className="inline-flex rounded-xl border border-slate-800 bg-[#080F1C]/85 p-1"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={qrInputMode === 'link'}
                          onClick={() => {
                            setQrInputMode('link');
                            setQrInputError('');
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                            qrInputMode === 'link'
                              ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/40'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Paste QR Link
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={qrInputMode === 'token'}
                          onClick={() => {
                            setQrInputMode('token');
                            setQrInputError('');
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                            qrInputMode === 'token'
                              ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/40'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Enter QR Token Manually
                        </button>
                      </div>

                      <div>
                        <label
                          htmlFor="faculty-qr-input"
                          className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                        >
                          {qrInputMode === 'link'
                            ? 'Equipment QR Link or Scan Path'
                            : 'Equipment QR Token (32 lowercase hex characters)'}
                        </label>
                        <div className="relative">
                          <input
                            id="faculty-qr-input"
                            type="text"
                            value={qrInputValue}
                            onChange={(e) => {
                              setQrInputValue(e.target.value);
                              if (qrInputError) setQrInputError('');
                            }}
                            placeholder={
                              qrInputMode === 'link'
                                ? `${window.location.origin}/equipment/scan/0123456789abcdef0123456789abcdef`
                                : '0123456789abcdef0123456789abcdef'
                            }
                            spellCheck={false}
                            autoComplete="off"
                            className={`w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-3 pr-10 font-mono-tech text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/40 focus:outline-none ${
                              qrInputError
                                ? 'border-[#EF4444]/70 focus:border-[#EF4444]'
                                : 'border-slate-700 focus:border-[#22D3EE]'
                            }`}
                          />
                          {qrInputValue && (
                            <button
                              type="button"
                              onClick={() => {
                                setQrInputValue('');
                                setQrInputError('');
                              }}
                              aria-label="Clear QR input"
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <p className="mt-1.5 text-[11px] text-[#94A3B8]">
                          {qrInputMode === 'link'
                            ? 'Accepts trusted LabOps AI scan URLs or /equipment/scan/:token paths only.'
                            : 'Must be exactly 32 lowercase hexadecimal characters (0–9, a–f).'}
                        </p>
                      </div>

                      {qrInputError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
                          <span>{qrInputError}</span>
                        </div>
                      )}

                      {!qrInputError && qrParsedPreview?.ok && (
                        <div className="flex items-center gap-2 rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-3.5 py-2.5 text-xs text-[#2DD4BF]">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span className="truncate font-mono-tech">
                            Ready to open: /equipment/scan/{qrParsedPreview.token}
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="text-[11px] text-[#94A3B8]">
                          Asset verification is enforced by the backend on load.
                        </span>
                        <Motion.button
                          type="submit"
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-xs font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/15 hover:bg-[#38BDF8]"
                        >
                          Open Equipment
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Motion.button>
                      </div>
                    </form>
                  </div>
                </div>
              </Motion.div>
            ) : activeSection === 'myFaults' ? (
              /* ============================================================ */
              /* SECTION 6: MY FAULT REPORTS                                  */
              /* ============================================================ */
              <Motion.div
                key="myFaults"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      My Fault Reports
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      Track verification and resolution progress of fault reports you submitted.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        fetchMyFaultReportsList(
                          {
                            status: myFaultsTab,
                            category: myFaultCategoryFilter,
                            severity: myFaultSeverityFilter,
                          },
                          {
                            isRefresh: true,
                            isUnfilteredSnapshot:
                              myFaultsTab === 'all' &&
                              myFaultCategoryFilter === 'all' &&
                              myFaultSeverityFilter === 'all',
                          }
                        );
                        fetchFacultyDashboard({ isRefresh: true });
                      }}
                      disabled={isLoadingMyFaults || isRefreshingMyFaults}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshingMyFaults ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('reportFault')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Report a Fault
                    </button>
                  </div>
                </div>

                {isLoadingMyFaults && !hasFetchedMyFaults ? (
                  <FaultReportsSkeleton />
                ) : myFaultsError && !hasFetchedMyFaults ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Your Fault Reports
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      {myFaultsError}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        fetchMyFaultReportsList({
                          status: myFaultsTab,
                          category: myFaultCategoryFilter,
                          severity: myFaultSeverityFilter,
                        })
                      }
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      {[
                        {
                          key: 'total',
                          label: 'Total Reports',
                          value: faultSummaryCounts.total,
                          color: '#22D3EE',
                        },
                        {
                          key: 'pending',
                          label: 'Pending',
                          value: faultSummaryCounts.pending,
                          color: '#F59E0B',
                        },
                        {
                          key: 'verified',
                          label: 'Verified',
                          value: faultSummaryCounts.verified,
                          color: '#38BDF8',
                        },
                        {
                          key: 'inProgress',
                          label: 'In Progress',
                          value: faultSummaryCounts.inProgress,
                          color: '#8B5CF6',
                        },
                        {
                          key: 'resolved',
                          label: 'Resolved',
                          value: faultSummaryCounts.resolved,
                          color: '#14B8A6',
                        },
                        {
                          key: 'rejected',
                          label: 'Rejected',
                          value: faultSummaryCounts.rejected,
                          color: '#EF4444',
                        },
                      ].map((stat) => (
                        <div
                          key={stat.key}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4"
                        >
                          <p className="text-[11px] font-medium text-[#94A3B8]">{stat.label}</p>
                          <p
                            className="mt-1.5 font-display text-2xl font-bold"
                            style={{ color: stat.color }}
                          >
                            <AnimatedNumber value={stat.value} />
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4">
                      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-4">
                        {FAULT_STATUS_TABS.map((tab) => {
                          const isActiveTab = myFaultsTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setMyFaultsTab(tab.id)}
                              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                                isActiveTab
                                  ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/40'
                                  : 'bg-[#080F1C]/70 text-[#94A3B8] border border-slate-800 hover:text-[#F1F5F9]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="relative md:col-span-5">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                          <input
                            type="text"
                            value={myFaultSearch}
                            onChange={(e) => setMyFaultSearch(e.target.value)}
                            placeholder="Search by report title, equipment name, or asset code..."
                            aria-label="Search fault reports"
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <select
                            aria-label="Filter by fault category"
                            value={myFaultCategoryFilter}
                            onChange={(e) => setMyFaultCategoryFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Categories</option>
                            {FAULT_CATEGORIES.map((cat) => (
                              <option key={cat.value} value={cat.value}>
                                {cat.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-3">
                          <select
                            aria-label="Filter by reported severity"
                            value={myFaultSeverityFilter}
                            onChange={(e) => setMyFaultSeverityFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Severities (Reported)</option>
                            {FAULT_SEVERITY_OPTIONS.map((sev) => (
                              <option key={sev.value} value={sev.value}>
                                Reported: {sev.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-end md:col-span-1">
                          {hasMyFaultFilters && (
                            <button
                              type="button"
                              onClick={clearMyFaultFilters}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-[#080F1C]/60 px-3.5 py-2 text-xs">
                        <span className="text-[#94A3B8]">
                          Showing{' '}
                          <strong className="text-[#F1F5F9]">
                            {filteredMyFaultReports.length}
                          </strong>{' '}
                          filtered {filteredMyFaultReports.length === 1 ? 'report' : 'reports'}
                          {' • '}
                          Overall total submitted:{' '}
                          <strong className="text-[#22D3EE]">
                            {faultSummaryCounts.total}
                          </strong>
                        </span>
                        <span className="text-[11px] text-[#94A3B8]">
                          Severity filter matches{' '}
                          <span className="font-mono-tech text-[#F1F5F9]">reportedSeverity</span>
                        </span>
                      </div>

                      {myFaultsError && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{myFaultsError}</span>
                        </div>
                      )}

                      {isLoadingMyFaults || isRefreshingMyFaults ? (
                        <div className="space-y-3 py-2" aria-busy="true">
                          {Array.from({ length: 3 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-24 animate-pulse rounded-xl border border-slate-800 bg-[#080F1C]/70"
                            />
                          ))}
                        </div>
                      ) : filteredMyFaultReports.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                          <FileText className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                          <p className="mt-3 text-sm font-semibold text-[#F1F5F9]">
                            {hasMyFaultFilters
                              ? 'No Fault Reports Match Your Filters'
                              : 'No Fault Reports Submitted Yet'}
                          </p>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            {hasMyFaultFilters
                              ? 'Try adjusting or clearing your status, category, reported severity, or search filters.'
                              : 'Scan a campus equipment QR label or open an asset QR link to submit your first fault report.'}
                          </p>
                          <div className="mt-4">
                            {hasMyFaultFilters ? (
                              <button
                                type="button"
                                onClick={clearMyFaultFilters}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Clear Filters
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectSection('reportFault')}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                              >
                                <QrCode className="h-3.5 w-3.5" />
                                Report a Fault
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredMyFaultReports.map((report) => {
                            const eq = getFaultEquipmentInfo(report);
                            const lab = getFaultLabInfo(report);
                            const statusBadge = FAULT_STATUS_BADGE_MAP[report.status] || {
                              label: report.status || 'Unknown',
                              className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
                            };
                            const reportedSevClass =
                              FAULT_SEVERITY_BADGE_MAP[report.reportedSeverity] ||
                              'bg-slate-700/45 text-[#94A3B8] border-slate-600/60';
                            const verifiedSevClass = report.verifiedSeverity
                              ? FAULT_SEVERITY_BADGE_MAP[report.verifiedSeverity] ||
                                'bg-slate-700/45 text-[#94A3B8] border-slate-600/60'
                              : '';
                            const statusHelper =
                              FAULT_STATUS_HELPER_TEXT[report.status] ||
                              'Submitted fault report record';

                            return (
                              <div
                                key={report._id}
                                className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3 transition-colors hover:border-slate-700"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                                        {report.title || 'Equipment Fault Report'}
                                      </h3>
                                      <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[10px] font-medium text-[#DDD6FE]">
                                        {FAULT_CATEGORY_LABELS[report.category] ||
                                          report.category ||
                                          'Other'}
                                      </span>
                                    </div>
                                    <p className="text-xs text-[#94A3B8]">
                                      <span className="font-medium text-[#F1F5F9]">{eq.name}</span>
                                      {eq.assetCode && (
                                        <span className="font-mono-tech text-[#22D3EE]">
                                          {' '}
                                          • {eq.assetCode}
                                        </span>
                                      )}
                                      {' • '}
                                      <span>
                                        {lab.name}
                                        {lab.code ? ` (${lab.code})` : ''}
                                      </span>
                                    </p>
                                  </div>

                                  <span
                                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                  >
                                    {statusBadge.label}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 font-medium capitalize ${reportedSevClass}`}
                                  >
                                    Reported: {report.reportedSeverity || '—'}
                                  </span>
                                  {report.verifiedSeverity && (
                                    <span
                                      className={`rounded-full border px-2.5 py-0.5 font-medium capitalize ${verifiedSevClass}`}
                                    >
                                      Verified: {report.verifiedSeverity}
                                    </span>
                                  )}
                                  <span className="ml-auto font-mono-tech text-[#94A3B8]">
                                    Submitted:{' '}
                                    {formatTimestampInTimezone(report.createdAt, collegeTimezone)}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                                  <span className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8]">
                                    <Info className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                                    {statusHelper}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setDetailFaultReport(report)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Details
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </Motion.div>
            ) : null}
          </AnimatePresence>
        </main>
      </div>

      {/* ==================================================================== */}
      {/* Reservation Submission Confirmation Modal                            */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {confirmReserveModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isCreatingReservation && setConfirmReserveModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-faculty-reservation-title"
              className="w-full max-w-md rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]">
                    <CalendarPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="confirm-faculty-reservation-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Confirm Laboratory Reservation
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {formatBookingTypeLabel(reservationType)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isCreatingReservation && setConfirmReserveModalOpen(false)}
                  aria-label="Close reservation confirmation"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2">
                <p>
                  <span className="text-[#94A3B8]">Laboratory:</span>{' '}
                  <strong className="text-[#F1F5F9]">
                    {selectedReserveLab
                      ? `${selectedReserveLab.name} (${selectedReserveLab.code})`
                      : '—'}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Reservation Type:</span>{' '}
                  <strong className="text-[#F1F5F9]">
                    {formatBookingTypeLabel(reservationType)}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Expected Reserved Capacity:</span>{' '}
                  <strong className="text-[#22D3EE]">
                    {reservationType === 'individual'
                      ? '1 seat'
                      : `${selectedReserveLab?.capacity ?? 'Full room'} seats (backend-determined)`}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Date &amp; Time:</span>{' '}
                  <strong className="font-mono-tech text-[#22D3EE]">
                    {reservePreviewSummary?.windowLabel || '—'}
                  </strong>
                </p>
                {reservePreviewSummary?.durationLabel && (
                  <p>
                    <span className="text-[#94A3B8]">Duration:</span>{' '}
                    <strong className="text-[#F1F5F9]">
                      {reservePreviewSummary.durationLabel}
                    </strong>
                  </p>
                )}
                <p>
                  <span className="text-[#94A3B8]">Purpose:</span>{' '}
                  <span className="text-[#F1F5F9]">{reservePurpose.trim()}</span>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Approval Policy:</span>{' '}
                  <strong className="text-[#F1F5F9]">
                    {effectiveApprovalRequired
                      ? 'Lab Assistant Approval Required'
                      : 'Instant Approval When Available'}
                  </strong>
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/10 p-3 text-xs text-[#E2E8F0]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <span>
                  {effectiveApprovalRequired
                    ? 'Your request will be submitted with pending status. Capacity is not reserved until approved by the Lab Assistant.'
                    : 'The backend will verify live capacity and exclusive-booking rules before confirming.'}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmReserveModalOpen(false)}
                  disabled={isCreatingReservation}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                >
                  Cancel
                </button>
                <Motion.button
                  type="button"
                  onClick={handleConfirmCreateReservation}
                  disabled={isCreatingReservation}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                >
                  {isCreatingReservation && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isCreatingReservation ? 'Submitting...' : 'Confirm Reservation'}
                </Motion.button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Read-Only Reservation Details Modal                                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailReservation && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailReservation(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="faculty-reservation-details-title"
              className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl space-y-5"
            >
              {(() => {
                const lab = getBookingLabInfo(detailReservation);
                const statusBadge = BOOKING_STATUS_BADGE_MAP[detailReservation.status] || {
                  label: detailReservation.status || 'Unknown',
                  className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
                };
                const reviewerName = getActorName(detailReservation.reviewedBy);
                const startMs = new Date(detailReservation.startTime).getTime();
                const canCancelFromModal =
                  (detailReservation.status === 'pending' ||
                    detailReservation.status === 'approved') &&
                  Number.isFinite(startMs) &&
                  startMs > reservationClockMs;

                return (
                  <>
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                          <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[10px] font-medium text-[#DDD6FE]">
                            {formatBookingTypeLabel(detailReservation.bookingType)}
                          </span>
                        </div>
                        <h2
                          id="faculty-reservation-details-title"
                          className="mt-2 font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          {lab.name}
                          {lab.code ? ` (${lab.code})` : ''}
                        </h2>
                        {lab.location && (
                          <p className="text-xs text-[#94A3B8]">{lab.location}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailReservation(null)}
                        aria-label="Close reservation details"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs">
                      <div>
                        <span className="text-[#94A3B8]">Scheduled Window</span>
                        <p className="mt-0.5 font-mono-tech text-[#22D3EE]">
                          {formatBookingWindowInTimezone(
                            detailReservation.startTime,
                            detailReservation.endTime,
                            collegeTimezone
                          )}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3">
                        <div>
                          <span className="text-[#94A3B8]">Reserved Capacity</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {detailReservation.seatsRequired ?? 1}{' '}
                            {(detailReservation.seatsRequired ?? 1) === 1 ? 'seat' : 'seats'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#94A3B8]">Submitted On</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatTimestampInTimezone(
                              detailReservation.createdAt,
                              collegeTimezone
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="border-t border-slate-800/80 pt-3">
                        <span className="text-[#94A3B8]">Purpose</span>
                        <p className="mt-0.5 leading-relaxed text-[#F1F5F9]">
                          {detailReservation.purpose || '—'}
                        </p>
                      </div>
                    </div>

                    {(detailReservation.reviewedAt ||
                      detailReservation.reviewNotes ||
                      detailReservation.cancelledAt ||
                      detailReservation.cancellationReason) && (
                      <div className="space-y-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs">
                        {detailReservation.reviewedAt && (
                          <p className="text-[#94A3B8]">
                            <span className="font-medium text-[#F1F5F9]">Reviewed: </span>
                            {formatTimestampInTimezone(
                              detailReservation.reviewedAt,
                              collegeTimezone
                            )}
                            {reviewerName ? ` by ${reviewerName}` : ''}
                          </p>
                        )}
                        {detailReservation.reviewNotes && (
                          <p className="text-[#94A3B8]">
                            <span className="font-medium text-[#F1F5F9]">Review Notes: </span>
                            {detailReservation.reviewNotes}
                          </p>
                        )}
                        {detailReservation.cancelledAt && (
                          <p className="text-[#94A3B8]">
                            <span className="font-medium text-[#F1F5F9]">Cancelled: </span>
                            {formatTimestampInTimezone(
                              detailReservation.cancelledAt,
                              collegeTimezone
                            )}
                          </p>
                        )}
                        {detailReservation.cancellationReason && (
                          <p className="text-[#94A3B8]">
                            <span className="font-medium text-[#F1F5F9]">
                              Cancellation Reason:{' '}
                            </span>
                            {detailReservation.cancellationReason}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                      {canCancelFromModal && (
                        <button
                          type="button"
                          onClick={() => {
                            const target = detailReservation;
                            setDetailReservation(null);
                            openCancelReservationModal(target);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-4 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel Reservation
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailReservation(null)}
                        className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-5 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#22D3EE]/50"
                      >
                        Close
                      </button>
                    </div>
                  </>
                );
              })()}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Cancel Reservation Confirmation Modal                                */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {cancelModalReservation && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isCancellingReservation && setCancelModalReservation(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-faculty-reservation-title"
              className="w-full max-w-md rounded-2xl border border-[#EF4444]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmCancelReservation} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]">
                      <XCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="cancel-faculty-reservation-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Cancel Reservation
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {getBookingLabInfo(cancelModalReservation).name} •{' '}
                        {formatBookingTypeLabel(cancelModalReservation.bookingType)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isCancellingReservation && setCancelModalReservation(null)}
                    aria-label="Close cancel dialog"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs text-[#94A3B8] space-y-1">
                  <p className="font-medium text-[#F1F5F9]">
                    {formatBookingWindowInTimezone(
                      cancelModalReservation.startTime,
                      cancelModalReservation.endTime,
                      collegeTimezone
                    )}
                  </p>
                  <p>
                    {cancelModalReservation.status === 'approved'
                      ? 'Cancelling an approved reservation permanently ends it and releases its reserved capacity back to the laboratory.'
                      : 'Cancelling this pending reservation withdraws your request before Lab Assistant review.'}
                  </p>
                </div>

                {cancelError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{cancelError}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="faculty-cancel-reason"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Cancellation Reason (Optional)
                    </label>
                    <span className="text-[11px] text-[#94A3B8]">
                      {cancellationReason.trim().length}/500
                    </span>
                  </div>
                  <textarea
                    id="faculty-cancel-reason"
                    rows={3}
                    value={cancellationReason}
                    onChange={(e) => {
                      setCancellationReason(e.target.value);
                      if (cancelError) setCancelError('');
                    }}
                    placeholder="Optional reason for cancelling (max 500 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#EF4444] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => !isCancellingReservation && setCancelModalReservation(null)}
                    disabled={isCancellingReservation}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                  >
                    Keep Reservation
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isCancellingReservation}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#F87171] disabled:opacity-60"
                  >
                    {isCancellingReservation && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isCancellingReservation ? 'Cancelling...' : 'Confirm Cancellation'}
                  </Motion.button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Read-Only Fault Report Details Modal                                 */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailFaultReport && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailFaultReport(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="faculty-fault-details-title"
              className="my-auto w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl space-y-5"
            >
              {(() => {
                const eq = getFaultEquipmentInfo(detailFaultReport);
                const lab = getFaultLabInfo(detailFaultReport);
                const statusBadge = FAULT_STATUS_BADGE_MAP[detailFaultReport.status] || {
                  label: detailFaultReport.status || 'Unknown',
                  className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
                };
                const reportedSevClass =
                  FAULT_SEVERITY_BADGE_MAP[detailFaultReport.reportedSeverity] ||
                  'bg-slate-700/45 text-[#94A3B8] border-slate-600/60';
                const verifiedSevClass = detailFaultReport.verifiedSeverity
                  ? FAULT_SEVERITY_BADGE_MAP[detailFaultReport.verifiedSeverity] ||
                    'bg-slate-700/45 text-[#94A3B8] border-slate-600/60'
                  : '';
                const reviewerName = getActorName(detailFaultReport.reviewedBy);
                const resolverName = getActorName(detailFaultReport.resolvedBy);
                const timeline = buildFacultyFaultTimeline(detailFaultReport);

                return (
                  <>
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                          <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[10px] font-medium text-[#DDD6FE]">
                            {FAULT_CATEGORY_LABELS[detailFaultReport.category] ||
                              detailFaultReport.category ||
                              'Other'}
                          </span>
                        </div>
                        <h2
                          id="faculty-fault-details-title"
                          className="mt-2 font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          {detailFaultReport.title || 'Equipment Fault Report'}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailFaultReport(null)}
                        aria-label="Close fault details"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-1">
                        <span className="text-[#94A3B8]">Equipment</span>
                        <p className="font-semibold text-[#F1F5F9]">{eq.name}</p>
                        <p className="font-mono-tech text-[11px] text-[#22D3EE]">
                          {eq.assetCode || 'Asset code unavailable'}
                          {eq.category
                            ? ` • ${EQUIPMENT_CATEGORY_LABELS[eq.category] || eq.category}`
                            : ''}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-1">
                        <span className="text-[#94A3B8]">Laboratory</span>
                        <p className="font-semibold text-[#F1F5F9]">{lab.name}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {[lab.code, lab.location].filter(Boolean).join(' • ') ||
                            'Location unavailable'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 px-4 py-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-[#94A3B8]">Reported Severity:</span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${reportedSevClass}`}
                        >
                          {detailFaultReport.reportedSeverity || '—'}
                        </span>
                      </div>
                      {detailFaultReport.verifiedSeverity && (
                        <div className="flex items-center gap-2">
                          <span className="text-[#94A3B8]">Verified Severity:</span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${verifiedSevClass}`}
                          >
                            {detailFaultReport.verifiedSeverity}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1">
                      <span className="text-[#94A3B8]">Issue Description</span>
                      <p className="leading-relaxed text-[#F1F5F9] whitespace-pre-wrap">
                        {detailFaultReport.description ||
                          'No additional description included in this summary view.'}
                      </p>
                    </div>

                    {(detailFaultReport.reviewedAt ||
                      detailFaultReport.reviewNotes ||
                      detailFaultReport.resolvedAt ||
                      detailFaultReport.resolutionNotes) && (
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-3">
                        {(detailFaultReport.reviewedAt || detailFaultReport.reviewNotes) && (
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[#94A3B8]">
                              <span className="font-semibold text-[#F1F5F9]">
                                Lab Assistant Review
                                {reviewerName ? ` • ${reviewerName}` : ''}
                              </span>
                              {detailFaultReport.reviewedAt && (
                                <span className="font-mono-tech text-[11px]">
                                  {formatTimestampInTimezone(
                                    detailFaultReport.reviewedAt,
                                    collegeTimezone
                                  )}
                                </span>
                              )}
                            </div>
                            {detailFaultReport.reviewNotes && (
                              <p className="leading-relaxed text-[#94A3B8]">
                                {detailFaultReport.reviewNotes}
                              </p>
                            )}
                          </div>
                        )}

                        {(detailFaultReport.resolvedAt || detailFaultReport.resolutionNotes) && (
                          <div className="border-t border-slate-800 pt-3 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[#94A3B8]">
                              <span className="font-semibold text-[#2DD4BF]">
                                Resolution
                                {resolverName ? ` • ${resolverName}` : ''}
                              </span>
                              {detailFaultReport.resolvedAt && (
                                <span className="font-mono-tech text-[11px]">
                                  {formatTimestampInTimezone(
                                    detailFaultReport.resolvedAt,
                                    collegeTimezone
                                  )}
                                </span>
                              )}
                            </div>
                            {detailFaultReport.resolutionNotes && (
                              <p className="leading-relaxed text-[#94A3B8]">
                                {detailFaultReport.resolutionNotes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-3">
                      <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Report Status Timeline
                      </p>

                      <ol className="space-y-3">
                        {timeline.sequence.map((step) => (
                          <li key={step.id} className="flex items-start gap-3">
                            <span
                              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: step.accent }}
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-[#F1F5F9]">
                                  {step.label}
                                  {step.actor ? ` (${step.actor})` : ''}
                                </span>
                                {step.timestamp ? (
                                  <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                                    {formatTimestampInTimezone(step.timestamp, collegeTimezone)}
                                  </span>
                                ) : step.isCurrentStageOnly ? (
                                  <span className="font-mono-tech text-[10px] uppercase text-[#A78BFA]">
                                    Current Stage
                                  </span>
                                ) : null}
                              </div>
                              {step.detail && (
                                <p className="text-[#94A3B8]">{step.detail}</p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>

                      {timeline.rejectedOutcome && (
                        <div className="mt-3 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#F87171]">
                              <XCircle className="h-3.5 w-3.5" />
                              Separate Outcome: {timeline.rejectedOutcome.label}
                              {timeline.rejectedOutcome.actor
                                ? ` (${timeline.rejectedOutcome.actor})`
                                : ''}
                            </span>
                            {timeline.rejectedOutcome.timestamp && (
                              <span className="font-mono-tech text-[11px] text-[#FCA5A5]">
                                {formatTimestampInTimezone(
                                  timeline.rejectedOutcome.timestamp,
                                  collegeTimezone
                                )}
                              </span>
                            )}
                          </div>
                          <p className="text-[#FCA5A5]">{timeline.rejectedOutcome.notes}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setDetailFaultReport(null)}
                        className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-5 py-2 text-xs font-semibold text-[#F1F5F9] hover:border-[#22D3EE]/50"
                      >
                        Close
                      </button>
                    </div>
                  </>
                );
              })()}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Toast Notifications                                                  */}
      {/* ==================================================================== */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <Motion.div
              key={toast.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl backdrop-blur-xl ${
                toast.type === 'warning'
                  ? 'border-[#F59E0B]/45 bg-[#111C2E]/95 text-[#FBBF24]'
                  : toast.type === 'error'
                  ? 'border-[#EF4444]/45 bg-[#111C2E]/95 text-[#FCA5A5]'
                  : 'border-[#14B8A6]/45 bg-[#111C2E]/95 text-[#2DD4BF]'
              }`}
            >
              {toast.type === 'warning' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : toast.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-semibold text-[#F1F5F9]">{toast.title}</p>
                <p className="mt-0.5 text-[#94A3B8]">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </Motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

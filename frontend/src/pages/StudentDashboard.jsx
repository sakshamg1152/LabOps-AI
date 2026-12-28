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
  Cpu,
  Eye,
  FileText,
  FlaskConical,
  Globe,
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
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getStudentDashboard } from '../services/dashboard.service';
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
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, implemented: true },
  { id: 'explore', label: 'Explore Laboratories', icon: Compass, implemented: true },
  { id: 'book', label: 'Book a Seat', icon: CalendarPlus, implemented: true },
  { id: 'bookings', label: 'My Bookings', icon: CalendarCheck, implemented: true },
  { id: 'reportFault', label: 'Report a Fault', icon: AlertTriangle, implemented: true },
  { id: 'myFaults', label: 'My Fault Reports', icon: FileText, implemented: true },
];

const VALID_SECTION_IDS = new Set(SIDEBAR_SECTIONS.map((item) => item.id));
const QR_TOKEN_REGEX = /^[0-9a-f]{32}$/;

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

const FAULT_STATUS_HELPER_TEXT = {
  pending: 'Awaiting Lab Assistant review',
  verified: 'Fault confirmed by Lab Assistant',
  in_progress: 'Investigation or maintenance in progress',
  resolved: 'Resolution recorded by Lab Assistant',
  rejected: 'Closed during verification — see review notes',
};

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
    dotClass: 'bg-[#F59E0B]',
  },
  approved: {
    label: 'Approved',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
    dotClass: 'bg-[#14B8A6]',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
    dotClass: 'bg-[#EF4444]',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
    dotClass: 'bg-[#94A3B8]',
  },
  completed: {
    label: 'Completed',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
    dotClass: 'bg-[#22D3EE]',
  },
};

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
  if (!lab) return { id: null, name: 'Laboratory Unavailable', code: '', department: '', location: '' };
  if (typeof lab !== 'object') return { id: String(lab), name: 'Laboratory', code: '', department: '', location: '' };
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
  const userObj = actor.userId && typeof actor.userId === 'object' ? actor.userId : null;
  return actor.fullName || userObj?.fullName || null;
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

  // Link mode: accept only internal scan paths or trusted application URLs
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

function getFaultActorName(actor) {
  if (!actor || typeof actor !== 'object') return null;
  if (actor.fullName && typeof actor.fullName === 'string') return actor.fullName;
  if (actor.userId && typeof actor.userId === 'object' && actor.userId.fullName) {
    return actor.userId.fullName;
  }
  return null;
}

function buildStudentFaultTimeline(report) {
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
    const reviewerName = getFaultActorName(report.reviewedBy);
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
    const reviewerName = getFaultActorName(report.reviewedBy);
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
    const resolverName = getFaultActorName(report.resolvedBy);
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
        stroke="url(#labops-student-logo-grad)"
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
          id="labops-student-logo-grad"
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
    <div className="space-y-6" aria-busy="true" aria-label="Loading student dashboard">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6">
        <div className="h-5 w-52 rounded bg-slate-800" />
        <div className="mt-2 h-3.5 w-72 rounded bg-slate-800/80" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5"
          >
            <div className="h-3.5 w-28 rounded bg-slate-800" />
            <div className="mt-3 h-8 w-16 rounded bg-slate-700/80" />
            <div className="mt-3 h-3 w-36 rounded bg-slate-800/80" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
      aria-label="Loading bookable laboratories"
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

function BookingsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading your bookings">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-16 rounded-xl bg-slate-800/70" />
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
/* Main StudentDashboard Component                                            */
/* -------------------------------------------------------------------------- */

export default function StudentDashboard() {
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
    studentBookingEnabled: null,
    bookingApprovalRequired: null,
  });
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);
  const [isRefreshingLabs, setIsRefreshingLabs] = useState(false);
  const [labsError, setLabsError] = useState('');
  const [hasFetchedLabs, setHasFetchedLabs] = useState(false);
  const [labSearch, setLabSearch] = useState('');
  const [labDepartmentFilter, setLabDepartmentFilter] = useState('all');
  const [labTypeFilter, setLabTypeFilter] = useState('all');

  // Book a Seat state
  const [bookingLabId, setBookingLabId] = useState('');
  const [bookingDateYmd, setBookingDateYmd] = useState('');
  const [bookingStartTime, setBookingStartTime] = useState('10:00');
  const [bookingEndTime, setBookingEndTime] = useState('11:00');
  const [bookingPurpose, setBookingPurpose] = useState('');
  const [bookingFormErrors, setBookingFormErrors] = useState({});
  const [bookingSubmitError, setBookingSubmitError] = useState('');
  const [availabilityState, setAvailabilityState] = useState(null); // null | { isAvailable, capacity, startTime, endTime, laboratoryId }
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const availabilityReqRef = useRef(0);
  const [confirmBookingModalOpen, setConfirmBookingModalOpen] = useState(false);
  const [isCreatingBooking, setIsCreatingBooking] = useState(false);
  const [createdBookingResult, setCreatedBookingResult] = useState(null);

  // My Bookings state
  const [myBookingsTab, setMyBookingsTab] = useState('all'); // 'all' | 'upcoming' | 'pending' | 'history'
  const [myBookingStatusFilter, setMyBookingStatusFilter] = useState('all');
  const [myBookingTypeFilter, setMyBookingTypeFilter] = useState('all');
  const [myBookingFromDate, setMyBookingFromDate] = useState('');
  const [myBookingToDate, setMyBookingToDate] = useState('');
  const [myBookingSearch, setMyBookingSearch] = useState('');
  const [myBookings, setMyBookings] = useState([]);
  const [isLoadingMyBookings, setIsLoadingMyBookings] = useState(false);
  const [isRefreshingMyBookings, setIsRefreshingMyBookings] = useState(false);
  const [myBookingsError, setMyBookingsError] = useState('');
  const [hasFetchedMyBookings, setHasFetchedMyBookings] = useState(false);
  const myBookingsReqRef = useRef(0);
  const [bookingClockMs, setBookingClockMs] = useState(() => Date.now());

  // Booking Details & Cancel Booking modals
  const [detailBooking, setDetailBooking] = useState(null);
  const [cancelModalBooking, setCancelModalBooking] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [isCancellingBooking, setIsCancellingBooking] = useState(false);

  // Report a Fault (QR) state
  const [qrInputMode, setQrInputMode] = useState('link'); // 'link' | 'token'
  const [qrInputValue, setQrInputValue] = useState('');
  const [qrInputError, setQrInputError] = useState('');

  // My Fault Reports state
  const [myFaultsTab, setMyFaultsTab] = useState('all'); // 'all' | 'pending' | 'verified' | 'in_progress' | 'resolved' | 'rejected'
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
  const effectivePolicies = useMemo(
    () => ({
      studentBookingEnabled:
        policyInfo.studentBookingEnabled !== null
          ? policyInfo.studentBookingEnabled
          : dashboardData?.bookingPolicies?.studentBookingEnabled ?? true,
      bookingApprovalRequired:
        policyInfo.bookingApprovalRequired !== null
          ? policyInfo.bookingApprovalRequired
          : dashboardData?.bookingPolicies?.bookingApprovalRequired ?? true,
    }),
    [dashboardData, policyInfo]
  );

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
    setBookingClockMs(Date.now());
    if (data?.timezone) {
      setBookingDateYmd((prev) => prev || getTodayYmdInTimezone(data.timezone));
    }
    if (data?.bookingPolicies) {
      setPolicyInfo((prev) => ({
        studentBookingEnabled:
          prev.studentBookingEnabled !== null
            ? prev.studentBookingEnabled
            : Boolean(data.bookingPolicies.studentBookingEnabled),
        bookingApprovalRequired:
          prev.bookingApprovalRequired !== null
            ? prev.bookingApprovalRequired
            : Boolean(data.bookingPolicies.bookingApprovalRequired),
      }));
    }
  }, []);

  const applyDashboardError = useCallback((err, hadExisting) => {
    const msg = extractErrorMessage(err, 'Failed to load student dashboard statistics.');
    setDashboardError(msg);
    if (hadExisting) {
      setDashboardStale(true);
    }
    return msg;
  }, []);

  const fetchStudentDashboard = useCallback(
    async ({ isRefresh = false, showErrorToast = false } = {}) => {
      const hadExisting = Boolean(dashboardData);
      if (isRefresh || hadExisting) {
        setIsRefreshingDashboard(true);
      } else {
        setIsLoadingDashboard(true);
      }
      setDashboardError('');

      try {
        const responseBody = await getStudentDashboard();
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
    getStudentDashboard()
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
          setBookingDateYmd((prev) => prev || getTodayYmdInTimezone(payload.timezone));
        }
        setPolicyInfo({
          studentBookingEnabled:
            typeof payload.studentBookingEnabled === 'boolean'
              ? payload.studentBookingEnabled
              : true,
          bookingApprovalRequired:
            typeof payload.bookingApprovalRequired === 'boolean'
              ? payload.bookingApprovalRequired
              : true,
        });
        return { ok: true, labs };
      } catch (err) {
        const msg = extractErrorMessage(err, 'Failed to load laboratories.');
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

  const fetchMyBookingsList = useCallback(
    async (filters, { isRefresh = false } = {}) => {
      const reqVersion = ++myBookingsReqRef.current;

      if (isRefresh) {
        setIsRefreshingMyBookings(true);
      } else {
        setIsLoadingMyBookings(true);
      }
      setMyBookingsError('');

      try {
        const responseBody = await getMyBookings(filters);
        if (reqVersion !== myBookingsReqRef.current) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setMyBookings(list);
        setHasFetchedMyBookings(true);
        setBookingClockMs(Date.now());
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== myBookingsReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load your bookings.');
        setMyBookingsError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === myBookingsReqRef.current) {
          setIsLoadingMyBookings(false);
          setIsRefreshingMyBookings(false);
        }
      }
    },
    [addToast]
  );

  // Sync My Bookings whenever My Bookings section or its backend filters change
  useEffect(() => {
    if (activeSection !== 'bookings') return;

    const effectiveStatus =
      myBookingsTab === 'upcoming'
        ? 'approved'
        : myBookingsTab === 'pending'
        ? 'pending'
        : myBookingsTab === 'all'
        ? myBookingStatusFilter
        : 'all';

    const { from, to } = buildTimezoneDateBounds(
      myBookingFromDate,
      myBookingToDate,
      collegeTimezone
    );

    const timer = setTimeout(() => {
      fetchMyBookingsList({
        status: effectiveStatus,
        bookingType: myBookingTypeFilter,
        from,
        to,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    myBookingsTab,
    myBookingStatusFilter,
    myBookingTypeFilter,
    myBookingFromDate,
    myBookingToDate,
    collegeTimezone,
    fetchMyBookingsList,
  ]);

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
        fetchStudentDashboard({ isRefresh: true });
      }
      if (searchParams.get('section')) {
        setSearchParams({}, { replace: true });
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    fetchStudentDashboard,
    hasFetchedDashboard,
    location.state,
    searchParams,
    setSearchParams,
  ]);

  // Sync My Fault Reports whenever the section or its backend filters change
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
  /* Navigation & Booking Handlers                                            */
  /* ------------------------------------------------------------------------ */

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'overview') {
      if (!hasFetchedDashboard && !isLoadingDashboard) {
        fetchStudentDashboard();
      } else if (hasFetchedDashboard && !isLoadingDashboard && !isRefreshingDashboard) {
        fetchStudentDashboard({ isRefresh: true });
      }
    } else if (sectionId === 'explore' || sectionId === 'book') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchBookableLaboratoriesList();
      }
      if (sectionId === 'book' && !bookingDateYmd) {
        setBookingDateYmd(getTodayYmdInTimezone(collegeTimezone));
      }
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

  const navigateToBookSeat = (labId = '') => {
    setCreatedBookingResult(null);
    setBookingSubmitError('');
    setAvailabilityError('');
    setAvailabilityState(null);
    availabilityReqRef.current += 1;
    if (labId) {
      setBookingLabId(labId);
    }
    if (!bookingDateYmd) {
      setBookingDateYmd(getTodayYmdInTimezone(collegeTimezone));
    }
    setBookingFormErrors({});
    handleSelectSection('book');
  };

  const navigateToMyBookingsTab = (tabId) => {
    setMyBookingsTab(tabId);
    if (tabId === 'all') setMyBookingStatusFilter('all');
    handleSelectSection('bookings');
  };

  const invalidateAvailability = useCallback(() => {
    availabilityReqRef.current += 1;
    setAvailabilityState(null);
    setAvailabilityError('');
    setIsCheckingAvailability(false);
  }, []);

  const handleBookingFieldChange = (field, value) => {
    if (field === 'laboratoryId') {
      setBookingLabId(value);
      invalidateAvailability();
    } else if (field === 'date') {
      setBookingDateYmd(value);
      invalidateAvailability();
    } else if (field === 'startTime') {
      setBookingStartTime(value);
      invalidateAvailability();
    } else if (field === 'endTime') {
      setBookingEndTime(value);
      invalidateAvailability();
    } else if (field === 'purpose') {
      setBookingPurpose(value);
    }

    if (bookingFormErrors[field]) {
      setBookingFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (bookingSubmitError) setBookingSubmitError('');
  };

  const computeBookingIntervalUtc = useCallback(() => {
    const errors = {};
    if (!bookingLabId) {
      errors.laboratoryId = 'Please select a laboratory.';
    }

    const startConv = zonedDateTimeToUtcIso(bookingDateYmd, bookingStartTime, collegeTimezone);
    if (!startConv.ok) {
      errors.startTime = startConv.error;
    }

    const endConv = zonedDateTimeToUtcIso(bookingDateYmd, bookingEndTime, collegeTimezone);
    if (!endConv.ok) {
      errors.endTime = endConv.error;
    }

    if (startConv.ok && startConv.ms <= Date.now()) {
      errors.startTime = 'Booking start time must be in the future.';
    }

    if (startConv.ok && endConv.ok && endConv.ms <= startConv.ms) {
      errors.endTime = 'End time must be after the start time.';
    }

    return {
      ok: Object.keys(errors).length === 0,
      errors,
      startTimeIso: startConv.ok ? startConv.iso : null,
      endTimeIso: endConv.ok ? endConv.iso : null,
    };
  }, [bookingDateYmd, bookingEndTime, bookingLabId, bookingStartTime, collegeTimezone]);

  const handleCheckAvailability = async () => {
    if (!effectivePolicies.studentBookingEnabled) {
      setAvailabilityError(
        'Student laboratory booking is currently disabled by institution policy.'
      );
      return;
    }

    const interval = computeBookingIntervalUtc();
    if (!interval.ok) {
      setBookingFormErrors((prev) => ({
        ...prev,
        ...interval.errors,
      }));
      return;
    }

    const reqVersion = ++availabilityReqRef.current;
    const requestedLabId = bookingLabId;
    const requestedStartIso = interval.startTimeIso;
    const requestedEndIso = interval.endTimeIso;

    setIsCheckingAvailability(true);
    setAvailabilityError('');
    setAvailabilityState(null);

    try {
      const responseBody = await getBookingAvailability({
        laboratoryId: requestedLabId,
        bookingType: 'individual',
        startTime: requestedStartIso,
        endTime: requestedEndIso,
      });

      if (reqVersion !== availabilityReqRef.current) return;
      setAvailabilityState(responseBody?.data || null);
    } catch (err) {
      if (reqVersion !== availabilityReqRef.current) return;
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to check booking availability.');
      setAvailabilityError(msg);
      if (status === 403 || status === 409) {
        fetchBookableLaboratoriesList({ isRefresh: true });
        fetchStudentDashboard({ isRefresh: true });
      }
    } finally {
      if (reqVersion === availabilityReqRef.current) {
        setIsCheckingAvailability(false);
      }
    }
  };

  const handleOpenBookingConfirm = (e) => {
    e.preventDefault();
    if (isCreatingBooking) return;

    if (!effectivePolicies.studentBookingEnabled) {
      setBookingSubmitError(
        'Student laboratory booking is currently disabled by your institution.'
      );
      return;
    }

    const interval = computeBookingIntervalUtc();
    const errors = { ...interval.errors };
    const trimmedPurpose = bookingPurpose.trim();

    if (!trimmedPurpose) {
      errors.purpose = 'Booking purpose is required.';
    } else if (trimmedPurpose.length < 5 || trimmedPurpose.length > 500) {
      errors.purpose = 'Booking purpose must be between 5 and 500 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setBookingFormErrors(errors);
      return;
    }

    setBookingFormErrors({});
    setBookingSubmitError('');
    setConfirmBookingModalOpen(true);
  };

  const handleConfirmCreateBooking = async () => {
    if (isCreatingBooking) return;

    const interval = computeBookingIntervalUtc();
    const trimmedPurpose = bookingPurpose.trim();
    if (!interval.ok || trimmedPurpose.length < 5 || trimmedPurpose.length > 500) {
      setConfirmBookingModalOpen(false);
      setBookingFormErrors({
        ...interval.errors,
        ...(trimmedPurpose.length < 5 || trimmedPurpose.length > 500
          ? { purpose: 'Booking purpose must be between 5 and 500 characters.' }
          : {}),
      });
      return;
    }

    const payload = {
      laboratoryId: bookingLabId,
      bookingType: 'individual',
      purpose: trimmedPurpose,
      startTime: interval.startTimeIso,
      endTime: interval.endTimeIso,
    };

    setIsCreatingBooking(true);
    setBookingSubmitError('');

    try {
      const responseBody = await createBooking(payload);
      const created = responseBody?.data || null;
      const successMsg = responseBody?.message || 'Booking request submitted.';

      setConfirmBookingModalOpen(false);
      setCreatedBookingResult({
        booking: created,
        message: successMsg,
      });
      setBookingPurpose('');
      invalidateAvailability();

      await Promise.allSettled([
        fetchStudentDashboard({ isRefresh: true }),
        fetchBookableLaboratoriesList({ isRefresh: true }),
      ]);

      addToast('success', 'Booking Submitted', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to submit booking request.');
      setConfirmBookingModalOpen(false);
      setBookingSubmitError(msg);
      invalidateAvailability();

      if (status === 409) {
        addToast('error', 'Booking Conflict', msg);
        fetchBookableLaboratoriesList({ isRefresh: true });
        fetchStudentDashboard({ isRefresh: true });
      } else if (status === 403) {
        // Policy or membership restriction — refresh policy/labs without logging out
        fetchBookableLaboratoriesList({ isRefresh: true });
        fetchStudentDashboard({ isRefresh: true });
      }
    } finally {
      setIsCreatingBooking(false);
    }
  };

  const openCancelBookingModal = useCallback(
    (booking) => {
      const startMs = new Date(booking.startTime).getTime();
      if (!Number.isFinite(startMs) || startMs <= Date.now()) {
        setBookingClockMs(Date.now());
        addToast(
          'warning',
          'Cannot Cancel Past Booking',
          'Only pending or approved bookings with a future start time can be cancelled.'
        );
        return;
      }
      setCancelModalBooking(booking);
      setCancellationReason('');
      setCancelError('');
    },
    [addToast]
  );

  const handleConfirmCancelBooking = async (e) => {
    e.preventDefault();
    if (!cancelModalBooking || isCancellingBooking) return;

    const trimmedReason = cancellationReason.trim();
    if (trimmedReason.length > 500) {
      setCancelError('Cancellation reason must not exceed 500 characters.');
      return;
    }

    setIsCancellingBooking(true);
    setCancelError('');

    try {
      const responseBody = await cancelBooking(cancelModalBooking._id, {
        ...(trimmedReason ? { cancellationReason: trimmedReason } : {}),
      });
      const updated = responseBody?.data || null;
      const successMsg = responseBody?.message || 'Booking cancelled successfully.';

      setCancelModalBooking(null);
      if (detailBooking?._id === cancelModalBooking._id && updated) {
        setDetailBooking(updated);
      }

      const effectiveStatus =
        myBookingsTab === 'upcoming'
          ? 'approved'
          : myBookingsTab === 'pending'
          ? 'pending'
          : myBookingsTab === 'all'
          ? myBookingStatusFilter
          : 'all';
      const { from, to } = buildTimezoneDateBounds(
        myBookingFromDate,
        myBookingToDate,
        collegeTimezone
      );

      await Promise.allSettled([
        fetchMyBookingsList(
          {
            status: effectiveStatus,
            bookingType: myBookingTypeFilter,
            from,
            to,
          },
          { isRefresh: true }
        ),
        fetchStudentDashboard({ isRefresh: true }),
      ]);

      addToast('success', 'Booking Cancelled', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to cancel booking.');
      setCancelError(msg);
      if (status === 409) {
        addToast('error', 'Cancellation Conflict', msg);
        fetchStudentDashboard({ isRefresh: true });
      }
    } finally {
      setIsCancellingBooking(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(
        err,
        'Logout failed on the server. Your session may still be active.'
      );
      addToast('error', 'Logout Failed', msg);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Escape key support for modals
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (confirmBookingModalOpen && !isCreatingBooking) {
        setConfirmBookingModalOpen(false);
      } else if (cancelModalBooking && !isCancellingBooking) {
        setCancelModalBooking(null);
      } else if (detailBooking) {
        setDetailBooking(null);
      } else if (mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    confirmBookingModalOpen,
    isCreatingBooking,
    cancelModalBooking,
    isCancellingBooking,
    detailBooking,
    mobileSidebarOpen,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Derived Data                                                             */
  /* ------------------------------------------------------------------------ */

  const bookingDistributionChartData = useMemo(() => {
    const b = dashboardData?.bookings;
    if (!b) return [];
    return [
      { key: 'pending', label: 'Pending', count: Number(b.pending) || 0, color: '#F59E0B' },
      { key: 'approved', label: 'Approved', count: Number(b.approved) || 0, color: '#14B8A6' },
      { key: 'completed', label: 'Completed', count: Number(b.completed) || 0, color: '#22D3EE' },
      { key: 'rejected', label: 'Rejected', count: Number(b.rejected) || 0, color: '#EF4444' },
      { key: 'cancelled', label: 'Cancelled', count: Number(b.cancelled) || 0, color: '#64748B' },
    ];
  }, [dashboardData]);

  const faultDistributionChartData = useMemo(() => {
    const f = dashboardData?.faults;
    if (!f) return [];
    return [
      { key: 'pending', label: 'Pending', count: Number(f.pending) || 0, color: '#F59E0B' },
      { key: 'verified', label: 'Verified', count: Number(f.verified) || 0, color: '#22D3EE' },
      { key: 'inProgress', label: 'In Progress', count: Number(f.inProgress) || 0, color: '#8B5CF6' },
      { key: 'resolved', label: 'Resolved', count: Number(f.resolved) || 0, color: '#14B8A6' },
      { key: 'rejected', label: 'Rejected', count: Number(f.rejected) || 0, color: '#EF4444' },
    ];
  }, [dashboardData]);

  const labDepartmentOptions = useMemo(() => {
    const depts = new Set();
    for (const lab of bookableLabs) {
      if (lab?.department) depts.add(lab.department);
    }
    return Array.from(depts).sort((a, b) => a.localeCompare(b));
  }, [bookableLabs]);

  const filteredBookableLabs = useMemo(() => {
    const query = labSearch.trim().toLowerCase();
    return bookableLabs.filter((lab) => {
      if (labDepartmentFilter !== 'all' && lab.department !== labDepartmentFilter) {
        return false;
      }
      if (labTypeFilter !== 'all' && lab.type !== labTypeFilter) {
        return false;
      }
      if (!query) return true;
      return (
        String(lab.name || '').toLowerCase().includes(query) ||
        String(lab.code || '').toLowerCase().includes(query) ||
        String(lab.department || '').toLowerCase().includes(query) ||
        String(lab.location || '').toLowerCase().includes(query)
      );
    });
  }, [bookableLabs, labSearch, labDepartmentFilter, labTypeFilter]);

  const hasLabFilters =
    labSearch.trim() !== '' || labDepartmentFilter !== 'all' || labTypeFilter !== 'all';

  const clearLabFilters = () => {
    setLabSearch('');
    setLabDepartmentFilter('all');
    setLabTypeFilter('all');
  };

  const selectedBookingLab = useMemo(
    () => bookableLabs.find((lab) => lab._id === bookingLabId) || null,
    [bookableLabs, bookingLabId]
  );

  const bookingPreviewSummary = useMemo(() => {
    const startConv = zonedDateTimeToUtcIso(bookingDateYmd, bookingStartTime, collegeTimezone);
    const endConv = zonedDateTimeToUtcIso(bookingDateYmd, bookingEndTime, collegeTimezone);
    if (!startConv.ok || !endConv.ok || endConv.ms <= startConv.ms) {
      return null;
    }
    return {
      windowLabel: formatBookingWindowInTimezone(startConv.iso, endConv.iso, collegeTimezone),
      durationLabel: formatDurationBetweenIso(startConv.iso, endConv.iso),
    };
  }, [bookingDateYmd, bookingEndTime, bookingStartTime, collegeTimezone]);

  const displayedMyBookings = useMemo(() => {
    const query = myBookingSearch.trim().toLowerCase();

    return myBookings.filter((booking) => {
      const startMs = new Date(booking.startTime).getTime();
      const endMs = new Date(booking.endTime).getTime();

      if (myBookingsTab === 'upcoming') {
        if (booking.status !== 'approved' || !Number.isFinite(startMs) || startMs <= bookingClockMs) {
          return false;
        }
      } else if (myBookingsTab === 'pending') {
        if (booking.status !== 'pending') {
          return false;
        }
      } else if (myBookingsTab === 'history') {
        const isTerminalStatus =
          booking.status === 'completed' ||
          booking.status === 'rejected' ||
          booking.status === 'cancelled';
        const isPastNonTerminal =
          (booking.status === 'approved' && Number.isFinite(endMs) && endMs <= bookingClockMs) ||
          (booking.status === 'pending' && Number.isFinite(startMs) && startMs <= bookingClockMs);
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
  }, [myBookings, myBookingsTab, myBookingSearch, bookingClockMs]);

  const hasMyBookingFilters =
    (myBookingsTab === 'all' && myBookingStatusFilter !== 'all') ||
    myBookingTypeFilter !== 'all' ||
    myBookingFromDate !== '' ||
    myBookingToDate !== '' ||
    myBookingSearch.trim() !== '';

  const clearMyBookingFilters = () => {
    if (myBookingsTab === 'all') setMyBookingStatusFilter('all');
    setMyBookingTypeFilter('all');
    setMyBookingFromDate('');
    setMyBookingToDate('');
    setMyBookingSearch('');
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
                <span className="block truncate font-mono-tech text-[10px] uppercase tracking-wider text-[#14B8A6]">
                  Student Portal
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

        <nav className="space-y-1 p-3" aria-label="Student Dashboard Sections">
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
                {(!sidebarCollapsed || isMobile) && !item.implemented && (
                  <span className="shrink-0 rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono-tech text-[9px] uppercase text-[#94A3B8]">
                    Soon
                  </span>
                )}
              </Motion.button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800/80 p-3 space-y-2.5">
        {(!sidebarCollapsed || isMobile) && (
          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
            <p className="truncate font-semibold text-[#F1F5F9]">
              {user?.fullName || 'Student'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#14B8A6]">
              {formatRoleLabel(membership?.role || 'student')}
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

      {/* Desktop Collapsible Sidebar */}
      <Motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 78 : 260 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 hidden lg:block shrink-0 border-r border-slate-800/80 bg-[#0B1424]/95 backdrop-blur-xl"
      >
        <div className="sticky top-0 h-screen">{renderSidebarNav(false)}</div>
      </Motion.aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <Motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-800 bg-[#0B1424] lg:hidden"
            >
              {renderSidebarNav(true)}
            </Motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#080F1C]/85 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex rounded-lg border border-slate-800 bg-[#111C2E] p-2 text-[#F1F5F9] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg sm:text-xl font-bold text-[#F1F5F9]">
                  {activeSectionMeta.label}
                </h1>
                <p className="truncate text-xs text-[#94A3B8]">
                  {college?.name || 'Institution Workspace'}
                  {college?.code ? ` (${college.code})` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#111C2E]/90 px-3.5 py-2 text-xs">
                <ShieldCheck className="h-4 w-4 text-[#14B8A6]" />
                <div className="text-right">
                  <p className="font-semibold text-[#F1F5F9]">
                    {user?.fullName || 'Student'}
                  </p>
                  <p className="font-mono-tech text-[10px] uppercase text-[#14B8A6]">
                    {formatRoleLabel(membership?.role || 'student')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Active Section Body */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            {activeSection === 'overview' ? (
              <Motion.div
                key="student-overview"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Welcome & Sync Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:p-6">
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-0.5 font-mono-tech text-[11px] font-medium text-[#22D3EE]">
                      <Sparkles className="h-3 w-3" />
                      Student Laboratory Workspace
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F1F5F9]">
                      Welcome, {user?.fullName || 'Student'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#94A3B8]">
                      Explore active campus laboratories, reserve individual study seats, and
                      track your requests at{' '}
                      <span className="font-medium text-[#F1F5F9]">
                        {college?.name || 'your institution'}
                      </span>
                      .
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {dashboardData?.generatedAt && (
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3.5 py-2 text-xs">
                        <span className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          Last Updated ({dashboardData.timezone || 'Local'})
                        </span>
                        <span className="font-medium text-[#F1F5F9]">
                          {formatTimestampInTimezone(
                            dashboardData.generatedAt,
                            dashboardData.timezone
                          )}
                        </span>
                      </div>
                    )}

                    <Motion.button
                      type="button"
                      onClick={() =>
                        fetchStudentDashboard({ isRefresh: true, showErrorToast: true })
                      }
                      disabled={isLoadingDashboard || isRefreshingDashboard}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/90 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isRefreshingDashboard ? 'animate-spin' : ''}`}
                      />
                      {isRefreshingDashboard ? 'Refreshing...' : 'Refresh'}
                    </Motion.button>
                  </div>
                </div>

                {dashboardStale && dashboardData && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FBBF24]">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Latest refresh failed ({dashboardError || 'network error'}). Showing
                        previously loaded statistics, which may be outdated.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        fetchStudentDashboard({ isRefresh: true, showErrorToast: true })
                      }
                      disabled={isRefreshingDashboard}
                      className="rounded-lg border border-[#F59E0B]/40 px-3 py-1 font-semibold hover:bg-[#F59E0B]/15 disabled:opacity-50"
                    >
                      Retry Refresh
                    </button>
                  </div>
                )}

                {isLoadingDashboard && !dashboardData ? (
                  <OverviewSkeleton />
                ) : dashboardError && !dashboardData ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Student Overview
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                      {dashboardError}
                    </p>
                    <Motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      onClick={() => fetchStudentDashboard()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : dashboardData ? (
                  <>
                    {/* College Booking Policies Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 px-5 py-3.5 text-xs">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="flex items-center gap-1.5 font-semibold text-[#F1F5F9]">
                          <Info className="h-4 w-4 text-[#22D3EE]" />
                          Institutional Booking Policies:
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-medium ${
                            dashboardData.bookingPolicies?.studentBookingEnabled
                              ? 'border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#2DD4BF]'
                              : 'border-[#EF4444]/40 bg-[#EF4444]/12 text-[#F87171]'
                          }`}
                        >
                          {dashboardData.bookingPolicies?.studentBookingEnabled
                            ? 'Student Booking Enabled'
                            : 'Student Booking Disabled'}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-medium ${
                            dashboardData.bookingPolicies?.bookingApprovalRequired
                              ? 'border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#FBBF24]'
                              : 'border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]'
                          }`}
                        >
                          {dashboardData.bookingPolicies?.bookingApprovalRequired
                            ? 'Requires Lab Assistant Approval'
                            : 'Instant Approval When Available'}
                        </span>
                      </div>
                      <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                        Timezone: {dashboardData.timezone || 'Institution Local'}
                      </span>
                    </div>

                    {/* 4 Primary Summary Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {[
                        {
                          key: 'activeLabs',
                          label: 'Active Laboratories',
                          value: dashboardData.laboratories?.active ?? 0,
                          icon: FlaskConical,
                          accent: '#22D3EE',
                          subtext: 'Active campus laboratories (not live seat availability)',
                          targetSection: 'explore',
                        },
                        {
                          key: 'upcomingBookings',
                          label: 'Upcoming Approved Bookings',
                          value: dashboardData.bookings?.upcoming ?? 0,
                          icon: CalendarCheck,
                          accent: '#14B8A6',
                          subtext: 'Click to view upcoming reservations',
                          targetBookingsTab: 'upcoming',
                        },
                        {
                          key: 'pendingUpcoming',
                          label: 'Upcoming Pending Requests',
                          value: dashboardData.bookings?.pendingUpcoming ?? 0,
                          icon: Clock,
                          accent: '#F59E0B',
                          subtext: `Total pending: ${dashboardData.bookings?.pending ?? 0}`,
                          targetBookingsTab: 'pending',
                        },
                        {
                          key: 'myFaults',
                          label: 'My Fault Reports',
                          value: dashboardData.faults?.total ?? 0,
                          icon: AlertTriangle,
                          accent: '#8B5CF6',
                          subtext: `Open / active: ${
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
                              card.targetBookingsTab
                                ? navigateToMyBookingsTab(card.targetBookingsTab)
                                : handleSelectSection(card.targetSection)
                            }
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.28,
                              delay: prefersReducedMotion ? 0 : idx * 0.05,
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

                    {/* Quick Actions */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <Motion.button
                        type="button"
                        onClick={() => handleSelectSection('explore')}
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 text-left transition-colors hover:border-[#22D3EE]/50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                            <Compass className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#F1F5F9]">
                              Explore Laboratories
                            </p>
                            <p className="text-xs text-[#94A3B8]">
                              Browse rooms, departments & capacities
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                      </Motion.button>

                      <Motion.button
                        type="button"
                        onClick={() => navigateToBookSeat()}
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 text-left transition-colors hover:border-[#14B8A6]/50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 text-[#14B8A6]">
                            <CalendarPlus className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#F1F5F9]">Book a Seat</p>
                            <p className="text-xs text-[#94A3B8]">
                              {dashboardData.bookingPolicies?.studentBookingEnabled
                                ? 'Check availability & reserve 1 seat'
                                : 'Currently disabled by college policy'}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                      </Motion.button>

                      <Motion.button
                        type="button"
                        onClick={() => navigateToMyBookingsTab('all')}
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 text-left transition-colors hover:border-[#8B5CF6]/50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#A78BFA]">
                            <CalendarCheck className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#F1F5F9]">My Bookings</p>
                            <p className="text-xs text-[#94A3B8]">
                              Track status & manage upcoming requests
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                      </Motion.button>

                      <Motion.button
                        type="button"
                        onClick={() => handleSelectSection('reportFault')}
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 text-left transition-colors hover:border-[#F59E0B]/50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24]">
                            <QrCode className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#F1F5F9]">Report a Fault</p>
                            <p className="text-xs text-[#94A3B8]">
                              Scan or open equipment QR code
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                      </Motion.button>
                    </div>

                    {/* Booking & Fault Status Distribution Charts */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Booking Status Chart */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.08 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Booking Status Distribution
                            </h3>
                            <p className="text-xs text-[#94A3B8]">
                              Breakdown of your submitted laboratory bookings.
                            </p>
                          </div>
                          <span className="rounded-lg border border-slate-800 bg-[#080F1C]/80 px-2.5 py-1 font-mono-tech text-[11px] text-[#94A3B8]">
                            Total: {dashboardData.bookings?.total ?? 0}
                          </span>
                        </div>

                        {(dashboardData.bookings?.total ?? 0) === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <CalendarCheck className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Bookings Recorded Yet
                            </p>
                            <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                              Reserve a seat in an active laboratory to see your booking status
                              breakdown here.
                            </p>
                          </div>
                        ) : (
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={bookingDistributionChartData}
                                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                              >
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  stroke="rgba(148,163,184,0.12)"
                                  vertical={false}
                                />
                                <XAxis
                                  dataKey="label"
                                  stroke="#94A3B8"
                                  fontSize={11}
                                  tickLine={false}
                                />
                                <YAxis
                                  allowDecimals={false}
                                  stroke="#94A3B8"
                                  fontSize={11}
                                  tickLine={false}
                                />
                                <Tooltip
                                  cursor={{ fill: 'rgba(34, 211, 238, 0.08)' }}
                                  content={<DistributionChartTooltip />}
                                />
                                <Bar
                                  dataKey="count"
                                  radius={[6, 6, 0, 0]}
                                  barSize={28}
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

                      {/* Fault Report Status Chart */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.12 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Fault Report Status Distribution
                            </h3>
                            <p className="text-xs text-[#94A3B8]">
                              Status across fault reports you have submitted.
                            </p>
                          </div>
                          <span className="rounded-lg border border-slate-800 bg-[#080F1C]/80 px-2.5 py-1 font-mono-tech text-[11px] text-[#94A3B8]">
                            Total: {dashboardData.faults?.total ?? 0}
                          </span>
                        </div>

                        {(dashboardData.faults?.total ?? 0) === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center">
                            <AlertTriangle className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Fault Reports Submitted
                            </p>
                            <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                              Scan an equipment QR label or open an asset QR link to report an issue.
                            </p>
                            <button
                              type="button"
                              onClick={() => handleSelectSection('reportFault')}
                              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-3 py-1.5 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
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
                                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                              >
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  stroke="rgba(148,163,184,0.12)"
                                  vertical={false}
                                />
                                <XAxis
                                  dataKey="label"
                                  stroke="#94A3B8"
                                  fontSize={11}
                                  tickLine={false}
                                />
                                <YAxis
                                  allowDecimals={false}
                                  stroke="#94A3B8"
                                  fontSize={11}
                                  tickLine={false}
                                />
                                <Tooltip
                                  cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                                  content={<DistributionChartTooltip />}
                                />
                                <Bar
                                  dataKey="count"
                                  radius={[6, 6, 0, 0]}
                                  barSize={28}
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

                    {/* Upcoming Approved Bookings & Recent Fault Reports */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Upcoming Approved Bookings */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.16 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Upcoming Approved Bookings
                            </h3>
                            <p className="text-xs text-[#94A3B8]">
                              Confirmed individual seat reservations ahead of start time.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateToMyBookingsTab('upcoming')}
                            className="text-xs font-semibold text-[#22D3EE] hover:underline"
                          >
                            View All
                          </button>
                        </div>

                        {!Array.isArray(dashboardData.upcomingBookings) ||
                        dashboardData.upcomingBookings.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                            No upcoming approved bookings scheduled.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboardData.upcomingBookings.map((booking) => {
                              const lab = getBookingLabInfo(booking);
                              return (
                                <div
                                  key={booking._id}
                                  className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3.5 text-xs space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {lab.name}
                                      {lab.code ? ` (${lab.code})` : ''}
                                    </span>
                                    <span className="rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2 py-0.5 text-[10px] font-medium text-[#2DD4BF]">
                                      Approved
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
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </Motion.div>

                      {/* Recent Fault Reports */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.2 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Recent Fault Reports
                            </h3>
                            <p className="text-xs text-[#94A3B8]">
                              Latest equipment fault reports you submitted.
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
                          <div className="space-y-2.5">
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
                    </div>
                  </>
                ) : null}
              </Motion.div>
            ) : activeSection === 'explore' ? (
              <Motion.div
                key="student-explore"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Browse active laboratories in your college and select a room to check
                      individual seat availability for a specific time window.
                    </p>
                  </div>
                  <Motion.button
                    type="button"
                    onClick={() => fetchBookableLaboratoriesList({ isRefresh: true })}
                    disabled={isLoadingLabs || isRefreshingLabs}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshingLabs ? 'animate-spin' : ''}`} />
                    {isRefreshingLabs ? 'Refreshing...' : 'Refresh'}
                  </Motion.button>
                </div>

                {hasFetchedLabs && !effectivePolicies.studentBookingEnabled && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-xs text-[#FBBF24]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">
                        Student Laboratory Booking is Currently Disabled
                      </p>
                      <p className="mt-0.5 text-[#F1F5F9]/85">
                        Your institution’s current booking policy does not allow student seat
                        bookings. You can browse laboratory details below, while booking actions are
                        disabled.
                      </p>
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
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">{labsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchBookableLaboratoriesList()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                    {/* Search & Filters */}
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                        <input
                          type="text"
                          value={labSearch}
                          onChange={(e) => setLabSearch(e.target.value)}
                          placeholder="Search by laboratory name, code, department, or location..."
                          aria-label="Search laboratories"
                          className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          value={labDepartmentFilter}
                          onChange={(e) => setLabDepartmentFilter(e.target.value)}
                          aria-label="Filter laboratories by department"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2.5 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Departments</option>
                          {labDepartmentOptions.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>

                        <select
                          value={labTypeFilter}
                          onChange={(e) => setLabTypeFilter(e.target.value)}
                          aria-label="Filter laboratories by type"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2.5 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Lab Types</option>
                          <option value="computer">Computer Lab</option>
                          <option value="other">Specialized / Other Lab</option>
                        </select>

                        {hasLabFilters && (
                          <button
                            type="button"
                            onClick={clearLabFilters}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                          >
                            <X className="h-3.5 w-3.5" />
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {bookableLabs.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                        <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                        <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                          No Active Laboratories Found
                        </h3>
                        <p className="mt-1 text-xs text-[#94A3B8]">
                          Your college has not activated any laboratories yet.
                        </p>
                      </div>
                    ) : filteredBookableLabs.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                        <Search className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                        <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                          No Matching Laboratories
                        </h3>
                        <p className="mt-1 text-xs text-[#94A3B8]">
                          No laboratories match your search or selected filters.
                        </p>
                        <button
                          type="button"
                          onClick={clearLabFilters}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                        >
                          Clear Filters
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {filteredBookableLabs.map((lab, idx) => {
                          const TypeIcon = lab.type === 'computer' ? Monitor : FlaskConical;
                          return (
                            <Motion.div
                              key={lab._id}
                              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: prefersReducedMotion ? 0 : 0.25,
                                delay: prefersReducedMotion ? 0 : idx * 0.04,
                              }}
                              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#080F1C]/80 p-5 transition-colors hover:border-slate-700"
                            >
                              <div className="space-y-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-3 min-w-0">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                                      <TypeIcon className="h-5 w-5" />
                                    </div>
                                    <div className="min-w-0">
                                      <h3 className="truncate font-display text-base font-bold text-[#F1F5F9]">
                                        {lab.name}
                                      </h3>
                                      <p className="mt-0.5 font-mono-tech text-xs text-[#22D3EE]">
                                        {lab.code}
                                      </p>
                                    </div>
                                  </div>

                                  <span className="shrink-0 rounded-full border border-slate-700 bg-[#111C2E] px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                                    {formatLabTypeLabel(lab.type)}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
                                  <div className="rounded-xl border border-slate-800 bg-[#111C2E]/70 p-2.5">
                                    <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                                      <Building2 className="h-3 w-3 text-[#22D3EE]" />
                                      Department
                                    </span>
                                    <p className="mt-0.5 truncate font-medium text-[#F1F5F9]">
                                      {lab.department || '—'}
                                    </p>
                                  </div>
                                  <div className="rounded-xl border border-slate-800 bg-[#111C2E]/70 p-2.5">
                                    <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                                      <MapPin className="h-3 w-3 text-[#8B5CF6]" />
                                      Location
                                    </span>
                                    <p className="mt-0.5 truncate font-medium text-[#F1F5F9]">
                                      {lab.location || '—'}
                                    </p>
                                  </div>
                                  <div className="rounded-xl border border-slate-800 bg-[#111C2E]/70 p-2.5">
                                    <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                                      <Users className="h-3 w-3 text-[#14B8A6]" />
                                      Total Capacity
                                    </span>
                                    <p className="mt-0.5 font-medium text-[#F1F5F9]">
                                      {lab.capacity ?? '—'} seats
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                                <span className="text-[11px] text-[#94A3B8]">
                                  Check interval availability to reserve 1 seat
                                </span>
                                <Motion.button
                                  type="button"
                                  disabled={!effectivePolicies.studentBookingEnabled}
                                  onClick={() => navigateToBookSeat(lab._id)}
                                  whileHover={
                                    !effectivePolicies.studentBookingEnabled ||
                                    prefersReducedMotion
                                      ? undefined
                                      : { scale: 1.02 }
                                  }
                                  whileTap={
                                    !effectivePolicies.studentBookingEnabled ||
                                    prefersReducedMotion
                                      ? undefined
                                      : { scale: 0.98 }
                                  }
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-[#94A3B8]"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" />
                                  Book a Seat
                                </Motion.button>
                              </div>
                            </Motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'book' ? (
              <Motion.div
                key="student-book-seat"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6 max-w-4xl"
              >
                {/* Header & College Timezone */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Submit an individual seat reservation (1 seat, not tied to a specific
                      computer).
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

                {createdBookingResult && (
                  <div className="rounded-2xl border border-[#14B8A6]/45 bg-[#14B8A6]/10 p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2DD4BF]" />
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            {createdBookingResult.booking?.status === 'approved'
                              ? 'Seat Reservation Confirmed'
                              : 'Booking Request Submitted'}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            {createdBookingResult.booking?.status === 'approved'
                              ? 'Your booking was automatically approved according to institutional policy. One seat has been reserved for your selected interval.'
                              : 'Your booking is pending Lab Assistant approval. Your seat is not reserved until the request is approved.'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCreatedBookingResult(null)}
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
                          navigateToMyBookingsTab(
                            createdBookingResult.booking?.status === 'approved'
                              ? 'upcoming'
                              : 'pending'
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                      >
                        <CalendarCheck className="h-3.5 w-3.5" />
                        View My Bookings
                      </button>
                    </div>
                  </div>
                )}

                {hasFetchedLabs && !effectivePolicies.studentBookingEnabled ? (
                  <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#111C2E]/95 p-6 space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FBBF24]" />
                      <div>
                        <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                          Student Booking Disabled by Institutional Policy
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                          Your college administrator has currently disabled student laboratory
                          bookings. You may still explore campus laboratories or review your
                          existing bookings.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => handleSelectSection('explore')}
                        className="rounded-xl border border-slate-700 bg-[#080F1C] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50"
                      >
                        Explore Laboratories
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToMyBookingsTab('all')}
                        className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                      >
                        My Bookings
                      </button>
                    </div>
                  </div>
                ) : isLoadingLabs && !hasFetchedLabs ? (
                  <LaboratoriesSkeleton />
                ) : labsError && bookableLabs.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Bookable Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">{labsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchBookableLaboratoriesList()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleOpenBookingConfirm}
                    noValidate
                    className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-6"
                  >
                    {bookingSubmitError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3.5 text-xs text-[#F87171]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{bookingSubmitError}</span>
                      </div>
                    )}

                    {/* Step 1: Laboratory Selection */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22D3EE]/15 font-mono-tech text-xs font-bold text-[#22D3EE]">
                          1
                        </span>
                        <h2 className="font-display text-sm sm:text-base font-bold text-[#F1F5F9]">
                          Select Laboratory
                        </h2>
                      </div>

                      <div>
                        <label
                          htmlFor="student-book-lab"
                          className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                        >
                          Active Laboratory <span className="text-[#F87171]">*</span>
                        </label>
                        <select
                          id="student-book-lab"
                          value={bookingLabId}
                          onChange={(e) =>
                            handleBookingFieldChange('laboratoryId', e.target.value)
                          }
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="">Choose an active laboratory...</option>
                          {bookableLabs.map((lab) => (
                            <option key={lab._id} value={lab._id}>
                              {lab.name} ({lab.code}) — {lab.department} • Capacity: {lab.capacity}{' '}
                              seats
                            </option>
                          ))}
                        </select>
                        {bookingFormErrors.laboratoryId && (
                          <p className="mt-1 text-[11px] text-[#F87171]">
                            {bookingFormErrors.laboratoryId}
                          </p>
                        )}
                      </div>

                      {selectedBookingLab && (
                        <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-[#080F1C]/70 p-3.5 text-xs sm:grid-cols-3">
                          <div>
                            <span className="text-[#94A3B8]">Department</span>
                            <p className="mt-0.5 font-medium text-[#F1F5F9]">
                              {selectedBookingLab.department}
                            </p>
                          </div>
                          <div>
                            <span className="text-[#94A3B8]">Location</span>
                            <p className="mt-0.5 font-medium text-[#F1F5F9]">
                              {selectedBookingLab.location}
                            </p>
                          </div>
                          <div>
                            <span className="text-[#94A3B8]">Seating Capacity</span>
                            <p className="mt-0.5 font-medium text-[#22D3EE]">
                              {selectedBookingLab.capacity} seats (Individual booking = 1 seat)
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step 2: Date & Time in College Timezone */}
                    <div className="space-y-3 border-t border-slate-800 pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22D3EE]/15 font-mono-tech text-xs font-bold text-[#22D3EE]">
                            2
                          </span>
                          <h2 className="font-display text-sm sm:text-base font-bold text-[#F1F5F9]">
                            Choose Date & Time Interval
                          </h2>
                        </div>
                        <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                          Entered in {collegeTimezone || 'college timezone'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <label
                            htmlFor="student-book-date"
                            className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                          >
                            Date <span className="text-[#F87171]">*</span>
                          </label>
                          <input
                            id="student-book-date"
                            type="date"
                            value={bookingDateYmd}
                            onChange={(e) => handleBookingFieldChange('date', e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="student-book-start"
                            className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                          >
                            Start Time ({collegeTimezone || 'Local'}){' '}
                            <span className="text-[#F87171]">*</span>
                          </label>
                          <input
                            id="student-book-start"
                            type="time"
                            value={bookingStartTime}
                            onChange={(e) =>
                              handleBookingFieldChange('startTime', e.target.value)
                            }
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          />
                          {bookingFormErrors.startTime && (
                            <p className="mt-1 text-[11px] text-[#F87171]">
                              {bookingFormErrors.startTime}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="student-book-end"
                            className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                          >
                            End Time ({collegeTimezone || 'Local'}){' '}
                            <span className="text-[#F87171]">*</span>
                          </label>
                          <input
                            id="student-book-end"
                            type="time"
                            value={bookingEndTime}
                            onChange={(e) => handleBookingFieldChange('endTime', e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          />
                          {bookingFormErrors.endTime && (
                            <p className="mt-1 text-[11px] text-[#F87171]">
                              {bookingFormErrors.endTime}
                            </p>
                          )}
                        </div>
                      </div>

                      {bookingPreviewSummary && (
                        <p className="text-xs text-[#94A3B8]">
                          Selected interval:{' '}
                          <strong className="text-[#F1F5F9]">
                            {bookingPreviewSummary.windowLabel}
                          </strong>{' '}
                          ({bookingPreviewSummary.durationLabel})
                        </p>
                      )}
                    </div>

                    {/* Step 3: Advisory Availability Check */}
                    <div className="space-y-3 border-t border-slate-800 pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22D3EE]/15 font-mono-tech text-xs font-bold text-[#22D3EE]">
                            3
                          </span>
                          <h2 className="font-display text-sm sm:text-base font-bold text-[#F1F5F9]">
                            Check Interval Availability
                          </h2>
                        </div>

                        <Motion.button
                          type="button"
                          onClick={handleCheckAvailability}
                          disabled={isCheckingAvailability}
                          whileHover={
                            prefersReducedMotion || isCheckingAvailability
                              ? undefined
                              : { scale: 1.02 }
                          }
                          whileTap={
                            prefersReducedMotion || isCheckingAvailability
                              ? undefined
                              : { scale: 0.98 }
                          }
                          className="inline-flex items-center gap-2 rounded-xl border border-[#22D3EE]/45 bg-[#22D3EE]/12 px-4 py-2 text-xs font-semibold text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/20 disabled:opacity-60"
                        >
                          {isCheckingAvailability ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Search className="h-3.5 w-3.5" />
                          )}
                          {isCheckingAvailability
                            ? 'Checking Availability...'
                            : 'Check Availability'}
                        </Motion.button>
                      </div>

                      <p className="text-xs text-[#94A3B8]">
                        Availability checks are advisory and do not reserve capacity. Modifying the
                        laboratory or interval invalidates the previous check.
                      </p>

                      {availabilityError && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{availabilityError}</span>
                        </div>
                      )}

                      {availabilityState && (
                        <div
                          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                            availabilityState.isAvailable
                              ? 'border-[#14B8A6]/45 bg-[#14B8A6]/12 text-[#2DD4BF]'
                              : 'border-[#EF4444]/45 bg-[#EF4444]/12 text-[#F87171]'
                          }`}
                        >
                          {availabilityState.isAvailable ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                          ) : (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          )}
                          <div className="space-y-0.5">
                            <p className="font-semibold text-[#F1F5F9]">
                              {availabilityState.isAvailable
                                ? 'Capacity Available for Requested Interval'
                                : 'No Capacity Available for Requested Interval'}
                            </p>
                            <p className="text-[#94A3B8]">
                              {availabilityState.isAvailable
                                ? 'Individual seat capacity is currently available for this time window. Capacity will be re-verified when you submit your booking.'
                                : 'This time interval is currently full or reserved exclusively. Please choose another time interval or laboratory.'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Step 4: Booking Purpose */}
                    <div className="space-y-3 border-t border-slate-800 pt-5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22D3EE]/15 font-mono-tech text-xs font-bold text-[#22D3EE]">
                          4
                        </span>
                        <h2 className="font-display text-sm sm:text-base font-bold text-[#F1F5F9]">
                          Booking Purpose
                        </h2>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between">
                          <label
                            htmlFor="student-book-purpose"
                            className="text-xs font-medium text-[#F1F5F9]"
                          >
                            Purpose of Visit <span className="text-[#F87171]">*</span>
                          </label>
                          <span className="text-[11px] text-[#94A3B8]">
                            {bookingPurpose.trim().length}/500
                          </span>
                        </div>
                        <textarea
                          id="student-book-purpose"
                          rows={3}
                          value={bookingPurpose}
                          onChange={(e) => handleBookingFieldChange('purpose', e.target.value)}
                          placeholder="Describe your coursework, lab practice, or project need (5–500 characters)..."
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                        />
                        {bookingFormErrors.purpose && (
                          <p className="mt-1 text-[11px] text-[#F87171]">
                            {bookingFormErrors.purpose}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Step 5: Submit */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                      <span className="text-xs text-[#94A3B8]">
                        Policy:{' '}
                        <strong className="text-[#F1F5F9]">
                          {effectivePolicies.bookingApprovalRequired
                            ? 'Requires Lab Assistant approval'
                            : 'Auto-approved if capacity remains available'}
                        </strong>
                      </span>

                      <Motion.button
                        type="submit"
                        disabled={isCreatingBooking || availabilityState?.isAvailable === false}
                        whileHover={
                          prefersReducedMotion || isCreatingBooking
                            ? undefined
                            : { scale: 1.02 }
                        }
                        whileTap={
                          prefersReducedMotion || isCreatingBooking
                            ? undefined
                            : { scale: 0.98 }
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" />
                        Review & Submit Booking
                      </Motion.button>
                    </div>
                  </form>
                )}
              </Motion.div>
            ) : activeSection === 'bookings' ? (
              <Motion.div
                key="student-my-bookings"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Track your laboratory seat reservations, review notes, and cancel upcoming
                      bookings
                      {collegeTimezone ? ` (${collegeTimezone})` : ''}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Motion.button
                      type="button"
                      onClick={() => {
                        const effectiveStatus =
                          myBookingsTab === 'upcoming'
                            ? 'approved'
                            : myBookingsTab === 'pending'
                            ? 'pending'
                            : myBookingsTab === 'all'
                            ? myBookingStatusFilter
                            : 'all';
                        const { from, to } = buildTimezoneDateBounds(
                          myBookingFromDate,
                          myBookingToDate,
                          collegeTimezone
                        );
                        fetchMyBookingsList(
                          {
                            status: effectiveStatus,
                            bookingType: myBookingTypeFilter,
                            from,
                            to,
                          },
                          { isRefresh: true }
                        );
                      }}
                      disabled={isLoadingMyBookings || isRefreshingMyBookings}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isRefreshingMyBookings ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </Motion.button>

                    <Motion.button
                      type="button"
                      onClick={() => navigateToBookSeat()}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02, y: -1 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 hover:bg-[#38BDF8]"
                    >
                      <CalendarPlus className="h-4 w-4" />
                      Book a Seat
                    </Motion.button>
                  </div>
                </div>

                {/* My Bookings Internal Tabs */}
                <div
                  role="tablist"
                  aria-label="Personal booking tabs"
                  className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-[#111C2E]/90 p-1"
                >
                  {[
                    { id: 'all', label: 'All Bookings' },
                    { id: 'upcoming', label: 'Upcoming' },
                    { id: 'pending', label: 'Pending' },
                    { id: 'history', label: 'History' },
                  ].map((tab) => {
                    const active = myBookingsTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMyBookingsTab(tab.id)}
                        className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#22D3EE] text-[#080F1C] font-semibold'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                  {/* Search & Filters */}
                  <div className="space-y-3">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                        <input
                          type="text"
                          value={myBookingSearch}
                          onChange={(e) => setMyBookingSearch(e.target.value)}
                          placeholder="Search by laboratory name, code, or booking purpose..."
                          aria-label="Search my bookings"
                          className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                        />
                      </div>

                      {hasMyBookingFilters && (
                        <button
                          type="button"
                          onClick={clearMyBookingFilters}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                        >
                          <X className="h-3.5 w-3.5" />
                          Clear Filters
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                      {myBookingsTab === 'all' && (
                        <select
                          value={myBookingStatusFilter}
                          onChange={(e) => setMyBookingStatusFilter(e.target.value)}
                          aria-label="Filter my bookings by status"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Statuses</option>
                          {BOOKING_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      )}

                      <select
                        value={myBookingTypeFilter}
                        onChange={(e) => setMyBookingTypeFilter(e.target.value)}
                        aria-label="Filter my bookings by type"
                        className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Booking Types</option>
                        {BOOKING_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#94A3B8] shrink-0">From</span>
                        <input
                          type="date"
                          value={myBookingFromDate}
                          onChange={(e) => setMyBookingFromDate(e.target.value)}
                          aria-label="Booking filter from date"
                          className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#94A3B8] shrink-0">To</span>
                        <input
                          type="date"
                          value={myBookingToDate}
                          onChange={(e) => setMyBookingToDate(e.target.value)}
                          aria-label="Booking filter to date"
                          className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {isLoadingMyBookings && !hasFetchedMyBookings ? (
                    <BookingsSkeleton />
                  ) : myBookingsError ? (
                    <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                      <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                      <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                        Unable to Load Your Bookings
                      </h3>
                      <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                        {myBookingsError}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const effectiveStatus =
                            myBookingsTab === 'upcoming'
                              ? 'approved'
                              : myBookingsTab === 'pending'
                              ? 'pending'
                              : myBookingsTab === 'all'
                              ? myBookingStatusFilter
                              : 'all';
                          const { from, to } = buildTimezoneDateBounds(
                            myBookingFromDate,
                            myBookingToDate,
                            collegeTimezone
                          );
                          fetchMyBookingsList({
                            status: effectiveStatus,
                            bookingType: myBookingTypeFilter,
                            from,
                            to,
                          });
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Retry
                      </button>
                    </div>
                  ) : displayedMyBookings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                      <Calendar className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                      <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                        {hasMyBookingFilters
                          ? 'No Matching Bookings'
                          : myBookingsTab === 'upcoming'
                          ? 'No Upcoming Approved Bookings'
                          : myBookingsTab === 'pending'
                          ? 'No Pending Requests'
                          : myBookingsTab === 'history'
                          ? 'No Historical Bookings'
                          : 'No Bookings Found'}
                      </h3>
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        {hasMyBookingFilters
                          ? 'No bookings match your current filter or search criteria.'
                          : 'Your laboratory seat reservations will appear here once submitted.'}
                      </p>
                      {hasMyBookingFilters && (
                        <button
                          type="button"
                          onClick={clearMyBookingFilters}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                        >
                          Clear Filters
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                        <span>
                          Showing{' '}
                          <strong className="text-[#F1F5F9]">
                            {displayedMyBookings.length}
                          </strong>{' '}
                          booking{displayedMyBookings.length === 1 ? '' : 's'}
                        </span>
                        {isLoadingMyBookings && (
                          <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Updating...
                          </span>
                        )}
                      </div>

                      {displayedMyBookings.map((booking) => {
                        const lab = getBookingLabInfo(booking);
                        const statusBadge = BOOKING_STATUS_BADGE_MAP[booking.status] || {
                          label: booking.status || 'Unknown',
                          className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                          dotClass: 'bg-[#94A3B8]',
                        };
                        const startMs = new Date(booking.startTime).getTime();
                        const endMs = new Date(booking.endTime).getTime();
                        const isFutureStart =
                          Number.isFinite(startMs) && startMs > bookingClockMs;
                        const isOngoingApproved =
                          booking.status === 'approved' &&
                          Number.isFinite(startMs) &&
                          Number.isFinite(endMs) &&
                          startMs <= bookingClockMs &&
                          endMs > bookingClockMs;
                        const isPastApprovedOrPending =
                          (booking.status === 'approved' &&
                            Number.isFinite(endMs) &&
                            endMs <= bookingClockMs) ||
                          (booking.status === 'pending' &&
                            Number.isFinite(startMs) &&
                            startMs <= bookingClockMs);
                        const canCancel =
                          (booking.status === 'pending' || booking.status === 'approved') &&
                          isFutureStart;

                        return (
                          <div
                            key={booking._id}
                            className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 transition-colors hover:border-slate-700 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                    {lab.name}
                                  </h3>
                                  {lab.code && (
                                    <span className="rounded-md border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#22D3EE]">
                                      {lab.code}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-[#F1F5F9]">{booking.purpose || '—'}</p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {isOngoingApproved && (
                                  <span className="rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#22D3EE]">
                                    Ongoing Session
                                  </span>
                                )}
                                {isPastApprovedOrPending && (
                                  <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-medium text-[#94A3B8]">
                                    Past Window
                                  </span>
                                )}
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                  />
                                  {statusBadge.label}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#94A3B8]">
                              <span className="font-mono-tech text-[#22D3EE]">
                                {formatBookingWindowInTimezone(
                                  booking.startTime,
                                  booking.endTime,
                                  collegeTimezone
                                )}
                              </span>
                              <span>
                                {formatBookingTypeLabel(booking.bookingType)} •{' '}
                                {booking.seatsRequired ?? 1} seat
                                {(booking.seatsRequired ?? 1) === 1 ? '' : 's'}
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
                                onClick={() => setDetailBooking(booking)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Details
                              </button>

                              {canCancel && (
                                <button
                                  type="button"
                                  onClick={() => openCancelBookingModal(booking)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1.5 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Cancel Booking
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
                      Assistant review.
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
                  {/* Left Instructions Card */}
                  <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-5 shadow-xl">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]">
                        <Smartphone className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                          Phone Camera QR Scan
                        </h2>
                        <p className="text-xs text-[#94A3B8]">
                          Recommended on campus
                        </p>
                      </div>
                    </div>

                    <ol className="space-y-3 text-xs text-[#94A3B8]">
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 font-mono-tech text-[11px] font-bold text-[#22D3EE]">
                          1
                        </span>
                        <span className="leading-relaxed">
                          Point your phone camera or QR reader app at the LabOps AI asset sticker on
                          the faulty equipment.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 font-mono-tech text-[11px] font-bold text-[#22D3EE]">
                          2
                        </span>
                        <span className="leading-relaxed">
                          Open the scanned link directly on your phone, or paste the equipment link
                          or 32-character QR token here on your computer.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/12 font-mono-tech text-[11px] font-bold text-[#22D3EE]">
                          3
                        </span>
                        <span className="leading-relaxed">
                          Review the asset details and click{' '}
                          <strong className="text-[#F1F5F9]">Report a Fault</strong> to notify your
                          Lab Assistant.
                        </span>
                      </li>
                    </ol>

                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1.5">
                      <p className="flex items-center gap-1.5 font-semibold text-[#F1F5F9]">
                        <Info className="h-3.5 w-3.5 text-[#14B8A6]" />
                        Fault Reporting Policy
                      </p>
                      <p className="leading-relaxed text-[#94A3B8]">
                        No active laboratory booking is required to report a fault on active
                        allocated equipment. Live browser camera scanning is not used; please scan
                        using your phone camera or enter the link/token on the right.
                      </p>
                    </div>
                  </div>

                  {/* Right QR Link / Token Opener */}
                  <div className="lg:col-span-3 rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 shadow-xl">
                    <form onSubmit={handleOpenEquipmentByQr} className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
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
                      </div>

                      {/* Mode Toggle */}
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
                          htmlFor="student-qr-input"
                          className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                        >
                          {qrInputMode === 'link'
                            ? 'Equipment QR Link or Scan Path'
                            : 'Equipment QR Token (32 lowercase hex characters)'}
                        </label>
                        <div className="relative">
                          <input
                            id="student-qr-input"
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
                            ? 'Accepts trusted LabOps AI scan URLs or /equipment/scan/:token paths only. External URLs are rejected.'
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
                          Token verification is enforced by the backend on load.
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
                      Track the review and resolution progress of equipment faults you submitted.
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
                        fetchStudentDashboard({ isRefresh: true });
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
                    {/* Personal Fault Summary Totals (Complete Totals, Distinct from Filtered Results) */}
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

                    {/* Status Tabs + Filters + Results */}
                    <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4">
                      {/* Status Tabs */}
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

                      {/* Search & Backend Filters */}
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
                            title="Filters by student-reported severity"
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
                              title="Clear all filters"
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Filtered vs Total Count Summary */}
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
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50"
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
      {/* Booking Submission Confirmation Modal                                */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {confirmBookingModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isCreatingBooking && setConfirmBookingModalOpen(false)}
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
              aria-labelledby="confirm-student-booking-title"
              className="w-full max-w-md rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]">
                    <CalendarPlus className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="confirm-student-booking-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Confirm Seat Booking
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Individual Seat Reservation (1 Seat)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isCreatingBooking && setConfirmBookingModalOpen(false)}
                  aria-label="Close booking confirmation"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2">
                <p>
                  <span className="text-[#94A3B8]">Laboratory: </span>
                  <strong className="text-[#F1F5F9]">
                    {selectedBookingLab
                      ? `${selectedBookingLab.name} (${selectedBookingLab.code})`
                      : '—'}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Date & Time: </span>
                  <strong className="text-[#22D3EE]">
                    {bookingPreviewSummary?.windowLabel || '—'}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Duration: </span>
                  <strong className="text-[#F1F5F9]">
                    {bookingPreviewSummary?.durationLabel || '—'}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Purpose: </span>
                  <strong className="text-[#F1F5F9]">{bookingPurpose.trim()}</strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Approval Policy: </span>
                  <strong className="text-[#F1F5F9]">
                    {effectivePolicies.bookingApprovalRequired
                      ? 'Pending Lab Assistant approval'
                      : 'Auto-approved if capacity is available'}
                  </strong>
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/75 p-3 text-xs text-[#94A3B8]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <span>
                  The backend rechecks laboratory capacity and institutional booking policies during
                  submission.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => !isCreatingBooking && setConfirmBookingModalOpen(false)}
                  disabled={isCreatingBooking}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                >
                  Edit Details
                </button>
                <Motion.button
                  type="button"
                  onClick={handleConfirmCreateBooking}
                  disabled={isCreatingBooking}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                >
                  {isCreatingBooking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isCreatingBooking ? 'Submitting...' : 'Confirm Booking'}
                </Motion.button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Booking Details Modal                                                */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailBooking && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailBooking(null)}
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
              aria-labelledby="student-booking-detail-title"
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const lab = getBookingLabInfo(detailBooking);
                const statusBadge = BOOKING_STATUS_BADGE_MAP[detailBooking.status] || {
                  label: detailBooking.status || 'Unknown',
                  className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                  dotClass: 'bg-[#94A3B8]',
                };
                const reviewerName = getActorName(detailBooking.reviewedBy);
                const startMs = new Date(detailBooking.startTime).getTime();
                const canCancel =
                  (detailBooking.status === 'pending' || detailBooking.status === 'approved') &&
                  Number.isFinite(startMs) &&
                  startMs > bookingClockMs;

                return (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                          />
                          {statusBadge.label}
                        </span>
                        <h2
                          id="student-booking-detail-title"
                          className="mt-2 font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          {lab.name}
                          {lab.code ? ` (${lab.code})` : ''}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailBooking(null)}
                        aria-label="Close booking details"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-5 space-y-4 text-xs">
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                        <span className="text-[#94A3B8]">Purpose</span>
                        <p className="mt-1 leading-relaxed text-[#F1F5F9]">
                          {detailBooking.purpose || '—'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Booking Type</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatBookingTypeLabel(detailBooking.bookingType)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Reserved Seats</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {detailBooking.seatsRequired ?? 1} seat
                            {(detailBooking.seatsRequired ?? 1) === 1 ? '' : 's'}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Start Time</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatTimestampInTimezone(detailBooking.startTime, collegeTimezone)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">End Time</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatTimestampInTimezone(detailBooking.endTime, collegeTimezone)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 sm:col-span-2">
                          <span className="text-[#94A3B8]">Submitted On</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatTimestampInTimezone(detailBooking.createdAt, collegeTimezone)}
                          </p>
                        </div>
                      </div>

                      {(detailBooking.reviewedAt ||
                        reviewerName ||
                        detailBooking.reviewNotes) && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-1.5">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Review Details
                          </span>
                          {reviewerName && (
                            <p className="text-[#F1F5F9]">
                              <span className="text-[#94A3B8]">Reviewed By: </span>
                              {reviewerName}
                            </p>
                          )}
                          {detailBooking.reviewedAt && (
                            <p className="text-[#F1F5F9]">
                              <span className="text-[#94A3B8]">Reviewed At: </span>
                              {formatTimestampInTimezone(
                                detailBooking.reviewedAt,
                                collegeTimezone
                              )}
                            </p>
                          )}
                          {detailBooking.reviewNotes && (
                            <p className="text-[#F1F5F9]">
                              <span className="text-[#94A3B8]">Review Notes: </span>
                              {detailBooking.reviewNotes}
                            </p>
                          )}
                        </div>
                      )}

                      {(detailBooking.status === 'cancelled' ||
                        detailBooking.cancelledAt ||
                        detailBooking.cancellationReason) && (
                        <div className="rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3.5 space-y-1.5">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Cancellation Information
                          </span>
                          {detailBooking.cancelledAt && (
                            <p className="text-[#F1F5F9]">
                              <span className="text-[#94A3B8]">Cancelled At: </span>
                              {formatTimestampInTimezone(
                                detailBooking.cancelledAt,
                                collegeTimezone
                              )}
                            </p>
                          )}
                          {detailBooking.cancellationReason && (
                            <p className="text-[#F1F5F9]">
                              <span className="text-[#94A3B8]">Cancellation Reason: </span>
                              {detailBooking.cancellationReason}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                        {canCancel ? (
                          <button
                            type="button"
                            onClick={() => {
                              const target = detailBooking;
                              setDetailBooking(null);
                              openCancelBookingModal(target);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-4 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel Booking
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailBooking(null)}
                          className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Cancel Booking Confirmation Modal                                    */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {cancelModalBooking && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isCancellingBooking && setCancelModalBooking(null)}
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
              aria-labelledby="cancel-student-booking-title"
              className="w-full max-w-md rounded-2xl border border-[#EF4444]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmCancelBooking} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]">
                      <XCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="cancel-student-booking-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Cancel Booking
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {getBookingLabInfo(cancelModalBooking).name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isCancellingBooking && setCancelModalBooking(null)}
                    aria-label="Close cancel booking dialog"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs text-[#94A3B8] space-y-1">
                  <p className="font-medium text-[#F1F5F9]">
                    {formatBookingWindowInTimezone(
                      cancelModalBooking.startTime,
                      cancelModalBooking.endTime,
                      collegeTimezone
                    )}
                  </p>
                  <p>
                    {cancelModalBooking.status === 'approved'
                      ? 'Cancelling an approved booking permanently cancels your reservation and releases its reserved capacity back to the laboratory.'
                      : 'Cancelling this pending booking withdraws your request before review.'}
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
                      htmlFor="cancel-booking-reason"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Cancellation Reason (Optional)
                    </label>
                    <span className="text-[11px] text-[#94A3B8]">
                      {cancellationReason.trim().length}/500
                    </span>
                  </div>
                  <textarea
                    id="cancel-booking-reason"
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
                    onClick={() => !isCancellingBooking && setCancelModalBooking(null)}
                    disabled={isCancellingBooking}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                  >
                    Keep Booking
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isCancellingBooking}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#F87171] disabled:opacity-60"
                  >
                    {isCancellingBooking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isCancellingBooking ? 'Cancelling...' : 'Confirm Cancellation'}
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
              aria-labelledby="student-fault-details-title"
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
                const reviewerName = getFaultActorName(detailFaultReport.reviewedBy);
                const resolverName = getFaultActorName(detailFaultReport.resolvedBy);
                const timeline = buildStudentFaultTimeline(detailFaultReport);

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
                          id="student-fault-details-title"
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

                    {/* Equipment & Laboratory Info */}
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

                    {/* Severities */}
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

                    {/* Description */}
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1">
                      <span className="text-[#94A3B8]">Issue Description</span>
                      <p className="leading-relaxed text-[#F1F5F9] whitespace-pre-wrap">
                        {detailFaultReport.description ||
                          'No additional description included in this summary view.'}
                      </p>
                    </div>

                    {/* Review & Resolution Notes */}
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

                    {/* Status Timeline */}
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  Boxes,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Eye,
  FileText,
  FlaskConical,
  History,
  Info,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  PackagePlus,
  PauseCircle,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getTechnicianDashboard } from '../services/dashboard.service';
import {
  blockMaintenanceTask,
  getMyMaintenanceTaskDetails,
  getMyMaintenanceTasks,
  resumeMaintenanceTask,
  startMaintenanceTask,
  submitMaintenanceTask,
} from '../services/maintenance.service';
import { getInventoryItems } from '../services/inventory.service';
import {
  createSparePartRequest,
  getSparePartRequests,
} from '../services/sparePartRequest.service';
import { formatRoleLabel } from '../utils/rolePaths';
import { formatTimestampInTimezone } from '../utils/timezone';

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const SIDEBAR_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'My Maintenance Tasks', icon: ListChecks },
  { id: 'active', label: 'Active Work', icon: Wrench },
  { id: 'review', label: 'Awaiting Review', icon: Clock },
  { id: 'history', label: 'Maintenance History', icon: History },
  { id: 'spareParts', label: 'Spare-Part Requests', icon: Boxes },
];

const SPARE_PART_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'partially_issued', label: 'Partially Issued' },
  { value: 'issued', label: 'Issued' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SPARE_PART_STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  },
  approved: {
    label: 'Approved',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
  },
  partially_issued: {
    label: 'Partially Issued',
    className: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/40',
  },
  issued: {
    label: 'Issued',
    className: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/40',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
  },
};

const MAINTENANCE_STATUS_BADGE_MAP = {
  pending_assignment: {
    label: 'Pending Assignment',
    className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
    color: '#94A3B8',
  },
  assigned: {
    label: 'Assigned',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
    color: '#22D3EE',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
    color: '#14B8A6',
  },
  blocked: {
    label: 'Blocked',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
    color: '#F59E0B',
  },
  awaiting_review: {
    label: 'Awaiting Review',
    className: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/40',
    color: '#8B5CF6',
  },
  completed: {
    label: 'Completed',
    className: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/40',
    color: '#22C55E',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
    color: '#EF4444',
  },
};

const PRIORITY_BADGE_MAP = {
  low: {
    label: 'Low',
    className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
    color: '#94A3B8',
  },
  medium: {
    label: 'Medium',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
    color: '#22D3EE',
  },
  high: {
    label: 'High',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
    color: '#F59E0B',
  },
  critical: {
    label: 'Critical',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
    color: '#EF4444',
  },
};

const EQUIPMENT_STATUS_BADGE_MAP = {
  operational: {
    label: 'Operational',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
  },
  faulty: {
    label: 'Faulty',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
  under_maintenance: {
    label: 'Under Maintenance',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  },
  retired: {
    label: 'Retired',
    className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
  },
};

const FAULT_STATUS_BADGE_MAP = {
  pending: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  verified: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
  in_progress: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/40',
  resolved: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
  rejected: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
};

const MAINTENANCE_OUTCOMES = [
  {
    value: 'repaired',
    label: 'Repaired',
    description: 'Fault resolved; asset can be evaluated for restoration upon admin approval.',
  },
  {
    value: 'partially_repaired',
    label: 'Partially Repaired',
    description: 'Partial fix applied; further maintenance or verification still required.',
  },
  {
    value: 'unrepairable',
    label: 'Unrepairable',
    description: 'Equipment cannot be restored; remains faulty after completion.',
  },
  {
    value: 'no_fault_found',
    label: 'No Fault Found',
    description: 'Inspection did not reproduce or confirm an active hardware/software fault.',
  },
];

const OUTCOME_LABELS = {
  repaired: 'Repaired',
  partially_repaired: 'Partially Repaired',
  unrepairable: 'Unrepairable',
  no_fault_found: 'No Fault Found',
};

const MAINTENANCE_TYPES = [
  { value: 'corrective', label: 'Corrective' },
  { value: 'preventive', label: 'Preventive' },
];

const MAINTENANCE_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const ALL_STATUS_OPTIONS = [
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'awaiting_review', label: 'Awaiting Review' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function extractErrorMessage(err, fallback) {
  if (!err?.response) {
    return 'Unable to connect to the server. Please check your network and try again.';
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function getTaskEquipmentInfo(task) {
  const eq = task?.equipmentId;
  if (!eq || typeof eq !== 'object') {
    return {
      id: typeof eq === 'string' ? eq : null,
      name: 'Equipment Unavailable',
      assetCode: '',
      category: '',
      status: '',
      condition: '',
      manufacturer: '',
      modelNumber: '',
      specifications: null,
    };
  }
  return {
    id: eq._id || null,
    name: eq.name || 'Equipment',
    assetCode: eq.assetCode || '',
    category: eq.category || '',
    status: eq.status || '',
    condition: eq.condition || '',
    manufacturer: eq.manufacturer || '',
    modelNumber: eq.modelNumber || '',
    specifications: eq.specifications || null,
  };
}

function getTaskLabInfo(task) {
  const lab = task?.laboratoryId;
  if (!lab || typeof lab !== 'object') {
    return {
      id: typeof lab === 'string' ? lab : null,
      name: 'Laboratory Unavailable',
      code: '',
      department: '',
      location: '',
    };
  }
  return {
    id: lab._id || null,
    name: lab.name || 'Laboratory',
    code: lab.code || '',
    department: lab.department || '',
    location: lab.location || '',
  };
}

function getActorDisplayName(actor) {
  if (!actor || typeof actor !== 'object') return null;
  if (actor.fullName && typeof actor.fullName === 'string') return actor.fullName;
  if (actor.userId && typeof actor.userId === 'object' && actor.userId.fullName) {
    return actor.userId.fullName;
  }
  return null;
}

function isTaskOverdue(task, clockMs) {
  if (!task?.dueDate) return false;
  if (task.status === 'completed' || task.status === 'cancelled') return false;
  const dueMs = new Date(task.dueDate).getTime();
  return Number.isFinite(dueMs) && dueMs < clockMs;
}

function extractSpecificationEntries(specifications) {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) {
    return [];
  }
  return Object.entries(specifications)
    .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
    .map(([key, value], idx) => ({
      id: `spec-${idx}-${key}`,
      key: String(key),
      value: String(value),
    }));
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
        stroke="url(#labops-tech-logo-grad)"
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
          id="labops-tech-logo-grad"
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
    <div className="space-y-6" aria-busy="true" aria-label="Loading technician dashboard">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6">
        <div className="h-5 w-52 rounded bg-slate-800" />
        <div className="mt-2 h-3.5 w-80 rounded bg-slate-800/80" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
      </div>
    </div>
  );
}

function TasksSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading maintenance tasks">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5"
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main TechnicianDashboard Component                                         */
/* -------------------------------------------------------------------------- */

export default function TechnicianDashboard() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, membership, college, logout } = useAuth();

  // Layout & navigation
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState([]);
  const toastCounterRef = useRef(0);

  // Overview state
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [hasFetchedDashboard, setHasFetchedDashboard] = useState(false);
  const [dashboardStale, setDashboardStale] = useState(false);

  // Tasks list & filters
  const [tasks, setTasks] = useState([]);
  const [filterCatalogTasks, setFilterCatalogTasks] = useState([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [isRefreshingTasks, setIsRefreshingTasks] = useState(false);
  const [tasksError, setTasksError] = useState('');
  const [hasFetchedTasks, setHasFetchedTasks] = useState(false);
  const tasksReqRef = useRef(0);
  const [clockMs, setClockMs] = useState(() => Date.now());

  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [labFilter, setLabFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all'); // 'all' | 'completed' | 'cancelled'
  const [searchQuery, setSearchQuery] = useState('');

  // Task Details Modal
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [detailTaskData, setDetailTaskData] = useState(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');
  const detailReqRef = useRef(0);

  // Lifecycle Action Modals
  const [startConfirmTask, setStartConfirmTask] = useState(null);
  const [isStartingTask, setIsStartingTask] = useState(false);
  const [startError, setStartError] = useState('');

  const [resumeConfirmTask, setResumeConfirmTask] = useState(null);
  const [isResumingTask, setIsResumingTask] = useState(false);
  const [resumeError, setResumeError] = useState('');

  const [blockModalTask, setBlockModalTask] = useState(null);
  const [blockedReason, setBlockedReason] = useState('');
  const [blockError, setBlockError] = useState('');
  const [isBlockingTask, setIsBlockingTask] = useState(false);

  const [submitModalTask, setSubmitModalTask] = useState(null);
  const [submitForm, setSubmitForm] = useState({
    diagnosis: '',
    workPerformed: '',
    resolutionNotes: '',
    outcome: '',
  });
  const [submitFormErrors, setSubmitFormErrors] = useState({});
  const [submitApiError, setSubmitApiError] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Spare-Part Requests state
  const [sparePartRequests, setSparePartRequests] = useState([]);
  const [unfilteredSpareCounts, setUnfilteredSpareCounts] = useState(null);
  const [isLoadingSpareParts, setIsLoadingSpareParts] = useState(false);
  const [isRefreshingSpareParts, setIsRefreshingSpareParts] = useState(false);
  const [sparePartsError, setSparePartsError] = useState('');
  const [hasFetchedSpareParts, setHasFetchedSpareParts] = useState(false);
  const sparePartsReqRef = useRef(0);
  const [sparePartStatusFilter, setSparePartStatusFilter] = useState('all');
  const [sparePartTaskFilter, setSparePartTaskFilter] = useState('all');
  const [sparePartSearch, setSparePartSearch] = useState('');

  // Task Detail modal spare-part requests
  const [taskDetailSpareParts, setTaskDetailSpareParts] = useState([]);
  const [isLoadingTaskDetailSpareParts, setIsLoadingTaskDetailSpareParts] = useState(false);
  const [taskDetailSparePartsError, setTaskDetailSparePartsError] = useState('');
  const taskDetailSpareReqRef = useRef(0);

  // Inventory items for Request Spare Part modal
  const [inventoryItems, setInventoryItems] = useState([]);
  const [isLoadingInventoryItems, setIsLoadingInventoryItems] = useState(false);
  const [inventoryItemsError, setInventoryItemsError] = useState('');

  // Request Spare Part Modal
  const [sparePartModalOpen, setSparePartModalOpen] = useState(false);
  const [sparePartPreselectedTask, setSparePartPreselectedTask] = useState(null);
  const [sparePartForm, setSparePartForm] = useState({
    maintenanceTaskId: '',
    inventoryItemId: '',
    quantityRequested: '1',
    reason: '',
  });
  const [sparePartFormErrors, setSparePartFormErrors] = useState({});
  const [sparePartSubmitError, setSparePartSubmitError] = useState('');
  const [isSubmittingSparePart, setIsSubmittingSparePart] = useState(false);

  const collegeTimezone = dashboardData?.timezone || '';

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
    setClockMs(Date.now());
  }, []);

  const applyDashboardError = useCallback((err, hadExisting) => {
    const msg = extractErrorMessage(err, 'Failed to load technician dashboard statistics.');
    setDashboardError(msg);
    if (hadExisting) {
      setDashboardStale(true);
    }
    return msg;
  }, []);

  const fetchTechnicianDashboard = useCallback(
    async ({ isRefresh = false, showErrorToast = false } = {}) => {
      const hadExisting = Boolean(dashboardData);
      if (isRefresh || hadExisting) {
        setIsRefreshingDashboard(true);
      } else {
        setIsLoadingDashboard(true);
      }
      setDashboardError('');

      try {
        const responseBody = await getTechnicianDashboard();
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

  useEffect(() => {
    let active = true;
    getTechnicianDashboard()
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

  const buildActiveBackendFilters = useCallback(() => {
    if (activeSection === 'tasks') {
      return {
        status: statusFilter,
        priority: priorityFilter,
        maintenanceType: typeFilter,
        laboratoryId: labFilter,
        equipmentId: equipmentFilter,
      };
    }
    if (activeSection === 'review') {
      return {
        status: 'awaiting_review',
        priority: priorityFilter,
        maintenanceType: typeFilter,
        laboratoryId: labFilter,
        equipmentId: equipmentFilter,
      };
    }
    if (activeSection === 'history') {
      return {
        status: historyStatusFilter === 'all' ? 'all' : historyStatusFilter,
        priority: priorityFilter,
        maintenanceType: typeFilter,
        laboratoryId: labFilter,
        equipmentId: equipmentFilter,
      };
    }
    // 'active' fetches technician tasks and narrows locally to assigned, in_progress, blocked
    return {
      priority: priorityFilter,
      maintenanceType: typeFilter,
      laboratoryId: labFilter,
      equipmentId: equipmentFilter,
    };
  }, [
    activeSection,
    equipmentFilter,
    historyStatusFilter,
    labFilter,
    priorityFilter,
    statusFilter,
    typeFilter,
  ]);

  const fetchTasks = useCallback(
    async (filters, { isRefresh = false, storeCatalogSnapshot = false } = {}) => {
      const reqVersion = ++tasksReqRef.current;

      if (isRefresh) {
        setIsRefreshingTasks(true);
      } else {
        setIsLoadingTasks(true);
      }
      setTasksError('');

      try {
        const responseBody = await getMyMaintenanceTasks(filters);
        if (reqVersion !== tasksReqRef.current) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setTasks(list);
        setHasFetchedTasks(true);
        setClockMs(Date.now());
        if (storeCatalogSnapshot || filterCatalogTasks.length === 0) {
          setFilterCatalogTasks((prev) => {
            const byId = new Map(prev.map((item) => [item._id, item]));
            list.forEach((item) => byId.set(item._id, item));
            return Array.from(byId.values());
          });
        }
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== tasksReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load maintenance tasks.');
        setTasksError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === tasksReqRef.current) {
          setIsLoadingTasks(false);
          setIsRefreshingTasks(false);
        }
      }
    },
    [addToast, filterCatalogTasks.length]
  );

  // Sync task list when switching to non-overview sections or changing filters
  useEffect(() => {
    if (activeSection === 'overview' || activeSection === 'spareParts') return;

    const filters = buildActiveBackendFilters();
    const isUnfiltered =
      !filters.status &&
      !filters.priority &&
      !filters.maintenanceType &&
      !filters.laboratoryId &&
      !filters.equipmentId;

    const timer = setTimeout(() => {
      fetchTasks(filters, { storeCatalogSnapshot: isUnfiltered });
    }, 0);

    return () => clearTimeout(timer);
  }, [activeSection, buildActiveBackendFilters, fetchTasks]);

  const computeSparePartSummary = useCallback((list) => {
    const counts = {
      total: list.length,
      pending: 0,
      approved: 0,
      partially_issued: 0,
      issued: 0,
      rejected: 0,
    };
    list.forEach((reqItem) => {
      if (Object.prototype.hasOwnProperty.call(counts, reqItem.status)) {
        counts[reqItem.status] += 1;
      }
    });
    return counts;
  }, []);

  const fetchSparePartRequestsList = useCallback(
    async (filters, { isRefresh = false, alsoRefreshUnfiltered = false } = {}) => {
      const reqVersion = ++sparePartsReqRef.current;

      if (isRefresh) {
        setIsRefreshingSpareParts(true);
      } else {
        setIsLoadingSpareParts(true);
      }
      setSparePartsError('');

      const activeFilters = filters || {};
      const isUnfiltered =
        (!activeFilters.status || activeFilters.status === 'all') &&
        (!activeFilters.maintenanceTaskId || activeFilters.maintenanceTaskId === 'all');

      try {
        const [filteredResp, unfilteredResp] = await Promise.all([
          getSparePartRequests(activeFilters),
          !isUnfiltered && alsoRefreshUnfiltered
            ? getSparePartRequests()
            : Promise.resolve(null),
        ]);

        if (reqVersion !== sparePartsReqRef.current) {
          return { ok: false, stale: true };
        }

        const list = Array.isArray(filteredResp?.data) ? filteredResp.data : [];
        setSparePartRequests(list);
        setHasFetchedSpareParts(true);

        if (isUnfiltered) {
          setUnfilteredSpareCounts(computeSparePartSummary(list));
        } else if (unfilteredResp) {
          const allList = Array.isArray(unfilteredResp?.data) ? unfilteredResp.data : [];
          setUnfilteredSpareCounts(computeSparePartSummary(allList));
        }

        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== sparePartsReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load spare-part requests.');
        setSparePartsError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === sparePartsReqRef.current) {
          setIsLoadingSpareParts(false);
          setIsRefreshingSpareParts(false);
        }
      }
    },
    [addToast, computeSparePartSummary]
  );

  const fetchTaskDetailSpareParts = useCallback(async (taskId) => {
    if (!taskId) return;
    const reqVersion = ++taskDetailSpareReqRef.current;
    setIsLoadingTaskDetailSpareParts(true);
    setTaskDetailSparePartsError('');

    try {
      const responseBody = await getSparePartRequests({ maintenanceTaskId: taskId });
      if (reqVersion !== taskDetailSpareReqRef.current) return;
      setTaskDetailSpareParts(Array.isArray(responseBody?.data) ? responseBody.data : []);
    } catch (err) {
      if (reqVersion !== taskDetailSpareReqRef.current) return;
      setTaskDetailSparePartsError(
        extractErrorMessage(err, 'Failed to load spare-part requests for this task.')
      );
    } finally {
      if (reqVersion === taskDetailSpareReqRef.current) {
        setIsLoadingTaskDetailSpareParts(false);
      }
    }
  }, []);

  const fetchActiveInventoryItems = useCallback(async () => {
    setIsLoadingInventoryItems(true);
    setInventoryItemsError('');

    try {
      const responseBody = await getInventoryItems({ isActive: true });
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setInventoryItems(list);
      return { ok: true, list };
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load inventory items.');
      setInventoryItemsError(msg);
      return { ok: false, message: msg };
    } finally {
      setIsLoadingInventoryItems(false);
    }
  }, []);

  // Sync Spare-Part Requests view whenever section or filters change
  useEffect(() => {
    if (activeSection !== 'spareParts') return;

    const timer = setTimeout(() => {
      fetchSparePartRequestsList(
        {
          status: sparePartStatusFilter,
          maintenanceTaskId: sparePartTaskFilter,
        },
        { alsoRefreshUnfiltered: unfilteredSpareCounts === null }
      );
      if (filterCatalogTasks.length === 0) {
        fetchTasks({}, { storeCatalogSnapshot: true });
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    fetchSparePartRequestsList,
    fetchTasks,
    filterCatalogTasks.length,
    sparePartStatusFilter,
    sparePartTaskFilter,
    unfilteredSpareCounts,
  ]);

  const openTaskDetailsModal = useCallback(
    async (taskId) => {
      if (!taskId) return;
      const reqVersion = ++detailReqRef.current;
      setDetailTaskId(taskId);
      setDetailTaskData(null);
      setDetailError('');
      setIsLoadingDetail(true);
      setTaskDetailSpareParts([]);
      setTaskDetailSparePartsError('');

      fetchTaskDetailSpareParts(taskId);

      try {
        const responseBody = await getMyMaintenanceTaskDetails(taskId);
        if (reqVersion !== detailReqRef.current) return;
        setDetailTaskData(responseBody?.data || null);
      } catch (err) {
        if (reqVersion !== detailReqRef.current) return;
        setDetailError(extractErrorMessage(err, 'Unable to load maintenance task details.'));
      } finally {
        if (reqVersion === detailReqRef.current) {
          setIsLoadingDetail(false);
        }
      }
    },
    [fetchTaskDetailSpareParts]
  );

  const openSparePartRequestModal = useCallback(
    (task = null) => {
      const targetTaskId = task?._id || '';
      setSparePartPreselectedTask(task);
      setSparePartForm({
        maintenanceTaskId: targetTaskId,
        inventoryItemId: '',
        quantityRequested: '1',
        reason: '',
      });
      setSparePartFormErrors({});
      setSparePartSubmitError('');
      setSparePartModalOpen(true);
      fetchActiveInventoryItems();
      if (!task && filterCatalogTasks.length === 0) {
        fetchTasks({}, { storeCatalogSnapshot: true });
      }
    },
    [fetchActiveInventoryItems, fetchTasks, filterCatalogTasks.length]
  );

  const handleSparePartFieldChange = (field, value) => {
    setSparePartForm((prev) => ({ ...prev, [field]: value }));
    if (sparePartFormErrors[field]) {
      setSparePartFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (sparePartSubmitError) {
      setSparePartSubmitError('');
    }
  };

  const handleSubmitSparePartRequest = async (e) => {
    e.preventDefault();
    if (isSubmittingSparePart) return;

    const errors = {};
    const taskId = sparePartForm.maintenanceTaskId;
    const itemId = sparePartForm.inventoryItemId;
    const qtyNum = Number(sparePartForm.quantityRequested);
    const trimmedReason = sparePartForm.reason.trim();

    if (!taskId) {
      errors.maintenanceTaskId = 'Please select an active maintenance task.';
    }
    if (!itemId) {
      errors.inventoryItemId = 'Please select an inventory item.';
    }
    if (!Number.isInteger(qtyNum) || qtyNum < 1) {
      errors.quantityRequested = 'Requested quantity must be a positive whole number (at least 1).';
    }
    if (!trimmedReason || trimmedReason.length < 5 || trimmedReason.length > 500) {
      errors.reason = 'Reason must contain between 5 and 500 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setSparePartFormErrors(errors);
      return;
    }

    setIsSubmittingSparePart(true);
    setSparePartSubmitError('');

    try {
      const responseBody = await createSparePartRequest({
        maintenanceTaskId: taskId,
        inventoryItemId: itemId,
        quantityRequested: qtyNum,
        reason: trimmedReason,
      });

      setSparePartModalOpen(false);
      addToast(
        'success',
        'Spare-Part Request Submitted',
        responseBody?.message || 'Your spare-part request has been sent for administrator review.'
      );

      if (detailTaskId === taskId) {
        fetchTaskDetailSpareParts(taskId);
      }
      if (activeSection === 'spareParts' || hasFetchedSpareParts) {
        fetchSparePartRequestsList(
          {
            status: sparePartStatusFilter,
            maintenanceTaskId: sparePartTaskFilter,
          },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        );
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Unable to submit spare-part request.');
      setSparePartSubmitError(msg);
    } finally {
      setIsSubmittingSparePart(false);
    }
  };

  const refreshAfterMutation = useCallback(
    async (updatedTaskId = null) => {
      const jobs = [fetchTechnicianDashboard({ isRefresh: true })];
      if (activeSection !== 'overview' && activeSection !== 'spareParts') {
        jobs.push(fetchTasks(buildActiveBackendFilters(), { isRefresh: true }));
      }
      if (activeSection === 'spareParts' || hasFetchedSpareParts) {
        jobs.push(
          fetchSparePartRequestsList(
            {
              status: sparePartStatusFilter,
              maintenanceTaskId: sparePartTaskFilter,
            },
            { isRefresh: true, alsoRefreshUnfiltered: true }
          )
        );
      }
      if (updatedTaskId && detailTaskId === updatedTaskId) {
        jobs.push(openTaskDetailsModal(updatedTaskId));
      }
      await Promise.all(jobs);
    },
    [
      activeSection,
      buildActiveBackendFilters,
      detailTaskId,
      fetchSparePartRequestsList,
      fetchTasks,
      fetchTechnicianDashboard,
      hasFetchedSpareParts,
      openTaskDetailsModal,
      sparePartStatusFilter,
      sparePartTaskFilter,
    ]
  );

  /* ------------------------------------------------------------------------ */
  /* Section Navigation Helpers                                               */
  /* ------------------------------------------------------------------------ */

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'overview') {
      if (!hasFetchedDashboard && !isLoadingDashboard) {
        fetchTechnicianDashboard();
      } else if (hasFetchedDashboard && !isLoadingDashboard && !isRefreshingDashboard) {
        fetchTechnicianDashboard({ isRefresh: true });
      }
    }
  };

  const navigateToTasksWithStatus = (statusVal) => {
    setStatusFilter(statusVal);
    setPriorityFilter('all');
    setTypeFilter('all');
    setLabFilter('all');
    setEquipmentFilter('all');
    setSearchQuery('');
    setActiveSection('tasks');
  };

  const navigateToHistoryWithStatus = (statusVal = 'all') => {
    setHistoryStatusFilter(statusVal);
    setPriorityFilter('all');
    setTypeFilter('all');
    setLabFilter('all');
    setEquipmentFilter('all');
    setSearchQuery('');
    setActiveSection('history');
  };

  /* ------------------------------------------------------------------------ */
  /* Technician Lifecycle Action Handlers                                     */
  /* ------------------------------------------------------------------------ */

  const openStartConfirm = (task) => {
    setStartConfirmTask(task);
    setStartError('');
  };

  const handleConfirmStart = async () => {
    if (!startConfirmTask?._id || isStartingTask) return;
    setIsStartingTask(true);
    setStartError('');

    try {
      const responseBody = await startMaintenanceTask(startConfirmTask._id);
      const taskId = startConfirmTask._id;
      setStartConfirmTask(null);
      addToast(
        'success',
        'Maintenance Started',
        responseBody?.message || 'Task is now in progress and equipment is marked under maintenance.'
      );
      await refreshAfterMutation(taskId);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to start maintenance task.');
      setStartError(msg);
      if (status === 409) {
        refreshAfterMutation(startConfirmTask._id);
      }
    } finally {
      setIsStartingTask(false);
    }
  };

  const openBlockModal = (task) => {
    setBlockModalTask(task);
    setBlockedReason('');
    setBlockError('');
  };

  const handleConfirmBlock = async (e) => {
    e.preventDefault();
    if (!blockModalTask?._id || isBlockingTask) return;

    const trimmed = blockedReason.trim();
    if (!trimmed) {
      setBlockError('Blocked reason is required.');
      return;
    }
    if (trimmed.length < 5 || trimmed.length > 1000) {
      setBlockError('Blocked reason must be between 5 and 1000 characters.');
      return;
    }

    setIsBlockingTask(true);
    setBlockError('');

    try {
      const responseBody = await blockMaintenanceTask(blockModalTask._id, {
        blockedReason: trimmed,
      });
      const taskId = blockModalTask._id;
      setBlockModalTask(null);
      addToast(
        'warning',
        'Task Marked Blocked',
        responseBody?.message || 'Maintenance task marked as blocked.'
      );
      await refreshAfterMutation(taskId);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to block maintenance task.');
      setBlockError(msg);
      if (status === 409) {
        refreshAfterMutation(blockModalTask._id);
      }
    } finally {
      setIsBlockingTask(false);
    }
  };

  const openResumeConfirm = (task) => {
    setResumeConfirmTask(task);
    setResumeError('');
  };

  const handleConfirmResume = async () => {
    if (!resumeConfirmTask?._id || isResumingTask) return;
    setIsResumingTask(true);
    setResumeError('');

    try {
      const responseBody = await resumeMaintenanceTask(resumeConfirmTask._id);
      const taskId = resumeConfirmTask._id;
      setResumeConfirmTask(null);
      addToast(
        'success',
        'Maintenance Resumed',
        responseBody?.message || 'Task is back in progress.'
      );
      await refreshAfterMutation(taskId);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to resume maintenance task.');
      setResumeError(msg);
      if (status === 409) {
        refreshAfterMutation(resumeConfirmTask._id);
      }
    } finally {
      setIsResumingTask(false);
    }
  };

  const openSubmitReportModal = (task) => {
    setSubmitModalTask(task);
    // Prefill existing report values if returned for further work, but never preselect an outcome
    setSubmitForm({
      diagnosis: task?.diagnosis || '',
      workPerformed: task?.workPerformed || '',
      resolutionNotes: task?.resolutionNotes || '',
      outcome: '',
    });
    setSubmitFormErrors({});
    setSubmitApiError('');
  };

  const handleSubmitFormChange = (field, value) => {
    setSubmitForm((prev) => ({ ...prev, [field]: value }));
    if (submitFormErrors[field]) {
      setSubmitFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitApiError) {
      setSubmitApiError('');
    }
  };

  const handleConfirmSubmitReport = async (e) => {
    e.preventDefault();
    if (!submitModalTask?._id || isSubmittingReport) return;

    const errors = {};
    const diagnosis = submitForm.diagnosis.trim();
    const workPerformed = submitForm.workPerformed.trim();
    const resolutionNotes = submitForm.resolutionNotes.trim();
    const outcome = submitForm.outcome;

    if (!diagnosis || diagnosis.length < 10 || diagnosis.length > 3000) {
      errors.diagnosis = 'Diagnosis must be between 10 and 3000 characters.';
    }
    if (!workPerformed || workPerformed.length < 10 || workPerformed.length > 3000) {
      errors.workPerformed = 'Work performed must be between 10 and 3000 characters.';
    }
    if (!resolutionNotes || resolutionNotes.length < 10 || resolutionNotes.length > 2000) {
      errors.resolutionNotes = 'Resolution notes must be between 10 and 2000 characters.';
    }
    if (!MAINTENANCE_OUTCOMES.some((o) => o.value === outcome)) {
      errors.outcome = 'Please select the maintenance outcome.';
    }

    if (Object.keys(errors).length > 0) {
      setSubmitFormErrors(errors);
      return;
    }

    setIsSubmittingReport(true);
    setSubmitApiError('');

    try {
      const responseBody = await submitMaintenanceTask(submitModalTask._id, {
        diagnosis,
        workPerformed,
        resolutionNotes,
        outcome,
      });
      const taskId = submitModalTask._id;
      setSubmitModalTask(null);
      addToast(
        'success',
        'Report Submitted for Review',
        responseBody?.message ||
          'Maintenance report submitted. Equipment restoration awaits administrator review.'
      );
      await refreshAfterMutation(taskId);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to submit maintenance report.');
      setSubmitApiError(msg);
      if (status === 409) {
        refreshAfterMutation(submitModalTask._id);
      }
    } finally {
      setIsSubmittingReport(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Logout                                                                   */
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
  /* Derived Charts & Filtered Views                                          */
  /* ------------------------------------------------------------------------ */

  const statusChartData = useMemo(() => {
    const m = dashboardData?.maintenance;
    if (!m) return [];
    return [
      { key: 'assigned', label: 'Assigned', count: m.assigned ?? 0, color: '#22D3EE' },
      { key: 'inProgress', label: 'In Progress', count: m.inProgress ?? 0, color: '#14B8A6' },
      { key: 'blocked', label: 'Blocked', count: m.blocked ?? 0, color: '#F59E0B' },
      {
        key: 'awaitingReview',
        label: 'Awaiting Review',
        count: m.awaitingReview ?? 0,
        color: '#8B5CF6',
      },
      { key: 'completed', label: 'Completed', count: m.completed ?? 0, color: '#22C55E' },
      { key: 'cancelled', label: 'Cancelled', count: m.cancelled ?? 0, color: '#EF4444' },
    ];
  }, [dashboardData]);

  const priorityChartData = useMemo(() => {
    const p = dashboardData?.priorities;
    if (!p) return [];
    return [
      { key: 'critical', label: 'Critical', count: p.critical ?? 0, color: '#EF4444' },
      { key: 'high', label: 'High', count: p.high ?? 0, color: '#F59E0B' },
      { key: 'medium', label: 'Medium', count: p.medium ?? 0, color: '#22D3EE' },
      { key: 'low', label: 'Low', count: p.low ?? 0, color: '#94A3B8' },
    ];
  }, [dashboardData]);

  const typeChartData = useMemo(() => {
    const t = dashboardData?.maintenanceTypes;
    if (!t) return [];
    return [
      { key: 'corrective', label: 'Corrective', count: t.corrective ?? 0, color: '#8B5CF6' },
      { key: 'preventive', label: 'Preventive', count: t.preventive ?? 0, color: '#14B8A6' },
    ];
  }, [dashboardData]);

  const availableLabOptions = useMemo(() => {
    const map = new Map();
    filterCatalogTasks.forEach((t) => {
      const lab = getTaskLabInfo(t);
      if (lab.id && !map.has(lab.id)) {
        map.set(lab.id, {
          id: lab.id,
          label: lab.code ? `${lab.name} (${lab.code})` : lab.name,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [filterCatalogTasks]);

  const availableEquipmentOptions = useMemo(() => {
    const map = new Map();
    filterCatalogTasks.forEach((t) => {
      const eq = getTaskEquipmentInfo(t);
      if (eq.id && !map.has(eq.id)) {
        map.set(eq.id, {
          id: eq.id,
          label: eq.assetCode ? `${eq.name} (${eq.assetCode})` : eq.name,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [filterCatalogTasks]);

  const displayedTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return tasks.filter((task) => {
      if (activeSection === 'active') {
        if (
          task.status !== 'assigned' &&
          task.status !== 'in_progress' &&
          task.status !== 'blocked'
        ) {
          return false;
        }
      } else if (activeSection === 'review') {
        if (task.status !== 'awaiting_review') {
          return false;
        }
      } else if (activeSection === 'history') {
        if (task.status !== 'completed' && task.status !== 'cancelled') {
          return false;
        }
        if (historyStatusFilter !== 'all' && task.status !== historyStatusFilter) {
          return false;
        }
      }

      if (!query) return true;
      const eq = getTaskEquipmentInfo(task);
      const lab = getTaskLabInfo(task);
      return (
        String(task.title || '').toLowerCase().includes(query) ||
        String(eq.name || '').toLowerCase().includes(query) ||
        String(eq.assetCode || '').toLowerCase().includes(query) ||
        String(lab.name || '').toLowerCase().includes(query)
      );
    });
  }, [activeSection, historyStatusFilter, searchQuery, tasks]);

  const hasFilters =
    (activeSection === 'tasks' && statusFilter !== 'all') ||
    (activeSection === 'history' && historyStatusFilter !== 'all') ||
    priorityFilter !== 'all' ||
    typeFilter !== 'all' ||
    labFilter !== 'all' ||
    equipmentFilter !== 'all' ||
    searchQuery.trim() !== '';

  const clearFilters = () => {
    if (activeSection === 'tasks') setStatusFilter('all');
    if (activeSection === 'history') setHistoryStatusFilter('all');
    setPriorityFilter('all');
    setTypeFilter('all');
    setLabFilter('all');
    setEquipmentFilter('all');
    setSearchQuery('');
  };

  const activeSectionMeta =
    SIDEBAR_SECTIONS.find((item) => item.id === activeSection) || SIDEBAR_SECTIONS[0];

  const eligibleTasksForSpareParts = useMemo(
    () =>
      filterCatalogTasks.filter(
        (task) => task.status === 'in_progress' || task.status === 'blocked'
      ),
    [filterCatalogTasks]
  );

  const filteredSparePartRequests = useMemo(() => {
    const query = sparePartSearch.trim().toLowerCase();
    if (!query) return sparePartRequests;
    return sparePartRequests.filter((req) => {
      const item = req.inventoryItemId && typeof req.inventoryItemId === 'object' ? req.inventoryItemId : null;
      const task =
        req.maintenanceTaskId && typeof req.maintenanceTaskId === 'object'
          ? req.maintenanceTaskId
          : null;
      return (
        String(item?.name || '').toLowerCase().includes(query) ||
        String(item?.sku || '').toLowerCase().includes(query) ||
        String(task?.title || '').toLowerCase().includes(query) ||
        String(req.reason || '').toLowerCase().includes(query)
      );
    });
  }, [sparePartRequests, sparePartSearch]);

  const sparePartSummaryCounts = useMemo(() => {
    if (unfilteredSpareCounts) return unfilteredSpareCounts;
    return computeSparePartSummary(sparePartRequests);
  }, [computeSparePartSummary, sparePartRequests, unfilteredSpareCounts]);

  const hasSparePartFilters =
    sparePartStatusFilter !== 'all' ||
    sparePartTaskFilter !== 'all' ||
    sparePartSearch.trim() !== '';

  const clearSparePartFilters = () => {
    setSparePartStatusFilter('all');
    setSparePartTaskFilter('all');
    setSparePartSearch('');
  };

  /* ------------------------------------------------------------------------ */
  /* Reusable Task Card Actions Renderer                                      */
  /* ------------------------------------------------------------------------ */

  const renderLifecycleActions = (task) => {
    if (!task) return null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => openTaskDetailsModal(task._id)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
        >
          <Eye className="h-3.5 w-3.5" />
          {task.status === 'awaiting_review'
            ? 'View Submitted Report'
            : task.status === 'completed'
            ? 'View Completed Report'
            : task.status === 'cancelled'
            ? 'View Cancellation Details'
            : 'View Details'}
        </button>

        {task.status === 'assigned' && (
          <button
            type="button"
            onClick={() => openStartConfirm(task)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14B8A6] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#2DD4BF]"
          >
            <Play className="h-3.5 w-3.5" />
            Start Maintenance
          </button>
        )}

        {task.status === 'in_progress' && (
          <>
            <button
              type="button"
              onClick={() => openSparePartRequestModal(task)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/25"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Request Spare Part
            </button>
            <button
              type="button"
              onClick={() => openBlockModal(task)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-3 py-1.5 text-xs font-semibold text-[#FBBF24] hover:bg-[#F59E0B]/25"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Block Task
            </button>
            <button
              type="button"
              onClick={() => openSubmitReportModal(task)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
            >
              <Send className="h-3.5 w-3.5" />
              Submit Report
            </button>
          </>
        )}

        {task.status === 'blocked' && (
          <>
            <button
              type="button"
              onClick={() => openSparePartRequestModal(task)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3 py-1.5 text-xs font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/25"
            >
              <PackagePlus className="h-3.5 w-3.5" />
              Request Spare Part
            </button>
            <button
              type="button"
              onClick={() => openResumeConfirm(task)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14B8A6] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#2DD4BF]"
            >
              <Play className="h-3.5 w-3.5" />
              Resume Maintenance
            </button>
          </>
        )}
      </div>
    );
  };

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
                <span className="block truncate font-mono-tech text-[10px] uppercase tracking-wider text-[#F59E0B]">
                  Technician Portal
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

        <nav className="space-y-1 p-3" aria-label="Technician Dashboard Sections">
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
              {user?.fullName || 'Technician'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#FBBF24]">
              {formatRoleLabel(membership?.role || 'technician')}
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

  const eq = detailTaskData ? getTaskEquipmentInfo(detailTaskData) : null;
  const lab = detailTaskData ? getTaskLabInfo(detailTaskData) : null;
  const statusBadge = detailTaskData
    ? MAINTENANCE_STATUS_BADGE_MAP[detailTaskData.status] ||
      MAINTENANCE_STATUS_BADGE_MAP.pending_assignment
    : null;
  const prioBadge = detailTaskData
    ? PRIORITY_BADGE_MAP[detailTaskData.priority] || PRIORITY_BADGE_MAP.medium
    : null;
  const eqStatusBadge = eq ? EQUIPMENT_STATUS_BADGE_MAP[eq.status] : null;
  const specs = eq ? extractSpecificationEntries(eq.specifications) : [];
  const faultReports =
    detailTaskData && Array.isArray(detailTaskData.faultReportIds)
      ? detailTaskData.faultReportIds.filter((f) => f && typeof f === 'object')
      : [];
  const createdByName = detailTaskData ? getActorDisplayName(detailTaskData.createdBy) : '';
  const assignedByName = detailTaskData ? getActorDisplayName(detailTaskData.assignedBy) : '';
  const reviewedByName = detailTaskData ? getActorDisplayName(detailTaskData.reviewedBy) : '';

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="relative min-h-screen flex bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-40" />
      <div className="pointer-events-none fixed -top-32 right-1/4 h-96 w-96 rounded-full bg-[#F59E0B]/10 blur-[130px]" />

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
                  <span className="hidden sm:inline-flex items-center rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-2 py-0.5 font-mono-tech text-[10px] uppercase text-[#FBBF24]">
                    {formatRoleLabel(membership?.role || 'technician')}
                  </span>
                </div>
                <p className="truncate text-xs text-[#94A3B8]">
                  {college?.name || 'Campus Workspace'}
                  {college?.code ? ` (${college.code})` : ''}
                </p>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-800 bg-[#111C2E]/90 px-3 py-1.5 text-xs">
              <Wrench className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span className="font-medium text-[#F1F5F9]">
                {user?.fullName || 'Technician'}
              </span>
            </div>
          </div>
        </header>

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
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:p-6 shadow-xl">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#22D3EE]" />
                      <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#22D3EE]">
                        Technician Operations Overview
                      </span>
                    </div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      Welcome, {user?.fullName || 'Technician'}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#94A3B8]">
                      {college?.name || 'Your institution'} • Manage assigned equipment
                      diagnostics, maintenance workflows, and completion reports.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {dashboardData?.generatedAt && (
                      <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                        Last refreshed:{' '}
                        {formatTimestampInTimezone(
                          dashboardData.generatedAt,
                          dashboardData.timezone
                        )}
                      </span>
                    )}
                    <Motion.button
                      type="button"
                      onClick={() =>
                        fetchTechnicianDashboard({ isRefresh: true, showErrorToast: true })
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
                    <span>Showing previously loaded data. Refresh error: {dashboardError}</span>
                    <button
                      type="button"
                      onClick={() => fetchTechnicianDashboard({ isRefresh: true })}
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
                      Unable to Load Technician Overview
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      {dashboardError}
                    </p>
                    <button
                      type="button"
                      onClick={() => fetchTechnicianDashboard()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  </div>
                ) : dashboardData ? (
                  <>
                    {/* 6 Primary Statistic Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        {
                          key: 'assigned',
                          label: 'Assigned',
                          value: dashboardData.maintenance?.assigned ?? 0,
                          icon: ListChecks,
                          accent: '#22D3EE',
                          subtext: 'Ready to begin maintenance',
                          targetMode: 'status',
                          targetValue: 'assigned',
                        },
                        {
                          key: 'inProgress',
                          label: 'In Progress',
                          value: dashboardData.maintenance?.inProgress ?? 0,
                          icon: Wrench,
                          accent: '#14B8A6',
                          subtext: 'Active equipment work underway',
                          targetMode: 'status',
                          targetValue: 'in_progress',
                        },
                        {
                          key: 'blocked',
                          label: 'Blocked',
                          value: dashboardData.maintenance?.blocked ?? 0,
                          icon: PauseCircle,
                          accent: '#F59E0B',
                          subtext: 'Paused awaiting parts or resolution',
                          targetMode: 'status',
                          targetValue: 'blocked',
                        },
                        {
                          key: 'awaitingReview',
                          label: 'Awaiting Review',
                          value: dashboardData.maintenance?.awaitingReview ?? 0,
                          icon: Clock,
                          accent: '#8B5CF6',
                          subtext: 'Submitted for administrator approval',
                          targetMode: 'section',
                          targetValue: 'review',
                        },
                        {
                          key: 'completed',
                          label: 'Completed',
                          value: dashboardData.maintenance?.completed ?? 0,
                          icon: CheckCircle2,
                          accent: '#22C55E',
                          subtext: `Total tasks assigned: ${dashboardData.maintenance?.total ?? 0}`,
                          targetMode: 'history',
                          targetValue: 'completed',
                        },
                        {
                          key: 'overdue',
                          label: 'Overdue',
                          value: dashboardData.maintenance?.overdue ?? 0,
                          icon: AlertTriangle,
                          accent: '#EF4444',
                          subtext: 'Includes active tasks awaiting review past due date',
                          targetMode: 'section',
                          targetValue: 'active',
                        },
                      ].map((card, idx) => {
                        const CardIcon = card.icon;
                        return (
                          <Motion.button
                            key={card.key}
                            type="button"
                            onClick={() => {
                              if (card.targetMode === 'status') {
                                navigateToTasksWithStatus(card.targetValue);
                              } else if (card.targetMode === 'history') {
                                navigateToHistoryWithStatus(card.targetValue);
                              } else {
                                handleSelectSection(card.targetValue);
                              }
                            }}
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

                    {/* 3 Charts */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                      {/* Maintenance Status Distribution */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.08 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Maintenance Status Distribution
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Total assigned history: {dashboardData.maintenance?.total ?? 0}
                          </p>
                        </div>

                        {(dashboardData.maintenance?.total ?? 0) === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Wrench className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Tasks Assigned Yet
                            </p>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              Assigned maintenance tasks will populate here.
                            </p>
                          </div>
                        ) : (
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={statusChartData}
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
                                  barSize={22}
                                  isAnimationActive={!prefersReducedMotion}
                                >
                                  {statusChartData.map((entry) => (
                                    <Cell key={entry.key} fill={entry.color} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </Motion.div>

                      {/* Active Workload by Priority */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.12 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Active Workload by Priority
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Active tasks only ({dashboardData.maintenance?.totalActive ?? 0} total
                            active).
                          </p>
                        </div>

                        {(dashboardData.maintenance?.totalActive ?? 0) === 0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Activity className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Active Workload
                            </p>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              Priority breakdown reflects currently active tasks.
                            </p>
                          </div>
                        ) : (
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={priorityChartData}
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
                                  cursor={{ fill: 'rgba(245, 158, 11, 0.08)' }}
                                  content={<DistributionChartTooltip />}
                                />
                                <Bar
                                  dataKey="count"
                                  radius={[6, 6, 0, 0]}
                                  barSize={26}
                                  isAnimationActive={!prefersReducedMotion}
                                >
                                  {priorityChartData.map((entry) => (
                                    <Cell key={entry.key} fill={entry.color} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </Motion.div>

                      {/* Corrective vs Preventive */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.16 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                            Corrective vs Preventive
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Represents all assigned task history.
                          </p>
                        </div>

                        {(dashboardData.maintenanceTypes?.corrective ?? 0) +
                          (dashboardData.maintenanceTypes?.preventive ?? 0) ===
                        0 ? (
                          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Cpu className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Maintenance Type Data
                            </p>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              Corrective and preventive counts appear once tasks are assigned.
                            </p>
                          </div>
                        ) : (
                          <div className="h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={typeChartData}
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
                                  fontSize={11}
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
                                  barSize={38}
                                  isAnimationActive={!prefersReducedMotion}
                                >
                                  {typeChartData.map((entry) => (
                                    <Cell key={entry.key} fill={entry.color} />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </Motion.div>
                    </div>

                    {/* Overdue Actionable, Upcoming Deadlines, Recent Completed */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                      {/* Overdue Actionable Tasks */}
                      <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Overdue Actionable Tasks
                            </h3>
                            <p className="text-[11px] text-[#94A3B8]">
                              Excludes tasks awaiting review ({dashboardData.maintenance?.overdue ?? 0}{' '}
                              total overdue).
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectSection('active')}
                            className="shrink-0 text-xs font-semibold text-[#F87171] hover:underline"
                          >
                            Active Work
                          </button>
                        </div>

                        {!Array.isArray(dashboardData.overdueTasks) ||
                        dashboardData.overdueTasks.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                            No overdue actionable tasks.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboardData.overdueTasks.map((task) => {
                              const eq = getTaskEquipmentInfo(task);
                              const stBadge = MAINTENANCE_STATUS_BADGE_MAP[task.status];
                              return (
                                <button
                                  key={task._id}
                                  type="button"
                                  onClick={() => openTaskDetailsModal(task._id)}
                                  className="w-full rounded-xl border border-[#EF4444]/35 bg-[#080F1C]/75 p-3 text-left text-xs space-y-1 hover:border-[#EF4444]/65"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {task.title}
                                    </span>
                                    {stBadge && (
                                      <span
                                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${stBadge.className}`}
                                      >
                                        {stBadge.label}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[#94A3B8]">
                                    {eq.name}
                                    {eq.assetCode ? ` (${eq.assetCode})` : ''}
                                  </p>
                                  <p className="font-mono-tech text-[11px] text-[#F87171]">
                                    Due: {formatTimestampInTimezone(task.dueDate, collegeTimezone)}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Upcoming Maintenance Deadlines */}
                      <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Upcoming Deadlines
                            </h3>
                            <p className="text-[11px] text-[#94A3B8]">
                              Actionable tasks with upcoming due dates.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelectSection('tasks')}
                            className="shrink-0 text-xs font-semibold text-[#22D3EE] hover:underline"
                          >
                            All Tasks
                          </button>
                        </div>

                        {!Array.isArray(dashboardData.upcomingTasks) ||
                        dashboardData.upcomingTasks.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                            No upcoming maintenance deadlines.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboardData.upcomingTasks.map((task) => {
                              const eq = getTaskEquipmentInfo(task);
                              const prioBadge = PRIORITY_BADGE_MAP[task.priority];
                              return (
                                <button
                                  key={task._id}
                                  type="button"
                                  onClick={() => openTaskDetailsModal(task._id)}
                                  className="w-full rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3 text-left text-xs space-y-1 hover:border-[#22D3EE]/45"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {task.title}
                                    </span>
                                    {prioBadge && (
                                      <span
                                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${prioBadge.className}`}
                                      >
                                        {prioBadge.label}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[#94A3B8]">
                                    {eq.name}
                                    {eq.assetCode ? ` (${eq.assetCode})` : ''}
                                  </p>
                                  <p className="font-mono-tech text-[11px] text-[#22D3EE]">
                                    Due: {formatTimestampInTimezone(task.dueDate, collegeTimezone)}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Recent Completed Maintenance */}
                      <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Recent Completed Work
                            </h3>
                            <p className="text-[11px] text-[#94A3B8]">
                              Approved maintenance records from your history.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateToHistoryWithStatus('completed')}
                            className="shrink-0 text-xs font-semibold text-[#4ADE80] hover:underline"
                          >
                            History
                          </button>
                        </div>

                        {!Array.isArray(dashboardData.recentCompletedTasks) ||
                        dashboardData.recentCompletedTasks.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-10 px-4 text-center text-xs text-[#94A3B8]">
                            No completed maintenance tasks yet.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {dashboardData.recentCompletedTasks.map((task) => {
                              const eq = getTaskEquipmentInfo(task);
                              return (
                                <button
                                  key={task._id}
                                  type="button"
                                  onClick={() => openTaskDetailsModal(task._id)}
                                  className="w-full rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3 text-left text-xs space-y-1 hover:border-[#22C55E]/45"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {task.title}
                                    </span>
                                    <span className="shrink-0 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/15 px-2 py-0.5 text-[10px] text-[#4ADE80]">
                                      {OUTCOME_LABELS[task.outcome] || 'Completed'}
                                    </span>
                                  </div>
                                  <p className="text-[#94A3B8]">
                                    {eq.name}
                                    {eq.assetCode ? ` (${eq.assetCode})` : ''}
                                  </p>
                                  <p className="font-mono-tech text-[11px] text-[#94A3B8]">
                                    Completed:{' '}
                                    {formatTimestampInTimezone(task.completedAt, collegeTimezone)}
                                  </p>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </Motion.div>
            ) : activeSection === 'spareParts' ? (
              /* ============================================================ */
              /* SECTION 6: SPARE-PART REQUESTS                               */
              /* ============================================================ */
              <Motion.div
                key="spareParts"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      Spare-Part Requests
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      Request inventory spare parts for your active maintenance tasks and track
                      approval and issuance status.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        fetchSparePartRequestsList(
                          {
                            status: sparePartStatusFilter,
                            maintenanceTaskId: sparePartTaskFilter,
                          },
                          {
                            isRefresh: true,
                            alsoRefreshUnfiltered: true,
                          }
                        )
                      }
                      disabled={isLoadingSpareParts || isRefreshingSpareParts}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshingSpareParts ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => openSparePartRequestModal(null)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Request Spare Part
                    </button>
                  </div>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    {
                      key: 'total',
                      label: 'Total Requests',
                      value: sparePartSummaryCounts.total,
                      color: '#22D3EE',
                    },
                    {
                      key: 'pending',
                      label: 'Pending',
                      value: sparePartSummaryCounts.pending,
                      color: '#F59E0B',
                    },
                    {
                      key: 'approved',
                      label: 'Approved',
                      value: sparePartSummaryCounts.approved,
                      color: '#38BDF8',
                    },
                    {
                      key: 'partially_issued',
                      label: 'Partially Issued',
                      value: sparePartSummaryCounts.partially_issued,
                      color: '#8B5CF6',
                    },
                    {
                      key: 'issued',
                      label: 'Issued',
                      value: sparePartSummaryCounts.issued,
                      color: '#22C55E',
                    },
                    {
                      key: 'rejected',
                      label: 'Rejected',
                      value: sparePartSummaryCounts.rejected,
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

                {/* Filters Toolbar */}
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-5">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        type="text"
                        value={sparePartSearch}
                        onChange={(e) => setSparePartSearch(e.target.value)}
                        placeholder="Search by item name, SKU, task title, or reason..."
                        aria-label="Search spare-part requests"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <select
                        aria-label="Filter by request status"
                        value={sparePartStatusFilter}
                        onChange={(e) => setSparePartStatusFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Statuses</option>
                        {SPARE_PART_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <select
                        aria-label="Filter by maintenance task"
                        value={sparePartTaskFilter}
                        onChange={(e) => setSparePartTaskFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Maintenance Tasks</option>
                        {filterCatalogTasks.map((t) => (
                          <option key={t._id} value={t._id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-end md:col-span-1">
                      {hasSparePartFilters && (
                        <button
                          type="button"
                          onClick={clearSparePartFilters}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-[#94A3B8]">
                    Showing{' '}
                    <strong className="text-[#F1F5F9]">
                      {filteredSparePartRequests.length}
                    </strong>{' '}
                    {filteredSparePartRequests.length === 1 ? 'request' : 'requests'}
                  </div>
                </div>

                {sparePartsError && !isLoadingSpareParts && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{sparePartsError}</span>
                  </div>
                )}

                {isLoadingSpareParts && !hasFetchedSpareParts ? (
                  <TasksSkeleton />
                ) : isLoadingSpareParts || isRefreshingSpareParts ? (
                  <TasksSkeleton />
                ) : filteredSparePartRequests.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                    <Boxes className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Spare-Part Requests Found
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      {hasSparePartFilters
                        ? 'No spare-part requests match your active filters.'
                        : 'Submit a spare-part request from any in-progress or blocked maintenance task.'}
                    </p>
                    <div className="mt-4">
                      {hasSparePartFilters ? (
                        <button
                          type="button"
                          onClick={clearSparePartFilters}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset Filters
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openSparePartRequestModal(null)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          Request Spare Part
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredSparePartRequests.map((req) => {
                      const item =
                        req.inventoryItemId && typeof req.inventoryItemId === 'object'
                          ? req.inventoryItemId
                          : null;
                      const task =
                        req.maintenanceTaskId && typeof req.maintenanceTaskId === 'object'
                          ? req.maintenanceTaskId
                          : null;
                      const statusBadge = SPARE_PART_STATUS_BADGE_MAP[req.status] || {
                        label: req.status || 'Unknown',
                        className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
                      };
                      const unitLabel = item?.unit ? ` ${item.unit}` : '';
                      const hasApprovedQty =
                        typeof req.quantityApproved === 'number' &&
                        (req.status !== 'pending' || req.quantityApproved > 0);
                      const hasIssuedQty =
                        typeof req.quantityIssued === 'number' &&
                        (req.quantityIssued > 0 ||
                          req.status === 'issued' ||
                          req.status === 'partially_issued');

                      return (
                        <div
                          key={req._id}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-3 transition-colors hover:border-slate-700"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                                  {item?.name || 'Inventory Item'}
                                </h2>
                                {item?.sku && (
                                  <span className="font-mono-tech text-xs text-[#22D3EE]">
                                    {item.sku}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#94A3B8]">
                                Task:{' '}
                                <span className="font-medium text-[#F1F5F9]">
                                  {task?.title || 'Maintenance Task'}
                                </span>
                              </p>
                            </div>

                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                            >
                              {statusBadge.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-800/80 bg-[#080F1C]/75 px-3.5 py-2.5 text-xs">
                            <span className="text-[#94A3B8]">
                              Requested:{' '}
                              <strong className="font-mono-tech text-[#F1F5F9]">
                                {req.quantityRequested}
                                {unitLabel}
                              </strong>
                            </span>

                            {hasApprovedQty && (
                              <span className="text-[#94A3B8]">
                                Approved:{' '}
                                <strong className="font-mono-tech text-[#22D3EE]">
                                  {req.quantityApproved}
                                  {unitLabel}
                                </strong>
                              </span>
                            )}

                            {hasIssuedQty && (
                              <span className="text-[#94A3B8]">
                                Issued:{' '}
                                <strong className="font-mono-tech text-[#4ADE80]">
                                  {req.quantityIssued}
                                  {unitLabel}
                                </strong>
                              </span>
                            )}

                            {typeof item?.quantity === 'number' && (
                              <span className="ml-auto font-mono-tech text-[11px] text-[#94A3B8]">
                                Current Stock: {item.quantity}
                                {unitLabel}
                              </span>
                            )}
                          </div>

                          <p className="text-xs leading-relaxed text-[#94A3B8]">
                            <span className="font-semibold text-[#F1F5F9]">Reason: </span>
                            {req.reason}
                          </p>

                          {req.reviewNotes && (
                            <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3 text-xs text-[#94A3B8]">
                              <strong className="text-[#F1F5F9]">Admin Review Notes: </strong>
                              {req.reviewNotes}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-[11px] text-[#94A3B8]">
                            <div className="flex flex-wrap gap-3 font-mono-tech">
                              <span>
                                Requested:{' '}
                                {formatTimestampInTimezone(req.createdAt, collegeTimezone)}
                              </span>
                              {req.reviewedAt && (
                                <span>
                                  Reviewed:{' '}
                                  {formatTimestampInTimezone(req.reviewedAt, collegeTimezone)}
                                </span>
                              )}
                              {req.issuedAt && (
                                <span className="text-[#4ADE80]">
                                  Issued:{' '}
                                  {formatTimestampInTimezone(req.issuedAt, collegeTimezone)}
                                </span>
                              )}
                            </div>

                            {task?._id && (
                              <button
                                type="button"
                                onClick={() => openTaskDetailsModal(task._id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/50"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Task
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Motion.div>
            ) : (
              /* ============================================================ */
              /* SECTIONS 2-5: TASKS / ACTIVE WORK / REVIEW / HISTORY         */
              /* ============================================================ */
              <Motion.div
                key={activeSection}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#F1F5F9]">
                      {activeSectionMeta.label}
                    </h1>
                    <p className="text-sm text-[#94A3B8]">
                      {activeSection === 'tasks'
                        ? 'All maintenance tasks assigned to you across campus laboratories.'
                        : activeSection === 'active'
                        ? 'Assigned, in-progress, and blocked tasks requiring your attention.'
                        : activeSection === 'review'
                        ? 'Submitted maintenance reports awaiting administrator approval or return.'
                        : 'Read-only log of completed and cancelled maintenance assignments.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      fetchTasks(buildActiveBackendFilters(), { isRefresh: true })
                    }
                    disabled={isLoadingTasks || isRefreshingTasks}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRefreshingTasks ? 'animate-spin' : ''}`}
                    />
                    Refresh
                  </button>
                </div>

                {/* Filters Toolbar */}
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-4">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by task title, equipment, or asset code..."
                        aria-label="Search maintenance tasks"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    {activeSection === 'tasks' && (
                      <div className="md:col-span-2">
                        <select
                          aria-label="Filter by status"
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Statuses</option>
                          {ALL_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {activeSection === 'history' && (
                      <div className="md:col-span-2">
                        <select
                          aria-label="Filter historical status"
                          value={historyStatusFilter}
                          onChange={(e) => setHistoryStatusFilter(e.target.value)}
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">Completed &amp; Cancelled</option>
                          <option value="completed">Completed Only</option>
                          <option value="cancelled">Cancelled Only</option>
                        </select>
                      </div>
                    )}

                    <div className="md:col-span-2">
                      <select
                        aria-label="Filter by priority"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Priorities</option>
                        {MAINTENANCE_PRIORITIES.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <select
                        aria-label="Filter by maintenance type"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Types</option>
                        {MAINTENANCE_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <select
                        aria-label="Filter by laboratory"
                        value={labFilter}
                        onChange={(e) => setLabFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Laboratories</option>
                        {availableLabOptions.map((lab) => (
                          <option key={lab.id} value={lab.id}>
                            {lab.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="w-full sm:w-64">
                      <select
                        aria-label="Filter by equipment"
                        value={equipmentFilter}
                        onChange={(e) => setEquipmentFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Equipment</option>
                        {availableEquipmentOptions.map((eq) => (
                          <option key={eq.id} value={eq.id}>
                            {eq.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
                      <span>
                        Showing <strong className="text-[#F1F5F9]">{displayedTasks.length}</strong>{' '}
                        {displayedTasks.length === 1 ? 'task' : 'tasks'}
                      </span>
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                        >
                          <RotateCcw className="h-3 w-3" />
                          Clear filters
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {tasksError && !isLoadingTasks && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{tasksError}</span>
                  </div>
                )}

                {isLoadingTasks && !hasFetchedTasks ? (
                  <TasksSkeleton />
                ) : isLoadingTasks || isRefreshingTasks ? (
                  <TasksSkeleton />
                ) : displayedTasks.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                    <Wrench className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Maintenance Tasks Found
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      {hasFilters
                        ? 'No tasks match your active filters.'
                        : 'There are currently no maintenance tasks in this view.'}
                    </p>
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset Filters
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {displayedTasks.map((task) => {
                      const eq = getTaskEquipmentInfo(task);
                      const lab = getTaskLabInfo(task);
                      const statusBadge =
                        MAINTENANCE_STATUS_BADGE_MAP[task.status] ||
                        MAINTENANCE_STATUS_BADGE_MAP.pending_assignment;
                      const prioBadge =
                        PRIORITY_BADGE_MAP[task.priority] || PRIORITY_BADGE_MAP.medium;
                      const overdue = isTaskOverdue(task, clockMs);

                      return (
                        <div
                          key={task._id}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-3 transition-colors hover:border-slate-700"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                                  {task.title}
                                </h2>
                                <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[10px] font-medium capitalize text-[#DDD6FE]">
                                  {task.maintenanceType}
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${prioBadge.className}`}
                                >
                                  {prioBadge.label}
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

                            <div className="flex flex-wrap items-center gap-2">
                              {overdue && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-[#EF4444]/45 bg-[#EF4444]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#F87171]">
                                  <AlertTriangle className="h-3 w-3" />
                                  Overdue
                                </span>
                              )}
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                              >
                                {statusBadge.label}
                              </span>
                            </div>
                          </div>

                          {/* Due Date / Returned Notice / Submission / Outcome */}
                          <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
                            {task.dueDate ? (
                              <span
                                className={`inline-flex items-center gap-1.5 font-mono-tech ${
                                  overdue ? 'text-[#F87171]' : 'text-[#22D3EE]'
                                }`}
                              >
                                <Calendar className="h-3.5 w-3.5" />
                                Due: {formatTimestampInTimezone(task.dueDate, collegeTimezone)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-slate-400">
                                <Calendar className="h-3.5 w-3.5" />
                                No deadline set
                              </span>
                            )}

                            {task.submittedAt && (
                              <span className="font-mono-tech text-[#A78BFA]">
                                Submitted:{' '}
                                {formatTimestampInTimezone(task.submittedAt, collegeTimezone)}
                              </span>
                            )}

                            {task.completedAt && (
                              <span className="font-mono-tech text-[#4ADE80]">
                                Completed:{' '}
                                {formatTimestampInTimezone(task.completedAt, collegeTimezone)}
                              </span>
                            )}

                            {task.outcome && (
                              <span className="rounded-md border border-[#14B8A6]/35 bg-[#14B8A6]/12 px-2 py-0.5 text-[11px] font-medium text-[#2DD4BF]">
                                Outcome: {OUTCOME_LABELS[task.outcome] || task.outcome}
                              </span>
                            )}
                          </div>

                          {task.status === 'in_progress' && task.reviewNotes && (
                            <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#FDE68A]">
                              <p className="font-semibold">Returned for Further Work — Admin Notes:</p>
                              <p className="mt-0.5">{task.reviewNotes}</p>
                            </div>
                          )}

                          {task.status === 'blocked' && task.blockedReason && (
                            <div className="rounded-xl border border-[#F59E0B]/35 bg-[#080F1C]/80 p-3 text-xs text-[#FBBF24]">
                              <span className="font-semibold">Blocked Reason: </span>
                              <span className="text-[#F1F5F9]">{task.blockedReason}</span>
                            </div>
                          )}

                          {task.status === 'awaiting_review' && task.diagnosis && (
                            <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3 text-xs space-y-1">
                              <p className="text-[#94A3B8]">
                                <strong className="text-[#F1F5F9]">Diagnosis: </strong>
                                {task.diagnosis}
                              </p>
                              {task.workPerformed && (
                                <p className="text-[#94A3B8]">
                                  <strong className="text-[#F1F5F9]">Work Performed: </strong>
                                  {task.workPerformed}
                                </p>
                              )}
                            </div>
                          )}

                          {task.status === 'completed' && task.reviewNotes && (
                            <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-3 text-xs text-[#94A3B8]">
                              <strong className="text-[#F1F5F9]">Admin Review Notes: </strong>
                              {task.reviewNotes}
                            </div>
                          )}

                          {task.status === 'cancelled' && task.cancellationReason && (
                            <div className="rounded-xl border border-[#EF4444]/30 bg-[#080F1C]/75 p-3 text-xs text-[#FCA5A5]">
                              <strong>Cancellation Reason: </strong>
                              {task.cancellationReason}
                            </div>
                          )}

                          <div className="border-t border-slate-800/80 pt-3">
                            {renderLifecycleActions(task)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* ==================================================================== */}
      {/* Technician Task Details Modal                                        */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailTaskId && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailTaskId(null)}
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
              aria-labelledby="tech-task-details-title"
              className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#22D3EE]">
                    Maintenance Task Details
                  </span>
                  <h2
                    id="tech-task-details-title"
                    className="mt-1 font-display text-lg font-bold text-[#F1F5F9]"
                  >
                    {detailTaskData?.title || 'Loading Task Details...'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTaskId(null)}
                  aria-label="Close task details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingDetail ? (
                <div className="py-12 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#22D3EE]" />
                  <p className="mt-2 text-xs text-[#94A3B8]">Loading maintenance record...</p>
                </div>
              ) : detailError ? (
                <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-5 text-center text-xs text-[#FCA5A5] space-y-3">
                  <p>{detailError}</p>
                  <button
                    type="button"
                    onClick={() => openTaskDetailsModal(detailTaskId)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3.5 py-1.5 font-semibold text-[#080F1C]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : detailTaskData && eq && lab && statusBadge && prioBadge ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${prioBadge.className}`}
                        >
                          Priority: {prioBadge.label}
                        </span>
                        <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[11px] capitalize text-[#DDD6FE]">
                          {detailTaskData.maintenanceType}
                        </span>
                        {detailTaskData.outcome && (
                          <span className="rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#2DD4BF]">
                            Outcome: {OUTCOME_LABELS[detailTaskData.outcome] || detailTaskData.outcome}
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-1.5">
                        <span className="text-[#94A3B8]">Task Description</span>
                        <p className="leading-relaxed text-[#F1F5F9] whitespace-pre-wrap">
                          {detailTaskData.description || '—'}
                        </p>
                      </div>

                      {/* Equipment & Laboratory */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-1.5">
                          <span className="flex items-center gap-1.5 text-[#94A3B8]">
                            <Cpu className="h-3.5 w-3.5 text-[#22D3EE]" />
                            Equipment
                          </span>
                          <p className="font-semibold text-[#F1F5F9]">{eq.name}</p>
                          <p className="font-mono-tech text-[11px] text-[#22D3EE]">
                            {eq.assetCode || '—'}
                            {eq.category ? ` • ${eq.category}` : ''}
                          </p>
                          {(eq.manufacturer || eq.modelNumber) && (
                            <p className="text-[#94A3B8]">
                              {[eq.manufacturer, eq.modelNumber].filter(Boolean).join(' • ')}
                            </p>
                          )}
                          {eqStatusBadge && (
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${eqStatusBadge.className}`}
                            >
                              {eqStatusBadge.label}
                            </span>
                          )}
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-1.5">
                          <span className="flex items-center gap-1.5 text-[#94A3B8]">
                            <FlaskConical className="h-3.5 w-3.5 text-[#8B5CF6]" />
                            Laboratory
                          </span>
                          <p className="font-semibold text-[#F1F5F9]">
                            {lab.name}
                            {lab.code ? ` (${lab.code})` : ''}
                          </p>
                          {lab.department && (
                            <p className="text-[#94A3B8]">{lab.department}</p>
                          )}
                          {lab.location && (
                            <p className="flex items-center gap-1 text-[#94A3B8]">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {lab.location}
                            </p>
                          )}
                        </div>
                      </div>

                      {specs.length > 0 && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2">
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            Equipment Specifications
                          </span>
                          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {specs.map((sp) => (
                              <div
                                key={sp.id}
                                className="rounded-lg border border-slate-800 bg-[#111C2E]/70 px-3 py-1.5"
                              >
                                <dt className="text-[10px] capitalize text-[#94A3B8]">{sp.key}</dt>
                                <dd className="font-medium text-[#F1F5F9]">{sp.value}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      )}

                      {/* Linked Fault Reports */}
                      {faultReports.length > 0 && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2.5">
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            Linked Fault Reports ({faultReports.length})
                          </span>
                          <div className="space-y-2">
                            {faultReports.map((fr) => (
                              <div
                                key={fr._id}
                                className="rounded-lg border border-slate-800 bg-[#111C2E]/70 p-3 space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-[#F1F5F9]">{fr.title}</span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${
                                      FAULT_STATUS_BADGE_MAP[fr.status] ||
                                      'border-slate-700 text-[#94A3B8]'
                                    }`}
                                  >
                                    {fr.status}
                                  </span>
                                </div>
                                {fr.description && (
                                  <p className="text-[#94A3B8]">{fr.description}</p>
                                )}
                                <p className="text-[11px] text-[#94A3B8]">
                                  Category: <span className="capitalize">{fr.category}</span> •
                                  Verified severity:{' '}
                                  <span className="capitalize text-[#22D3EE]">
                                    {fr.verifiedSeverity || fr.reportedSeverity || '—'}
                                  </span>
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Technician Report / Review / Block / Cancellation */}
                      {(detailTaskData.diagnosis ||
                        detailTaskData.workPerformed ||
                        detailTaskData.resolutionNotes ||
                        detailTaskData.blockedReason ||
                        detailTaskData.reviewNotes ||
                        detailTaskData.cancellationReason) && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-3">
                          {detailTaskData.diagnosis && (
                            <div>
                              <span className="text-[#94A3B8]">Technician Diagnosis</span>
                              <p className="mt-0.5 text-[#F1F5F9] whitespace-pre-wrap">
                                {detailTaskData.diagnosis}
                              </p>
                            </div>
                          )}
                          {detailTaskData.workPerformed && (
                            <div className="border-t border-slate-800 pt-2">
                              <span className="text-[#94A3B8]">Work Performed</span>
                              <p className="mt-0.5 text-[#F1F5F9] whitespace-pre-wrap">
                                {detailTaskData.workPerformed}
                              </p>
                            </div>
                          )}
                          {detailTaskData.resolutionNotes && (
                            <div className="border-t border-slate-800 pt-2">
                              <span className="text-[#94A3B8]">Resolution Notes</span>
                              <p className="mt-0.5 text-[#F1F5F9] whitespace-pre-wrap">
                                {detailTaskData.resolutionNotes}
                              </p>
                            </div>
                          )}
                          {detailTaskData.blockedReason && (
                            <div className="border-t border-slate-800 pt-2">
                              <span className="text-[#FBBF24]">Blocked Reason</span>
                              <p className="mt-0.5 text-[#F1F5F9]">
                                {detailTaskData.blockedReason}
                              </p>
                            </div>
                          )}
                          {detailTaskData.reviewNotes && (
                            <div className="border-t border-slate-800 pt-2">
                              <span className="text-[#22D3EE]">
                                Administrator Review Notes
                                {reviewedByName ? ` (${reviewedByName})` : ''}
                              </span>
                              <p className="mt-0.5 text-[#F1F5F9]">
                                {detailTaskData.reviewNotes}
                              </p>
                            </div>
                          )}
                          {detailTaskData.cancellationReason && (
                            <div className="border-t border-slate-800 pt-2">
                              <span className="text-[#F87171]">Cancellation Reason</span>
                              <p className="mt-0.5 text-[#FCA5A5]">
                                {detailTaskData.cancellationReason}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Available Lifecycle Timestamps */}
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2">
                        <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          Recorded Lifecycle Details
                        </span>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <p className="text-[#94A3B8]">
                            Created:{' '}
                            <span className="text-[#F1F5F9]">
                              {formatTimestampInTimezone(detailTaskData.createdAt, collegeTimezone)}
                              {createdByName ? ` by ${createdByName}` : ''}
                            </span>
                          </p>
                          <p className="text-[#94A3B8]">
                            Assigned:{' '}
                            <span className="text-[#F1F5F9]">
                              {formatTimestampInTimezone(detailTaskData.assignedAt, collegeTimezone)}
                              {assignedByName ? ` by ${assignedByName}` : ''}
                            </span>
                          </p>
                          <p className="text-[#94A3B8]">
                            Due Date:{' '}
                            <span className="text-[#F1F5F9]">
                              {detailTaskData.dueDate
                                ? formatTimestampInTimezone(detailTaskData.dueDate, collegeTimezone)
                                : 'No deadline'}
                            </span>
                          </p>
                          {detailTaskData.startedAt && (
                            <p className="text-[#94A3B8]">
                              Started:{' '}
                              <span className="text-[#F1F5F9]">
                                {formatTimestampInTimezone(
                                  detailTaskData.startedAt,
                                  collegeTimezone
                                )}
                              </span>
                            </p>
                          )}
                          {detailTaskData.submittedAt && (
                            <p className="text-[#94A3B8]">
                              Submitted:{' '}
                              <span className="text-[#F1F5F9]">
                                {formatTimestampInTimezone(
                                  detailTaskData.submittedAt,
                                  collegeTimezone
                                )}
                              </span>
                            </p>
                          )}
                          {detailTaskData.reviewedAt && (
                            <p className="text-[#94A3B8]">
                              Reviewed:{' '}
                              <span className="text-[#F1F5F9]">
                                {formatTimestampInTimezone(
                                  detailTaskData.reviewedAt,
                                  collegeTimezone
                                )}
                              </span>
                            </p>
                          )}
                          {detailTaskData.completedAt && (
                            <p className="text-[#94A3B8]">
                              Completed:{' '}
                              <span className="text-[#4ADE80]">
                                {formatTimestampInTimezone(
                                  detailTaskData.completedAt,
                                  collegeTimezone
                                )}
                              </span>
                            </p>
                          )}
                          {detailTaskData.cancelledAt && (
                            <p className="text-[#94A3B8]">
                              Cancelled:{' '}
                              <span className="text-[#F87171]">
                                {formatTimestampInTimezone(
                                  detailTaskData.cancelledAt,
                                  collegeTimezone
                                )}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Spare-Part Requests for This Task */}
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            Spare-Part Requests ({taskDetailSpareParts.length})
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => fetchTaskDetailSpareParts(detailTaskData._id)}
                              disabled={isLoadingTaskDetailSpareParts}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                            >
                              <RefreshCw
                                className={`h-3 w-3 ${
                                  isLoadingTaskDetailSpareParts ? 'animate-spin' : ''
                                }`}
                              />
                              Refresh
                            </button>
                            {(detailTaskData.status === 'in_progress' ||
                              detailTaskData.status === 'blocked') && (
                              <button
                                type="button"
                                onClick={() => openSparePartRequestModal(detailTaskData)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#8B5CF6] px-2.5 py-1 text-[11px] font-semibold text-[#F1F5F9] hover:bg-[#7C3AED]"
                              >
                                <PackagePlus className="h-3 w-3" />
                                Request Spare Part
                              </button>
                            )}
                          </div>
                        </div>

                        {taskDetailSparePartsError ? (
                          <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-2.5 text-[#FCA5A5]">
                            {taskDetailSparePartsError}
                          </div>
                        ) : isLoadingTaskDetailSpareParts ? (
                          <div className="flex items-center gap-2 py-2 text-[#94A3B8]">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#22D3EE]" />
                            Loading spare-part requests...
                          </div>
                        ) : taskDetailSpareParts.length === 0 ? (
                          <p className="text-[#94A3B8]">
                            No spare-part requests submitted for this task yet.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {taskDetailSpareParts.map((req) => {
                              const item =
                                req.inventoryItemId && typeof req.inventoryItemId === 'object'
                                  ? req.inventoryItemId
                                  : null;
                              const reqStatus = SPARE_PART_STATUS_BADGE_MAP[req.status] || {
                                label: req.status || 'Unknown',
                                className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
                              };
                              const unitLabel = item?.unit ? ` ${item.unit}` : '';
                              return (
                                <div
                                  key={req._id}
                                  className="rounded-lg border border-slate-800 bg-[#111C2E]/70 p-3 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#F1F5F9]">
                                      {item?.name || 'Inventory Item'}
                                      {item?.sku ? ` (${item.sku})` : ''}
                                    </span>
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${reqStatus.className}`}
                                    >
                                      {reqStatus.label}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap gap-3 text-[11px] text-[#94A3B8]">
                                    <span>
                                      Requested:{' '}
                                      <strong className="text-[#F1F5F9]">
                                        {req.quantityRequested}
                                        {unitLabel}
                                      </strong>
                                    </span>
                                    {typeof req.quantityApproved === 'number' &&
                                      (req.status !== 'pending' || req.quantityApproved > 0) && (
                                        <span>
                                          Approved:{' '}
                                          <strong className="text-[#22D3EE]">
                                            {req.quantityApproved}
                                            {unitLabel}
                                          </strong>
                                        </span>
                                      )}
                                    {typeof req.quantityIssued === 'number' &&
                                      (req.quantityIssued > 0 ||
                                        req.status === 'issued' ||
                                        req.status === 'partially_issued') && (
                                        <span>
                                          Issued:{' '}
                                          <strong className="text-[#4ADE80]">
                                            {req.quantityIssued}
                                            {unitLabel}
                                          </strong>
                                        </span>
                                      )}
                                  </div>
                                  <p className="text-[#94A3B8]">{req.reason}</p>
                                  {req.reviewNotes && (
                                    <p className="text-[11px] text-[#FDE68A]">
                                      Review notes: {req.reviewNotes}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                        <div className="flex flex-wrap gap-2">
                          {detailTaskData.status === 'assigned' && (
                            <button
                              type="button"
                              onClick={() => openStartConfirm(detailTaskData)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Start Maintenance
                            </button>
                          )}
                          {detailTaskData.status === 'in_progress' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openSparePartRequestModal(detailTaskData)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3.5 py-2 text-xs font-semibold text-[#C4B5FD]"
                              >
                                <PackagePlus className="h-3.5 w-3.5" />
                                Request Spare Part
                              </button>
                              <button
                                type="button"
                                onClick={() => openBlockModal(detailTaskData)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-3.5 py-2 text-xs font-semibold text-[#FBBF24]"
                              >
                                <PauseCircle className="h-3.5 w-3.5" />
                                Block Task
                              </button>
                              <button
                                type="button"
                                onClick={() => openSubmitReportModal(detailTaskData)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                              >
                                <Send className="h-3.5 w-3.5" />
                                Submit Report
                              </button>
                            </>
                          )}
                          {detailTaskData.status === 'blocked' && (
                            <>
                              <button
                                type="button"
                                onClick={() => openSparePartRequestModal(detailTaskData)}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3.5 py-2 text-xs font-semibold text-[#C4B5FD]"
                              >
                                <PackagePlus className="h-3.5 w-3.5" />
                                Request Spare Part
                              </button>
                              <button
                                type="button"
                                onClick={() => openResumeConfirm(detailTaskData)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#080F1C]"
                              >
                                <Play className="h-3.5 w-3.5" />
                                Resume Maintenance
                              </button>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailTaskId(null)}
                          className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs font-semibold text-[#F1F5F9]"
                        >
                          Close
                        </button>
                      </div>
                    </>
              ) : null}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Start Maintenance Confirmation Modal                                 */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {startConfirmTask && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isStartingTask && setStartConfirmTask(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="tech-start-task-title"
              className="w-full max-w-md rounded-2xl border border-[#14B8A6]/45 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#14B8A6]">
                    <Play className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="tech-start-task-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Start Maintenance
                    </h2>
                    <p className="text-xs text-[#94A3B8]">{startConfirmTask.title}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isStartingTask && setStartConfirmTask(null)}
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs text-[#94A3B8] space-y-1">
                <p>
                  Starting this task marks{' '}
                  <strong className="text-[#F1F5F9]">
                    {getTaskEquipmentInfo(startConfirmTask).name}
                  </strong>{' '}
                  as <strong className="text-[#FBBF24]">Under Maintenance</strong> and updates
                  linked corrective fault reports to In Progress.
                </p>
              </div>

              {startError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{startError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isStartingTask}
                  onClick={() => setStartConfirmTask(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isStartingTask}
                  onClick={handleConfirmStart}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                >
                  {isStartingTask && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isStartingTask ? 'Starting...' : 'Confirm Start'}
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Block Task Modal                                                     */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {blockModalTask && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isBlockingTask && setBlockModalTask(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="tech-block-task-title"
              className="w-full max-w-md rounded-2xl border border-[#F59E0B]/45 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmBlock} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]">
                      <PauseCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="tech-block-task-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Block Maintenance Task
                      </h2>
                      <p className="text-xs text-[#94A3B8]">{blockModalTask.title}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isBlockingTask}
                    onClick={() => setBlockModalTask(null)}
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {blockError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{blockError}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="tech-blocked-reason"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Blocked Reason <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {blockedReason.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="tech-blocked-reason"
                    rows={3}
                    value={blockedReason}
                    onChange={(e) => {
                      setBlockedReason(e.target.value);
                      if (blockError) setBlockError('');
                    }}
                    placeholder="Explain why maintenance cannot continue (5–1000 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isBlockingTask}
                    onClick={() => setBlockModalTask(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isBlockingTask}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                  >
                    {isBlockingTask && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isBlockingTask ? 'Saving...' : 'Mark Blocked'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Resume Maintenance Confirmation Modal                                */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {resumeConfirmTask && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isResumingTask && setResumeConfirmTask(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="tech-resume-task-title"
              className="w-full max-w-md rounded-2xl border border-[#14B8A6]/45 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#14B8A6]">
                    <Play className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="tech-resume-task-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Resume Maintenance
                    </h2>
                    <p className="text-xs text-[#94A3B8]">{resumeConfirmTask.title}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isResumingTask}
                  onClick={() => setResumeConfirmTask(null)}
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-xs text-[#94A3B8]">
                Resuming moves this task back to <strong className="text-[#2DD4BF]">In Progress</strong>{' '}
                and clears the blocked reason.
              </p>

              {resumeError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{resumeError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={isResumingTask}
                  onClick={() => setResumeConfirmTask(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isResumingTask}
                  onClick={handleConfirmResume}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                >
                  {isResumingTask && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isResumingTask ? 'Resuming...' : 'Resume Task'}
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Submit Maintenance Report Modal                                      */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {submitModalTask && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingReport && setSubmitModalTask(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#080F1C]/85 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="tech-submit-report-title"
              className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmSubmitReport} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="tech-submit-report-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Submit Maintenance Report
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {submitModalTask.title} • {getTaskEquipmentInfo(submitModalTask).name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingReport}
                    onClick={() => setSubmitModalTask(null)}
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {submitModalTask.reviewNotes && (
                  <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs text-[#FDE68A] space-y-1">
                    <p className="font-semibold">
                      Returned by Administrator — Please Address Review Notes:
                    </p>
                    <p>{submitModalTask.reviewNotes}</p>
                  </div>
                )}

                {submitApiError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{submitApiError}</span>
                  </div>
                )}

                {/* Diagnosis */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="tech-diagnosis"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Diagnosis <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {submitForm.diagnosis.trim().length}/3000
                    </span>
                  </div>
                  <textarea
                    id="tech-diagnosis"
                    rows={3}
                    value={submitForm.diagnosis}
                    onChange={(e) => handleSubmitFormChange('diagnosis', e.target.value)}
                    placeholder="Root cause and diagnostic findings (10–3000 characters)..."
                    className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                      submitFormErrors.diagnosis ? 'border-[#EF4444]/70' : 'border-slate-700 focus:border-[#22D3EE]'
                    }`}
                  />
                  {submitFormErrors.diagnosis && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {submitFormErrors.diagnosis}
                    </p>
                  )}
                </div>

                {/* Work Performed */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="tech-work-performed"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Work Performed <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {submitForm.workPerformed.trim().length}/3000
                    </span>
                  </div>
                  <textarea
                    id="tech-work-performed"
                    rows={3}
                    value={submitForm.workPerformed}
                    onChange={(e) => handleSubmitFormChange('workPerformed', e.target.value)}
                    placeholder="Detailed repair, replacement, or verification steps (10–3000 characters)..."
                    className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                      submitFormErrors.workPerformed ? 'border-[#EF4444]/70' : 'border-slate-700 focus:border-[#22D3EE]'
                    }`}
                  />
                  {submitFormErrors.workPerformed && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {submitFormErrors.workPerformed}
                    </p>
                  )}
                </div>

                {/* Resolution Notes */}
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="tech-resolution-notes"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Resolution Notes <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {submitForm.resolutionNotes.trim().length}/2000
                    </span>
                  </div>
                  <textarea
                    id="tech-resolution-notes"
                    rows={3}
                    value={submitForm.resolutionNotes}
                    onChange={(e) => handleSubmitFormChange('resolutionNotes', e.target.value)}
                    placeholder="Summary notes for administrator review (10–2000 characters)..."
                    className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                      submitFormErrors.resolutionNotes
                        ? 'border-[#EF4444]/70'
                        : 'border-slate-700 focus:border-[#22D3EE]'
                    }`}
                  />
                  {submitFormErrors.resolutionNotes && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {submitFormErrors.resolutionNotes}
                    </p>
                  )}
                </div>

                {/* Maintenance Outcome (Never Preselected) */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#F1F5F9]">
                    Maintenance Outcome <span className="text-[#F87171]">*</span>
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {MAINTENANCE_OUTCOMES.map((opt) => {
                      const isSelected = submitForm.outcome === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSubmitFormChange('outcome', opt.value)}
                          className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                            isSelected
                              ? 'border-[#22D3EE] bg-[#22D3EE]/12'
                              : 'border-slate-800 bg-[#080F1C]/80 hover:border-slate-600'
                          }`}
                        >
                          <p className="font-semibold text-[#F1F5F9]">{opt.label}</p>
                          <p className="mt-0.5 text-[11px] text-[#94A3B8]">{opt.description}</p>
                        </button>
                      );
                    })}
                  </div>
                  {submitFormErrors.outcome && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {submitFormErrors.outcome}
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 p-3 text-xs text-[#DDD6FE]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
                  <span>
                    Submitting this maintenance report moves the task to Awaiting Review and does
                    not restore equipment automatically. Administrator approval is required.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmittingReport}
                    onClick={() => setSubmitModalTask(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                  >
                    {isSubmittingReport && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSubmittingReport ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Request Spare Part Modal                                             */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {sparePartModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingSparePart && setSparePartModalOpen(false)}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#080F1C]/85 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="tech-request-spare-part-title"
              className="my-auto w-full max-w-lg rounded-2xl border border-[#8B5CF6]/45 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleSubmitSparePartRequest} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#A78BFA]">
                      <PackagePlus className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="tech-request-spare-part-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Request Spare Part
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        Submit an inventory part request for active maintenance work
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingSparePart}
                    onClick={() => setSparePartModalOpen(false)}
                    aria-label="Close spare-part request dialog"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {sparePartSubmitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{sparePartSubmitError}</span>
                  </div>
                )}

                {/* Maintenance Task Context or Selector */}
                {sparePartPreselectedTask ? (
                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1">
                    <span className="text-[#94A3B8]">Maintenance Task</span>
                    <p className="font-semibold text-[#F1F5F9]">
                      {sparePartPreselectedTask.title}
                    </p>
                    <p className="text-[11px] text-[#22D3EE]">
                      {getTaskEquipmentInfo(sparePartPreselectedTask).name}
                      {getTaskEquipmentInfo(sparePartPreselectedTask).assetCode
                        ? ` (${getTaskEquipmentInfo(sparePartPreselectedTask).assetCode})`
                        : ''}
                    </p>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="spare-part-task-select"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Active Maintenance Task <span className="text-[#F87171]">*</span>
                    </label>
                    <select
                      id="spare-part-task-select"
                      value={sparePartForm.maintenanceTaskId}
                      onChange={(e) =>
                        handleSparePartFieldChange('maintenanceTaskId', e.target.value)
                      }
                      disabled={isSubmittingSparePart}
                      className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:outline-none ${
                        sparePartFormErrors.maintenanceTaskId
                          ? 'border-[#EF4444]/70'
                          : 'border-slate-700 focus:border-[#22D3EE]'
                      }`}
                    >
                      <option value="">
                        {eligibleTasksForSpareParts.length === 0
                          ? 'No in-progress or blocked tasks available'
                          : 'Select an in-progress or blocked task...'}
                      </option>
                      {eligibleTasksForSpareParts.map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.title} ({MAINTENANCE_STATUS_BADGE_MAP[t.status]?.label || t.status})
                        </option>
                      ))}
                    </select>
                    {sparePartFormErrors.maintenanceTaskId && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {sparePartFormErrors.maintenanceTaskId}
                      </p>
                    )}
                  </div>
                )}

                {/* Inventory Item Selector */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="spare-part-item-select"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Inventory Item <span className="text-[#F87171]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={fetchActiveInventoryItems}
                      disabled={isLoadingInventoryItems}
                      className="inline-flex items-center gap-1 text-[11px] text-[#22D3EE] hover:underline disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${isLoadingInventoryItems ? 'animate-spin' : ''}`}
                      />
                      Refresh Items
                    </button>
                  </div>

                  {inventoryItemsError && (
                    <div className="mb-2 flex items-start gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-2.5 text-[11px] text-[#FCA5A5]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{inventoryItemsError}</span>
                    </div>
                  )}

                  <select
                    id="spare-part-item-select"
                    value={sparePartForm.inventoryItemId}
                    onChange={(e) =>
                      handleSparePartFieldChange('inventoryItemId', e.target.value)
                    }
                    disabled={isLoadingInventoryItems || isSubmittingSparePart}
                    className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:outline-none ${
                      sparePartFormErrors.inventoryItemId
                        ? 'border-[#EF4444]/70'
                        : 'border-slate-700 focus:border-[#22D3EE]'
                    }`}
                  >
                    <option value="">
                      {isLoadingInventoryItems
                        ? 'Loading active inventory items...'
                        : inventoryItems.length === 0
                        ? 'No active inventory items found'
                        : 'Select an inventory item...'}
                    </option>
                    {inventoryItems.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name} ({item.sku}) — Stock: {item.quantity ?? 0} {item.unit}
                      </option>
                    ))}
                  </select>
                  {sparePartFormErrors.inventoryItemId && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {sparePartFormErrors.inventoryItemId}
                    </p>
                  )}
                </div>

                {/* Requested Quantity */}
                <div>
                  <label
                    htmlFor="spare-part-quantity"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Requested Quantity <span className="text-[#F87171]">*</span>
                  </label>
                  <input
                    id="spare-part-quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={sparePartForm.quantityRequested}
                    onChange={(e) =>
                      handleSparePartFieldChange('quantityRequested', e.target.value)
                    }
                    disabled={isSubmittingSparePart}
                    className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:outline-none ${
                      sparePartFormErrors.quantityRequested
                        ? 'border-[#EF4444]/70'
                        : 'border-slate-700 focus:border-[#22D3EE]'
                    }`}
                  />
                  {sparePartFormErrors.quantityRequested && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {sparePartFormErrors.quantityRequested}
                    </p>
                  )}
                </div>

                {/* Reason */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="spare-part-reason"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Reason for Request <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {sparePartForm.reason.trim().length}/500
                    </span>
                  </div>
                  <textarea
                    id="spare-part-reason"
                    rows={3}
                    value={sparePartForm.reason}
                    onChange={(e) => handleSparePartFieldChange('reason', e.target.value)}
                    disabled={isSubmittingSparePart}
                    placeholder="Explain why this spare part is required for the repair (5–500 characters)..."
                    className={`w-full rounded-xl border bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:outline-none ${
                      sparePartFormErrors.reason
                        ? 'border-[#EF4444]/70'
                        : 'border-slate-700 focus:border-[#22D3EE]'
                    }`}
                  />
                  {sparePartFormErrors.reason && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {sparePartFormErrors.reason}
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-[#22D3EE]/30 bg-[#080F1C]/75 p-3 text-xs text-[#E2E8F0]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                  <span>
                    An administrator will review your request and issue approved parts from
                    institutional inventory.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmittingSparePart}
                    onClick={() => setSparePartModalOpen(false)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingSparePart}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                  >
                    {isSubmittingSparePart && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSubmittingSparePart ? 'Submitting...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Toast Notifications                                                  */}
      {/* ==================================================================== */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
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

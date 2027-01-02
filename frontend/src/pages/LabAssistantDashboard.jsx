import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Boxes,
  Calendar,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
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
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getLabAssistantDashboard } from '../services/dashboard.service';
import {
  getAssignedLaboratories,
  getAssignedLaboratoryDetails,
  getLaboratoryEquipment,
  getLaboratoryEquipmentDetails,
  getLaboratoryEquipmentStats,
} from '../services/labAssistant.service';
import {
  createFaultReport,
  getLaboratoryFaultReportDetails,
  getLaboratoryFaultReports,
  getMyFaultReports,
  rejectFaultReport,
  resolveFaultReport,
  verifyFaultReport,
} from '../services/faultReport.service';
import {
  approveBooking,
  getLaboratoryBookings,
  rejectBooking,
} from '../services/booking.service';
import {
  createInspection,
  getInspectionDetails,
  getLaboratoryInspections,
  getMyInspections,
} from '../services/inspection.service';
import { getInventoryItems, getLowStockItems } from '../services/inventory.service';
import {
  createProcurementRequest,
  getProcurementRequests,
} from '../services/procurementRequest.service';
import { formatRoleLabel } from '../utils/rolePaths';

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const SIDEBAR_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, implemented: true },
  { id: 'laboratories', label: 'My Laboratories', icon: FlaskConical, implemented: true },
  { id: 'equipment', label: 'Equipment Monitoring', icon: Cpu, implemented: true },
  { id: 'faults', label: 'Fault Reports', icon: AlertTriangle, implemented: true },
  { id: 'bookings', label: 'Booking Management', icon: CalendarCheck, implemented: true },
  { id: 'inspections', label: 'Laboratory Inspections', icon: ClipboardCheck, implemented: true },
  { id: 'procurement', label: 'Procurement Requests', icon: ShoppingCart, implemented: true },
];

const INVENTORY_CATEGORY_OPTIONS = [
  { value: 'computer_component', label: 'Computer Component' },
  { value: 'peripheral', label: 'Peripheral' },
  { value: 'network', label: 'Network' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'consumable', label: 'Consumable' },
  { value: 'office', label: 'Office' },
  { value: 'other', label: 'Other' },
];

const INVENTORY_CATEGORY_LABELS = Object.fromEntries(
  INVENTORY_CATEGORY_OPTIONS.map((item) => [item.value, item.label])
);

const PROCUREMENT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'ordered', label: 'Ordered' },
  { value: 'partially_received', label: 'Partially Received' },
  { value: 'received', label: 'Received' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PROCUREMENT_STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
    dotClass: 'bg-[#F59E0B]',
  },
  approved: {
    label: 'Approved',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
    dotClass: 'bg-[#22D3EE]',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
    dotClass: 'bg-[#EF4444]',
  },
  ordered: {
    label: 'Ordered',
    className: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
    dotClass: 'bg-[#38BDF8]',
  },
  partially_received: {
    label: 'Partially Received',
    className: 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/40',
    dotClass: 'bg-[#8B5CF6]',
  },
  received: {
    label: 'Received',
    className: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/40',
    dotClass: 'bg-[#22C55E]',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
    dotClass: 'bg-[#94A3B8]',
  },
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

const INSPECTION_TYPES = [
  { value: 'routine', label: 'Routine' },
  { value: 'follow_up', label: 'Follow-Up' },
  { value: 'special', label: 'Special' },
];

const INSPECTION_OVERALL_STATUSES = [
  { value: 'satisfactory', label: 'Satisfactory' },
  { value: 'needs_attention', label: 'Needs Attention' },
  { value: 'unsatisfactory', label: 'Unsatisfactory' },
];

const INSPECTION_CHECKLIST_CATEGORIES = [
  {
    category: 'computer_functionality',
    label: 'Computer Functionality',
    helper: 'Systems power on cleanly, display properly, and boot to expected environments.',
  },
  {
    category: 'network_connectivity',
    label: 'Network Connectivity',
    helper: 'Wired/Wi-Fi links, switches, and campus network access are operational.',
  },
  {
    category: 'cleanliness',
    label: 'Cleanliness',
    helper: 'Workstations, floors, ventilation areas, and equipment surfaces are clean and orderly.',
  },
  {
    category: 'peripheral_availability',
    label: 'Peripheral Availability',
    helper: 'Keyboards, mice, projectors, printers, and required accessories are present.',
  },
  {
    category: 'electrical_safety',
    label: 'Electrical Safety',
    helper:
      'Record visible observations only (e.g., damaged cords, loose outlets, exposed wiring) and refer suspected hazards to qualified personnel.',
  },
  {
    category: 'furniture_condition',
    label: 'Furniture Condition',
    helper: 'Desks, chairs, cable trays, and workstation fixtures are stable and undamaged.',
  },
];

const INSPECTION_ITEM_STATUSES = [
  { value: 'satisfactory', label: 'Satisfactory' },
  { value: 'needs_attention', label: 'Needs Attention' },
  { value: 'unsatisfactory', label: 'Unsatisfactory' },
  { value: 'not_applicable', label: 'Not Applicable' },
];

const INSPECTION_STATUS_BADGE_MAP = {
  satisfactory: {
    label: 'Satisfactory',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
    dotClass: 'bg-[#14B8A6]',
  },
  needs_attention: {
    label: 'Needs Attention',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
    dotClass: 'bg-[#F59E0B]',
  },
  unsatisfactory: {
    label: 'Unsatisfactory',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
    dotClass: 'bg-[#EF4444]',
  },
  not_applicable: {
    label: 'Not Applicable',
    className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
    dotClass: 'bg-[#94A3B8]',
  },
};

function createInitialInspectionChecklist() {
  return INSPECTION_CHECKLIST_CATEGORIES.map((item) => ({
    category: item.category,
    status: '',
    remarks: '',
  }));
}

const FAULT_CATEGORIES = [
  { value: 'hardware', label: 'Hardware' },
  { value: 'software', label: 'Software' },
  { value: 'network', label: 'Network' },
  { value: 'power', label: 'Power' },
  { value: 'peripheral', label: 'Peripheral' },
  { value: 'other', label: 'Other' },
];

const FAULT_SEVERITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const FAULT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'rejected', label: 'Rejected' },
];

const FAULT_STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
    dotClass: 'bg-[#F59E0B]',
  },
  verified: {
    label: 'Verified',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
    dotClass: 'bg-[#22D3EE]',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/40',
    dotClass: 'bg-[#8B5CF6]',
  },
  resolved: {
    label: 'Resolved',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/40',
    dotClass: 'bg-[#14B8A6]',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
    dotClass: 'bg-[#EF4444]',
  },
};

const FAULT_SEVERITY_BADGE_MAP = {
  low: {
    label: 'Low',
    className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
  },
  medium: {
    label: 'Medium',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  },
  high: {
    label: 'High',
    className: 'bg-[#F97316]/15 text-[#FB923C] border-[#F97316]/40',
  },
  critical: {
    label: 'Critical',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
};

const INITIAL_FAULT_FORM = {
  laboratoryId: '',
  equipmentId: '',
  title: '',
  description: '',
  category: 'hardware',
  reportedSeverity: 'medium',
};

const EQUIPMENT_CATEGORIES = [
  { value: 'computer', label: 'Computer' },
  { value: 'monitor', label: 'Monitor' },
  { value: 'keyboard', label: 'Keyboard' },
  { value: 'mouse', label: 'Mouse' },
  { value: 'printer', label: 'Printer' },
  { value: 'router', label: 'Router' },
  { value: 'switch', label: 'Switch' },
  { value: 'projector', label: 'Projector' },
  { value: 'ups', label: 'UPS' },
  { value: 'other', label: 'Other' },
];

const EQUIPMENT_STATUSES = [
  { value: 'operational', label: 'Operational' },
  { value: 'faulty', label: 'Faulty' },
  { value: 'under_maintenance', label: 'Under Maintenance' },
  { value: 'retired', label: 'Retired' },
];

const EQUIPMENT_CONDITIONS = [
  { value: 'excellent', label: 'Excellent' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
];

const EQUIPMENT_STATUS_BADGE_MAP = {
  operational: {
    label: 'Operational',
    className: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/35',
  },
  faulty: {
    label: 'Faulty',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/35',
  },
  under_maintenance: {
    label: 'Under Maintenance',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/35',
  },
  retired: {
    label: 'Retired',
    className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
  },
};

const EQUIPMENT_CONDITION_BADGE_MAP = {
  excellent: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/35',
  good: 'bg-[#14B8A6]/15 text-[#2DD4BF] border-[#14B8A6]/35',
  fair: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/35',
  poor: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/35',
};

const FAULT_BREAKDOWN_ITEMS = [
  { key: 'pending', label: 'Pending', color: '#F59E0B' },
  { key: 'verified', label: 'Verified', color: '#22D3EE' },
  { key: 'inProgress', label: 'In Progress', color: '#8B5CF6' },
  { key: 'resolved', label: 'Resolved', color: '#14B8A6' },
  { key: 'rejected', label: 'Rejected', color: '#EF4444' },
];

const BOOKING_BREAKDOWN_ITEMS = [
  { key: 'pending', label: 'Future Pending', color: '#F59E0B' },
  { key: 'approved', label: 'Approved', color: '#14B8A6' },
  { key: 'completed', label: 'Completed', color: '#22D3EE' },
  { key: 'rejected', label: 'Rejected', color: '#EF4444' },
  { key: 'cancelled', label: 'Cancelled', color: '#94A3B8' },
];

const INSPECTION_BREAKDOWN_ITEMS = [
  { key: 'satisfactory', label: 'Satisfactory', color: '#14B8A6' },
  { key: 'needsAttention', label: 'Needs Attention', color: '#F59E0B' },
  { key: 'unsatisfactory', label: 'Unsatisfactory', color: '#EF4444' },
];

function formatCategoryLabel(category) {
  const match = EQUIPMENT_CATEGORIES.find((item) => item.value === category);
  if (match) return match.label;
  if (!category) return 'Other';
  return String(category).charAt(0).toUpperCase() + String(category).slice(1);
}

function formatConditionLabel(condition) {
  const match = EQUIPMENT_CONDITIONS.find((item) => item.value === condition);
  if (match) return match.label;
  if (!condition) return '—';
  return String(condition).charAt(0).toUpperCase() + String(condition).slice(1);
}

function formatLabTypeLabel(type) {
  if (type === 'computer') return 'Computer Lab';
  if (type === 'other') return 'Specialized / Other Lab';
  if (!type) return '—';
  return String(type).charAt(0).toUpperCase() + String(type).slice(1);
}

function formatTimestampInTimezone(dateString, timeZone) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return '—';

  const options = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  };

  if (timeZone) {
    try {
      return parsed.toLocaleString(undefined, { ...options, timeZone });
    } catch {
      return parsed.toLocaleString(undefined, options);
    }
  }
  return parsed.toLocaleString(undefined, options);
}

function formatCalendarDate(dateString) {
  if (!dateString) return '—';
  const str = String(dateString).trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(str);
  if (isoMatch) {
    const [y, m, d] = isoMatch[1].split('-').map(Number);
    const utcDate = new Date(Date.UTC(y, m - 1, d));
    return utcDate.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateTime(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatFaultCategoryLabel(category) {
  const match = FAULT_CATEGORIES.find((item) => item.value === category);
  if (match) return match.label;
  if (!category) return 'Other';
  return String(category).charAt(0).toUpperCase() + String(category).slice(1);
}

function getFaultEquipmentInfo(report) {
  const eq = report?.equipmentId;
  if (!eq || typeof eq !== 'object') {
    return { id: eq ? String(eq) : null, name: 'Unavailable Equipment', assetCode: '', category: '', status: '' };
  }
  return {
    id: eq._id || null,
    name: eq.name || 'Equipment',
    assetCode: eq.assetCode || '',
    category: eq.category || '',
    status: eq.status || '',
  };
}

function getFaultLabInfo(report) {
  const lab = report?.laboratoryId;
  if (!lab) return { id: null, name: '—', code: '', isActive: null };
  if (typeof lab !== 'object') return { id: String(lab), name: 'Laboratory', code: '', isActive: null };
  return {
    id: lab._id || null,
    name: lab.name || 'Laboratory',
    code: lab.code || '',
    isActive: typeof lab.isActive === 'boolean' ? lab.isActive : null,
  };
}

function getFaultActorInfo(actor) {
  if (!actor || typeof actor !== 'object') {
    return { name: null, role: null, email: null };
  }
  const userObj = actor.userId && typeof actor.userId === 'object' ? actor.userId : null;
  const name = actor.fullName || userObj?.fullName || null;
  const email = actor.email || userObj?.email || null;
  const role = actor.role || null;
  return { name, role, email };
}

function validateFaultSubmissionForm(form) {
  const errors = {};
  const title = form.title.trim();
  const description = form.description.trim();

  if (!form.laboratoryId) {
    errors.laboratoryId = 'Please select an assigned laboratory.';
  }
  if (!form.equipmentId) {
    errors.equipmentId = 'Please select an equipment asset.';
  }
  if (!title) {
    errors.title = 'Fault title is required.';
  } else if (title.length < 5 || title.length > 150) {
    errors.title = 'Title must be between 5 and 150 characters.';
  }
  if (!description) {
    errors.description = 'Fault description is required.';
  } else if (description.length < 10 || description.length > 2000) {
    errors.description = 'Description must be between 10 and 2000 characters.';
  }
  if (!FAULT_CATEGORIES.some((item) => item.value === form.category)) {
    errors.category = 'Select a valid fault category.';
  }
  if (!FAULT_SEVERITIES.some((item) => item.value === form.reportedSeverity)) {
    errors.reportedSeverity = 'Select a valid reported severity.';
  }
  return errors;
}

function buildFaultActivityTimeline(report) {
  if (!report) return [];
  const events = [];

  if (report.createdAt) {
    const reporter = getFaultActorInfo(report.reportedBy);
    events.push({
      id: 'submitted',
      label: 'Fault Report Submitted',
      timestamp: report.createdAt,
      actor: reporter.name
        ? `${reporter.name}${reporter.role ? ` (${formatRoleLabel(reporter.role)})` : ''}`
        : null,
      detail: `Reported severity: ${
        FAULT_SEVERITY_BADGE_MAP[report.reportedSeverity]?.label || report.reportedSeverity || '—'
      }`,
      accent: '#22D3EE',
    });
  }

  if (report.reviewedAt) {
    const reviewer = getFaultActorInfo(report.reviewedBy);
    const isRejected = report.status === 'rejected';
    events.push({
      id: 'reviewed',
      label: isRejected ? 'Fault Report Rejected' : 'Fault Report Verified',
      timestamp: report.reviewedAt,
      actor: reviewer.name
        ? `${reviewer.name}${reviewer.role ? ` (${formatRoleLabel(reviewer.role)})` : ''}`
        : null,
      detail: isRejected
        ? report.reviewNotes || 'Report rejected during verification.'
        : `Verified severity: ${
            FAULT_SEVERITY_BADGE_MAP[report.verifiedSeverity]?.label ||
            report.verifiedSeverity ||
            '—'
          }`,
      accent: isRejected ? '#EF4444' : '#8B5CF6',
    });
  }

  if (report.resolvedAt) {
    const resolver = getFaultActorInfo(report.resolvedBy);
    events.push({
      id: 'resolved',
      label: 'Fault Marked Resolved',
      timestamp: report.resolvedAt,
      actor: resolver.name
        ? `${resolver.name}${resolver.role ? ` (${formatRoleLabel(resolver.role)})` : ''}`
        : null,
      detail: report.resolutionNotes || null,
      accent: '#14B8A6',
    });
  }

  return events.sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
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

function extractErrorMessage(err, fallback) {
  if (!err?.response) {
    return 'Unable to connect to the server. Please check your network and try again.';
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function getTodayYmdInTimezone(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }
}

function addDaysToYmd(ymd, deltaDays) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getZonedDateParts(timestampMs, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(timestampMs));
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = Number(part.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  return Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second, 0);
}

// Convert YYYY-MM-DD 00:00:00.000 in the college IANA timezone to a UTC ISO string with ms
function zonedDateStartToUtcIso(ymd, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return undefined;
  const [y, m, d] = ymd.split('-').map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
  if (!timeZone) {
    return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
  }
  try {
    const firstSeen = getZonedDateParts(guess, timeZone);
    const refined = guess - (firstSeen - guess);
    const secondSeen = getZonedDateParts(refined, timeZone);
    const finalUtc = refined - (secondSeen - guess);
    return new Date(finalUtc).toISOString();
  } catch {
    return new Date(guess).toISOString();
  }
}

function buildTimezoneDateBounds(fromYmd, toYmd, timeZone) {
  const from = fromYmd ? zonedDateStartToUtcIso(fromYmd, timeZone) : undefined;
  let to;
  if (toYmd) {
    const nextYmd = addDaysToYmd(toYmd, 1);
    to = nextYmd ? zonedDateStartToUtcIso(nextYmd, timeZone) : undefined;
  }
  return { from, to };
}

function formatYmdDisplay(ymd, timeZone) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return '—';
  const iso = zonedDateStartToUtcIso(ymd, timeZone);
  if (!iso) return ymd;
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: timeZone || undefined,
    });
  } catch {
    return ymd;
  }
}

function formatBookingTimeRange(startTime, endTime, timeZone) {
  if (!startTime || !endTime) return '—';
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—';
  const timeOpts = {
    hour: '2-digit',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  };
  const dateOpts = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(timeZone ? { timeZone } : {}),
  };
  try {
    const startDateLabel = start.toLocaleDateString(undefined, dateOpts);
    const endDateLabel = end.toLocaleDateString(undefined, dateOpts);
    const startTimeLabel = start.toLocaleTimeString(undefined, timeOpts);
    const endTimeLabel = end.toLocaleTimeString(undefined, timeOpts);
    if (startDateLabel === endDateLabel) {
      return `${startDateLabel} • ${startTimeLabel} – ${endTimeLabel}`;
    }
    return `${startDateLabel} ${startTimeLabel} – ${endDateLabel} ${endTimeLabel}`;
  } catch {
    return `${start.toLocaleString()} – ${end.toLocaleString()}`;
  }
}

function formatBookingTimeOnly(startTime, endTime, timeZone) {
  if (!startTime || !endTime) return '—';
  const start = new Date(startTime);
  const end = new Date(endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—';
  const opts = {
    hour: '2-digit',
    minute: '2-digit',
    ...(timeZone ? { timeZone } : {}),
  };
  try {
    return `${start.toLocaleTimeString(undefined, opts)} – ${end.toLocaleTimeString(
      undefined,
      opts
    )}`;
  } catch {
    return `${start.toLocaleTimeString()} – ${end.toLocaleTimeString()}`;
  }
}

function formatBookingTypeLabel(bookingType) {
  if (bookingType === 'full_lab') return 'Full Laboratory';
  if (bookingType === 'individual') return 'Individual Seat';
  return bookingType || '—';
}

function getBookingRequesterInfo(booking) {
  const membershipObj =
    booking?.bookedBy && typeof booking.bookedBy === 'object' ? booking.bookedBy : null;
  const userObj =
    membershipObj?.userId && typeof membershipObj.userId === 'object'
      ? membershipObj.userId
      : booking?.userId && typeof booking.userId === 'object'
      ? booking.userId
      : null;

  return {
    name: userObj?.fullName || membershipObj?.fullName || 'Unknown Requester',
    email: userObj?.email || membershipObj?.email || null,
    role: membershipObj?.role || booking?.requesterRole || null,
    department: membershipObj?.department || booking?.department || null,
  };
}

function formatInspectionTypeLabel(inspectionType) {
  const match = INSPECTION_TYPES.find((item) => item.value === inspectionType);
  if (match) return match.label;
  if (!inspectionType) return '—';
  return String(inspectionType).charAt(0).toUpperCase() + String(inspectionType).slice(1);
}

function formatChecklistCategoryLabel(category) {
  const match = INSPECTION_CHECKLIST_CATEGORIES.find((item) => item.category === category);
  if (match) return match.label;
  if (!category) return '—';
  return String(category)
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function validateInspectionForm(laboratoryId, inspectionType, checklist, generalRemarks) {
  const errors = {};
  if (!laboratoryId) {
    errors.laboratoryId = 'Please select an assigned active laboratory.';
  }
  if (!INSPECTION_TYPES.some((item) => item.value === inspectionType)) {
    errors.inspectionType = 'Select a valid inspection type.';
  }

  const itemErrors = {};
  let answeredCount = 0;
  let applicableCount = 0;

  for (const entry of checklist) {
    if (!entry.status) {
      itemErrors[entry.category] = 'Select an inspection status for this category.';
      continue;
    }
    answeredCount += 1;
    if (entry.status !== 'not_applicable') {
      applicableCount += 1;
    }
    const trimmedRemarks = String(entry.remarks || '').trim();
    if (trimmedRemarks.length > 500) {
      itemErrors[entry.category] = 'Category remarks must not exceed 500 characters.';
    } else if (
      (entry.status === 'needs_attention' || entry.status === 'unsatisfactory') &&
      trimmedRemarks.length < 5
    ) {
      itemErrors[entry.category] =
        'Remarks of at least 5 characters are required for Needs Attention or Unsatisfactory.';
    }
  }

  if (Object.keys(itemErrors).length > 0) {
    errors.items = itemErrors;
    errors.checklist = 'Please complete all required checklist statuses and remarks.';
  } else if (answeredCount !== INSPECTION_CHECKLIST_CATEGORIES.length) {
    errors.checklist = 'All six inspection checklist categories must be answered.';
  } else if (applicableCount < 1) {
    errors.checklist =
      'At least one checklist category must be marked with an applicable status (not all Not Applicable).';
  }

  if (String(generalRemarks || '').trim().length > 2000) {
    errors.generalRemarks = 'General remarks must not exceed 2000 characters.';
  }

  return errors;
}

/* -------------------------------------------------------------------------- */
/* Reusable Internal Visual Components                                        */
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
        stroke="url(#labops-assistant-logo-grad)"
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
          id="labops-assistant-logo-grad"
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

function EquipmentHealthTooltip({ active, payload, total }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;
  const pct = total > 0 ? ((entry.value / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="rounded-xl border border-slate-700 bg-[#080F1C]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
      <div className="flex items-center gap-2 font-semibold text-[#F1F5F9]">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: entry.color }}
        />
        <span>{entry.name}</span>
      </div>
      <p className="mt-1 font-mono-tech text-[11px] text-[#94A3B8]">
        Count: <span className="font-semibold text-[#F1F5F9]">{entry.value}</span> ({pct}%)
      </p>
    </div>
  );
}

function DistributionBarCard({ title, subtitle, totalLabel, totalValue, items, counts, extraNote }) {
  const safeTotal = Number(totalValue) || 0;

  return (
    <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-[#F1F5F9]">{title}</h4>
          {subtitle && <p className="text-[11px] text-[#94A3B8]">{subtitle}</p>}
        </div>
        <span className="rounded-lg border border-slate-800 bg-[#111C2E] px-2.5 py-1 font-mono-tech text-[11px] text-[#94A3B8]">
          {totalLabel}: <strong className="text-[#F1F5F9]">{safeTotal}</strong>
        </span>
      </div>

      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
        {safeTotal > 0 &&
          items.map((item) => {
            const val = Number(counts?.[item.key]) || 0;
            if (val <= 0) return null;
            const widthPct = (val / safeTotal) * 100;
            return (
              <div
                key={item.key}
                title={`${item.label}: ${val}`}
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: item.color,
                }}
              />
            );
          })}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between rounded-lg border border-slate-800/90 bg-[#111C2E]/80 px-2.5 py-1.5 text-[11px]"
          >
            <span className="flex items-center gap-1.5 text-[#94A3B8]">
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="font-mono-tech font-semibold text-[#F1F5F9]">
              {counts?.[item.key] ?? 0}
            </span>
          </div>
        ))}
      </div>

      {extraNote && <div className="pt-1 text-[11px] text-[#94A3B8]">{extraNote}</div>}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading lab assistant overview">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6">
        <div className="h-5 w-52 rounded bg-slate-800" />
        <div className="mt-2 h-3.5 w-72 rounded bg-slate-800/80" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5"
          >
            <div className="h-3.5 w-28 rounded bg-slate-800" />
            <div className="mt-3 h-8 w-16 rounded bg-slate-700/80" />
            <div className="mt-3 h-3 w-40 rounded bg-slate-800/80" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
        <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5" />
      </div>
    </div>
  );
}

function LaboratoriesSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
      aria-busy="true"
      aria-label="Loading assigned laboratories"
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
            <div className="h-6 w-16 rounded-full bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-12 rounded-xl bg-slate-800/70" />
            <div className="h-12 rounded-xl bg-slate-800/70" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 flex-1 rounded-xl bg-slate-800" />
            <div className="h-9 flex-1 rounded-xl bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EquipmentSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading laboratory equipment">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-4"
          >
            <div className="h-3 w-20 rounded bg-slate-800" />
            <div className="mt-2 h-7 w-10 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="h-12 rounded-xl bg-slate-800/70" />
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
            <div className="h-3 w-20 rounded bg-slate-800" />
            <div className="mt-2 h-7 w-10 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-16 rounded-xl bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}

function BookingsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading bookings">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-4"
          >
            <div className="h-3 w-20 rounded bg-slate-800" />
            <div className="mt-2 h-7 w-10 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-16 rounded-xl bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}

function InspectionsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading inspections">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-16 rounded-xl bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main LabAssistantDashboard Component                                       */
/* -------------------------------------------------------------------------- */

export default function LabAssistantDashboard() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, membership, college, logout } = useAuth();

  // Sidebar & navigation state
  const [activeSection, setActiveSection] = useState('overview');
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
  const [hasFetchedDashboard, setHasFetchedDashboard] = useState(false);
  const [dashboardStale, setDashboardStale] = useState(false);

  // Assigned Laboratories state
  const [assignedLabs, setAssignedLabs] = useState([]);
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);
  const [isRefreshingLabs, setIsRefreshingLabs] = useState(false);
  const [labsError, setLabsError] = useState('');
  const [hasFetchedLabs, setHasFetchedLabs] = useState(false);

  // Laboratory Details modal state
  const [labDetailModalOpen, setLabDetailModalOpen] = useState(false);
  const [detailLabData, setDetailLabData] = useState(null);
  const [isLoadingLabDetail, setIsLoadingLabDetail] = useState(false);
  const [labDetailError, setLabDetailError] = useState('');
  const [detailLabTargetId, setDetailLabTargetId] = useState(null);
  const labDetailReqRef = useRef(0);

  // Equipment Monitoring state
  const [selectedLabId, setSelectedLabId] = useState('');
  const selectedLabIdRef = useRef('');
  const [eqCategoryFilter, setEqCategoryFilter] = useState('all');
  const [eqStatusFilter, setEqStatusFilter] = useState('all');
  const [eqConditionFilter, setEqConditionFilter] = useState('all');
  const [eqSearchQuery, setEqSearchQuery] = useState('');

  const [labEquipment, setLabEquipment] = useState([]);
  const [isLoadingEquipment, setIsLoadingEquipment] = useState(false);
  const [isRefreshingEquipment, setIsRefreshingEquipment] = useState(false);
  const [equipmentError, setEquipmentError] = useState('');
  const [hasFetchedEquipmentForSelection, setHasFetchedEquipmentForSelection] = useState(false);
  const equipmentReqRef = useRef(0);

  const [equipmentStats, setEquipmentStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState('');
  const statsReqRef = useRef(0);

  // Equipment Details modal state
  const [eqDetailModalOpen, setEqDetailModalOpen] = useState(false);
  const [eqDetailData, setEqDetailData] = useState(null);
  const [isLoadingEqDetail, setIsLoadingEqDetail] = useState(false);
  const [eqDetailError, setEqDetailError] = useState('');
  const [eqDetailTargetId, setEqDetailTargetId] = useState(null);
  const eqDetailReqRef = useRef(0);

  // Fault Reports section state
  const [faultTab, setFaultTab] = useState('laboratory'); // 'laboratory' | 'my' | 'report'
  const [faultLabId, setFaultLabId] = useState('');
  const faultLabIdRef = useRef('');
  const [labFaultStatusFilter, setLabFaultStatusFilter] = useState('all');
  const [labFaultCategoryFilter, setLabFaultCategoryFilter] = useState('all');
  const [labFaultSeverityFilter, setLabFaultSeverityFilter] = useState('all');
  const [labFaultSearch, setLabFaultSearch] = useState('');
  const [labFaultReports, setLabFaultReports] = useState([]);
  const [labFaultCompleteSummary, setLabFaultCompleteSummary] = useState(null);
  const [isLoadingLabFaults, setIsLoadingLabFaults] = useState(false);
  const [isRefreshingLabFaults, setIsRefreshingLabFaults] = useState(false);
  const [labFaultError, setLabFaultError] = useState('');
  const [hasFetchedLabFaults, setHasFetchedLabFaults] = useState(false);
  const labFaultReqRef = useRef(0);
  const labFaultSummaryReqRef = useRef(0);

  // My Fault Reports tab state
  const [myFaultStatusFilter, setMyFaultStatusFilter] = useState('all');
  const [myFaultCategoryFilter, setMyFaultCategoryFilter] = useState('all');
  const [myFaultSeverityFilter, setMyFaultSeverityFilter] = useState('all');
  const [myFaultSearch, setMyFaultSearch] = useState('');
  const [myFaultReports, setMyFaultReports] = useState([]);
  const [myFaultCompleteSummary, setMyFaultCompleteSummary] = useState(null);
  const [isLoadingMyFaults, setIsLoadingMyFaults] = useState(false);
  const [isRefreshingMyFaults, setIsRefreshingMyFaults] = useState(false);
  const [myFaultError, setMyFaultError] = useState('');
  const [hasFetchedMyFaults, setHasFetchedMyFaults] = useState(false);
  const myFaultReqRef = useRef(0);
  const myFaultSummaryReqRef = useRef(0);

  // Report a Fault form state
  const [faultForm, setFaultForm] = useState(INITIAL_FAULT_FORM);
  const [faultFormErrors, setFaultFormErrors] = useState({});
  const [faultFormSubmitError, setFaultFormSubmitError] = useState('');
  const [isSubmittingFault, setIsSubmittingFault] = useState(false);
  const [faultFormEquipments, setFaultFormEquipments] = useState([]);
  const [isLoadingFaultFormEquipments, setIsLoadingFaultFormEquipments] = useState(false);
  const [faultFormEquipmentsError, setFaultFormEquipmentsError] = useState('');
  const faultFormEqReqRef = useRef(0);

  // Fault Report Details modal state
  const [faultDetailModalOpen, setFaultDetailModalOpen] = useState(false);
  const [faultDetailData, setFaultDetailData] = useState(null);
  const [faultDetailSource, setFaultDetailSource] = useState('laboratory');
  const [faultDetailLabAssigned, setFaultDetailLabAssigned] = useState(true);
  const [isLoadingFaultDetail, setIsLoadingFaultDetail] = useState(false);
  const [faultDetailError, setFaultDetailError] = useState('');
  const [faultDetailTarget, setFaultDetailTarget] = useState(null);
  const faultDetailReqRef = useRef(0);

  // Verify / Reject / Resolve Fault modals state
  const [verifyModalReport, setVerifyModalReport] = useState(null);
  const [verifySeverity, setVerifySeverity] = useState('medium');
  const [verifyNotes, setVerifyNotes] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [isVerifyingFault, setIsVerifyingFault] = useState(false);

  const [rejectModalReport, setRejectModalReport] = useState(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [isRejectingFault, setIsRejectingFault] = useState(false);

  const [resolveModalReport, setResolveModalReport] = useState(null);
  const [resolveNotes, setResolveNotes] = useState('');
  const [resolveError, setResolveError] = useState('');
  const [isResolvingFault, setIsResolvingFault] = useState(false);
  const [resolveResultSummary, setResolveResultSummary] = useState(null);

  // Booking Management state
  const [bookingTab, setBookingTab] = useState('all'); // 'all' | 'pending' | 'schedule'
  const [bookingLabId, setBookingLabId] = useState('');
  const bookingLabIdRef = useRef('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingTypeFilter, setBookingTypeFilter] = useState('all');
  const [bookingFromDate, setBookingFromDate] = useState('');
  const [bookingToDate, setBookingToDate] = useState('');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingList, setBookingList] = useState([]);
  const [bookingCompleteSummary, setBookingCompleteSummary] = useState(null);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [isRefreshingBookings, setIsRefreshingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [hasFetchedBookings, setHasFetchedBookings] = useState(false);
  const bookingReqRef = useRef(0);
  const bookingSummaryReqRef = useRef(0);
  const [bookingClockMs, setBookingClockMs] = useState(() => Date.now());

  // Approved Schedule view state
  const [scheduleDateYmd, setScheduleDateYmd] = useState(() => getTodayYmdInTimezone());
  const [scheduleBookings, setScheduleBookings] = useState([]);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(false);
  const [isRefreshingSchedule, setIsRefreshingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const [hasFetchedSchedule, setHasFetchedSchedule] = useState(false);
  const scheduleReqRef = useRef(0);

  // Booking Details, Approve & Reject modals state
  const [detailBooking, setDetailBooking] = useState(null);
  const [approveModalBooking, setApproveModalBooking] = useState(null);
  const [approveReviewNotes, setApproveReviewNotes] = useState('');
  const [approveError, setApproveError] = useState('');
  const [isApprovingBooking, setIsApprovingBooking] = useState(false);
  const [rejectModalBooking, setRejectModalBooking] = useState(null);
  const [rejectBookingNotes, setRejectBookingNotes] = useState('');
  const [rejectBookingError, setRejectBookingError] = useState('');
  const [isRejectingBooking, setIsRejectingBooking] = useState(false);

  // Laboratory Inspections state
  const [inspectionTab, setInspectionTab] = useState('conduct'); // 'conduct' | 'history' | 'my'
  const [inspectionLabId, setInspectionLabId] = useState('');
  const inspectionLabIdRef = useRef('');

  // Conduct Inspection form state
  const [conductLabId, setConductLabId] = useState('');
  const [inspectionType, setInspectionType] = useState('routine');
  const [inspectionChecklist, setInspectionChecklist] = useState(() =>
    createInitialInspectionChecklist()
  );
  const [inspectionGeneralRemarks, setInspectionGeneralRemarks] = useState('');
  const [inspectionFormErrors, setInspectionFormErrors] = useState({});
  const [inspectionSubmitError, setInspectionSubmitError] = useState('');
  const [confirmInspectionOpen, setConfirmInspectionOpen] = useState(false);
  const [isSubmittingInspection, setIsSubmittingInspection] = useState(false);
  const [lastSubmittedInspectionResult, setLastSubmittedInspectionResult] = useState(null);
  const [pendingDiscardModalOpen, setPendingDiscardModalOpen] = useState(false);
  const pendingDiscardActionRef = useRef(null);

  // Laboratory Inspection History state
  const [historyOverallStatusFilter, setHistoryOverallStatusFilter] = useState('all');
  const [historyTypeFilter, setHistoryTypeFilter] = useState('all');
  const [historyFollowUpFilter, setHistoryFollowUpFilter] = useState('all');
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [labInspections, setLabInspections] = useState([]);
  const [isLoadingLabInspections, setIsLoadingLabInspections] = useState(false);
  const [isRefreshingLabInspections, setIsRefreshingLabInspections] = useState(false);
  const [labInspectionsError, setLabInspectionsError] = useState('');
  const [hasFetchedLabInspections, setHasFetchedLabInspections] = useState(false);
  const labInspectionsReqRef = useRef(0);

  // My Inspections state
  const [myInspOverallStatusFilter, setMyInspOverallStatusFilter] = useState('all');
  const [myInspTypeFilter, setMyInspTypeFilter] = useState('all');
  const [myInspFollowUpFilter, setMyInspFollowUpFilter] = useState('all');
  const [myInspFromDate, setMyInspFromDate] = useState('');
  const [myInspToDate, setMyInspToDate] = useState('');
  const [myInspSearch, setMyInspSearch] = useState('');
  const [myInspections, setMyInspections] = useState([]);
  const [isLoadingMyInspections, setIsLoadingMyInspections] = useState(false);
  const [isRefreshingMyInspections, setIsRefreshingMyInspections] = useState(false);
  const [myInspectionsError, setMyInspectionsError] = useState('');
  const [hasFetchedMyInspections, setHasFetchedMyInspections] = useState(false);
  const myInspectionsReqRef = useRef(0);

  // Inspection Details modal state
  const [inspectionDetailModalOpen, setInspectionDetailModalOpen] = useState(false);
  const [inspectionDetailData, setInspectionDetailData] = useState(null);
  const [inspectionDetailSource, setInspectionDetailSource] = useState('history');
  const [inspectionDetailLabAssigned, setInspectionDetailLabAssigned] = useState(true);
  const [isLoadingInspectionDetail, setIsLoadingInspectionDetail] = useState(false);
  const [inspectionDetailError, setInspectionDetailError] = useState('');
  const [inspectionDetailTarget, setInspectionDetailTarget] = useState(null);
  const inspectionDetailReqRef = useRef(0);

  // Procurement Requests & Low-Stock Inventory state
  const [procurementTab, setProcurementTab] = useState('lowStock'); // 'lowStock' | 'requests'
  const [lowStockItems, setLowStockItems] = useState([]);
  const [isLoadingLowStock, setIsLoadingLowStock] = useState(false);
  const [isRefreshingLowStock, setIsRefreshingLowStock] = useState(false);
  const [lowStockError, setLowStockError] = useState('');
  const [hasFetchedLowStock, setHasFetchedLowStock] = useState(false);
  const lowStockReqRef = useRef(0);
  const [lowStockSearch, setLowStockSearch] = useState('');
  const [lowStockCategoryFilter, setLowStockCategoryFilter] = useState('all');

  const [activeInventoryItems, setActiveInventoryItems] = useState([]);
  const [isLoadingActiveInventory, setIsLoadingActiveInventory] = useState(false);
  const [activeInventoryError, setActiveInventoryError] = useState('');
  const [hasFetchedActiveInventory, setHasFetchedActiveInventory] = useState(false);

  const [procurementRequests, setProcurementRequests] = useState([]);
  const [unfilteredProcurementCounts, setUnfilteredProcurementCounts] = useState(null);
  const [isLoadingProcurements, setIsLoadingProcurements] = useState(false);
  const [isRefreshingProcurements, setIsRefreshingProcurements] = useState(false);
  const [procurementsError, setProcurementsError] = useState('');
  const [hasFetchedProcurements, setHasFetchedProcurements] = useState(false);
  const procurementReqRef = useRef(0);
  const [procurementStatusFilter, setProcurementStatusFilter] = useState('all');
  const [procurementSearch, setProcurementSearch] = useState('');

  // Create Procurement Request modal state
  const [procurementModalOpen, setProcurementModalOpen] = useState(false);
  const [procurementPreselectedItem, setProcurementPreselectedItem] = useState(null);
  const [procurementForm, setProcurementForm] = useState({
    inventoryItemId: '',
    quantityRequested: '1',
    reason: '',
  });
  const [procurementFormErrors, setProcurementFormErrors] = useState({});
  const [procurementSubmitError, setProcurementSubmitError] = useState('');
  const [isSubmittingProcurement, setIsSubmittingProcurement] = useState(false);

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

  // Keep selectedLabIdRef and faultLabIdRef synchronized cleanly
  const updateSelectedLabId = useCallback((nextLabId) => {
    selectedLabIdRef.current = nextLabId;
    setSelectedLabId(nextLabId);
  }, []);

  const updateFaultLabId = useCallback((nextLabId) => {
    faultLabIdRef.current = nextLabId;
    setFaultLabId(nextLabId);
  }, []);

  const updateBookingLabId = useCallback((nextLabId) => {
    bookingLabIdRef.current = nextLabId;
    setBookingLabId(nextLabId);
  }, []);

  const updateInspectionLabId = useCallback((nextLabId) => {
    inspectionLabIdRef.current = nextLabId;
    setInspectionLabId(nextLabId);
  }, []);

  const clearSelectedLabBookingState = useCallback(() => {
    bookingReqRef.current += 1;
    bookingSummaryReqRef.current += 1;
    scheduleReqRef.current += 1;
    setBookingList([]);
    setBookingCompleteSummary(null);
    setHasFetchedBookings(false);
    setScheduleBookings([]);
    setHasFetchedSchedule(false);
    setDetailBooking(null);
    setApproveModalBooking(null);
    setRejectModalBooking(null);
  }, []);

  const clearSelectedLabInspectionState = useCallback(() => {
    labInspectionsReqRef.current += 1;
    inspectionDetailReqRef.current += 1;
    setLabInspections([]);
    setHasFetchedLabInspections(false);
    setInspectionDetailModalOpen(false);
    setInspectionDetailData(null);
    setInspectionDetailError('');
    setInspectionDetailTarget(null);
  }, []);

  const clearSelectedLabEquipmentState = useCallback(() => {
    equipmentReqRef.current += 1;
    statsReqRef.current += 1;
    eqDetailReqRef.current += 1;
    setLabEquipment([]);
    setEquipmentStats(null);
    setHasFetchedEquipmentForSelection(false);
    setEqDetailModalOpen(false);
    setEqDetailData(null);
    setEqDetailError('');
    setEqDetailTargetId(null);
  }, []);

  const clearSelectedLabFaultState = useCallback(() => {
    labFaultReqRef.current += 1;
    labFaultSummaryReqRef.current += 1;
    faultDetailReqRef.current += 1;
    setLabFaultReports([]);
    setLabFaultCompleteSummary(null);
    setHasFetchedLabFaults(false);
    setFaultDetailModalOpen(false);
    setFaultDetailData(null);
    setFaultDetailError('');
    setFaultDetailTarget(null);
    setVerifyModalReport(null);
    setRejectModalReport(null);
    setResolveModalReport(null);
  }, []);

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
      setScheduleDateYmd((prev) => prev || getTodayYmdInTimezone(data.timezone));
    }
  }, []);

  const applyDashboardError = useCallback((err, hadExisting) => {
    const message = extractErrorMessage(err, 'Failed to load lab assistant dashboard.');
    setDashboardError(message);
    if (hadExisting) {
      setDashboardStale(true);
    }
    return message;
  }, []);

  const fetchDashboard = useCallback(
    async ({ isRefresh = false, showErrorToast = false } = {}) => {
      const hadExisting = Boolean(dashboardData);
      if (isRefresh || hadExisting) {
        setIsRefreshingDashboard(true);
      } else {
        setIsLoadingDashboard(true);
      }
      setDashboardError('');

      try {
        const responseBody = await getLabAssistantDashboard();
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

  // Initial mount fetch for Overview
  useEffect(() => {
    let active = true;
    getLabAssistantDashboard()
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

  const fetchAssignedLabs = useCallback(
    async ({ isRefresh = false, autoSelectFirst = false } = {}) => {
      if (isRefresh) {
        setIsRefreshingLabs(true);
      } else {
        setIsLoadingLabs(true);
      }
      setLabsError('');

      try {
        const responseBody = await getAssignedLaboratories();
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setAssignedLabs(list);
        setHasFetchedLabs(true);

        const currentSelection = selectedLabIdRef.current;
        const stillExists = list.some((lab) => lab._id === currentSelection);
        if (currentSelection && !stillExists) {
          clearSelectedLabEquipmentState();
          updateSelectedLabId(autoSelectFirst && list.length > 0 ? list[0]._id : '');
        } else if (!currentSelection && autoSelectFirst && list.length > 0) {
          updateSelectedLabId(list[0]._id);
        }

        const currentFaultLab = faultLabIdRef.current;
        const faultLabStillExists = list.some((lab) => lab._id === currentFaultLab);
        if (currentFaultLab && !faultLabStillExists) {
          clearSelectedLabFaultState();
          updateFaultLabId(autoSelectFirst && list.length > 0 ? list[0]._id : '');
        } else if (!currentFaultLab && autoSelectFirst && list.length > 0) {
          updateFaultLabId(list[0]._id);
        }

        const currentBookingLab = bookingLabIdRef.current;
        const bookingLabStillExists = list.some((lab) => lab._id === currentBookingLab);
        if (currentBookingLab && !bookingLabStillExists) {
          clearSelectedLabBookingState();
          updateBookingLabId(autoSelectFirst && list.length > 0 ? list[0]._id : '');
        } else if (!currentBookingLab && autoSelectFirst && list.length > 0) {
          updateBookingLabId(list[0]._id);
        }

        const currentInspectionLab = inspectionLabIdRef.current;
        const inspectionLabStillExists = list.some((lab) => lab._id === currentInspectionLab);
        if (currentInspectionLab && !inspectionLabStillExists) {
          clearSelectedLabInspectionState();
          updateInspectionLabId(autoSelectFirst && list.length > 0 ? list[0]._id : '');
        } else if (!currentInspectionLab && autoSelectFirst && list.length > 0) {
          updateInspectionLabId(list[0]._id);
        }

        return { ok: true, list };
      } catch (err) {
        const msg = extractErrorMessage(err, 'Failed to load assigned laboratories.');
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
    [
      addToast,
      clearSelectedLabBookingState,
      clearSelectedLabEquipmentState,
      clearSelectedLabFaultState,
      clearSelectedLabInspectionState,
      updateBookingLabId,
      updateFaultLabId,
      updateInspectionLabId,
      updateSelectedLabId,
    ]
  );

  const handleLabAccessLost = useCallback(
    async (labId, errorMessage) => {
      if (selectedLabIdRef.current === labId) {
        clearSelectedLabEquipmentState();
        updateSelectedLabId('');
        setEquipmentError(
          errorMessage || 'You no longer have access to the selected laboratory.'
        );
        setStatsError(
          errorMessage || 'Laboratory access is unavailable. Refreshing your assigned laboratories.'
        );
      }
      if (faultLabIdRef.current === labId) {
        clearSelectedLabFaultState();
        updateFaultLabId('');
        setLabFaultError(
          errorMessage || 'You no longer have access to the selected laboratory.'
        );
      }
      if (faultForm.laboratoryId === labId) {
        setFaultFormEquipments([]);
        setFaultForm((prev) => ({ ...prev, laboratoryId: '', equipmentId: '' }));
      }
      if (bookingLabIdRef.current === labId) {
        clearSelectedLabBookingState();
        updateBookingLabId('');
        setBookingsError(
          errorMessage || 'You no longer have access to the selected laboratory.'
        );
        setScheduleError(
          errorMessage || 'You no longer have access to the selected laboratory.'
        );
      }
      if (inspectionLabIdRef.current === labId) {
        clearSelectedLabInspectionState();
        updateInspectionLabId('');
        setLabInspectionsError(
          errorMessage || 'You no longer have access to the selected laboratory.'
        );
      }
      setConductLabId((prev) => (prev === labId ? '' : prev));
      addToast(
        'warning',
        'Laboratory Access Updated',
        errorMessage || 'Access to this laboratory was removed. Updating assigned laboratories.'
      );
      await fetchAssignedLabs({ isRefresh: true, autoSelectFirst: true });
    },
    [
      addToast,
      clearSelectedLabBookingState,
      clearSelectedLabEquipmentState,
      clearSelectedLabFaultState,
      clearSelectedLabInspectionState,
      faultForm.laboratoryId,
      fetchAssignedLabs,
      updateBookingLabId,
      updateFaultLabId,
      updateInspectionLabId,
      updateSelectedLabId,
    ]
  );

  const fetchLabEquipmentList = useCallback(
    async (labId, filters, { isRefresh = false } = {}) => {
      if (!labId) return { ok: false };
      const reqVersion = ++equipmentReqRef.current;

      if (isRefresh) {
        setIsRefreshingEquipment(true);
      } else {
        setIsLoadingEquipment(true);
      }
      setEquipmentError('');

      try {
        const responseBody = await getLaboratoryEquipment(labId, filters);
        // Prevent stale responses from previous laboratory or older filter queries
        if (reqVersion !== equipmentReqRef.current || selectedLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setLabEquipment(list);
        setHasFetchedEquipmentForSelection(true);
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== equipmentReqRef.current || selectedLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load laboratory equipment.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setEquipmentError(msg);
          setLabEquipment([]);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === equipmentReqRef.current) {
          setIsLoadingEquipment(false);
          setIsRefreshingEquipment(false);
        }
      }
    },
    [handleLabAccessLost]
  );

  const fetchLabEquipmentStatistics = useCallback(
    async (labId) => {
      if (!labId) return { ok: false };
      const reqVersion = ++statsReqRef.current;
      setIsLoadingStats(true);
      setStatsError('');

      try {
        const responseBody = await getLaboratoryEquipmentStats(labId);
        if (reqVersion !== statsReqRef.current || selectedLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        setEquipmentStats(responseBody?.data || null);
        return { ok: true };
      } catch (err) {
        if (reqVersion !== statsReqRef.current || selectedLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load equipment statistics.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setEquipmentStats(null);
          setStatsError(msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === statsReqRef.current) {
          setIsLoadingStats(false);
        }
      }
    },
    [handleLabAccessLost]
  );

  // Trigger equipment list + stats fetch whenever selectedLabId or filters change while in Equipment Monitoring
  useEffect(() => {
    if (activeSection !== 'equipment' || !selectedLabId) return;

    const timer = setTimeout(() => {
      fetchLabEquipmentList(selectedLabId, {
        category: eqCategoryFilter,
        status: eqStatusFilter,
        condition: eqConditionFilter,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    selectedLabId,
    eqCategoryFilter,
    eqStatusFilter,
    eqConditionFilter,
    fetchLabEquipmentList,
  ]);

  useEffect(() => {
    if (activeSection !== 'equipment' || !selectedLabId) return;

    const timer = setTimeout(() => {
      fetchLabEquipmentStatistics(selectedLabId);
    }, 0);

    return () => clearTimeout(timer);
  }, [activeSection, selectedLabId, fetchLabEquipmentStatistics]);

  const summarizeFaultCounts = useCallback((list) => {
    const counts = {
      total: list.length,
      pending: 0,
      verified: 0,
      inProgress: 0,
      resolved: 0,
      rejected: 0,
    };
    for (const item of list) {
      if (item.status === 'pending') counts.pending += 1;
      else if (item.status === 'verified') counts.verified += 1;
      else if (item.status === 'in_progress') counts.inProgress += 1;
      else if (item.status === 'resolved') counts.resolved += 1;
      else if (item.status === 'rejected') counts.rejected += 1;
    }
    return counts;
  }, []);

  const fetchLabFaultSummaryUnfiltered = useCallback(
    async (labId) => {
      if (!labId) return;
      const reqVersion = ++labFaultSummaryReqRef.current;
      try {
        const responseBody = await getLaboratoryFaultReports(labId);
        if (
          reqVersion !== labFaultSummaryReqRef.current ||
          faultLabIdRef.current !== labId
        ) {
          return;
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setLabFaultCompleteSummary(summarizeFaultCounts(list));
      } catch (err) {
        if (
          reqVersion !== labFaultSummaryReqRef.current ||
          faultLabIdRef.current !== labId
        ) {
          return;
        }
        const status = err?.response?.status;
        if (status === 403 || status === 404) {
          await handleLabAccessLost(
            labId,
            extractErrorMessage(err, 'You no longer have access to this laboratory.')
          );
        }
      }
    },
    [handleLabAccessLost, summarizeFaultCounts]
  );

  const fetchLabFaultReportsList = useCallback(
    async (labId, filters, { isRefresh = false, refreshSummary = true } = {}) => {
      if (!labId) return { ok: false };
      const reqVersion = ++labFaultReqRef.current;
      const hasBackendFilters =
        (filters?.status && filters.status !== 'all') ||
        (filters?.category && filters.category !== 'all') ||
        (filters?.severity && filters.severity !== 'all');

      if (isRefresh) {
        setIsRefreshingLabFaults(true);
      } else {
        setIsLoadingLabFaults(true);
      }
      setLabFaultError('');

      try {
        const responseBody = await getLaboratoryFaultReports(labId, filters);
        if (reqVersion !== labFaultReqRef.current || faultLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setLabFaultReports(list);
        setHasFetchedLabFaults(true);
        if (!hasBackendFilters) {
          setLabFaultCompleteSummary(summarizeFaultCounts(list));
        } else if (refreshSummary) {
          fetchLabFaultSummaryUnfiltered(labId);
        }
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== labFaultReqRef.current || faultLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load laboratory fault reports.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setLabFaultError(msg);
          setLabFaultReports([]);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === labFaultReqRef.current) {
          setIsLoadingLabFaults(false);
          setIsRefreshingLabFaults(false);
        }
      }
    },
    [fetchLabFaultSummaryUnfiltered, handleLabAccessLost, summarizeFaultCounts]
  );

  const fetchMyFaultSummaryUnfiltered = useCallback(async () => {
    const reqVersion = ++myFaultSummaryReqRef.current;
    try {
      const responseBody = await getMyFaultReports();
      if (reqVersion !== myFaultSummaryReqRef.current) return;
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setMyFaultCompleteSummary(summarizeFaultCounts(list));
    } catch {
      // Preserve existing summary if unfiltered background count fetch fails
    }
  }, [summarizeFaultCounts]);

  const fetchMyFaultReportsList = useCallback(
    async (filters, { isRefresh = false, refreshSummary = true } = {}) => {
      const reqVersion = ++myFaultReqRef.current;
      const hasBackendFilters =
        (filters?.status && filters.status !== 'all') ||
        (filters?.category && filters.category !== 'all') ||
        (filters?.severity && filters.severity !== 'all');

      if (isRefresh) {
        setIsRefreshingMyFaults(true);
      } else {
        setIsLoadingMyFaults(true);
      }
      setMyFaultError('');

      try {
        const responseBody = await getMyFaultReports(filters);
        if (reqVersion !== myFaultReqRef.current) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setMyFaultReports(list);
        setHasFetchedMyFaults(true);
        if (!hasBackendFilters) {
          setMyFaultCompleteSummary(summarizeFaultCounts(list));
        } else if (refreshSummary) {
          fetchMyFaultSummaryUnfiltered();
        }
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== myFaultReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load your submitted fault reports.');
        setMyFaultError(msg);
        setMyFaultReports([]);
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === myFaultReqRef.current) {
          setIsLoadingMyFaults(false);
          setIsRefreshingMyFaults(false);
        }
      }
    },
    [fetchMyFaultSummaryUnfiltered, summarizeFaultCounts]
  );

  const fetchFaultFormEquipmentOptions = useCallback(
    async (labId, preselectedEquipmentId = '') => {
      if (!labId) {
        setFaultFormEquipments([]);
        setFaultFormEquipmentsError('');
        return;
      }
      const reqVersion = ++faultFormEqReqRef.current;
      setIsLoadingFaultFormEquipments(true);
      setFaultFormEquipmentsError('');

      try {
        const responseBody = await getLaboratoryEquipment(labId);
        if (reqVersion !== faultFormEqReqRef.current) return;
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setFaultFormEquipments(list);
        if (preselectedEquipmentId) {
          const validTarget = list.find(
            (eq) => eq._id === preselectedEquipmentId && eq.status !== 'retired'
          );
          if (validTarget) {
            setFaultForm((prev) => ({
              ...prev,
              laboratoryId: labId,
              equipmentId: validTarget._id,
            }));
          }
        }
      } catch (err) {
        if (reqVersion !== faultFormEqReqRef.current) return;
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load equipment options for this lab.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setFaultFormEquipments([]);
          setFaultFormEquipmentsError(msg);
        }
      } finally {
        if (reqVersion === faultFormEqReqRef.current) {
          setIsLoadingFaultFormEquipments(false);
        }
      }
    },
    [handleLabAccessLost]
  );

  // Sync Laboratory Fault Reports whenever Fault Reports -> Laboratory Reports tab filters/lab change
  useEffect(() => {
    if (activeSection !== 'faults' || faultTab !== 'laboratory' || !faultLabId) return;

    const timer = setTimeout(() => {
      fetchLabFaultReportsList(faultLabId, {
        status: labFaultStatusFilter,
        category: labFaultCategoryFilter,
        severity: labFaultSeverityFilter,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    faultTab,
    faultLabId,
    labFaultStatusFilter,
    labFaultCategoryFilter,
    labFaultSeverityFilter,
    fetchLabFaultReportsList,
  ]);

  // Sync My Fault Reports whenever Fault Reports -> My Reports tab filters change
  useEffect(() => {
    if (activeSection !== 'faults' || faultTab !== 'my') return;

    const timer = setTimeout(() => {
      fetchMyFaultReportsList({
        status: myFaultStatusFilter,
        category: myFaultCategoryFilter,
        severity: myFaultSeverityFilter,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    faultTab,
    myFaultStatusFilter,
    myFaultCategoryFilter,
    myFaultSeverityFilter,
    fetchMyFaultReportsList,
  ]);

  // Sync equipment options for Report a Fault tab when its laboratory changes
  useEffect(() => {
    if (activeSection !== 'faults' || faultTab !== 'report' || !faultForm.laboratoryId) return;

    const timer = setTimeout(() => {
      fetchFaultFormEquipmentOptions(faultForm.laboratoryId, faultForm.equipmentId);
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    faultTab,
    faultForm.laboratoryId,
    faultForm.equipmentId,
    fetchFaultFormEquipmentOptions,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Booking Management Fetchers & Effects                                    */
  /* ------------------------------------------------------------------------ */

  const summarizeBookingCounts = useCallback((list) => {
    const counts = {
      total: list.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
      completed: 0,
    };
    for (const item of list) {
      if (item.status === 'pending') counts.pending += 1;
      else if (item.status === 'approved') counts.approved += 1;
      else if (item.status === 'rejected') counts.rejected += 1;
      else if (item.status === 'cancelled') counts.cancelled += 1;
      else if (item.status === 'completed') counts.completed += 1;
    }
    return counts;
  }, []);

  const fetchBookingSummaryUnfiltered = useCallback(
    async (labId) => {
      if (!labId) return;
      const reqVersion = ++bookingSummaryReqRef.current;
      try {
        const responseBody = await getLaboratoryBookings(labId);
        if (
          reqVersion !== bookingSummaryReqRef.current ||
          bookingLabIdRef.current !== labId
        ) {
          return;
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setBookingCompleteSummary(summarizeBookingCounts(list));
      } catch (err) {
        if (
          reqVersion !== bookingSummaryReqRef.current ||
          bookingLabIdRef.current !== labId
        ) {
          return;
        }
        const status = err?.response?.status;
        if (status === 403 || status === 404) {
          await handleLabAccessLost(
            labId,
            extractErrorMessage(err, 'You no longer have access to this laboratory.')
          );
        }
      }
    },
    [handleLabAccessLost, summarizeBookingCounts]
  );

  const fetchLabBookingsList = useCallback(
    async (labId, filters, { isRefresh = false, refreshSummary = true } = {}) => {
      if (!labId) return { ok: false };
      const reqVersion = ++bookingReqRef.current;
      const hasBackendFilters =
        (filters?.status && filters.status !== 'all') ||
        (filters?.bookingType && filters.bookingType !== 'all') ||
        Boolean(filters?.from) ||
        Boolean(filters?.to);

      if (isRefresh) {
        setIsRefreshingBookings(true);
      } else {
        setIsLoadingBookings(true);
      }
      setBookingsError('');

      try {
        const responseBody = await getLaboratoryBookings(labId, filters);
        if (reqVersion !== bookingReqRef.current || bookingLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setBookingList(list);
        setHasFetchedBookings(true);
        setBookingClockMs(Date.now());
        if (!hasBackendFilters) {
          setBookingCompleteSummary(summarizeBookingCounts(list));
        } else if (refreshSummary) {
          fetchBookingSummaryUnfiltered(labId);
        }
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== bookingReqRef.current || bookingLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load laboratory bookings.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setBookingsError(msg);
          setBookingList([]);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === bookingReqRef.current) {
          setIsLoadingBookings(false);
          setIsRefreshingBookings(false);
        }
      }
    },
    [fetchBookingSummaryUnfiltered, handleLabAccessLost, summarizeBookingCounts]
  );

  const fetchApprovedSchedule = useCallback(
    async (labId, dateYmd, tz, { isRefresh = false } = {}) => {
      if (!labId || !dateYmd) return { ok: false };
      const reqVersion = ++scheduleReqRef.current;

      if (isRefresh) {
        setIsRefreshingSchedule(true);
      } else {
        setIsLoadingSchedule(true);
      }
      setScheduleError('');

      const bounds = buildTimezoneDateBounds(dateYmd, dateYmd, tz);

      try {
        const responseBody = await getLaboratoryBookings(labId, {
          status: 'approved',
          from: bounds.from,
          to: bounds.to,
        });
        if (reqVersion !== scheduleReqRef.current || bookingLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        const sorted = [...list].sort(
          (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
        );
        setScheduleBookings(sorted);
        setHasFetchedSchedule(true);
        return { ok: true, list: sorted };
      } catch (err) {
        if (reqVersion !== scheduleReqRef.current || bookingLabIdRef.current !== labId) {
          return { ok: false, stale: true };
        }
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load approved laboratory schedule.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setScheduleError(msg);
          setScheduleBookings([]);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === scheduleReqRef.current) {
          setIsLoadingSchedule(false);
          setIsRefreshingSchedule(false);
        }
      }
    },
    [handleLabAccessLost]
  );

  // Sync Bookings list whenever All Bookings or Pending Requests tab is active
  useEffect(() => {
    if (
      activeSection !== 'bookings' ||
      (bookingTab !== 'all' && bookingTab !== 'pending') ||
      !bookingLabId
    ) {
      return;
    }

    const effectiveStatus = bookingTab === 'pending' ? 'pending' : bookingStatusFilter;
    const { from, to } = buildTimezoneDateBounds(
      bookingFromDate,
      bookingToDate,
      collegeTimezone
    );

    const timer = setTimeout(() => {
      fetchLabBookingsList(bookingLabId, {
        status: effectiveStatus,
        bookingType: bookingTypeFilter,
        from,
        to,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    bookingTab,
    bookingLabId,
    bookingStatusFilter,
    bookingTypeFilter,
    bookingFromDate,
    bookingToDate,
    collegeTimezone,
    fetchLabBookingsList,
  ]);

  // Sync Approved Schedule whenever Schedule tab is active
  useEffect(() => {
    if (activeSection !== 'bookings' || bookingTab !== 'schedule' || !bookingLabId) return;

    const timer = setTimeout(() => {
      fetchApprovedSchedule(bookingLabId, scheduleDateYmd, collegeTimezone);
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    bookingTab,
    bookingLabId,
    scheduleDateYmd,
    collegeTimezone,
    fetchApprovedSchedule,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Laboratory Inspections Fetchers & Effects                                */
  /* ------------------------------------------------------------------------ */

  const fetchLabInspectionsList = useCallback(
    async (labId, filters, { isRefresh = false } = {}) => {
      if (!labId) return { ok: false };
      const reqVersion = ++labInspectionsReqRef.current;

      if (isRefresh) {
        setIsRefreshingLabInspections(true);
      } else {
        setIsLoadingLabInspections(true);
      }
      setLabInspectionsError('');

      try {
        const responseBody = await getLaboratoryInspections(labId, filters);
        if (
          reqVersion !== labInspectionsReqRef.current ||
          inspectionLabIdRef.current !== labId
        ) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setLabInspections(list);
        setHasFetchedLabInspections(true);
        return { ok: true, list };
      } catch (err) {
        if (
          reqVersion !== labInspectionsReqRef.current ||
          inspectionLabIdRef.current !== labId
        ) {
          return { ok: false, stale: true };
        }
        const status = err?.response?.status;
        const msg = extractErrorMessage(err, 'Failed to load laboratory inspections.');
        if (status === 403 || status === 404) {
          await handleLabAccessLost(labId, msg);
        } else {
          setLabInspectionsError(msg);
          setLabInspections([]);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === labInspectionsReqRef.current) {
          setIsLoadingLabInspections(false);
          setIsRefreshingLabInspections(false);
        }
      }
    },
    [handleLabAccessLost]
  );

  const fetchMyInspectionsList = useCallback(
    async (filters, { isRefresh = false } = {}) => {
      const reqVersion = ++myInspectionsReqRef.current;

      if (isRefresh) {
        setIsRefreshingMyInspections(true);
      } else {
        setIsLoadingMyInspections(true);
      }
      setMyInspectionsError('');

      try {
        const responseBody = await getMyInspections(filters);
        if (reqVersion !== myInspectionsReqRef.current) {
          return { ok: false, stale: true };
        }
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setMyInspections(list);
        setHasFetchedMyInspections(true);
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== myInspectionsReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load your personal inspection records.');
        setMyInspectionsError(msg);
        setMyInspections([]);
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === myInspectionsReqRef.current) {
          setIsLoadingMyInspections(false);
          setIsRefreshingMyInspections(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (activeSection !== 'inspections' || inspectionTab !== 'history' || !inspectionLabId) {
      return;
    }

    const { from, to } = buildTimezoneDateBounds(
      historyFromDate,
      historyToDate,
      collegeTimezone
    );

    const timer = setTimeout(() => {
      fetchLabInspectionsList(inspectionLabId, {
        overallStatus: historyOverallStatusFilter,
        inspectionType: historyTypeFilter,
        followUpRequired: historyFollowUpFilter,
        from,
        to,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    inspectionTab,
    inspectionLabId,
    historyOverallStatusFilter,
    historyTypeFilter,
    historyFollowUpFilter,
    historyFromDate,
    historyToDate,
    collegeTimezone,
    fetchLabInspectionsList,
  ]);

  useEffect(() => {
    if (activeSection !== 'inspections' || inspectionTab !== 'my') return;

    const { from, to } = buildTimezoneDateBounds(
      myInspFromDate,
      myInspToDate,
      collegeTimezone
    );

    const timer = setTimeout(() => {
      fetchMyInspectionsList({
        overallStatus: myInspOverallStatusFilter,
        inspectionType: myInspTypeFilter,
        followUpRequired: myInspFollowUpFilter,
        from,
        to,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    inspectionTab,
    myInspOverallStatusFilter,
    myInspTypeFilter,
    myInspFollowUpFilter,
    myInspFromDate,
    myInspToDate,
    collegeTimezone,
    fetchMyInspectionsList,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Procurement Requests & Low-Stock Inventory Fetchers                      */
  /* ------------------------------------------------------------------------ */

  const computeProcurementCounts = useCallback((list) => {
    const counts = {
      total: list.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      ordered: 0,
      partially_received: 0,
      received: 0,
      cancelled: 0,
    };
    list.forEach((req) => {
      if (Object.prototype.hasOwnProperty.call(counts, req.status)) {
        counts[req.status] += 1;
      }
    });
    return counts;
  }, []);

  const fetchLowStockList = useCallback(
    async ({ isRefresh = false } = {}) => {
      const reqVersion = ++lowStockReqRef.current;
      if (isRefresh) {
        setIsRefreshingLowStock(true);
      } else {
        setIsLoadingLowStock(true);
      }
      setLowStockError('');

      try {
        const responseBody = await getLowStockItems();
        if (reqVersion !== lowStockReqRef.current) return { ok: false, stale: true };
        const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
        setLowStockItems(list);
        setHasFetchedLowStock(true);
        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== lowStockReqRef.current) return { ok: false, stale: true };
        const msg = extractErrorMessage(err, 'Failed to load low-stock inventory items.');
        setLowStockError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === lowStockReqRef.current) {
          setIsLoadingLowStock(false);
          setIsRefreshingLowStock(false);
        }
      }
    },
    [addToast]
  );

  const fetchActiveInventoryCatalog = useCallback(async () => {
    setIsLoadingActiveInventory(true);
    setActiveInventoryError('');

    try {
      const responseBody = await getInventoryItems({ isActive: true });
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setActiveInventoryItems(list);
      setHasFetchedActiveInventory(true);
      return { ok: true, list };
    } catch (err) {
      const msg = extractErrorMessage(err, 'Failed to load active inventory catalog.');
      setActiveInventoryError(msg);
      return { ok: false, message: msg };
    } finally {
      setIsLoadingActiveInventory(false);
    }
  }, []);

  const fetchMyProcurementRequests = useCallback(
    async (filters, { isRefresh = false, alsoRefreshUnfiltered = false } = {}) => {
      const reqVersion = ++procurementReqRef.current;
      if (isRefresh) {
        setIsRefreshingProcurements(true);
      } else {
        setIsLoadingProcurements(true);
      }
      setProcurementsError('');

      const activeFilters = filters || {};
      const isUnfiltered = !activeFilters.status || activeFilters.status === 'all';

      try {
        const [filteredResp, unfilteredResp] = await Promise.all([
          getProcurementRequests(activeFilters),
          !isUnfiltered && alsoRefreshUnfiltered
            ? getProcurementRequests()
            : Promise.resolve(null),
        ]);

        if (reqVersion !== procurementReqRef.current) {
          return { ok: false, stale: true };
        }

        const list = Array.isArray(filteredResp?.data) ? filteredResp.data : [];
        setProcurementRequests(list);
        setHasFetchedProcurements(true);

        if (isUnfiltered) {
          setUnfilteredProcurementCounts(computeProcurementCounts(list));
        } else if (unfilteredResp) {
          const allList = Array.isArray(unfilteredResp?.data) ? unfilteredResp.data : [];
          setUnfilteredProcurementCounts(computeProcurementCounts(allList));
        }

        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== procurementReqRef.current) {
          return { ok: false, stale: true };
        }
        const msg = extractErrorMessage(err, 'Failed to load your procurement requests.');
        setProcurementsError(msg);
        if (isRefresh) {
          addToast('error', 'Refresh Failed', msg);
        }
        return { ok: false, message: msg };
      } finally {
        if (reqVersion === procurementReqRef.current) {
          setIsLoadingProcurements(false);
          setIsRefreshingProcurements(false);
        }
      }
    },
    [addToast, computeProcurementCounts]
  );

  // Sync procurement data when section or status filter changes
  useEffect(() => {
    if (activeSection !== 'procurement') return;

    const timer = setTimeout(() => {
      if (!hasFetchedLowStock && !isLoadingLowStock) {
        fetchLowStockList();
      }
      fetchMyProcurementRequests(
        { status: procurementStatusFilter },
        { alsoRefreshUnfiltered: unfilteredProcurementCounts === null }
      );
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    fetchLowStockList,
    fetchMyProcurementRequests,
    hasFetchedLowStock,
    isLoadingLowStock,
    procurementStatusFilter,
    unfilteredProcurementCounts,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Navigation & Action Handlers                                             */
  /* ------------------------------------------------------------------------ */

  const isInspectionFormDirty = useMemo(
    () =>
      inspectionType !== 'routine' ||
      inspectionGeneralRemarks.trim() !== '' ||
      inspectionChecklist.some(
        (item) => item.status !== '' || String(item.remarks || '').trim() !== ''
      ),
    [inspectionType, inspectionGeneralRemarks, inspectionChecklist]
  );

  const resetInspectionForm = useCallback((nextLabId) => {
    setInspectionType('routine');
    setInspectionChecklist(createInitialInspectionChecklist());
    setInspectionGeneralRemarks('');
    setInspectionFormErrors({});
    setInspectionSubmitError('');
    setConfirmInspectionOpen(false);
    if (nextLabId !== undefined) {
      setConductLabId(nextLabId);
    }
  }, []);

  const guardUnsavedInspection = useCallback(
    (actionFn) => {
      if (
        activeSection === 'inspections' &&
        inspectionTab === 'conduct' &&
        isInspectionFormDirty
      ) {
        pendingDiscardActionRef.current = actionFn;
        setPendingDiscardModalOpen(true);
        return;
      }
      actionFn();
    },
    [activeSection, inspectionTab, isInspectionFormDirty]
  );

  const confirmDiscardInspection = () => {
    const pendingFn = pendingDiscardActionRef.current;
    pendingDiscardActionRef.current = null;
    setPendingDiscardModalOpen(false);
    resetInspectionForm();
    if (typeof pendingFn === 'function') {
      pendingFn();
    }
  };

  const applySectionSelection = (sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'overview') {
      if (!hasFetchedDashboard && !isLoadingDashboard) {
        fetchDashboard();
      } else if (hasFetchedDashboard && !isLoadingDashboard && !isRefreshingDashboard) {
        fetchDashboard({ isRefresh: true });
      }
    } else if (sectionId === 'laboratories') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchAssignedLabs();
      }
    } else if (sectionId === 'equipment') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchAssignedLabs({ autoSelectFirst: true });
      } else if (!selectedLabIdRef.current && assignedLabs.length > 0) {
        updateSelectedLabId(assignedLabs[0]._id);
      }
    } else if (sectionId === 'faults') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchAssignedLabs({ autoSelectFirst: true });
      } else if (!faultLabIdRef.current && assignedLabs.length > 0) {
        updateFaultLabId(assignedLabs[0]._id);
      }
      if (!faultForm.laboratoryId && assignedLabs.length > 0) {
        setFaultForm((prev) => ({ ...prev, laboratoryId: assignedLabs[0]._id }));
      }
    } else if (sectionId === 'bookings') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchAssignedLabs({ autoSelectFirst: true });
      } else if (!bookingLabIdRef.current && assignedLabs.length > 0) {
        updateBookingLabId(assignedLabs[0]._id);
      }
    } else if (sectionId === 'inspections') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchAssignedLabs({ autoSelectFirst: true }).then((res) => {
          if (res?.ok && res.list?.length > 0) {
            setConductLabId((prev) => prev || res.list[0]._id);
          }
        });
      } else {
        if (!inspectionLabIdRef.current && assignedLabs.length > 0) {
          updateInspectionLabId(assignedLabs[0]._id);
        }
        if (!conductLabId && assignedLabs.length > 0) {
          setConductLabId(assignedLabs[0]._id);
        }
      }
    } else if (sectionId === 'procurement') {
      if (!hasFetchedLowStock && !isLoadingLowStock) {
        fetchLowStockList();
      }
    }
  };

  const handleSelectSection = (sectionId) => {
    if (sectionId === activeSection) return;
    guardUnsavedInspection(() => applySectionSelection(sectionId));
  };

  const handleBookingLabDropdownChange = (nextLabId) => {
    if (nextLabId === bookingLabIdRef.current) return;
    clearSelectedLabBookingState();
    setBookingsError('');
    setScheduleError('');
    updateBookingLabId(nextLabId);
  };

  const handleInspectionHistoryLabChange = (nextLabId) => {
    if (nextLabId === inspectionLabIdRef.current) return;
    clearSelectedLabInspectionState();
    setLabInspectionsError('');
    updateInspectionLabId(nextLabId);
  };

  const handleConductInspectionLabChange = (nextLabId) => {
    if (nextLabId === conductLabId) return;
    if (isInspectionFormDirty) {
      pendingDiscardActionRef.current = () => {
        resetInspectionForm(nextLabId);
        setLastSubmittedInspectionResult(null);
      };
      setPendingDiscardModalOpen(true);
      return;
    }
    setConductLabId(nextLabId);
    setLastSubmittedInspectionResult(null);
    if (inspectionFormErrors.laboratoryId) {
      setInspectionFormErrors((prev) => {
        const next = { ...prev };
        delete next.laboratoryId;
        return next;
      });
    }
  };

  const handleInspectionTabChange = (nextTab) => {
    if (nextTab === inspectionTab) return;
    if (inspectionTab === 'conduct' && isInspectionFormDirty) {
      pendingDiscardActionRef.current = () => setInspectionTab(nextTab);
      setPendingDiscardModalOpen(true);
      return;
    }
    setInspectionTab(nextTab);
  };

  const navigateToPendingBookings = () => {
    setBookingTab('pending');
    setBookingTypeFilter('all');
    setBookingFromDate('');
    setBookingToDate('');
    setBookingSearch('');
    applySectionSelection('bookings');
  };

  const navigateToConductInspection = (labId) => {
    setInspectionTab('conduct');
    setLastSubmittedInspectionResult(null);
    setInspectionFormErrors({});
    setInspectionSubmitError('');
    if (labId) {
      setConductLabId(labId);
    }
    applySectionSelection('inspections');
  };

  const refreshAfterBookingMutation = useCallback(
    async (labId) => {
      const effectiveStatus = bookingTab === 'pending' ? 'pending' : bookingStatusFilter;
      const { from, to } = buildTimezoneDateBounds(
        bookingFromDate,
        bookingToDate,
        collegeTimezone
      );
      const tasks = [
        fetchDashboard({ isRefresh: true }),
        fetchLabBookingsList(
          labId,
          {
            status: effectiveStatus,
            bookingType: bookingTypeFilter,
            from,
            to,
          },
          { isRefresh: true }
        ),
        fetchApprovedSchedule(labId, scheduleDateYmd, collegeTimezone, { isRefresh: true }),
      ];
      await Promise.allSettled(tasks);
    },
    [
      bookingFromDate,
      bookingStatusFilter,
      bookingTab,
      bookingToDate,
      bookingTypeFilter,
      collegeTimezone,
      fetchApprovedSchedule,
      fetchDashboard,
      fetchLabBookingsList,
      scheduleDateYmd,
    ]
  );

  const assignedLabIdSet = useMemo(
    () => new Set(assignedLabs.map((lab) => String(lab._id))),
    [assignedLabs]
  );

  const openApproveBookingModal = useCallback(
    (booking) => {
      const nowMs = Date.now();
      const startMs = new Date(booking.startTime).getTime();
      if (!Number.isFinite(startMs) || startMs <= nowMs) {
        setBookingClockMs(nowMs);
        addToast(
          'warning',
          'Start Time Passed',
          'This pending booking cannot be approved because its scheduled start time has already passed.'
        );
        return;
      }
      setApproveModalBooking(booking);
      setApproveReviewNotes('');
      setApproveError('');
    },
    [addToast]
  );

  const handleConfirmApproveBooking = async (e) => {
    e.preventDefault();
    if (!approveModalBooking || isApprovingBooking) return;

    const labId = getFaultLabInfo(approveModalBooking).id || bookingLabIdRef.current;
    if (!labId) return;

    const trimmedNotes = approveReviewNotes.trim();
    if (trimmedNotes.length > 1000) {
      setApproveError('Review notes must not exceed 1000 characters.');
      return;
    }

    setIsApprovingBooking(true);
    setApproveError('');

    try {
      const responseBody = await approveBooking(labId, approveModalBooking._id, {
        ...(trimmedNotes ? { reviewNotes: trimmedNotes } : {}),
      });
      const updated = responseBody?.data || null;
      const successMsg = responseBody?.message || 'Booking approved successfully.';

      setApproveModalBooking(null);
      if (detailBooking?._id === approveModalBooking._id && updated) {
        setDetailBooking(updated);
      }

      await refreshAfterBookingMutation(labId);
      addToast('success', 'Booking Approved', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to approve booking request.');
      setApproveError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(labId, msg);
      } else if (status === 409) {
        addToast('error', 'Approval Conflict', msg);
        await refreshAfterBookingMutation(labId);
      }
    } finally {
      setIsApprovingBooking(false);
    }
  };

  const openRejectBookingModal = (booking) => {
    setRejectModalBooking(booking);
    setRejectBookingNotes('');
    setRejectBookingError('');
  };

  const handleConfirmRejectBooking = async (e) => {
    e.preventDefault();
    if (!rejectModalBooking || isRejectingBooking) return;

    const labId = getFaultLabInfo(rejectModalBooking).id || bookingLabIdRef.current;
    if (!labId) return;

    const trimmedNotes = rejectBookingNotes.trim();
    if (!trimmedNotes) {
      setRejectBookingError('A rejection reason is required.');
      return;
    }
    if (trimmedNotes.length < 5 || trimmedNotes.length > 1000) {
      setRejectBookingError('Rejection reason must be between 5 and 1000 characters.');
      return;
    }

    setIsRejectingBooking(true);
    setRejectBookingError('');

    try {
      const responseBody = await rejectBooking(labId, rejectModalBooking._id, {
        reviewNotes: trimmedNotes,
      });
      const updated = responseBody?.data || null;
      const successMsg = responseBody?.message || 'Booking rejected successfully.';

      setRejectModalBooking(null);
      if (detailBooking?._id === rejectModalBooking._id && updated) {
        setDetailBooking(updated);
      }

      await refreshAfterBookingMutation(labId);
      addToast('success', 'Booking Rejected', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to reject booking request.');
      setRejectBookingError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(labId, msg);
      } else if (status === 409) {
        addToast('error', 'Rejection Conflict', msg);
        await refreshAfterBookingMutation(labId);
      }
    } finally {
      setIsRejectingBooking(false);
    }
  };

  const handleChecklistItemChange = (category, field, value) => {
    setInspectionChecklist((prev) =>
      prev.map((item) => (item.category === category ? { ...item, [field]: value } : item))
    );
    setInspectionFormErrors((prev) => {
      if (!prev.items?.[category] && !prev.checklist) return prev;
      const next = { ...prev };
      if (next.items) {
        const nextItems = { ...next.items };
        delete nextItems[category];
        if (Object.keys(nextItems).length === 0) {
          delete next.items;
        } else {
          next.items = nextItems;
        }
      }
      delete next.checklist;
      return next;
    });
    if (inspectionSubmitError) setInspectionSubmitError('');
  };

  const handlePrepareInspectionConfirm = (e) => {
    e.preventDefault();
    if (isSubmittingInspection) return;

    const validationErrors = validateInspectionForm(
      conductLabId,
      inspectionType,
      inspectionChecklist,
      inspectionGeneralRemarks
    );
    if (Object.keys(validationErrors).length > 0) {
      setInspectionFormErrors(validationErrors);
      return;
    }

    setInspectionFormErrors({});
    setInspectionSubmitError('');
    setConfirmInspectionOpen(true);
  };

  const handleConfirmSubmitInspection = async () => {
    if (isSubmittingInspection || !conductLabId) return;

    const payload = {
      inspectionType,
      checklist: inspectionChecklist.map((entry) => ({
        category: entry.category,
        status: entry.status,
        remarks: String(entry.remarks || '').trim(),
      })),
      generalRemarks: inspectionGeneralRemarks.trim(),
    };

    const targetLabId = conductLabId;
    setIsSubmittingInspection(true);
    setInspectionSubmitError('');

    try {
      const responseBody = await createInspection(targetLabId, payload);
      const created = responseBody?.data || null;
      const successMsg =
        responseBody?.message || 'Laboratory inspection recorded successfully.';

      setConfirmInspectionOpen(false);
      setLastSubmittedInspectionResult({
        overallStatus: created?.overallStatus || null,
        followUpRequired: Boolean(created?.followUpRequired),
        inspectedAt: created?.inspectedAt || created?.createdAt || null,
        laboratoryName:
          assignedLabs.find((lab) => lab._id === targetLabId)?.name || 'Selected Laboratory',
        message: successMsg,
      });
      resetInspectionForm(targetLabId);

      const tasks = [fetchDashboard({ isRefresh: true })];
      if (hasFetchedLabInspections && inspectionLabIdRef.current === targetLabId) {
        const { from, to } = buildTimezoneDateBounds(
          historyFromDate,
          historyToDate,
          collegeTimezone
        );
        tasks.push(
          fetchLabInspectionsList(
            targetLabId,
            {
              overallStatus: historyOverallStatusFilter,
              inspectionType: historyTypeFilter,
              followUpRequired: historyFollowUpFilter,
              from,
              to,
            },
            { isRefresh: true }
          )
        );
      }
      if (hasFetchedMyInspections) {
        const { from, to } = buildTimezoneDateBounds(
          myInspFromDate,
          myInspToDate,
          collegeTimezone
        );
        tasks.push(
          fetchMyInspectionsList(
            {
              overallStatus: myInspOverallStatusFilter,
              inspectionType: myInspTypeFilter,
              followUpRequired: myInspFollowUpFilter,
              from,
              to,
            },
            { isRefresh: true }
          )
        );
      }
      await Promise.allSettled(tasks);

      addToast('success', 'Inspection Recorded', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to submit laboratory inspection.');
      setConfirmInspectionOpen(false);
      setInspectionSubmitError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(targetLabId, msg);
      } else if (status === 409) {
        addToast('error', 'Inspection Conflict', msg);
        await fetchDashboard({ isRefresh: true });
      }
    } finally {
      setIsSubmittingInspection(false);
    }
  };

  const openInspectionDetailsModal = async (inspection, sourceTab = 'history') => {
    if (!inspection) return;
    const reqVersion = ++inspectionDetailReqRef.current;
    const labId = getFaultLabInfo(inspection).id || inspectionLabIdRef.current;
    const isLabAssigned = Boolean(labId && assignedLabIdSet.has(String(labId)));

    setInspectionDetailTarget(inspection);
    setInspectionDetailSource(sourceTab);
    setInspectionDetailLabAssigned(isLabAssigned);
    setInspectionDetailError('');
    setInspectionDetailModalOpen(true);

    // For My Inspections from a lab no longer assigned, display the returned checklist without unauthorized request
    if (sourceTab === 'my' && !isLabAssigned) {
      setInspectionDetailData(inspection);
      setIsLoadingInspectionDetail(false);
      return;
    }

    if (!labId) {
      setInspectionDetailData(inspection);
      setIsLoadingInspectionDetail(false);
      return;
    }

    setInspectionDetailData(null);
    setIsLoadingInspectionDetail(true);

    try {
      const responseBody = await getInspectionDetails(labId, inspection._id);
      if (reqVersion !== inspectionDetailReqRef.current) return;
      setInspectionDetailData(responseBody?.data || inspection);
    } catch (err) {
      if (reqVersion !== inspectionDetailReqRef.current) return;
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to load inspection details.');
      if (status === 403 && sourceTab === 'my') {
        setInspectionDetailLabAssigned(false);
        setInspectionDetailData(inspection);
        await fetchAssignedLabs({ isRefresh: true });
      } else if (status === 403 || status === 404) {
        setInspectionDetailError(msg);
        await handleLabAccessLost(labId, msg);
      } else {
        setInspectionDetailError(msg);
      }
    } finally {
      if (reqVersion === inspectionDetailReqRef.current) {
        setIsLoadingInspectionDetail(false);
      }
    }
  };

  const navigateToFaultsWithStatus = (status) => {
    setFaultTab('laboratory');
    setLabFaultSearch('');
    setLabFaultCategoryFilter('all');
    setLabFaultSeverityFilter('all');
    setLabFaultStatusFilter(status);
    handleSelectSection('faults');
  };

  const openReportFaultForEquipment = useCallback((labId, equipmentObj) => {
    if (!labId || !equipmentObj || equipmentObj.status === 'retired') return;
    setEqDetailModalOpen(false);
    setFaultForm({
      ...INITIAL_FAULT_FORM,
      laboratoryId: labId,
      equipmentId: equipmentObj._id,
    });
    setFaultFormErrors({});
    setFaultFormSubmitError('');
    setFaultTab('report');
    setActiveSection('faults');
  }, []);

  const handleFaultLaboratoryDropdownChange = (nextLabId) => {
    if (nextLabId === faultLabIdRef.current) return;
    clearSelectedLabFaultState();
    setLabFaultError('');
    updateFaultLabId(nextLabId);
  };

  const handleFaultFormFieldChange = (field, value) => {
    if (field === 'laboratoryId') {
      setFaultForm((prev) => ({ ...prev, laboratoryId: value, equipmentId: '' }));
      setFaultFormEquipments([]);
      setFaultFormEquipmentsError('');
      setFaultFormErrors((prev) => {
        const next = { ...prev };
        delete next.laboratoryId;
        delete next.equipmentId;
        return next;
      });
    } else {
      setFaultForm((prev) => ({ ...prev, [field]: value }));
      if (faultFormErrors[field]) {
        setFaultFormErrors((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
    }
    if (faultFormSubmitError) setFaultFormSubmitError('');
  };

  const handleSubmitFaultReport = async (e) => {
    e.preventDefault();
    if (isSubmittingFault) return;

    const validationErrors = validateFaultSubmissionForm(faultForm);
    if (Object.keys(validationErrors).length > 0) {
      setFaultFormErrors(validationErrors);
      return;
    }

    const selectedEq = faultFormEquipments.find((eq) => eq._id === faultForm.equipmentId);
    if (selectedEq?.status === 'retired') {
      setFaultFormErrors((prev) => ({
        ...prev,
        equipmentId: 'Retired equipment cannot be selected for a fault report.',
      }));
      return;
    }

    const payload = {
      equipmentId: faultForm.equipmentId,
      title: faultForm.title.trim(),
      description: faultForm.description.trim(),
      category: faultForm.category,
      reportedSeverity: faultForm.reportedSeverity,
    };

    const submittedLabId = faultForm.laboratoryId;
    setIsSubmittingFault(true);
    setFaultFormSubmitError('');

    try {
      const responseBody = await createFaultReport(payload);
      const successMsg =
        responseBody?.message ||
        'Fault report submitted as pending. Equipment status remains unchanged until verified.';

      setFaultForm({
        ...INITIAL_FAULT_FORM,
        laboratoryId: submittedLabId,
      });
      setFaultFormErrors({});

      // Refresh relevant fault lists and dashboard overview statistics
      const refreshes = [fetchDashboard({ isRefresh: true })];
      if (faultLabIdRef.current === submittedLabId || !faultLabIdRef.current) {
        if (!faultLabIdRef.current) updateFaultLabId(submittedLabId);
        refreshes.push(
          fetchLabFaultReportsList(
            submittedLabId,
            {
              status: labFaultStatusFilter,
              category: labFaultCategoryFilter,
              severity: labFaultSeverityFilter,
            },
            { isRefresh: true }
          )
        );
      }
      if (hasFetchedMyFaults) {
        refreshes.push(
          fetchMyFaultReportsList(
            {
              status: myFaultStatusFilter,
              category: myFaultCategoryFilter,
              severity: myFaultSeverityFilter,
            },
            { isRefresh: true }
          )
        );
      }
      await Promise.allSettled(refreshes);

      addToast('success', 'Fault Report Submitted', successMsg);
      setFaultTab('laboratory');
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to submit fault report.');
      setFaultFormSubmitError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(submittedLabId, msg);
      } else if (status === 409) {
        await fetchFaultFormEquipmentOptions(submittedLabId);
      }
    } finally {
      setIsSubmittingFault(false);
    }
  };

  const openFaultReportDetailsModal = async (report, sourceTab = 'laboratory') => {
    if (!report) return;
    const reqVersion = ++faultDetailReqRef.current;
    const reportLabId = getFaultLabInfo(report).id || faultLabIdRef.current;
    const isLabAssigned = Boolean(reportLabId && assignedLabIdSet.has(String(reportLabId)));

    setFaultDetailTarget(report);
    setFaultDetailSource(sourceTab);
    setFaultDetailLabAssigned(isLabAssigned);
    setFaultDetailError('');
    setFaultDetailModalOpen(true);

    // For personal reports whose laboratory is no longer assigned, avoid unauthorized lab detail requests
    if (sourceTab === 'my' && !isLabAssigned) {
      setFaultDetailData(report);
      setIsLoadingFaultDetail(false);
      return;
    }

    if (!reportLabId) {
      setFaultDetailData(report);
      setIsLoadingFaultDetail(false);
      return;
    }

    setFaultDetailData(null);
    setIsLoadingFaultDetail(true);

    try {
      const responseBody = await getLaboratoryFaultReportDetails(reportLabId, report._id);
      if (reqVersion !== faultDetailReqRef.current) return;
      setFaultDetailData(responseBody?.data || report);
    } catch (err) {
      if (reqVersion !== faultDetailReqRef.current) return;
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to load fault report details.');
      if (status === 403 && sourceTab === 'my') {
        // Fallback safely to personal report fields if lab access was just revoked
        setFaultDetailLabAssigned(false);
        setFaultDetailData(report);
        await fetchAssignedLabs({ isRefresh: true });
      } else if (status === 403 || status === 404) {
        setFaultDetailError(msg);
        await handleLabAccessLost(reportLabId, msg);
      } else {
        setFaultDetailError(msg);
      }
    } finally {
      if (reqVersion === faultDetailReqRef.current) {
        setIsLoadingFaultDetail(false);
      }
    }
  };

  const refreshAfterFaultMutation = useCallback(
    async (labId, includeEquipment = false) => {
      const tasks = [
        fetchDashboard({ isRefresh: true }),
        fetchLabFaultReportsList(
          labId,
          {
            status: labFaultStatusFilter,
            category: labFaultCategoryFilter,
            severity: labFaultSeverityFilter,
          },
          { isRefresh: true }
        ),
      ];

      if (hasFetchedMyFaults) {
        tasks.push(
          fetchMyFaultReportsList(
            {
              status: myFaultStatusFilter,
              category: myFaultCategoryFilter,
              severity: myFaultSeverityFilter,
            },
            { isRefresh: true }
          )
        );
      }

      if (includeEquipment && selectedLabIdRef.current === labId) {
        tasks.push(
          fetchLabEquipmentList(
            labId,
            {
              category: eqCategoryFilter,
              status: eqStatusFilter,
              condition: eqConditionFilter,
            },
            { isRefresh: true }
          ),
          fetchLabEquipmentStatistics(labId)
        );
      }

      await Promise.allSettled(tasks);
    },
    [
      eqCategoryFilter,
      eqConditionFilter,
      eqStatusFilter,
      fetchDashboard,
      fetchLabEquipmentList,
      fetchLabEquipmentStatistics,
      fetchLabFaultReportsList,
      fetchMyFaultReportsList,
      hasFetchedMyFaults,
      labFaultCategoryFilter,
      labFaultSeverityFilter,
      labFaultStatusFilter,
      myFaultCategoryFilter,
      myFaultSeverityFilter,
      myFaultStatusFilter,
    ]
  );

  const openVerifyModal = (report) => {
    const initialSeverity = FAULT_SEVERITIES.some((s) => s.value === report.reportedSeverity)
      ? report.reportedSeverity
      : 'medium';
    setVerifyModalReport(report);
    setVerifySeverity(initialSeverity);
    setVerifyNotes('');
    setVerifyError('');
  };

  const handleConfirmVerifyFault = async (e) => {
    e.preventDefault();
    if (!verifyModalReport || isVerifyingFault) return;

    const labId = getFaultLabInfo(verifyModalReport).id || faultLabIdRef.current;
    if (!labId) return;

    if (!FAULT_SEVERITIES.some((s) => s.value === verifySeverity)) {
      setVerifyError('Select a valid verified severity.');
      return;
    }

    const trimmedNotes = verifyNotes.trim();
    if (trimmedNotes.length > 1000) {
      setVerifyError('Review notes must not exceed 1000 characters.');
      return;
    }

    setIsVerifyingFault(true);
    setVerifyError('');

    try {
      const responseBody = await verifyFaultReport(labId, verifyModalReport._id, {
        verifiedSeverity: verifySeverity,
        ...(trimmedNotes ? { reviewNotes: trimmedNotes } : {}),
      });
      const updated = responseBody?.data || null;
      const successMsg =
        responseBody?.message || 'Fault report verified successfully.';

      setVerifyModalReport(null);
      if (faultDetailModalOpen && faultDetailData?._id === verifyModalReport._id && updated) {
        setFaultDetailData(updated);
      }

      await refreshAfterFaultMutation(labId, true);
      addToast('success', 'Fault Report Verified', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to verify fault report.');
      setVerifyError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(labId, msg);
      } else if (status === 409) {
        addToast('error', 'Verification Conflict', msg);
        await refreshAfterFaultMutation(labId, true);
      }
    } finally {
      setIsVerifyingFault(false);
    }
  };

  const openRejectModal = (report) => {
    setRejectModalReport(report);
    setRejectNotes('');
    setRejectError('');
  };

  const handleConfirmRejectFault = async (e) => {
    e.preventDefault();
    if (!rejectModalReport || isRejectingFault) return;

    const labId = getFaultLabInfo(rejectModalReport).id || faultLabIdRef.current;
    if (!labId) return;

    const trimmedNotes = rejectNotes.trim();
    if (!trimmedNotes) {
      setRejectError('A rejection reason is required.');
      return;
    }
    if (trimmedNotes.length < 5 || trimmedNotes.length > 1000) {
      setRejectError('Rejection reason must be between 5 and 1000 characters.');
      return;
    }

    setIsRejectingFault(true);
    setRejectError('');

    try {
      const responseBody = await rejectFaultReport(labId, rejectModalReport._id, {
        reviewNotes: trimmedNotes,
      });
      const updated = responseBody?.data || null;
      const successMsg =
        responseBody?.message ||
        'Fault report rejected. Equipment status remains unchanged.';

      setRejectModalReport(null);
      if (faultDetailModalOpen && faultDetailData?._id === rejectModalReport._id && updated) {
        setFaultDetailData(updated);
      }

      await refreshAfterFaultMutation(labId, false);
      addToast('success', 'Fault Report Rejected', successMsg);
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to reject fault report.');
      setRejectError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(labId, msg);
      } else if (status === 409) {
        addToast('error', 'Rejection Conflict', msg);
        await refreshAfterFaultMutation(labId, false);
      }
    } finally {
      setIsRejectingFault(false);
    }
  };

  const openResolveModal = (report) => {
    setResolveModalReport(report);
    setResolveNotes('');
    setResolveError('');
    setResolveResultSummary(null);
  };

  const handleConfirmResolveFault = async (e) => {
    e.preventDefault();
    if (!resolveModalReport || isResolvingFault) return;

    const labId = getFaultLabInfo(resolveModalReport).id || faultLabIdRef.current;
    if (!labId) return;

    const trimmedNotes = resolveNotes.trim();
    if (!trimmedNotes) {
      setResolveError('Resolution notes are required.');
      return;
    }
    if (trimmedNotes.length < 10 || trimmedNotes.length > 2000) {
      setResolveError('Resolution notes must be between 10 and 2000 characters.');
      return;
    }

    setIsResolvingFault(true);
    setResolveError('');

    try {
      const responseBody = await resolveFaultReport(labId, resolveModalReport._id, {
        resolutionNotes: trimmedNotes,
      });
      const resultData = responseBody?.data || {};
      const updatedReport = resultData.faultReport || null;
      const remainingFaults = Number(resultData.remainingFaults ?? 0);
      const eligibleForOperationalReview = Boolean(resultData.eligibleForOperationalReview);

      setResolveResultSummary({
        faultReport: updatedReport || resolveModalReport,
        equipment: resultData.equipment || null,
        remainingFaults,
        eligibleForOperationalReview,
        message: responseBody?.message || 'Fault report marked as resolved.',
      });

      if (
        faultDetailModalOpen &&
        faultDetailData?._id === resolveModalReport._id &&
        updatedReport
      ) {
        setFaultDetailData(updatedReport);
      }

      await refreshAfterFaultMutation(labId, true);
      addToast(
        'success',
        'Fault Report Resolved',
        responseBody?.message || 'Fault report resolved successfully.'
      );
    } catch (err) {
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Unable to resolve fault report.');
      setResolveError(msg);
      if (status === 403 || status === 404) {
        await handleLabAccessLost(labId, msg);
      } else if (status === 409) {
        addToast('error', 'Resolution Conflict', msg);
        await refreshAfterFaultMutation(labId, true);
      }
    } finally {
      setIsResolvingFault(false);
    }
  };

  const handleViewLabEquipment = (labId) => {
    if (!labId) return;
    if (selectedLabIdRef.current !== labId) {
      clearSelectedLabEquipmentState();
      updateSelectedLabId(labId);
    }
    setEqCategoryFilter('all');
    setEqStatusFilter('all');
    setEqConditionFilter('all');
    setEqSearchQuery('');
    setActiveSection('equipment');
    if (!hasFetchedLabs && !isLoadingLabs) {
      fetchAssignedLabs();
    }
  };

  const handleLaboratoryDropdownChange = (nextLabId) => {
    if (nextLabId === selectedLabIdRef.current) return;
    clearSelectedLabEquipmentState();
    setEquipmentError('');
    setStatsError('');
    updateSelectedLabId(nextLabId);
  };

  const openLabDetailsModal = async (labId) => {
    if (!labId) return;
    const reqVersion = ++labDetailReqRef.current;
    setDetailLabTargetId(labId);
    setDetailLabData(null);
    setLabDetailError('');
    setLabDetailModalOpen(true);
    setIsLoadingLabDetail(true);

    try {
      const responseBody = await getAssignedLaboratoryDetails(labId);
      if (reqVersion !== labDetailReqRef.current) return;
      setDetailLabData(responseBody?.data || null);
    } catch (err) {
      if (reqVersion !== labDetailReqRef.current) return;
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to load laboratory details.');
      setLabDetailError(msg);
      if (status === 403 || status === 404) {
        await fetchAssignedLabs({ isRefresh: true });
      }
    } finally {
      if (reqVersion === labDetailReqRef.current) {
        setIsLoadingLabDetail(false);
      }
    }
  };

  const openEquipmentDetailsModal = async (equipmentId) => {
    const labId = selectedLabIdRef.current;
    if (!labId || !equipmentId) return;
    const reqVersion = ++eqDetailReqRef.current;
    setEqDetailTargetId(equipmentId);
    setEqDetailData(null);
    setEqDetailError('');
    setEqDetailModalOpen(true);
    setIsLoadingEqDetail(true);

    try {
      const responseBody = await getLaboratoryEquipmentDetails(labId, equipmentId);
      if (reqVersion !== eqDetailReqRef.current || selectedLabIdRef.current !== labId) return;
      setEqDetailData(responseBody?.data || null);
    } catch (err) {
      if (reqVersion !== eqDetailReqRef.current || selectedLabIdRef.current !== labId) return;
      const status = err?.response?.status;
      const msg = extractErrorMessage(err, 'Failed to load equipment details.');
      setEqDetailError(msg);
      if (status === 403) {
        await handleLabAccessLost(labId, msg);
      } else if (status === 404) {
        await fetchLabEquipmentList(
          labId,
          {
            category: eqCategoryFilter,
            status: eqStatusFilter,
            condition: eqConditionFilter,
          },
          { isRefresh: true }
        );
      }
    } finally {
      if (reqVersion === eqDetailReqRef.current) {
        setIsLoadingEqDetail(false);
      }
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

  // Escape key closes open modals
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (pendingDiscardModalOpen) {
        pendingDiscardActionRef.current = null;
        setPendingDiscardModalOpen(false);
      } else if (confirmInspectionOpen && !isSubmittingInspection) {
        setConfirmInspectionOpen(false);
      } else if (approveModalBooking && !isApprovingBooking) {
        setApproveModalBooking(null);
      } else if (rejectModalBooking && !isRejectingBooking) {
        setRejectModalBooking(null);
      } else if (detailBooking) {
        setDetailBooking(null);
      } else if (inspectionDetailModalOpen) {
        setInspectionDetailModalOpen(false);
      } else if (verifyModalReport && !isVerifyingFault) {
        setVerifyModalReport(null);
      } else if (rejectModalReport && !isRejectingFault) {
        setRejectModalReport(null);
      } else if (resolveModalReport && !isResolvingFault) {
        setResolveModalReport(null);
        setResolveResultSummary(null);
      } else if (faultDetailModalOpen) {
        setFaultDetailModalOpen(false);
      } else if (eqDetailModalOpen) {
        setEqDetailModalOpen(false);
      } else if (labDetailModalOpen) {
        setLabDetailModalOpen(false);
      } else if (mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    pendingDiscardModalOpen,
    confirmInspectionOpen,
    isSubmittingInspection,
    approveModalBooking,
    isApprovingBooking,
    rejectModalBooking,
    isRejectingBooking,
    detailBooking,
    inspectionDetailModalOpen,
    verifyModalReport,
    isVerifyingFault,
    rejectModalReport,
    isRejectingFault,
    resolveModalReport,
    isResolvingFault,
    faultDetailModalOpen,
    eqDetailModalOpen,
    labDetailModalOpen,
    mobileSidebarOpen,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Derived Data                                                             */
  /* ------------------------------------------------------------------------ */

  const equipmentHealthChartData = useMemo(() => {
    const eq = dashboardData?.equipment;
    if (!eq) return [];
    return [
      {
        key: 'operational',
        name: 'Operational',
        value: Number(eq.operational) || 0,
        color: '#14B8A6',
      },
      {
        key: 'faulty',
        name: 'Faulty',
        value: Number(eq.faulty) || 0,
        color: '#EF4444',
      },
      {
        key: 'underMaintenance',
        name: 'Under Maintenance',
        value: Number(eq.underMaintenance) || 0,
        color: '#F59E0B',
      },
      {
        key: 'retired',
        name: 'Retired',
        value: Number(eq.retired) || 0,
        color: '#64748B',
      },
    ];
  }, [dashboardData]);

  const uninspectedLabItems = useMemo(() => {
    const raw = dashboardData?.laboratories?.uninspectedLaboratories;
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item) => {
        if (!item) return null;
        if (typeof item === 'string') {
          const matched = assignedLabs.find(
            (lab) => lab._id === item || lab.name === item || lab.code === item
          );
          return {
            id: matched?._id || null,
            label: matched ? `${matched.name} (${matched.code})` : item,
          };
        }
        const label =
          item.name && item.code
            ? `${item.name} (${item.code})`
            : item.name || item.code || null;
        if (!label) return null;
        const matched = assignedLabs.find(
          (lab) =>
            (item._id && lab._id === item._id) ||
            (item.code && lab.code === item.code) ||
            (item.name && lab.name === item.name)
        );
        return {
          id: item._id || matched?._id || null,
          label,
        };
      })
      .filter(Boolean);
  }, [assignedLabs, dashboardData]);

  const filteredEquipmentRows = useMemo(() => {
    const query = eqSearchQuery.trim().toLowerCase();
    if (!query) return labEquipment;
    return labEquipment.filter(
      (item) =>
        String(item.name || '').toLowerCase().includes(query) ||
        String(item.assetCode || '').toLowerCase().includes(query)
    );
  }, [labEquipment, eqSearchQuery]);

  const hasEquipmentFilters =
    eqCategoryFilter !== 'all' ||
    eqStatusFilter !== 'all' ||
    eqConditionFilter !== 'all' ||
    eqSearchQuery.trim() !== '';

  const clearEquipmentFilters = () => {
    setEqCategoryFilter('all');
    setEqStatusFilter('all');
    setEqConditionFilter('all');
    setEqSearchQuery('');
  };

  const selectedLabMeta = useMemo(
    () => assignedLabs.find((lab) => lab._id === selectedLabId) || null,
    [assignedLabs, selectedLabId]
  );

  const filteredLabFaultRows = useMemo(() => {
    const query = labFaultSearch.trim().toLowerCase();
    if (!query) return labFaultReports;
    return labFaultReports.filter((report) => {
      const eq = getFaultEquipmentInfo(report);
      return (
        String(report.title || '').toLowerCase().includes(query) ||
        String(eq.name || '').toLowerCase().includes(query) ||
        String(eq.assetCode || '').toLowerCase().includes(query)
      );
    });
  }, [labFaultReports, labFaultSearch]);

  const hasLabFaultFilters =
    labFaultStatusFilter !== 'all' ||
    labFaultCategoryFilter !== 'all' ||
    labFaultSeverityFilter !== 'all' ||
    labFaultSearch.trim() !== '';

  const clearLabFaultFilters = () => {
    setLabFaultStatusFilter('all');
    setLabFaultCategoryFilter('all');
    setLabFaultSeverityFilter('all');
    setLabFaultSearch('');
  };

  const filteredMyFaultRows = useMemo(() => {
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

  const hasMyFaultFilters =
    myFaultStatusFilter !== 'all' ||
    myFaultCategoryFilter !== 'all' ||
    myFaultSeverityFilter !== 'all' ||
    myFaultSearch.trim() !== '';

  const clearMyFaultFilters = () => {
    setMyFaultStatusFilter('all');
    setMyFaultCategoryFilter('all');
    setMyFaultSeverityFilter('all');
    setMyFaultSearch('');
  };

  const selectableFaultEquipments = useMemo(
    () => faultFormEquipments.filter((eq) => eq.status !== 'retired'),
    [faultFormEquipments]
  );

  const filteredBookingRows = useMemo(() => {
    const query = bookingSearch.trim().toLowerCase();
    if (!query) return bookingList;
    return bookingList.filter((booking) => {
      const req = getBookingRequesterInfo(booking);
      return (
        String(req.name || '').toLowerCase().includes(query) ||
        String(booking.purpose || '').toLowerCase().includes(query)
      );
    });
  }, [bookingList, bookingSearch]);

  const hasBookingFilters =
    (bookingTab === 'all' && bookingStatusFilter !== 'all') ||
    bookingTypeFilter !== 'all' ||
    bookingFromDate !== '' ||
    bookingToDate !== '' ||
    bookingSearch.trim() !== '';

  const clearBookingFilters = () => {
    if (bookingTab === 'all') setBookingStatusFilter('all');
    setBookingTypeFilter('all');
    setBookingFromDate('');
    setBookingToDate('');
    setBookingSearch('');
  };

  const inspectionChecklistProgress = useMemo(() => {
    let answered = 0;
    let satisfactory = 0;
    let needsAttention = 0;
    let unsatisfactory = 0;
    let notApplicable = 0;

    for (const item of inspectionChecklist) {
      if (!item.status) continue;
      answered += 1;
      if (item.status === 'satisfactory') satisfactory += 1;
      else if (item.status === 'needs_attention') needsAttention += 1;
      else if (item.status === 'unsatisfactory') unsatisfactory += 1;
      else if (item.status === 'not_applicable') notApplicable += 1;
    }

    return {
      total: INSPECTION_CHECKLIST_CATEGORIES.length,
      answered,
      applicable: answered - notApplicable,
      satisfactory,
      needsAttention,
      unsatisfactory,
      notApplicable,
      percent: Math.round((answered / INSPECTION_CHECKLIST_CATEGORIES.length) * 100),
    };
  }, [inspectionChecklist]);

  const filteredLabInspectionRows = useMemo(() => {
    const query = historySearch.trim().toLowerCase();
    if (!query) return labInspections;
    return labInspections.filter((item) => {
      const inspector = getFaultActorInfo(item.inspectedBy);
      return (
        String(inspector.name || '').toLowerCase().includes(query) ||
        String(item.generalRemarks || '').toLowerCase().includes(query) ||
        formatInspectionTypeLabel(item.inspectionType).toLowerCase().includes(query)
      );
    });
  }, [labInspections, historySearch]);

  const hasHistoryFilters =
    historyOverallStatusFilter !== 'all' ||
    historyTypeFilter !== 'all' ||
    historyFollowUpFilter !== 'all' ||
    historyFromDate !== '' ||
    historyToDate !== '' ||
    historySearch.trim() !== '';

  const clearHistoryFilters = () => {
    setHistoryOverallStatusFilter('all');
    setHistoryTypeFilter('all');
    setHistoryFollowUpFilter('all');
    setHistoryFromDate('');
    setHistoryToDate('');
    setHistorySearch('');
  };

  const filteredMyInspectionRows = useMemo(() => {
    const query = myInspSearch.trim().toLowerCase();
    if (!query) return myInspections;
    return myInspections.filter((item) => {
      const lab = getFaultLabInfo(item);
      return (
        String(lab.name || '').toLowerCase().includes(query) ||
        String(lab.code || '').toLowerCase().includes(query) ||
        String(item.generalRemarks || '').toLowerCase().includes(query) ||
        formatInspectionTypeLabel(item.inspectionType).toLowerCase().includes(query)
      );
    });
  }, [myInspections, myInspSearch]);

  const hasMyInspFilters =
    myInspOverallStatusFilter !== 'all' ||
    myInspTypeFilter !== 'all' ||
    myInspFollowUpFilter !== 'all' ||
    myInspFromDate !== '' ||
    myInspToDate !== '' ||
    myInspSearch.trim() !== '';

  const clearMyInspFilters = () => {
    setMyInspOverallStatusFilter('all');
    setMyInspTypeFilter('all');
    setMyInspFollowUpFilter('all');
    setMyInspFromDate('');
    setMyInspToDate('');
    setMyInspSearch('');
  };

  /* ------------------------------------------------------------------------ */
  /* Procurement Requests Handlers & Derived Data                             */
  /* ------------------------------------------------------------------------ */

  const filteredLowStockItems = useMemo(() => {
    const query = lowStockSearch.trim().toLowerCase();
    return lowStockItems.filter((item) => {
      if (lowStockCategoryFilter !== 'all' && item.category !== lowStockCategoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        String(item.name || '').toLowerCase().includes(query) ||
        String(item.sku || '').toLowerCase().includes(query) ||
        String(item.storageLocation || '').toLowerCase().includes(query) ||
        String(item.manufacturer || '').toLowerCase().includes(query)
      );
    });
  }, [lowStockCategoryFilter, lowStockItems, lowStockSearch]);

  const hasLowStockFilters =
    lowStockSearch.trim() !== '' || lowStockCategoryFilter !== 'all';

  const clearLowStockFilters = () => {
    setLowStockSearch('');
    setLowStockCategoryFilter('all');
  };

  const filteredProcurementRequests = useMemo(() => {
    const query = procurementSearch.trim().toLowerCase();
    if (!query) return procurementRequests;
    return procurementRequests.filter((req) => {
      const item =
        req.inventoryItemId && typeof req.inventoryItemId === 'object'
          ? req.inventoryItemId
          : null;
      return (
        String(item?.name || '').toLowerCase().includes(query) ||
        String(item?.sku || '').toLowerCase().includes(query) ||
        String(req.reason || '').toLowerCase().includes(query) ||
        String(req.reviewNotes || '').toLowerCase().includes(query)
      );
    });
  }, [procurementRequests, procurementSearch]);

  const hasProcurementFilters =
    procurementStatusFilter !== 'all' || procurementSearch.trim() !== '';

  const clearProcurementFilters = () => {
    setProcurementStatusFilter('all');
    setProcurementSearch('');
  };

  const procurementSummaryCounts = useMemo(() => {
    if (unfilteredProcurementCounts) return unfilteredProcurementCounts;
    return computeProcurementCounts(procurementRequests);
  }, [computeProcurementCounts, procurementRequests, unfilteredProcurementCounts]);

  const modalInventoryOptions = useMemo(() => {
    const map = new Map();
    lowStockItems.forEach((item) => {
      if (item?._id) map.set(item._id, item);
    });
    activeInventoryItems.forEach((item) => {
      if (item?._id && !map.has(item._id)) {
        map.set(item._id, item);
      }
    });
    if (procurementPreselectedItem?._id && !map.has(procurementPreselectedItem._id)) {
      map.set(procurementPreselectedItem._id, procurementPreselectedItem);
    }
    return Array.from(map.values()).sort((a, b) =>
      String(a.name || '').localeCompare(String(b.name || ''))
    );
  }, [activeInventoryItems, lowStockItems, procurementPreselectedItem]);

  const selectedModalInventoryItem = useMemo(() => {
    if (!procurementForm.inventoryItemId) return null;
    return (
      modalInventoryOptions.find((item) => item._id === procurementForm.inventoryItemId) ||
      procurementPreselectedItem ||
      null
    );
  }, [modalInventoryOptions, procurementForm.inventoryItemId, procurementPreselectedItem]);

  const openProcurementModal = useCallback(
    (item = null) => {
      const suggestedQty = item
        ? Math.max((item.minimumStockLevel ?? 0) - (item.quantity ?? 0), 1)
        : 1;
      setProcurementPreselectedItem(item);
      setProcurementForm({
        inventoryItemId: item?._id || '',
        quantityRequested: String(suggestedQty),
        reason: item
          ? `Low stock replenishment for ${item.name} (${item.sku || 'SKU'})`
          : '',
      });
      setProcurementFormErrors({});
      setProcurementSubmitError('');
      setProcurementModalOpen(true);

      if (!hasFetchedActiveInventory && !isLoadingActiveInventory) {
        fetchActiveInventoryCatalog();
      }
    },
    [fetchActiveInventoryCatalog, hasFetchedActiveInventory, isLoadingActiveInventory]
  );

  const handleProcurementFieldChange = (field, value) => {
    setProcurementForm((prev) => ({ ...prev, [field]: value }));
    if (procurementFormErrors[field]) {
      setProcurementFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (procurementSubmitError) setProcurementSubmitError('');
  };

  const handleSubmitProcurementRequest = async (e) => {
    e.preventDefault();
    if (isSubmittingProcurement) return;

    const errors = {};
    if (!procurementForm.inventoryItemId) {
      errors.inventoryItemId = 'Please select an inventory item.';
    }

    const qtyNum = Number(procurementForm.quantityRequested);
    if (!Number.isInteger(qtyNum) || qtyNum < 1) {
      errors.quantityRequested = 'Requested quantity must be a positive whole number.';
    }

    const trimmedReason = procurementForm.reason.trim();
    if (!trimmedReason) {
      errors.reason = 'Please enter a valid procurement reason.';
    } else if (trimmedReason.length > 1000) {
      errors.reason = 'Reason must not exceed 1000 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setProcurementFormErrors(errors);
      return;
    }

    setIsSubmittingProcurement(true);
    setProcurementSubmitError('');

    try {
      const responseBody = await createProcurementRequest({
        inventoryItemId: procurementForm.inventoryItemId,
        quantityRequested: qtyNum,
        reason: trimmedReason,
      });

      setProcurementModalOpen(false);
      setProcurementPreselectedItem(null);
      setProcurementTab('requests');

      addToast(
        'success',
        'Procurement Request Submitted',
        responseBody?.message || 'Your procurement request has been submitted for administrator review.'
      );

      await fetchMyProcurementRequests(
        { status: procurementStatusFilter },
        { isRefresh: true, alsoRefreshUnfiltered: true }
      );
    } catch (err) {
      setProcurementSubmitError(
        extractErrorMessage(err, 'Failed to submit procurement request.')
      );
    } finally {
      setIsSubmittingProcurement(false);
    }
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
                  Lab Assistant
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

        <nav className="space-y-1 p-3" aria-label="Lab Assistant Sections">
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
              {user?.fullName || 'Lab Assistant'}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#14B8A6]">
              {formatRoleLabel(membership?.role || 'lab_assistant')}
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
                    {user?.fullName || 'Lab Assistant'}
                  </p>
                  <p className="font-mono-tech text-[10px] uppercase text-[#14B8A6]">
                    {formatRoleLabel(membership?.role || 'lab_assistant')}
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
                key="lab-assistant-overview"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Welcome & Sync Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:p-6">
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-2.5 py-0.5 font-mono-tech text-[11px] font-medium text-[#2DD4BF]">
                      <Sparkles className="h-3 w-3" />
                      Assigned Operations Overview
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F1F5F9]">
                      Welcome, {user?.fullName || 'Lab Assistant'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#94A3B8]">
                      Real-time operational metrics across your assigned laboratories at{' '}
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
                      onClick={() => fetchDashboard({ isRefresh: true, showErrorToast: true })}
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
                      onClick={() => fetchDashboard({ isRefresh: true, showErrorToast: true })}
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
                      Unable to Load Operations Overview
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                      {dashboardError}
                    </p>
                    <Motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      onClick={() => fetchDashboard()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : dashboardData ? (
                  <>
                    {/* 6 Primary Summary Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {[
                        {
                          key: 'assignedLabs',
                          label: 'Assigned Laboratories',
                          value: dashboardData.laboratories?.total ?? 0,
                          icon: FlaskConical,
                          accent: '#22D3EE',
                          meta: `Seating capacity: ${
                            dashboardData.laboratories?.totalCapacity ?? 0
                          } seats`,
                        },
                        {
                          key: 'totalEquipment',
                          label: 'Total Equipment',
                          value: dashboardData.equipment?.total ?? 0,
                          icon: Cpu,
                          accent: '#14B8A6',
                          meta: `Operational: ${dashboardData.equipment?.operational ?? 0}`,
                        },
                        {
                          key: 'pendingFaults',
                          label: 'Pending Fault Reports',
                          value: dashboardData.faults?.pending ?? 0,
                          icon: AlertTriangle,
                          accent: '#EF4444',
                          meta: `Verified faults: ${dashboardData.faults?.verified ?? 0}`,
                        },
                        {
                          key: 'pendingBookings',
                          label: 'Future Pending Bookings',
                          value: dashboardData.bookings?.pending ?? 0,
                          icon: Clock,
                          accent: '#F59E0B',
                          meta: `Total pending (incl. past): ${
                            dashboardData.bookings?.totalPending ?? 0
                          }`,
                        },
                        {
                          key: 'todaysBookings',
                          label: "Today's Approved Bookings",
                          value: dashboardData.bookings?.today ?? 0,
                          icon: CalendarCheck,
                          accent: '#8B5CF6',
                          meta: 'Scheduled approved sessions today',
                        },
                        {
                          key: 'todaysInspections',
                          label: "Today's Inspections",
                          value: dashboardData.inspections?.today ?? 0,
                          icon: ClipboardCheck,
                          accent: '#38BDF8',
                          meta: `Labs inspected today: ${
                            dashboardData.laboratories?.inspectedToday ?? 0
                          } of ${dashboardData.laboratories?.total ?? 0}`,
                        },
                      ].map((card, idx) => {
                        const CardIcon = card.icon;
                        return (
                          <Motion.div
                            key={card.key}
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.28,
                              delay: prefersReducedMotion ? 0 : idx * 0.04,
                            }}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 transition-colors hover:border-slate-700"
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
                            <p className="mt-2 text-xs text-[#94A3B8]">{card.meta}</p>
                          </Motion.div>
                        );
                      })}
                    </div>

                    {/* Equipment Health Donut & Requires Attention */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Equipment Health Donut Chart */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.08 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Equipment Health
                            </h3>
                            <p className="mt-0.5 text-xs text-[#94A3B8]">
                              Status distribution across your assigned laboratories.
                            </p>
                          </div>
                          <span className="rounded-lg border border-slate-800 bg-[#080F1C]/80 px-2.5 py-1 font-mono-tech text-[11px] text-[#94A3B8]">
                            Total: {dashboardData.equipment?.total ?? 0}
                          </span>
                        </div>

                        {(dashboardData.equipment?.total ?? 0) === 0 ? (
                          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Cpu className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Equipment in Assigned Laboratories
                            </p>
                            <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                              Equipment health metrics will appear once assets are allocated to
                              your assigned laboratories.
                            </p>
                          </div>
                        ) : (
                          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                            <div className="relative h-56 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={equipmentHealthChartData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={62}
                                    outerRadius={86}
                                    paddingAngle={2}
                                    stroke="none"
                                    isAnimationActive={!prefersReducedMotion}
                                  >
                                    {equipmentHealthChartData.map((entry) => (
                                      <Cell key={entry.key} fill={entry.color} />
                                    ))}
                                  </Pie>
                                  <Tooltip
                                    content={
                                      <EquipmentHealthTooltip
                                        total={dashboardData.equipment?.total ?? 0}
                                      />
                                    }
                                  />
                                </PieChart>
                              </ResponsiveContainer>
                              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                                <span className="font-display text-2xl font-bold text-[#F1F5F9]">
                                  {Number(
                                    dashboardData.equipment?.operationalPercentage ?? 0
                                  )
                                    .toFixed(1)
                                    .replace(/\.0$/, '')}
                                  %
                                </span>
                                <span className="text-[11px] font-medium text-[#14B8A6]">
                                  Operational
                                </span>
                              </div>
                            </div>

                            <div className="space-y-2.5">
                              {equipmentHealthChartData.map((item) => {
                                const total = dashboardData.equipment?.total || 0;
                                const pct =
                                  total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
                                return (
                                  <div
                                    key={item.key}
                                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#080F1C]/65 px-3 py-2 text-xs"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{ backgroundColor: item.color }}
                                      />
                                      <span className="text-[#F1F5F9]">{item.name}</span>
                                    </div>
                                    <div className="font-mono-tech text-[#F1F5F9]">
                                      {item.value}{' '}
                                      <span className="text-[11px] text-[#94A3B8]">({pct}%)</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </Motion.div>

                      {/* Requires Attention */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.12 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Requires Attention
                            </h3>
                            <p className="mt-0.5 text-xs text-[#94A3B8]">
                              Operational items across your assigned laboratories.
                            </p>
                          </div>
                          {(dashboardData.faults?.pending ?? 0) === 0 &&
                            (dashboardData.faults?.verified ?? 0) === 0 &&
                            (dashboardData.bookings?.pending ?? 0) === 0 &&
                            (dashboardData.laboratories?.notInspectedToday ?? 0) === 0 &&
                            (dashboardData.equipment?.faulty ?? 0) === 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#2DD4BF]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                All Clear
                              </span>
                            )}
                        </div>

                        <div className="space-y-2.5">
                          <button
                            type="button"
                            onClick={() => navigateToFaultsWithStatus('pending')}
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/75 px-4 py-2.5 text-left transition-colors hover:border-[#22D3EE]/50 hover:bg-[#080F1C]"
                          >
                            <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9]">
                              <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                              Pending fault reports
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-xs font-semibold ${
                                  (dashboardData.faults?.pending ?? 0) > 0
                                    ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                                    : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                }`}
                              >
                                {dashboardData.faults?.pending ?? 0}
                              </span>
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => navigateToFaultsWithStatus('verified')}
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/75 px-4 py-2.5 text-left transition-colors hover:border-[#22D3EE]/50 hover:bg-[#080F1C]"
                          >
                            <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9]">
                              <Wrench className="h-4 w-4 text-[#22D3EE]" />
                              Verified faults
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-xs font-semibold ${
                                  (dashboardData.faults?.verified ?? 0) > 0
                                    ? 'border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]'
                                    : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                }`}
                              >
                                {dashboardData.faults?.verified ?? 0}
                              </span>
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={navigateToPendingBookings}
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/75 px-4 py-2.5 text-left transition-colors hover:border-[#22D3EE]/50 hover:bg-[#080F1C]"
                          >
                            <div className="min-w-0">
                              <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9]">
                                <CalendarCheck className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
                                Future pending booking requests
                              </span>
                              <p className="ml-6.5 text-[11px] text-[#94A3B8]">
                                Complete pending count:{' '}
                                {dashboardData.bookings?.totalPending ?? 0}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-xs font-semibold ${
                                  (dashboardData.bookings?.pending ?? 0) > 0
                                    ? 'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#A78BFA]'
                                    : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                }`}
                              >
                                {dashboardData.bookings?.pending ?? 0}
                              </span>
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            </div>
                          </button>

                          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 px-4 py-2.5 space-y-2">
                            <button
                              type="button"
                              onClick={() =>
                                navigateToConductInspection(uninspectedLabItems[0]?.id || '')
                              }
                              className="flex w-full items-center justify-between gap-3 text-left transition-colors hover:text-[#22D3EE]"
                            >
                              <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9]">
                                <ClipboardCheck className="h-4 w-4 text-[#14B8A6]" />
                                Laboratories not inspected today
                              </span>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-xs font-semibold ${
                                    (dashboardData.laboratories?.notInspectedToday ?? 0) > 0
                                      ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                                      : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                  }`}
                                >
                                  {dashboardData.laboratories?.notInspectedToday ?? 0}
                                </span>
                                <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                              </div>
                            </button>

                            {uninspectedLabItems.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pl-6.5 pt-0.5">
                                {uninspectedLabItems.map((labItem) => (
                                  <button
                                    key={labItem.id || labItem.label}
                                    type="button"
                                    onClick={() => navigateToConductInspection(labItem.id || '')}
                                    className="rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2 py-0.5 text-[11px] text-[#FBBF24] transition-colors hover:border-[#22D3EE]/50 hover:bg-[#22D3EE]/15 hover:text-[#22D3EE]"
                                  >
                                    {labItem.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEqCategoryFilter('all');
                              setEqConditionFilter('all');
                              setEqSearchQuery('');
                              setEqStatusFilter('faulty');
                              handleSelectSection('equipment');
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/75 px-4 py-2.5 text-left transition-colors hover:border-[#22D3EE]/50 hover:bg-[#080F1C]"
                          >
                            <span className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9]">
                              <Cpu className="h-4 w-4 text-[#EF4444]" />
                              Faulty equipment
                            </span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-xs font-semibold ${
                                  (dashboardData.equipment?.faulty ?? 0) > 0
                                    ? 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]'
                                    : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                }`}
                              >
                                {dashboardData.equipment?.faulty ?? 0}
                              </span>
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            </div>
                          </button>
                        </div>
                      </Motion.div>
                    </div>

                    {/* Fault Report, Booking & Inspection Status Distributions */}
                    <Motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.16 }}
                      className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                    >
                      <div>
                        <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                          Operational Status Distributions
                        </h3>
                        <p className="mt-0.5 text-xs text-[#94A3B8]">
                          Live status counts across fault reports, laboratory bookings, and
                          inspections for your assigned laboratories.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                        <DistributionBarCard
                          title="Fault Reports"
                          subtitle="All fault tickets in assigned labs"
                          totalLabel="Total"
                          totalValue={dashboardData.faults?.total ?? 0}
                          items={FAULT_BREAKDOWN_ITEMS}
                          counts={dashboardData.faults}
                        />

                        <DistributionBarCard
                          title="Booking Requests"
                          subtitle="Booking pipeline across assigned labs"
                          totalLabel="Total"
                          totalValue={dashboardData.bookings?.total ?? 0}
                          items={BOOKING_BREAKDOWN_ITEMS}
                          counts={dashboardData.bookings}
                          extraNote={
                            <span>
                              Future pending:{' '}
                              <strong className="text-[#F1F5F9]">
                                {dashboardData.bookings?.pending ?? 0}
                              </strong>{' '}
                              • Total pending:{' '}
                              <strong className="text-[#F1F5F9]">
                                {dashboardData.bookings?.totalPending ?? 0}
                              </strong>{' '}
                              • Approved today:{' '}
                              <strong className="text-[#F1F5F9]">
                                {dashboardData.bookings?.today ?? 0}
                              </strong>
                            </span>
                          }
                        />

                        <DistributionBarCard
                          title="Laboratory Inspections"
                          subtitle="Inspection ratings & daily coverage"
                          totalLabel="Total"
                          totalValue={dashboardData.inspections?.total ?? 0}
                          items={INSPECTION_BREAKDOWN_ITEMS}
                          counts={dashboardData.inspections}
                          extraNote={
                            <span>
                              Inspected today:{' '}
                              <strong className="text-[#14B8A6]">
                                {dashboardData.laboratories?.inspectedToday ?? 0}
                              </strong>{' '}
                              • Not inspected today:{' '}
                              <strong className="text-[#FBBF24]">
                                {dashboardData.laboratories?.notInspectedToday ?? 0}
                              </strong>
                            </span>
                          }
                        />
                      </div>
                    </Motion.div>
                  </>
                ) : null}
              </Motion.div>
            ) : activeSection === 'laboratories' ? (
              <Motion.div
                key="lab-assistant-laboratories"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Active laboratories currently assigned to your account. Laboratory creation
                      and edits are managed by your college administrator.
                    </p>
                  </div>
                  <Motion.button
                    type="button"
                    onClick={() => fetchAssignedLabs({ isRefresh: true })}
                    disabled={isLoadingLabs || isRefreshingLabs}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshingLabs ? 'animate-spin' : ''}`} />
                    {isRefreshingLabs ? 'Refreshing...' : 'Refresh'}
                  </Motion.button>
                </div>

                {isLoadingLabs && !hasFetchedLabs ? (
                  <LaboratoriesSkeleton />
                ) : labsError && assignedLabs.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Assigned Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">{labsError}</p>
                    <Motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      onClick={() => fetchAssignedLabs()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : assignedLabs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-16 px-4 text-center">
                    <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Laboratories Assigned
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      You do not currently have any active laboratories assigned. Contact your
                      college administrator to request laboratory assignment.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {assignedLabs.map((lab, idx) => (
                      <Motion.div
                        key={lab._id}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.25,
                          delay: prefersReducedMotion ? 0 : idx * 0.04,
                        }}
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 transition-colors hover:border-slate-700"
                      >
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="truncate font-display text-base font-bold text-[#F1F5F9]">
                                  {lab.name}
                                </h3>
                                <span className="rounded-md border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#22D3EE]">
                                  {lab.code}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-[#94A3B8]">
                                {lab.department || '—'}
                              </p>
                            </div>

                            <span
                              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                lab.isActive
                                  ? 'border-[#14B8A6]/40 bg-[#14B8A6]/12 text-[#2DD4BF]'
                                  : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  lab.isActive ? 'bg-[#14B8A6]' : 'bg-[#94A3B8]'
                                }`}
                              />
                              {lab.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
                            <div className="rounded-xl border border-slate-800/90 bg-[#080F1C]/75 p-3">
                              <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                                <MapPin className="h-3 w-3 text-[#22D3EE]" />
                                Location
                              </span>
                              <p className="mt-1 truncate font-medium text-[#F1F5F9]">
                                {lab.location || '—'}
                              </p>
                            </div>

                            <div className="rounded-xl border border-slate-800/90 bg-[#080F1C]/75 p-3">
                              <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                                <Users className="h-3 w-3 text-[#14B8A6]" />
                                Seating Capacity
                              </span>
                              <p className="mt-1 font-medium text-[#F1F5F9]">
                                {lab.capacity ?? '—'} seats
                              </p>
                            </div>

                            <div className="rounded-xl border border-slate-800/90 bg-[#080F1C]/75 p-3">
                              <span className="flex items-center gap-1 text-[11px] text-[#94A3B8]">
                                <Activity className="h-3 w-3 text-[#8B5CF6]" />
                                Lab Type
                              </span>
                              <p className="mt-1 font-medium text-[#F1F5F9]">
                                {formatLabTypeLabel(lab.type)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-800/80 pt-4">
                          <Motion.button
                            type="button"
                            onClick={() => openLabDetailsModal(lab._id)}
                            whileHover={prefersReducedMotion ? undefined : { scale: 1.01 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/90 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View Details
                          </Motion.button>

                          <Motion.button
                            type="button"
                            onClick={() => handleViewLabEquipment(lab._id)}
                            whileHover={prefersReducedMotion ? undefined : { scale: 1.01 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#22D3EE] px-3.5 py-2 text-xs font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8]"
                          >
                            <Cpu className="h-3.5 w-3.5" />
                            View Equipment
                          </Motion.button>
                        </div>
                      </Motion.div>
                    ))}
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'equipment' ? (
              <Motion.div
                key="lab-assistant-equipment"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Header & Laboratory Selector */}
                <div className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex-1 space-y-2 max-w-md">
                    <label
                      htmlFor="assistant-lab-selector"
                      className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]"
                    >
                      Assigned Laboratory (Read-Only Monitoring)
                    </label>
                    <select
                      id="assistant-lab-selector"
                      value={selectedLabId}
                      onChange={(e) => handleLaboratoryDropdownChange(e.target.value)}
                      disabled={isLoadingLabs || assignedLabs.length === 0}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
                    >
                      {assignedLabs.length === 0 ? (
                        <option value="">No assigned laboratories available</option>
                      ) : (
                        assignedLabs.map((lab) => (
                          <option key={lab._id} value={lab._id}>
                            {lab.name} ({lab.code}) — {lab.department}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {selectedLabMeta && (
                      <button
                        type="button"
                        onClick={() => openLabDetailsModal(selectedLabMeta._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                      >
                        <Info className="h-3.5 w-3.5" />
                        Lab Info
                      </button>
                    )}

                    <Motion.button
                      type="button"
                      onClick={() => {
                        if (!selectedLabId) {
                          fetchAssignedLabs({ isRefresh: true, autoSelectFirst: true });
                        } else {
                          fetchLabEquipmentStatistics(selectedLabId);
                          fetchLabEquipmentList(
                            selectedLabId,
                            {
                              category: eqCategoryFilter,
                              status: eqStatusFilter,
                              condition: eqConditionFilter,
                            },
                            { isRefresh: true }
                          );
                        }
                      }}
                      disabled={
                        isLoadingLabs ||
                        isLoadingEquipment ||
                        isRefreshingEquipment ||
                        isLoadingStats
                      }
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/90 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${
                          isRefreshingEquipment || isLoadingStats ? 'animate-spin' : ''
                        }`}
                      />
                      Refresh
                    </Motion.button>
                  </div>
                </div>

                {isLoadingLabs && !hasFetchedLabs ? (
                  <EquipmentSkeleton />
                ) : labsError && assignedLabs.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Assigned Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">{labsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchAssignedLabs({ autoSelectFirst: true })}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </button>
                  </div>
                ) : assignedLabs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-16 px-4 text-center">
                    <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Assigned Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      You must be assigned to an active laboratory to monitor equipment records.
                    </p>
                  </div>
                ) : !selectedLabId ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-14 px-4 text-center text-sm text-[#94A3B8]">
                    Select an assigned laboratory above to inspect its equipment.
                  </div>
                ) : (
                  <>
                    {/* Laboratory Equipment Statistics (Entire Selected Lab) */}
                    {statsError ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/90 p-4 text-xs text-[#F87171]">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{statsError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => fetchLabEquipmentStatistics(selectedLabId)}
                          className="rounded-lg border border-[#EF4444]/40 px-3 py-1.5 font-semibold hover:bg-[#EF4444]/15"
                        >
                          Retry Stats
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        {[
                          {
                            label: 'Total Equipment',
                            value: equipmentStats?.total,
                            color: 'text-[#22D3EE]',
                          },
                          {
                            label: 'Operational',
                            value: equipmentStats?.operational,
                            color: 'text-[#14B8A6]',
                          },
                          {
                            label: 'Faulty',
                            value: equipmentStats?.faulty,
                            color: 'text-[#F87171]',
                          },
                          {
                            label: 'Under Maintenance',
                            value: equipmentStats?.underMaintenance,
                            color: 'text-[#FBBF24]',
                          },
                          {
                            label: 'Retired',
                            value: equipmentStats?.retired,
                            color: 'text-[#94A3B8]',
                          },
                          {
                            label: 'Operational %',
                            value:
                              equipmentStats?.operationalPercentage !== undefined &&
                              equipmentStats?.operationalPercentage !== null
                                ? `${Number(equipmentStats.operationalPercentage)
                                    .toFixed(1)
                                    .replace(/\.0$/, '')}%`
                                : undefined,
                            color: 'text-[#38BDF8]',
                            isText: true,
                          },
                        ].map((stat, idx) => (
                          <Motion.div
                            key={stat.label}
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.22,
                              delay: prefersReducedMotion ? 0 : idx * 0.03,
                            }}
                            className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4"
                          >
                            <span className="text-[11px] font-medium text-[#94A3B8]">
                              {stat.label}
                            </span>
                            <div className={`mt-2 font-display text-2xl font-bold ${stat.color}`}>
                              {isLoadingStats || stat.value === undefined ? (
                                <span className="inline-block h-7 w-12 animate-pulse rounded bg-slate-800" />
                              ) : stat.isText ? (
                                stat.value
                              ) : (
                                <AnimatedNumber value={stat.value} />
                              )}
                            </div>
                          </Motion.div>
                        ))}
                      </div>
                    )}

                    {/* Filter Toolbar & Equipment Table */}
                    <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                        <div className="relative lg:col-span-5">
                          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                          <input
                            type="text"
                            value={eqSearchQuery}
                            onChange={(e) => setEqSearchQuery(e.target.value)}
                            placeholder="Search loaded equipment by name or asset code..."
                            aria-label="Search equipment by name or asset code"
                            className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:col-span-6">
                          <select
                            value={eqCategoryFilter}
                            onChange={(e) => setEqCategoryFilter(e.target.value)}
                            aria-label="Filter equipment by category"
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Categories</option>
                            {EQUIPMENT_CATEGORIES.map((cat) => (
                              <option key={cat.value} value={cat.value}>
                                {cat.label}
                              </option>
                            ))}
                          </select>

                          <select
                            value={eqStatusFilter}
                            onChange={(e) => setEqStatusFilter(e.target.value)}
                            aria-label="Filter equipment by status"
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Statuses</option>
                            {EQUIPMENT_STATUSES.map((status) => (
                              <option key={status.value} value={status.value}>
                                {status.label}
                              </option>
                            ))}
                          </select>

                          <select
                            value={eqConditionFilter}
                            onChange={(e) => setEqConditionFilter(e.target.value)}
                            aria-label="Filter equipment by condition"
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Conditions</option>
                            {EQUIPMENT_CONDITIONS.map((cond) => (
                              <option key={cond.value} value={cond.value}>
                                {cond.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-end lg:col-span-1">
                          {hasEquipmentFilters && (
                            <button
                              type="button"
                              onClick={clearEquipmentFilters}
                              className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Clear
                            </button>
                          )}
                        </div>
                      </div>

                      {isLoadingEquipment && !hasFetchedEquipmentForSelection ? (
                        <div className="space-y-3">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-12 animate-pulse rounded-xl bg-slate-800/70"
                            />
                          ))}
                        </div>
                      ) : equipmentError ? (
                        <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                          <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            Unable to Load Equipment
                          </h3>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            {equipmentError}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              fetchLabEquipmentList(selectedLabId, {
                                category: eqCategoryFilter,
                                status: eqStatusFilter,
                                condition: eqConditionFilter,
                              })
                            }
                            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Retry
                          </button>
                        </div>
                      ) : filteredEquipmentRows.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                          <Cpu className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            {hasEquipmentFilters
                              ? 'No Matching Equipment Found'
                              : 'No Equipment in This Laboratory'}
                          </h3>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            {hasEquipmentFilters
                              ? 'No equipment items match your current filter or search criteria.'
                              : 'There are currently no equipment assets assigned to this laboratory.'}
                          </p>
                          {hasEquipmentFilters && (
                            <button
                              type="button"
                              onClick={clearEquipmentFilters}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                            >
                              Clear Filters
                            </button>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                            <span>
                              Showing{' '}
                              <strong className="text-[#F1F5F9]">
                                {filteredEquipmentRows.length}
                              </strong>{' '}
                              equipment item{filteredEquipmentRows.length === 1 ? '' : 's'}
                            </span>
                            {isLoadingEquipment && (
                              <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Updating...
                              </span>
                            )}
                          </div>

                          {/* Desktop Table */}
                          <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-800">
                            <table className="w-full min-w-[860px] border-collapse text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-800 bg-[#080F1C]/90 font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                                  <th className="py-3.5 px-4 font-semibold">Equipment Name</th>
                                  <th className="py-3.5 px-4 font-semibold">Asset Code</th>
                                  <th className="py-3.5 px-4 font-semibold">Category</th>
                                  <th className="py-3.5 px-4 font-semibold">Manufacturer</th>
                                  <th className="py-3.5 px-4 font-semibold">Model Number</th>
                                  <th className="py-3.5 px-4 font-semibold">Status</th>
                                  <th className="py-3.5 px-4 font-semibold">Condition</th>
                                  <th className="py-3.5 px-4 font-semibold text-right">
                                    Actions
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/80 bg-[#080F1C]/40">
                                {filteredEquipmentRows.map((item) => {
                                  const statusBadge = EQUIPMENT_STATUS_BADGE_MAP[item.status] || {
                                    label: item.status || 'Unknown',
                                    className:
                                      'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                  };
                                  const conditionClass =
                                    EQUIPMENT_CONDITION_BADGE_MAP[item.condition] ||
                                    'bg-slate-700/40 text-[#94A3B8] border-slate-600/50';

                                  return (
                                    <tr
                                      key={item._id}
                                      className="transition-colors hover:bg-[#111C2E]/70"
                                    >
                                      <td className="py-3.5 px-4 font-medium text-[#F1F5F9]">
                                        {item.name}
                                      </td>
                                      <td className="py-3.5 px-4 font-mono-tech font-medium text-[#22D3EE]">
                                        {item.assetCode}
                                      </td>
                                      <td className="py-3.5 px-4 text-[#F1F5F9]">
                                        {formatCategoryLabel(item.category)}
                                      </td>
                                      <td className="py-3.5 px-4 text-[#94A3B8]">
                                        {item.manufacturer || '—'}
                                      </td>
                                      <td className="py-3.5 px-4 text-[#94A3B8]">
                                        {item.modelNumber || '—'}
                                      </td>
                                      <td className="py-3.5 px-4">
                                        <span
                                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                        >
                                          {statusBadge.label}
                                        </span>
                                      </td>
                                      <td className="py-3.5 px-4">
                                        <span
                                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${conditionClass}`}
                                        >
                                          {formatConditionLabel(item.condition)}
                                        </span>
                                      </td>
                                      <td className="py-3.5 px-4 text-right">
                                        <button
                                          type="button"
                                          onClick={() => openEquipmentDetailsModal(item._id)}
                                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-[11px] font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          View Details
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Mobile & Tablet Cards */}
                          <div className="grid grid-cols-1 gap-3.5 lg:hidden">
                            {filteredEquipmentRows.map((item) => {
                              const statusBadge = EQUIPMENT_STATUS_BADGE_MAP[item.status] || {
                                label: item.status || 'Unknown',
                                className:
                                  'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                              };
                              const conditionClass =
                                EQUIPMENT_CONDITION_BADGE_MAP[item.condition] ||
                                'bg-slate-700/40 text-[#94A3B8] border-slate-600/50';

                              return (
                                <div
                                  key={item._id}
                                  className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <h3 className="truncate font-display text-sm font-semibold text-[#F1F5F9]">
                                        {item.name}
                                      </h3>
                                      <p className="mt-0.5 font-mono-tech text-xs text-[#22D3EE]">
                                        {item.assetCode}
                                      </p>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadge.className}`}
                                      >
                                        {statusBadge.label}
                                      </span>
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${conditionClass}`}
                                      >
                                        {formatConditionLabel(item.condition)}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800/80 bg-[#111C2E]/60 p-2.5 text-[11px]">
                                    <div>
                                      <span className="text-[#94A3B8]">Category</span>
                                      <p className="font-medium text-[#F1F5F9]">
                                        {formatCategoryLabel(item.category)}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[#94A3B8]">Manufacturer</span>
                                      <p className="truncate font-medium text-[#F1F5F9]">
                                        {item.manufacturer || '—'}
                                      </p>
                                    </div>
                                    <div className="col-span-2">
                                      <span className="text-[#94A3B8]">Model Number</span>
                                      <p className="truncate font-medium text-[#F1F5F9]">
                                        {item.modelNumber || '—'}
                                      </p>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => openEquipmentDetailsModal(item._id)}
                                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Details
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
              </Motion.div>
            ) : activeSection === 'faults' ? (
              <Motion.div
                key="lab-assistant-faults"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Section Header + Primary CTA */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Submit equipment fault reports, verify incoming reports, and document fault
                      resolutions across your assigned laboratories.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {faultTab !== 'report' && (
                      <Motion.button
                        type="button"
                        onClick={() => {
                          if (faultTab === 'laboratory' && faultLabId) {
                            fetchLabFaultReportsList(
                              faultLabId,
                              {
                                status: labFaultStatusFilter,
                                category: labFaultCategoryFilter,
                                severity: labFaultSeverityFilter,
                              },
                              { isRefresh: true }
                            );
                          } else if (faultTab === 'my') {
                            fetchMyFaultReportsList(
                              {
                                status: myFaultStatusFilter,
                                category: myFaultCategoryFilter,
                                severity: myFaultSeverityFilter,
                              },
                              { isRefresh: true }
                            );
                          }
                        }}
                        disabled={
                          faultTab === 'laboratory'
                            ? isLoadingLabFaults || isRefreshingLabFaults || !faultLabId
                            : isLoadingMyFaults || isRefreshingMyFaults
                        }
                        whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-4 w-4 ${
                            (faultTab === 'laboratory'
                              ? isRefreshingLabFaults
                              : isRefreshingMyFaults)
                              ? 'animate-spin'
                              : ''
                          }`}
                        />
                        Refresh
                      </Motion.button>
                    )}

                    <Motion.button
                      type="button"
                      onClick={() => {
                        setFaultForm((prev) => ({
                          ...prev,
                          laboratoryId:
                            prev.laboratoryId || faultLabId || assignedLabs[0]?._id || '',
                        }));
                        setFaultFormErrors({});
                        setFaultFormSubmitError('');
                        setFaultTab('report');
                      }}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02, y: -1 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
                    >
                      <Plus className="h-4 w-4" />
                      Report a Fault
                    </Motion.button>
                  </div>
                </div>

                {/* Fault Management Sub-Tabs */}
                <div
                  role="tablist"
                  aria-label="Fault management tabs"
                  className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-[#111C2E]/90 p-1"
                >
                  {[
                    {
                      id: 'laboratory',
                      label: 'Laboratory Reports',
                      icon: FlaskConical,
                    },
                    {
                      id: 'my',
                      label: 'My Reports',
                      icon: FileText,
                    },
                    {
                      id: 'report',
                      label: 'Report a Fault',
                      icon: AlertTriangle,
                    },
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    const active = faultTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setFaultTab(tab.id)}
                        className={`relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#22D3EE] text-[#080F1C] font-semibold'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  {faultTab === 'laboratory' ? (
                    <Motion.div
                      key="fault-tab-laboratory"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="space-y-5"
                    >
                      {/* Assigned Active Laboratory Selector */}
                      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:flex-row sm:items-end sm:justify-between">
                        <div className="flex-1 space-y-2 max-w-md">
                          <label
                            htmlFor="fault-lab-selector"
                            className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]"
                          >
                            Assigned Active Laboratory
                          </label>
                          <select
                            id="fault-lab-selector"
                            value={faultLabId}
                            onChange={(e) => handleFaultLaboratoryDropdownChange(e.target.value)}
                            disabled={isLoadingLabs || assignedLabs.length === 0}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
                          >
                            {assignedLabs.length === 0 ? (
                              <option value="">No assigned laboratories available</option>
                            ) : (
                              assignedLabs.map((lab) => (
                                <option key={lab._id} value={lab._id}>
                                  {lab.name} ({lab.code}) — {lab.department}
                                </option>
                              ))
                            )}
                          </select>
                        </div>

                        {labFaultCompleteSummary && (
                          <p className="text-xs text-[#94A3B8]">
                            Showing{' '}
                            <strong className="text-[#F1F5F9]">
                              {filteredLabFaultRows.length}
                            </strong>{' '}
                            filtered report{filteredLabFaultRows.length === 1 ? '' : 's'} out of{' '}
                            <strong className="text-[#F1F5F9]">
                              {labFaultCompleteSummary.total}
                            </strong>{' '}
                            total in this laboratory
                          </p>
                        )}
                      </div>

                      {isLoadingLabs && !hasFetchedLabs ? (
                        <FaultReportsSkeleton />
                      ) : labsError && assignedLabs.length === 0 ? (
                        <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                          <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                          <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                            Unable to Load Assigned Laboratories
                          </h2>
                          <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                            {labsError}
                          </p>
                          <button
                            type="button"
                            onClick={() => fetchAssignedLabs({ autoSelectFirst: true })}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                          >
                            <RotateCcw className="h-4 w-4" />
                            Retry
                          </button>
                        </div>
                      ) : assignedLabs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-16 px-4 text-center">
                          <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Assigned Laboratories
                          </h2>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            You must be assigned to an active laboratory to view and manage
                            laboratory fault reports.
                          </p>
                        </div>
                      ) : !faultLabId ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-14 px-4 text-center text-sm text-[#94A3B8]">
                          Select an assigned laboratory above to inspect its fault reports.
                        </div>
                      ) : (
                        <>
                          {/* Complete Laboratory Fault Statistics */}
                          {labFaultCompleteSummary && (
                            <div className="space-y-2">
                              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                                Complete Selected Laboratory Statistics
                              </span>
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                                {[
                                  {
                                    label: 'Total Reports',
                                    value: labFaultCompleteSummary.total,
                                    color: 'text-[#22D3EE]',
                                  },
                                  {
                                    label: 'Pending',
                                    value: labFaultCompleteSummary.pending,
                                    color: 'text-[#FBBF24]',
                                  },
                                  {
                                    label: 'Verified',
                                    value: labFaultCompleteSummary.verified,
                                    color: 'text-[#22D3EE]',
                                  },
                                  {
                                    label: 'In Progress',
                                    value: labFaultCompleteSummary.inProgress,
                                    color: 'text-[#A78BFA]',
                                  },
                                  {
                                    label: 'Resolved',
                                    value: labFaultCompleteSummary.resolved,
                                    color: 'text-[#14B8A6]',
                                  },
                                  {
                                    label: 'Rejected',
                                    value: labFaultCompleteSummary.rejected,
                                    color: 'text-[#F87171]',
                                  },
                                ].map((stat) => (
                                  <div
                                    key={stat.label}
                                    className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-3.5"
                                  >
                                    <span className="text-[11px] text-[#94A3B8]">
                                      {stat.label}
                                    </span>
                                    <p
                                      className={`mt-1.5 font-display text-2xl font-bold ${stat.color}`}
                                    >
                                      {stat.value}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Filters & List Container */}
                          <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                              <div className="relative lg:col-span-5">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                                <input
                                  type="text"
                                  value={labFaultSearch}
                                  onChange={(e) => setLabFaultSearch(e.target.value)}
                                  placeholder="Search by report title, equipment name, or asset code..."
                                  aria-label="Search laboratory fault reports"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>

                              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:col-span-6">
                                <select
                                  value={labFaultStatusFilter}
                                  onChange={(e) => setLabFaultStatusFilter(e.target.value)}
                                  aria-label="Filter laboratory faults by status"
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  <option value="all">All Statuses</option>
                                  {FAULT_STATUSES.map((s) => (
                                    <option key={s.value} value={s.value}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>

                                <select
                                  value={labFaultCategoryFilter}
                                  onChange={(e) => setLabFaultCategoryFilter(e.target.value)}
                                  aria-label="Filter laboratory faults by category"
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  <option value="all">All Categories</option>
                                  {FAULT_CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                      {c.label}
                                    </option>
                                  ))}
                                </select>

                                <select
                                  value={labFaultSeverityFilter}
                                  onChange={(e) => setLabFaultSeverityFilter(e.target.value)}
                                  aria-label="Filter laboratory faults by reported severity"
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  <option value="all">All Reported Severities</option>
                                  {FAULT_SEVERITIES.map((sev) => (
                                    <option key={sev.value} value={sev.value}>
                                      {sev.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex items-center justify-end lg:col-span-1">
                                {hasLabFaultFilters && (
                                  <button
                                    type="button"
                                    onClick={clearLabFaultFilters}
                                    className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Clear
                                  </button>
                                )}
                              </div>
                            </div>

                            {isLoadingLabFaults && !hasFetchedLabFaults ? (
                              <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, idx) => (
                                  <div
                                    key={idx}
                                    className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                                  />
                                ))}
                              </div>
                            ) : labFaultError ? (
                              <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                                <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                                <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                  Unable to Load Laboratory Fault Reports
                                </h3>
                                <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                                  {labFaultError}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    fetchLabFaultReportsList(faultLabId, {
                                      status: labFaultStatusFilter,
                                      category: labFaultCategoryFilter,
                                      severity: labFaultSeverityFilter,
                                    })
                                  }
                                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  Retry
                                </button>
                              </div>
                            ) : filteredLabFaultRows.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                                <AlertTriangle className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                                <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                  {hasLabFaultFilters
                                    ? 'No Matching Fault Reports'
                                    : 'No Fault Reports for This Laboratory'}
                                </h3>
                                <p className="mt-1 text-xs text-[#94A3B8]">
                                  {hasLabFaultFilters
                                    ? 'No fault reports match your current filter or search criteria.'
                                    : 'No fault reports have been submitted for this laboratory yet.'}
                                </p>
                                {hasLabFaultFilters && (
                                  <button
                                    type="button"
                                    onClick={clearLabFaultFilters}
                                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                                  >
                                    Clear Filters
                                  </button>
                                )}
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                                  <span>
                                    Filtered Results:{' '}
                                    <strong className="text-[#F1F5F9]">
                                      {filteredLabFaultRows.length}
                                    </strong>{' '}
                                    report{filteredLabFaultRows.length === 1 ? '' : 's'}
                                  </span>
                                  {isLoadingLabFaults && (
                                    <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      Updating...
                                    </span>
                                  )}
                                </div>

                                <div className="space-y-3">
                                  {filteredLabFaultRows.map((report) => {
                                    const eqInfo = getFaultEquipmentInfo(report);
                                    const reporter = getFaultActorInfo(report.reportedBy);
                                    const statusBadge =
                                      FAULT_STATUS_BADGE_MAP[report.status] || {
                                        label: report.status || 'Unknown',
                                        className:
                                          'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                        dotClass: 'bg-[#94A3B8]',
                                      };
                                    const reportedSevBadge =
                                      FAULT_SEVERITY_BADGE_MAP[report.reportedSeverity] || {
                                        label: report.reportedSeverity || '—',
                                        className:
                                          'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                      };
                                    const verifiedSevBadge = report.verifiedSeverity
                                      ? FAULT_SEVERITY_BADGE_MAP[report.verifiedSeverity]
                                      : null;

                                    return (
                                      <div
                                        key={report._id}
                                        className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 transition-colors hover:border-slate-700"
                                      >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                          <div className="min-w-0 space-y-1">
                                            <h3 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                              {report.title}
                                            </h3>
                                            <p className="text-xs text-[#94A3B8]">
                                              <span className="font-medium text-[#F1F5F9]">
                                                {eqInfo.name}
                                              </span>
                                              {eqInfo.assetCode && (
                                                <span className="ml-1.5 font-mono-tech text-[#22D3EE]">
                                                  • {eqInfo.assetCode}
                                                </span>
                                              )}
                                              <span className="mx-1.5 text-slate-600">|</span>
                                              <span>{formatFaultCategoryLabel(report.category)}</span>
                                            </p>
                                          </div>

                                          <span
                                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                          >
                                            <span
                                              className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                            />
                                            {statusBadge.label}
                                          </span>
                                        </div>

                                        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                                          <span className="text-[#94A3B8]">Reported:</span>
                                          <span
                                            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${reportedSevBadge.className}`}
                                          >
                                            {reportedSevBadge.label}
                                          </span>

                                          {verifiedSevBadge && (
                                            <>
                                              <span className="ml-2 text-[#94A3B8]">
                                                Verified:
                                              </span>
                                              <span
                                                className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${verifiedSevBadge.className}`}
                                              >
                                                {verifiedSevBadge.label}
                                              </span>
                                            </>
                                          )}

                                          {reporter.name && (
                                            <span className="ml-auto text-[#94A3B8]">
                                              By:{' '}
                                              <strong className="text-[#F1F5F9]">
                                                {reporter.name}
                                              </strong>
                                              {reporter.role
                                                ? ` (${formatRoleLabel(reporter.role)})`
                                                : ''}
                                            </span>
                                          )}

                                          <span
                                            className={`${
                                              reporter.name ? '' : 'ml-auto '
                                            }text-[#94A3B8]`}
                                          >
                                            {formatDateTime(report.createdAt)}
                                          </span>
                                        </div>

                                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openFaultReportDetailsModal(report, 'laboratory')
                                            }
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                          >
                                            <Eye className="h-3.5 w-3.5" />
                                            View Details
                                          </button>

                                          <div className="flex flex-wrap items-center gap-2">
                                            {report.status === 'pending' && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() => openVerifyModal(report)}
                                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-3 py-1.5 text-xs font-semibold text-[#2DD4BF] transition-colors hover:bg-[#14B8A6]/25"
                                                >
                                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                                  Verify
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => openRejectModal(report)}
                                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1.5 text-xs font-semibold text-[#F87171] transition-colors hover:bg-[#EF4444]/25"
                                                >
                                                  <XCircle className="h-3.5 w-3.5" />
                                                  Reject
                                                </button>
                                              </>
                                            )}

                                            {report.status === 'verified' && (
                                              <button
                                                type="button"
                                                onClick={() => openResolveModal(report)}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-3 py-1.5 text-xs font-semibold text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/25"
                                              >
                                                <Wrench className="h-3.5 w-3.5" />
                                                Resolve
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </Motion.div>
                  ) : faultTab === 'my' ? (
                    <Motion.div
                      key="fault-tab-my"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="space-y-5"
                    >
                      {myFaultCompleteSummary && (
                        <div className="space-y-2">
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                            Your Personal Fault Report Totals
                          </span>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                            {[
                              {
                                label: 'Total Submitted',
                                value: myFaultCompleteSummary.total,
                                color: 'text-[#22D3EE]',
                              },
                              {
                                label: 'Pending',
                                value: myFaultCompleteSummary.pending,
                                color: 'text-[#FBBF24]',
                              },
                              {
                                label: 'Verified',
                                value: myFaultCompleteSummary.verified,
                                color: 'text-[#22D3EE]',
                              },
                              {
                                label: 'In Progress',
                                value: myFaultCompleteSummary.inProgress,
                                color: 'text-[#A78BFA]',
                              },
                              {
                                label: 'Resolved',
                                value: myFaultCompleteSummary.resolved,
                                color: 'text-[#14B8A6]',
                              },
                              {
                                label: 'Rejected',
                                value: myFaultCompleteSummary.rejected,
                                color: 'text-[#F87171]',
                              },
                            ].map((stat) => (
                              <div
                                key={stat.label}
                                className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-3.5"
                              >
                                <span className="text-[11px] text-[#94A3B8]">{stat.label}</span>
                                <p
                                  className={`mt-1.5 font-display text-2xl font-bold ${stat.color}`}
                                >
                                  {stat.value}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                          <div className="relative lg:col-span-5">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                            <input
                              type="text"
                              value={myFaultSearch}
                              onChange={(e) => setMyFaultSearch(e.target.value)}
                              placeholder="Search your reports by title, equipment name, or asset code..."
                              aria-label="Search my fault reports"
                              className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:col-span-6">
                            <select
                              value={myFaultStatusFilter}
                              onChange={(e) => setMyFaultStatusFilter(e.target.value)}
                              aria-label="Filter my reports by status"
                              className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            >
                              <option value="all">All Statuses</option>
                              {FAULT_STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.label}
                                </option>
                              ))}
                            </select>

                            <select
                              value={myFaultCategoryFilter}
                              onChange={(e) => setMyFaultCategoryFilter(e.target.value)}
                              aria-label="Filter my reports by category"
                              className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            >
                              <option value="all">All Categories</option>
                              {FAULT_CATEGORIES.map((c) => (
                                <option key={c.value} value={c.value}>
                                  {c.label}
                                </option>
                              ))}
                            </select>

                            <select
                              value={myFaultSeverityFilter}
                              onChange={(e) => setMyFaultSeverityFilter(e.target.value)}
                              aria-label="Filter my reports by reported severity"
                              className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            >
                              <option value="all">All Reported Severities</option>
                              {FAULT_SEVERITIES.map((sev) => (
                                <option key={sev.value} value={sev.value}>
                                  {sev.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center justify-end lg:col-span-1">
                            {hasMyFaultFilters && (
                              <button
                                type="button"
                                onClick={clearMyFaultFilters}
                                className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                              >
                                <X className="h-3.5 w-3.5" />
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        {isLoadingMyFaults && !hasFetchedMyFaults ? (
                          <div className="space-y-3">
                            {Array.from({ length: 4 }).map((_, idx) => (
                              <div
                                key={idx}
                                className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                              />
                            ))}
                          </div>
                        ) : myFaultError ? (
                          <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                            <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                            <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                              Unable to Load Your Fault Reports
                            </h3>
                            <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                              {myFaultError}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                fetchMyFaultReportsList({
                                  status: myFaultStatusFilter,
                                  category: myFaultCategoryFilter,
                                  severity: myFaultSeverityFilter,
                                })
                              }
                              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Retry
                            </button>
                          </div>
                        ) : filteredMyFaultRows.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                            <FileText className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                            <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                              {hasMyFaultFilters
                                ? 'No Matching Personal Reports'
                                : 'No Fault Reports Submitted Yet'}
                            </h3>
                            <p className="mt-1 text-xs text-[#94A3B8]">
                              {hasMyFaultFilters
                                ? 'No reports match your current filter or search criteria.'
                                : 'Fault reports you submit across your assigned laboratories will appear here.'}
                            </p>
                            {hasMyFaultFilters && (
                              <button
                                type="button"
                                onClick={clearMyFaultFilters}
                                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                              >
                                Clear Filters
                              </button>
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                              <span>
                                Showing{' '}
                                <strong className="text-[#F1F5F9]">
                                  {filteredMyFaultRows.length}
                                </strong>{' '}
                                personal report{filteredMyFaultRows.length === 1 ? '' : 's'}
                              </span>
                            </div>

                            <div className="space-y-3">
                              {filteredMyFaultRows.map((report) => {
                                const eqInfo = getFaultEquipmentInfo(report);
                                const labInfo = getFaultLabInfo(report);
                                const isLabAssigned = Boolean(
                                  labInfo.id && assignedLabIdSet.has(String(labInfo.id))
                                );
                                const statusBadge = FAULT_STATUS_BADGE_MAP[report.status] || {
                                  label: report.status || 'Unknown',
                                  className:
                                    'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                  dotClass: 'bg-[#94A3B8]',
                                };
                                const reportedSevBadge =
                                  FAULT_SEVERITY_BADGE_MAP[report.reportedSeverity] || {
                                    label: report.reportedSeverity || '—',
                                    className:
                                      'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                  };
                                const verifiedSevBadge = report.verifiedSeverity
                                  ? FAULT_SEVERITY_BADGE_MAP[report.verifiedSeverity]
                                  : null;

                                return (
                                  <div
                                    key={report._id}
                                    className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 transition-colors hover:border-slate-700"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                      <div className="min-w-0 space-y-1">
                                        <h3 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                          {report.title}
                                        </h3>
                                        <p className="text-xs text-[#94A3B8]">
                                          <span className="font-medium text-[#F1F5F9]">
                                            {eqInfo.name}
                                          </span>
                                          {eqInfo.assetCode && (
                                            <span className="ml-1.5 font-mono-tech text-[#22D3EE]">
                                              • {eqInfo.assetCode}
                                            </span>
                                          )}
                                          <span className="mx-1.5 text-slate-600">|</span>
                                          <span>{labInfo.name}</span>
                                          {!isLabAssigned && (
                                            <span className="ml-2 rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                                              Historical Lab
                                            </span>
                                          )}
                                        </p>
                                      </div>

                                      <span
                                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                      >
                                        <span
                                          className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                        />
                                        {statusBadge.label}
                                      </span>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                                      <span className="text-[#94A3B8]">Category:</span>
                                      <span className="font-medium text-[#F1F5F9]">
                                        {formatFaultCategoryLabel(report.category)}
                                      </span>

                                      <span className="ml-2 text-[#94A3B8]">Reported:</span>
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${reportedSevBadge.className}`}
                                      >
                                        {reportedSevBadge.label}
                                      </span>

                                      {verifiedSevBadge && (
                                        <>
                                          <span className="ml-2 text-[#94A3B8]">Verified:</span>
                                          <span
                                            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${verifiedSevBadge.className}`}
                                          >
                                            {verifiedSevBadge.label}
                                          </span>
                                        </>
                                      )}

                                      <span className="ml-auto text-[#94A3B8]">
                                        {formatDateTime(report.createdAt)}
                                      </span>
                                    </div>

                                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                                      <button
                                        type="button"
                                        onClick={() => openFaultReportDetailsModal(report, 'my')}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                        View Details
                                      </button>
                                      <span className="text-[11px] text-[#94A3B8]">
                                        Personal report history
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    </Motion.div>
                  ) : (
                    <Motion.div
                      key="fault-tab-report"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 max-w-3xl"
                    >
                      <div className="flex items-start gap-3 border-b border-slate-800 pb-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24]">
                          <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                            Report Equipment Fault
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            Submit a pending fault report for equipment in an assigned laboratory.
                            Equipment operational status remains unchanged until verified.
                          </p>
                        </div>
                      </div>

                      {assignedLabs.length === 0 ? (
                        <div className="mt-5 rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 p-6 text-center text-xs text-[#94A3B8]">
                          You do not have any assigned active laboratories available for fault
                          reporting.
                        </div>
                      ) : (
                        <form onSubmit={handleSubmitFaultReport} noValidate className="mt-5 space-y-4">
                          {faultFormSubmitError && (
                            <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{faultFormSubmitError}</span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="fault-form-lab"
                                className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                              >
                                Assigned Laboratory <span className="text-[#F87171]">*</span>
                              </label>
                              <select
                                id="fault-form-lab"
                                value={faultForm.laboratoryId}
                                onChange={(e) =>
                                  handleFaultFormFieldChange('laboratoryId', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                <option value="">Select laboratory...</option>
                                {assignedLabs.map((lab) => (
                                  <option key={lab._id} value={lab._id}>
                                    {lab.name} ({lab.code})
                                  </option>
                                ))}
                              </select>
                              {faultFormErrors.laboratoryId && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {faultFormErrors.laboratoryId}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor="fault-form-equipment"
                                className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                              >
                                Equipment Asset <span className="text-[#F87171]">*</span>
                              </label>
                              <select
                                id="fault-form-equipment"
                                value={faultForm.equipmentId}
                                onChange={(e) =>
                                  handleFaultFormFieldChange('equipmentId', e.target.value)
                                }
                                disabled={
                                  !faultForm.laboratoryId || isLoadingFaultFormEquipments
                                }
                                className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
                              >
                                <option value="">
                                  {isLoadingFaultFormEquipments
                                    ? 'Loading equipment...'
                                    : selectableFaultEquipments.length === 0
                                    ? 'No non-retired equipment available'
                                    : 'Select equipment...'}
                                </option>
                                {selectableFaultEquipments.map((eq) => (
                                  <option key={eq._id} value={eq._id}>
                                    {eq.name} ({eq.assetCode}) —{' '}
                                    {EQUIPMENT_STATUS_BADGE_MAP[eq.status]?.label || eq.status}
                                  </option>
                                ))}
                              </select>
                              {faultFormEquipmentsError && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {faultFormEquipmentsError}
                                </p>
                              )}
                              {faultFormErrors.equipmentId && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {faultFormErrors.equipmentId}
                                </p>
                              )}
                              {faultFormEquipments.length > selectableFaultEquipments.length && (
                                <p className="mt-1 text-[11px] text-[#94A3B8]">
                                  Retired equipment items are excluded from selection.
                                </p>
                              )}
                            </div>
                          </div>

                          <div>
                            <div className="mb-1.5 flex items-center justify-between">
                              <label
                                htmlFor="fault-form-title"
                                className="text-xs font-medium text-[#F1F5F9]"
                              >
                                Fault Title <span className="text-[#F87171]">*</span>
                              </label>
                              <span className="text-[11px] text-[#94A3B8]">
                                {faultForm.title.trim().length}/150
                              </span>
                            </div>
                            <input
                              id="fault-form-title"
                              type="text"
                              value={faultForm.title}
                              onChange={(e) =>
                                handleFaultFormFieldChange('title', e.target.value)
                              }
                              placeholder="e.g., Workstation fails to boot past BIOS (5–150 chars)"
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                            />
                            {faultFormErrors.title && (
                              <p className="mt-1 text-[11px] text-[#F87171]">
                                {faultFormErrors.title}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="fault-form-category"
                                className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                              >
                                Fault Category <span className="text-[#F87171]">*</span>
                              </label>
                              <select
                                id="fault-form-category"
                                value={faultForm.category}
                                onChange={(e) =>
                                  handleFaultFormFieldChange('category', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                {FAULT_CATEGORIES.map((cat) => (
                                  <option key={cat.value} value={cat.value}>
                                    {cat.label}
                                  </option>
                                ))}
                              </select>
                              {faultFormErrors.category && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {faultFormErrors.category}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor="fault-form-severity"
                                className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                              >
                                Reported Severity <span className="text-[#F87171]">*</span>
                              </label>
                              <select
                                id="fault-form-severity"
                                value={faultForm.reportedSeverity}
                                onChange={(e) =>
                                  handleFaultFormFieldChange('reportedSeverity', e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                {FAULT_SEVERITIES.map((sev) => (
                                  <option key={sev.value} value={sev.value}>
                                    {sev.label}
                                  </option>
                                ))}
                              </select>
                              {faultFormErrors.reportedSeverity && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {faultFormErrors.reportedSeverity}
                                </p>
                              )}
                            </div>
                          </div>

                          <div>
                            <div className="mb-1.5 flex items-center justify-between">
                              <label
                                htmlFor="fault-form-description"
                                className="text-xs font-medium text-[#F1F5F9]"
                              >
                                Detailed Description <span className="text-[#F87171]">*</span>
                              </label>
                              <span className="text-[11px] text-[#94A3B8]">
                                {faultForm.description.trim().length}/2000
                              </span>
                            </div>
                            <textarea
                              id="fault-form-description"
                              rows={4}
                              value={faultForm.description}
                              onChange={(e) =>
                                handleFaultFormFieldChange('description', e.target.value)
                              }
                              placeholder="Describe symptoms, error codes, or observed behavior (10–2000 chars)..."
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                            />
                            {faultFormErrors.description && (
                              <p className="mt-1 text-[11px] text-[#F87171]">
                                {faultFormErrors.description}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                            <span className="text-[11px] text-[#94A3B8]">
                              New reports are created with <strong>pending</strong> status.
                            </span>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setFaultTab('laboratory')}
                                disabled={isSubmittingFault}
                                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                              >
                                Cancel
                              </button>
                              <Motion.button
                                type="submit"
                                disabled={isSubmittingFault}
                                whileHover={
                                  prefersReducedMotion || isSubmittingFault
                                    ? undefined
                                    : { scale: 1.02 }
                                }
                                whileTap={
                                  prefersReducedMotion || isSubmittingFault
                                    ? undefined
                                    : { scale: 0.98 }
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                              >
                                {isSubmittingFault ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Send className="h-3.5 w-3.5" />
                                )}
                                {isSubmittingFault ? 'Submitting...' : 'Submit Fault Report'}
                              </Motion.button>
                            </div>
                          </div>
                        </form>
                      )}
                    </Motion.div>
                  )}
                </AnimatePresence>
              </Motion.div>
            ) : activeSection === 'bookings' ? (
              <Motion.div
                key="lab-assistant-bookings"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Header & Refresh */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Review student and faculty laboratory booking requests, approve or reject
                      pending bookings, and inspect approved daily schedules
                      {collegeTimezone ? ` (${collegeTimezone})` : ''}.
                    </p>
                  </div>
                  <Motion.button
                    type="button"
                    onClick={() => {
                      if (!bookingLabId) return;
                      if (bookingTab === 'schedule') {
                        fetchApprovedSchedule(bookingLabId, scheduleDateYmd, collegeTimezone, {
                          isRefresh: true,
                        });
                      } else {
                        const effectiveStatus =
                          bookingTab === 'pending' ? 'pending' : bookingStatusFilter;
                        const { from, to } = buildTimezoneDateBounds(
                          bookingFromDate,
                          bookingToDate,
                          collegeTimezone
                        );
                        fetchLabBookingsList(
                          bookingLabId,
                          {
                            status: effectiveStatus,
                            bookingType: bookingTypeFilter,
                            from,
                            to,
                          },
                          { isRefresh: true }
                        );
                      }
                    }}
                    disabled={
                      !bookingLabId ||
                      isLoadingBookings ||
                      isRefreshingBookings ||
                      isLoadingSchedule ||
                      isRefreshingSchedule
                    }
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        isRefreshingBookings || isRefreshingSchedule ? 'animate-spin' : ''
                      }`}
                    />
                    Refresh
                  </Motion.button>
                </div>

                {/* Assigned Laboratory Selector + Tabs */}
                <div className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex-1 space-y-2 max-w-md">
                    <label
                      htmlFor="booking-lab-selector"
                      className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]"
                    >
                      Assigned Active Laboratory
                    </label>
                    <select
                      id="booking-lab-selector"
                      value={bookingLabId}
                      onChange={(e) => handleBookingLabDropdownChange(e.target.value)}
                      disabled={isLoadingLabs || assignedLabs.length === 0}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
                    >
                      {assignedLabs.length === 0 ? (
                        <option value="">No assigned laboratories available</option>
                      ) : (
                        assignedLabs.map((lab) => (
                          <option key={lab._id} value={lab._id}>
                            {lab.name} ({lab.code}) — Capacity: {lab.capacity ?? '—'}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Booking management tabs"
                    className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-1"
                  >
                    {[
                      { id: 'all', label: 'All Bookings', icon: Calendar },
                      { id: 'pending', label: 'Pending Requests', icon: Clock },
                      { id: 'schedule', label: 'Approved Schedule', icon: CalendarDays },
                    ].map((tab) => {
                      const TabIcon = tab.icon;
                      const active = bookingTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setBookingTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#22D3EE] text-[#080F1C] font-semibold'
                              : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                          }`}
                        >
                          <TabIcon className="h-3.5 w-3.5" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isLoadingLabs && !hasFetchedLabs ? (
                  <BookingsSkeleton />
                ) : labsError && assignedLabs.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Assigned Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">{labsError}</p>
                    <button
                      type="button"
                      onClick={() => fetchAssignedLabs({ autoSelectFirst: true })}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </button>
                  </div>
                ) : assignedLabs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-16 px-4 text-center">
                    <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Assigned Laboratories
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                      You must be assigned to an active laboratory to view and review booking
                      requests.
                    </p>
                  </div>
                ) : !bookingLabId ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-14 px-4 text-center text-sm text-[#94A3B8]">
                    Select an assigned laboratory above to inspect its bookings.
                  </div>
                ) : (
                  <>
                    {/* Selected Laboratory Complete Booking Summary */}
                    {bookingCompleteSummary && (
                      <div className="space-y-2">
                        <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          Complete Selected Laboratory Booking Totals
                        </span>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                          {[
                            {
                              label: 'Total',
                              value: bookingCompleteSummary.total,
                              color: 'text-[#22D3EE]',
                            },
                            {
                              label: 'Pending',
                              value: bookingCompleteSummary.pending,
                              color: 'text-[#FBBF24]',
                            },
                            {
                              label: 'Approved',
                              value: bookingCompleteSummary.approved,
                              color: 'text-[#14B8A6]',
                            },
                            {
                              label: 'Rejected',
                              value: bookingCompleteSummary.rejected,
                              color: 'text-[#F87171]',
                            },
                            {
                              label: 'Cancelled',
                              value: bookingCompleteSummary.cancelled,
                              color: 'text-[#94A3B8]',
                            },
                            {
                              label: 'Completed',
                              value: bookingCompleteSummary.completed,
                              color: 'text-[#38BDF8]',
                            },
                          ].map((stat) => (
                            <div
                              key={stat.label}
                              className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-3.5"
                            >
                              <span className="text-[11px] text-[#94A3B8]">{stat.label}</span>
                              <p className={`mt-1 font-display text-2xl font-bold ${stat.color}`}>
                                {stat.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <AnimatePresence mode="wait">
                      {bookingTab === 'schedule' ? (
                        <Motion.div
                          key="booking-tab-schedule"
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5"
                        >
                          {/* Date Navigation Header */}
                          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                            <div>
                              <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                                Approved Schedule —{' '}
                                {formatYmdDisplay(scheduleDateYmd, collegeTimezone)}
                              </h2>
                              <p className="mt-0.5 text-xs text-[#94A3B8]">
                                Timezone: {collegeTimezone || 'Institution Local'} • Reserved seats
                                indicate approved reservations, not actual physical attendance.
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setScheduleDateYmd((prev) => addDaysToYmd(prev, -1))
                                }
                                aria-label="Previous day"
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                              >
                                <ChevronLeft className="h-4 w-4" />
                                Prev
                              </button>

                              <input
                                type="date"
                                value={scheduleDateYmd}
                                onChange={(e) => {
                                  if (e.target.value) setScheduleDateYmd(e.target.value);
                                }}
                                aria-label="Select schedule date"
                                className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-1.5 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  setScheduleDateYmd(getTodayYmdInTimezone(collegeTimezone))
                                }
                                className="rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                              >
                                Today
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setScheduleDateYmd((prev) => addDaysToYmd(prev, 1))
                                }
                                aria-label="Next day"
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                              >
                                Next
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/65 p-3 text-xs text-[#94A3B8]">
                            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                            <span>
                              Individual bookings reserve 1 seat each (not a specific workstation)
                              and multiple individual bookings may overlap within capacity. Full
                              laboratory bookings are exclusive reservations. Pending requests do not
                              reserve capacity.
                            </span>
                          </div>

                          {isLoadingSchedule && !hasFetchedSchedule ? (
                            <div className="space-y-3">
                              {Array.from({ length: 3 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                                />
                              ))}
                            </div>
                          ) : scheduleError ? (
                            <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                              <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                              <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                Unable to Load Approved Schedule
                              </h3>
                              <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                                {scheduleError}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  fetchApprovedSchedule(
                                    bookingLabId,
                                    scheduleDateYmd,
                                    collegeTimezone
                                  )
                                }
                                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Retry
                              </button>
                            </div>
                          ) : scheduleBookings.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                              <CalendarDays className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                              <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                No Approved Reservations on This Date
                              </h3>
                              <p className="mt-1 text-xs text-[#94A3B8]">
                                No approved individual or full-laboratory bookings intersect{' '}
                                {formatYmdDisplay(scheduleDateYmd, collegeTimezone)}.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {scheduleBookings.map((booking) => {
                                const req = getBookingRequesterInfo(booking);
                                const isFullLab = booking.bookingType === 'full_lab';
                                return (
                                  <div
                                    key={booking._id}
                                    className={`rounded-xl border p-4 transition-colors ${
                                      isFullLab
                                        ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/10'
                                        : 'border-slate-800 bg-[#080F1C]/80'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                      <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-mono-tech text-xs font-semibold text-[#22D3EE]">
                                            {formatBookingTimeOnly(
                                              booking.startTime,
                                              booking.endTime,
                                              collegeTimezone
                                            )}
                                          </span>
                                          <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                                              isFullLab
                                                ? 'border-[#8B5CF6]/45 bg-[#8B5CF6]/20 text-[#A78BFA]'
                                                : 'border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]'
                                            }`}
                                          >
                                            {isFullLab
                                              ? 'Full Laboratory (Exclusive)'
                                              : 'Individual Seat (1 Seat)'}
                                          </span>
                                        </div>
                                        <h3 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                          {booking.purpose || 'Approved Booking'}
                                        </h3>
                                        <p className="text-xs text-[#94A3B8]">
                                          <span className="font-medium text-[#F1F5F9]">
                                            {req.name}
                                          </span>
                                          {req.role ? ` • ${formatRoleLabel(req.role)}` : ''}
                                          {req.department ? ` • ${req.department}` : ''}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <span className="rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 font-mono-tech text-[11px] text-[#F1F5F9]">
                                          {booking.seatsRequired ?? 1} seat
                                          {(booking.seatsRequired ?? 1) === 1 ? '' : 's'} reserved
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setDetailBooking(booking)}
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          Details
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </Motion.div>
                      ) : (
                        <Motion.div
                          key={`booking-tab-${bookingTab}`}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5"
                        >
                          {/* Filters Toolbar */}
                          <div className="space-y-3">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                              <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                                <input
                                  type="text"
                                  value={bookingSearch}
                                  onChange={(e) => setBookingSearch(e.target.value)}
                                  placeholder="Search by requester name or booking purpose..."
                                  aria-label="Search bookings"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>

                              {hasBookingFilters && (
                                <button
                                  type="button"
                                  onClick={clearBookingFilters}
                                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Clear Filters
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                              {bookingTab === 'all' && (
                                <select
                                  value={bookingStatusFilter}
                                  onChange={(e) => setBookingStatusFilter(e.target.value)}
                                  aria-label="Filter bookings by status"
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
                                value={bookingTypeFilter}
                                onChange={(e) => setBookingTypeFilter(e.target.value)}
                                aria-label="Filter bookings by type"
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
                                  value={bookingFromDate}
                                  onChange={(e) => setBookingFromDate(e.target.value)}
                                  aria-label="Booking filter start date"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-[#94A3B8] shrink-0">To</span>
                                <input
                                  type="date"
                                  value={bookingToDate}
                                  onChange={(e) => setBookingToDate(e.target.value)}
                                  aria-label="Booking filter end date"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          {isLoadingBookings && !hasFetchedBookings ? (
                            <div className="space-y-3">
                              {Array.from({ length: 4 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                                />
                              ))}
                            </div>
                          ) : bookingsError ? (
                            <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                              <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                              <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                Unable to Load Bookings
                              </h3>
                              <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                                {bookingsError}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  const effectiveStatus =
                                    bookingTab === 'pending' ? 'pending' : bookingStatusFilter;
                                  const { from, to } = buildTimezoneDateBounds(
                                    bookingFromDate,
                                    bookingToDate,
                                    collegeTimezone
                                  );
                                  fetchLabBookingsList(bookingLabId, {
                                    status: effectiveStatus,
                                    bookingType: bookingTypeFilter,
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
                          ) : filteredBookingRows.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                              <CalendarCheck className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                              <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                {hasBookingFilters
                                  ? 'No Matching Bookings'
                                  : bookingTab === 'pending'
                                  ? 'No Pending Booking Requests'
                                  : 'No Bookings Found for This Laboratory'}
                              </h3>
                              <p className="mt-1 text-xs text-[#94A3B8]">
                                {hasBookingFilters
                                  ? 'No booking records match your current filters or search criteria.'
                                  : 'Booking requests for this laboratory will appear here once submitted.'}
                              </p>
                              {hasBookingFilters && (
                                <button
                                  type="button"
                                  onClick={clearBookingFilters}
                                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                                >
                                  Clear Filters
                                </button>
                              )}
                            </div>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
                                <span>
                                  Showing{' '}
                                  <strong className="text-[#F1F5F9]">
                                    {filteredBookingRows.length}
                                  </strong>{' '}
                                  booking{filteredBookingRows.length === 1 ? '' : 's'}
                                </span>
                                {isLoadingBookings && (
                                  <span className="inline-flex items-center gap-1.5 text-[#22D3EE]">
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    Updating...
                                  </span>
                                )}
                              </div>

                              {/* Desktop Responsive Table */}
                              <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-800">
                                <table className="w-full min-w-[960px] border-collapse text-left text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-800 bg-[#080F1C]/90 font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                                      <th className="py-3.5 px-4 font-semibold">Requester</th>
                                      <th className="py-3.5 px-4 font-semibold">Type & Seats</th>
                                      <th className="py-3.5 px-4 font-semibold">Purpose</th>
                                      <th className="py-3.5 px-4 font-semibold">Schedule Window</th>
                                      <th className="py-3.5 px-4 font-semibold">Status</th>
                                      <th className="py-3.5 px-4 font-semibold text-right">
                                        Actions
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-800/80 bg-[#080F1C]/40">
                                    {filteredBookingRows.map((booking) => {
                                      const req = getBookingRequesterInfo(booking);
                                      const statusBadge =
                                        BOOKING_STATUS_BADGE_MAP[booking.status] || {
                                          label: booking.status || 'Unknown',
                                          className:
                                            'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                          dotClass: 'bg-[#94A3B8]',
                                        };
                                      const isPending = booking.status === 'pending';
                                      const startMs = new Date(booking.startTime).getTime();
                                      const startPassed =
                                        Number.isFinite(startMs) && startMs <= bookingClockMs;

                                      return (
                                        <tr
                                          key={booking._id}
                                          className="transition-colors hover:bg-[#111C2E]/70"
                                        >
                                          <td className="py-3.5 px-4">
                                            <div className="font-medium text-[#F1F5F9]">
                                              {req.name}
                                            </div>
                                            <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                                              {req.role ? formatRoleLabel(req.role) : 'Member'}
                                              {req.department ? ` • ${req.department}` : ''}
                                            </div>
                                          </td>
                                          <td className="py-3.5 px-4">
                                            <div className="font-medium text-[#F1F5F9]">
                                              {formatBookingTypeLabel(booking.bookingType)}
                                            </div>
                                            <div className="mt-0.5 font-mono-tech text-[11px] text-[#22D3EE]">
                                              {booking.seatsRequired ?? 1} seat
                                              {(booking.seatsRequired ?? 1) === 1 ? '' : 's'}
                                            </div>
                                          </td>
                                          <td className="py-3.5 px-4 max-w-[240px]">
                                            <p className="line-clamp-2 text-[#F1F5F9]">
                                              {booking.purpose || '—'}
                                            </p>
                                          </td>
                                          <td className="py-3.5 px-4 whitespace-nowrap text-[#F1F5F9]">
                                            {formatBookingTimeRange(
                                              booking.startTime,
                                              booking.endTime,
                                              collegeTimezone
                                            )}
                                          </td>
                                          <td className="py-3.5 px-4">
                                            <div className="space-y-1">
                                              <span
                                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                              >
                                                <span
                                                  className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                                />
                                                {statusBadge.label}
                                              </span>
                                              {isPending && startPassed && (
                                                <div className="text-[10px] font-medium text-[#FBBF24]">
                                                  Start time passed
                                                </div>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-3.5 px-4">
                                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => setDetailBooking(booking)}
                                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                              >
                                                <Eye className="h-3.5 w-3.5" />
                                                Details
                                              </button>

                                              {isPending && !startPassed && (
                                                <button
                                                  type="button"
                                                  onClick={() => openApproveBookingModal(booking)}
                                                  className="inline-flex items-center gap-1 rounded-lg border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-2.5 py-1 text-[11px] font-semibold text-[#2DD4BF] hover:bg-[#14B8A6]/25"
                                                >
                                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                                  Approve
                                                </button>
                                              )}

                                              {isPending && (
                                                <button
                                                  type="button"
                                                  onClick={() => openRejectBookingModal(booking)}
                                                  className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                                                >
                                                  <XCircle className="h-3.5 w-3.5" />
                                                  Reject
                                                </button>
                                              )}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>

                              {/* Mobile & Tablet Cards */}
                              <div className="grid grid-cols-1 gap-3.5 lg:hidden">
                                {filteredBookingRows.map((booking) => {
                                  const req = getBookingRequesterInfo(booking);
                                  const statusBadge =
                                    BOOKING_STATUS_BADGE_MAP[booking.status] || {
                                      label: booking.status || 'Unknown',
                                      className:
                                        'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                      dotClass: 'bg-[#94A3B8]',
                                    };
                                  const isPending = booking.status === 'pending';
                                  const startMs = new Date(booking.startTime).getTime();
                                  const startPassed =
                                    Number.isFinite(startMs) && startMs <= bookingClockMs;

                                  return (
                                    <div
                                      key={booking._id}
                                      className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                                            {booking.purpose || 'Laboratory Booking'}
                                          </h3>
                                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                                            {req.name}
                                            {req.role ? ` • ${formatRoleLabel(req.role)}` : ''}
                                            {req.department ? ` • ${req.department}` : ''}
                                          </p>
                                        </div>
                                        <span
                                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadge.className}`}
                                        >
                                          <span
                                            className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                          />
                                          {statusBadge.label}
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-800/80 bg-[#111C2E]/60 p-2.5 text-[11px]">
                                        <div>
                                          <span className="text-[#94A3B8]">Booking Type</span>
                                          <p className="font-medium text-[#F1F5F9]">
                                            {formatBookingTypeLabel(booking.bookingType)}
                                          </p>
                                        </div>
                                        <div>
                                          <span className="text-[#94A3B8]">Seats Required</span>
                                          <p className="font-mono-tech font-medium text-[#22D3EE]">
                                            {booking.seatsRequired ?? 1}
                                          </p>
                                        </div>
                                        <div className="col-span-2">
                                          <span className="text-[#94A3B8]">Schedule</span>
                                          <p className="font-medium text-[#F1F5F9]">
                                            {formatBookingTimeRange(
                                              booking.startTime,
                                              booking.endTime,
                                              collegeTimezone
                                            )}
                                          </p>
                                          {isPending && startPassed && (
                                            <p className="mt-0.5 text-[10px] font-medium text-[#FBBF24]">
                                              Scheduled start time has passed (only rejection allowed).
                                            </p>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex flex-wrap gap-2">
                                        <button
                                          type="button"
                                          onClick={() => setDetailBooking(booking)}
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9]"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          Details
                                        </button>
                                        {isPending && !startPassed && (
                                          <button
                                            type="button"
                                            onClick={() => openApproveBookingModal(booking)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-3 py-1.5 text-xs font-semibold text-[#2DD4BF]"
                                          >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Approve
                                          </button>
                                        )}
                                        {isPending && (
                                          <button
                                            type="button"
                                            onClick={() => openRejectBookingModal(booking)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1.5 text-xs font-semibold text-[#F87171]"
                                          >
                                            <XCircle className="h-3.5 w-3.5" />
                                            Reject
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </Motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </Motion.div>
            ) : activeSection === 'inspections' ? (
              <Motion.div
                key="lab-assistant-inspections"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Header & Refresh */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Conduct structured laboratory inspections, review laboratory inspection
                      history, and access your immutable inspection records.
                    </p>
                  </div>
                  {inspectionTab !== 'conduct' && (
                    <Motion.button
                      type="button"
                      onClick={() => {
                        if (inspectionTab === 'history' && inspectionLabId) {
                          const { from, to } = buildTimezoneDateBounds(
                            historyFromDate,
                            historyToDate,
                            collegeTimezone
                          );
                          fetchLabInspectionsList(
                            inspectionLabId,
                            {
                              overallStatus: historyOverallStatusFilter,
                              inspectionType: historyTypeFilter,
                              followUpRequired: historyFollowUpFilter,
                              from,
                              to,
                            },
                            { isRefresh: true }
                          );
                        } else if (inspectionTab === 'my') {
                          const { from, to } = buildTimezoneDateBounds(
                            myInspFromDate,
                            myInspToDate,
                            collegeTimezone
                          );
                          fetchMyInspectionsList(
                            {
                              overallStatus: myInspOverallStatusFilter,
                              inspectionType: myInspTypeFilter,
                              followUpRequired: myInspFollowUpFilter,
                              from,
                              to,
                            },
                            { isRefresh: true }
                          );
                        }
                      }}
                      disabled={
                        inspectionTab === 'history'
                          ? !inspectionLabId ||
                            isLoadingLabInspections ||
                            isRefreshingLabInspections
                          : isLoadingMyInspections || isRefreshingMyInspections
                      }
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${
                          (inspectionTab === 'history'
                            ? isRefreshingLabInspections
                            : isRefreshingMyInspections)
                            ? 'animate-spin'
                            : ''
                        }`}
                      />
                      Refresh
                    </Motion.button>
                  )}
                </div>

                {/* Inspections Tabs */}
                <div
                  role="tablist"
                  aria-label="Laboratory inspection tabs"
                  className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-[#111C2E]/90 p-1"
                >
                  {[
                    { id: 'conduct', label: 'Conduct Inspection', icon: ListChecks },
                    { id: 'history', label: 'Laboratory History', icon: History },
                    { id: 'my', label: 'My Inspections', icon: FileText },
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    const active = inspectionTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleInspectionTabChange(tab.id)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#22D3EE] text-[#080F1C] font-semibold'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  {inspectionTab === 'conduct' ? (
                    <Motion.div
                      key="inspection-tab-conduct"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="space-y-5"
                    >
                      {lastSubmittedInspectionResult && (
                        <div className="rounded-2xl border border-[#14B8A6]/45 bg-[#14B8A6]/10 p-5 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2DD4BF]" />
                              <div>
                                <h2 className="font-display text-base font-bold text-[#F1F5F9]">
                                  Inspection Submitted —{' '}
                                  {lastSubmittedInspectionResult.laboratoryName}
                                </h2>
                                <p className="mt-0.5 text-xs text-[#94A3B8]">
                                  {lastSubmittedInspectionResult.message}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setLastSubmittedInspectionResult(null)}
                              aria-label="Dismiss inspection result"
                              className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="text-[#94A3B8]">Recorded Overall Status:</span>
                            {lastSubmittedInspectionResult.overallStatus && (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                  INSPECTION_STATUS_BADGE_MAP[
                                    lastSubmittedInspectionResult.overallStatus
                                  ]?.className || 'border-slate-700 text-[#F1F5F9]'
                                }`}
                              >
                                {INSPECTION_STATUS_BADGE_MAP[
                                  lastSubmittedInspectionResult.overallStatus
                                ]?.label || lastSubmittedInspectionResult.overallStatus}
                              </span>
                            )}
                            <span className="text-[#94A3B8]">Follow-up Required:</span>
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                lastSubmittedInspectionResult.followUpRequired
                                  ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                                  : 'border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]'
                              }`}
                            >
                              {lastSubmittedInspectionResult.followUpRequired ? 'Yes' : 'No'}
                            </span>
                          </div>
                        </div>
                      )}

                      {isLoadingLabs && !hasFetchedLabs ? (
                        <InspectionsSkeleton />
                      ) : labsError && assignedLabs.length === 0 ? (
                        <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                          <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                          <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                            Unable to Load Assigned Laboratories
                          </h2>
                          <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                            {labsError}
                          </p>
                          <button
                            type="button"
                            onClick={() => fetchAssignedLabs({ autoSelectFirst: true })}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                          >
                            <RotateCcw className="h-4 w-4" />
                            Retry
                          </button>
                        </div>
                      ) : assignedLabs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-16 px-4 text-center">
                          <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Assigned Laboratories
                          </h2>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            You must be assigned to an active laboratory to conduct inspections.
                          </p>
                        </div>
                      ) : (
                        <form
                          onSubmit={handlePrepareInspectionConfirm}
                          noValidate
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-6"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                            <div>
                              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                                Conduct Laboratory Inspection
                              </h2>
                              <p className="mt-0.5 text-xs text-[#94A3B8]">
                                Complete all six checklist categories explicitly. At least one
                                category must be applicable.
                              </p>
                            </div>

                            {isInspectionFormDirty && (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3 py-1 text-xs font-medium text-[#FBBF24]">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
                                Unsaved inspection in progress
                              </span>
                            )}
                          </div>

                          {inspectionSubmitError && (
                            <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{inspectionSubmitError}</span>
                            </div>
                          )}

                          {/* Laboratory & Inspection Type */}
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor="conduct-inspection-lab"
                                className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                              >
                                Assigned Active Laboratory{' '}
                                <span className="text-[#F87171]">*</span>
                              </label>
                              <select
                                id="conduct-inspection-lab"
                                value={conductLabId}
                                onChange={(e) =>
                                  handleConductInspectionLabChange(e.target.value)
                                }
                                className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                <option value="">Select laboratory...</option>
                                {assignedLabs.map((lab) => (
                                  <option key={lab._id} value={lab._id}>
                                    {lab.name} ({lab.code}) — {lab.department}
                                  </option>
                                ))}
                              </select>
                              {inspectionFormErrors.laboratoryId && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {inspectionFormErrors.laboratoryId}
                                </p>
                              )}
                            </div>

                            <div>
                              <label
                                htmlFor="conduct-inspection-type"
                                className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                              >
                                Inspection Type <span className="text-[#F87171]">*</span>
                              </label>
                              <select
                                id="conduct-inspection-type"
                                value={inspectionType}
                                onChange={(e) => setInspectionType(e.target.value)}
                                className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                {INSPECTION_TYPES.map((typeOpt) => (
                                  <option key={typeOpt.value} value={typeOpt.value}>
                                    {typeOpt.label}
                                  </option>
                                ))}
                              </select>
                              {inspectionFormErrors.inspectionType && (
                                <p className="mt-1 text-[11px] text-[#F87171]">
                                  {inspectionFormErrors.inspectionType}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Checklist Completion Progress */}
                          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#F1F5F9]">
                                Checklist Completion Progress
                              </span>
                              <span className="font-mono-tech text-[#22D3EE]">
                                {inspectionChecklistProgress.answered}/
                                {inspectionChecklistProgress.total} categories answered (
                                {inspectionChecklistProgress.applicable} applicable)
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                              <Motion.div
                                initial={false}
                                animate={{ width: `${inspectionChecklistProgress.percent}%` }}
                                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                                className="h-full rounded-full bg-[#22D3EE]"
                              />
                            </div>
                          </div>

                          {inspectionFormErrors.checklist && (
                            <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{inspectionFormErrors.checklist}</span>
                            </div>
                          )}

                          {/* Six Mandatory Checklist Categories */}
                          <div className="space-y-4">
                            {INSPECTION_CHECKLIST_CATEGORIES.map((meta, index) => {
                              const currentItem =
                                inspectionChecklist.find(
                                  (entry) => entry.category === meta.category
                                ) || {
                                  category: meta.category,
                                  status: '',
                                  remarks: '',
                                };
                              const requiresDetailedRemarks =
                                currentItem.status === 'needs_attention' ||
                                currentItem.status === 'unsatisfactory';
                              const itemError = inspectionFormErrors.items?.[meta.category];

                              return (
                                <div
                                  key={meta.category}
                                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                                    itemError
                                      ? 'border-[#EF4444]/50 bg-[#080F1C]/85'
                                      : 'border-slate-800 bg-[#080F1C]/75'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                                        {index + 1}. {meta.label}
                                      </h3>
                                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                                        {meta.helper}
                                      </p>
                                    </div>
                                    {currentItem.status && (
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                          INSPECTION_STATUS_BADGE_MAP[currentItem.status]
                                            ?.className || ''
                                        }`}
                                      >
                                        {INSPECTION_STATUS_BADGE_MAP[currentItem.status]
                                          ?.label || currentItem.status}
                                      </span>
                                    )}
                                  </div>

                                  <div
                                    role="radiogroup"
                                    aria-label={`${meta.label} status`}
                                    className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                                  >
                                    {INSPECTION_ITEM_STATUSES.map((opt) => {
                                      const selected = currentItem.status === opt.value;
                                      return (
                                        <button
                                          key={opt.value}
                                          type="button"
                                          role="radio"
                                          aria-checked={selected}
                                          onClick={() =>
                                            handleChecklistItemChange(
                                              meta.category,
                                              'status',
                                              opt.value
                                            )
                                          }
                                          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                                            selected
                                              ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                                              : 'border-slate-800 bg-[#111C2E]/80 text-[#94A3B8] hover:border-slate-700 hover:text-[#F1F5F9]'
                                          }`}
                                        >
                                          {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                                          <span>{opt.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  <div>
                                    <div className="mb-1 flex items-center justify-between">
                                      <label
                                        htmlFor={`insp-remarks-${meta.category}`}
                                        className="text-[11px] font-medium text-[#94A3B8]"
                                      >
                                        Remarks{' '}
                                        {requiresDetailedRemarks ? (
                                          <span className="text-[#FBBF24]">
                                            (Required, 5–500 chars)
                                          </span>
                                        ) : (
                                          '(Optional, max 500 chars)'
                                        )}
                                      </label>
                                      <span className="text-[11px] text-[#94A3B8]">
                                        {String(currentItem.remarks || '').trim().length}/500
                                      </span>
                                    </div>
                                    <input
                                      id={`insp-remarks-${meta.category}`}
                                      type="text"
                                      value={currentItem.remarks}
                                      onChange={(e) =>
                                        handleChecklistItemChange(
                                          meta.category,
                                          'remarks',
                                          e.target.value
                                        )
                                      }
                                      placeholder={
                                        meta.category === 'electrical_safety'
                                          ? 'Record visible observations only; refer suspected hazards to qualified personnel...'
                                          : 'Add observation notes...'
                                      }
                                      className="w-full rounded-xl border border-slate-700/80 bg-[#111C2E]/85 px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                                    />
                                  </div>

                                  {itemError && (
                                    <p className="text-[11px] text-[#F87171]">{itemError}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* General Remarks */}
                          <div>
                            <div className="mb-1.5 flex items-center justify-between">
                              <label
                                htmlFor="conduct-inspection-general-remarks"
                                className="text-xs font-medium text-[#F1F5F9]"
                              >
                                General Remarks (Optional)
                              </label>
                              <span className="text-[11px] text-[#94A3B8]">
                                {inspectionGeneralRemarks.trim().length}/2000
                              </span>
                            </div>
                            <textarea
                              id="conduct-inspection-general-remarks"
                              rows={3}
                              value={inspectionGeneralRemarks}
                              onChange={(e) => {
                                setInspectionGeneralRemarks(e.target.value);
                                if (inspectionFormErrors.generalRemarks) {
                                  setInspectionFormErrors((prev) => {
                                    const next = { ...prev };
                                    delete next.generalRemarks;
                                    return next;
                                  });
                                }
                              }}
                              placeholder="Summarize overall laboratory observations (max 2000 characters)..."
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                            />
                            {inspectionFormErrors.generalRemarks && (
                              <p className="mt-1 text-[11px] text-[#F87171]">
                                {inspectionFormErrors.generalRemarks}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                            <span className="text-[11px] text-[#94A3B8]">
                              Inspections are immutable historical records and do not automatically
                              alter equipment status.
                            </span>
                            <div className="flex items-center gap-3">
                              {isInspectionFormDirty && (
                                <button
                                  type="button"
                                  disabled={isSubmittingInspection}
                                  onClick={() => {
                                    pendingDiscardActionRef.current = () =>
                                      resetInspectionForm(conductLabId);
                                    setPendingDiscardModalOpen(true);
                                  }}
                                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                                >
                                  Reset Form
                                </button>
                              )}

                              <Motion.button
                                type="submit"
                                disabled={isSubmittingInspection}
                                whileHover={
                                  prefersReducedMotion || isSubmittingInspection
                                    ? undefined
                                    : { scale: 1.02 }
                                }
                                whileTap={
                                  prefersReducedMotion || isSubmittingInspection
                                    ? undefined
                                    : { scale: 0.98 }
                                }
                                className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                              >
                                <ClipboardCheck className="h-3.5 w-3.5" />
                                Review & Submit Inspection
                              </Motion.button>
                            </div>
                          </div>
                        </form>
                      )}
                    </Motion.div>
                  ) : inspectionTab === 'history' ? (
                    <Motion.div
                      key="inspection-tab-history"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="space-y-5"
                    >
                      {/* Assigned Active Laboratory Selector */}
                      <div className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:flex-row sm:items-end sm:justify-between">
                        <div className="flex-1 space-y-2 max-w-md">
                          <label
                            htmlFor="inspection-history-lab"
                            className="block font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]"
                          >
                            Assigned Active Laboratory
                          </label>
                          <select
                            id="inspection-history-lab"
                            value={inspectionLabId}
                            onChange={(e) => handleInspectionHistoryLabChange(e.target.value)}
                            disabled={isLoadingLabs || assignedLabs.length === 0}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
                          >
                            {assignedLabs.length === 0 ? (
                              <option value="">No assigned laboratories available</option>
                            ) : (
                              assignedLabs.map((lab) => (
                                <option key={lab._id} value={lab._id}>
                                  {lab.name} ({lab.code}) — {lab.department}
                                </option>
                              ))
                            )}
                          </select>
                        </div>
                      </div>

                      {isLoadingLabs && !hasFetchedLabs ? (
                        <InspectionsSkeleton />
                      ) : assignedLabs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-16 px-4 text-center">
                          <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Assigned Laboratories
                          </h2>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            You must be assigned to an active laboratory to view laboratory-wide
                            inspection history.
                          </p>
                        </div>
                      ) : !inspectionLabId ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/80 py-14 px-4 text-center text-sm text-[#94A3B8]">
                          Select an assigned laboratory above to inspect its history.
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                          <div className="space-y-3">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                              <div className="relative flex-1">
                                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                                <input
                                  type="text"
                                  value={historySearch}
                                  onChange={(e) => setHistorySearch(e.target.value)}
                                  placeholder="Search by inspector name, type, or general remarks..."
                                  aria-label="Search laboratory inspections"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>

                              {hasHistoryFilters && (
                                <button
                                  type="button"
                                  onClick={clearHistoryFilters}
                                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Clear Filters
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                              <select
                                value={historyOverallStatusFilter}
                                onChange={(e) =>
                                  setHistoryOverallStatusFilter(e.target.value)
                                }
                                aria-label="Filter by overall status"
                                className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                <option value="all">All Overall Statuses</option>
                                {INSPECTION_OVERALL_STATUSES.map((s) => (
                                  <option key={s.value} value={s.value}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>

                              <select
                                value={historyTypeFilter}
                                onChange={(e) => setHistoryTypeFilter(e.target.value)}
                                aria-label="Filter by inspection type"
                                className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                <option value="all">All Inspection Types</option>
                                {INSPECTION_TYPES.map((t) => (
                                  <option key={t.value} value={t.value}>
                                    {t.label}
                                  </option>
                                ))}
                              </select>

                              <select
                                value={historyFollowUpFilter}
                                onChange={(e) => setHistoryFollowUpFilter(e.target.value)}
                                aria-label="Filter by follow-up requirement"
                                className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                              >
                                <option value="all">Follow-Up: All</option>
                                <option value="true">Follow-Up Required</option>
                                <option value="false">No Follow-Up Required</option>
                              </select>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-[#94A3B8] shrink-0">From</span>
                                <input
                                  type="date"
                                  value={historyFromDate}
                                  onChange={(e) => setHistoryFromDate(e.target.value)}
                                  aria-label="Inspection history from date"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] text-[#94A3B8] shrink-0">To</span>
                                <input
                                  type="date"
                                  value={historyToDate}
                                  onChange={(e) => setHistoryToDate(e.target.value)}
                                  aria-label="Inspection history to date"
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>

                          {isLoadingLabInspections && !hasFetchedLabInspections ? (
                            <div className="space-y-3">
                              {Array.from({ length: 4 }).map((_, idx) => (
                                <div
                                  key={idx}
                                  className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                                />
                              ))}
                            </div>
                          ) : labInspectionsError ? (
                            <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                              <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                              <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                Unable to Load Inspection History
                              </h3>
                              <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                                {labInspectionsError}
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  const { from, to } = buildTimezoneDateBounds(
                                    historyFromDate,
                                    historyToDate,
                                    collegeTimezone
                                  );
                                  fetchLabInspectionsList(inspectionLabId, {
                                    overallStatus: historyOverallStatusFilter,
                                    inspectionType: historyTypeFilter,
                                    followUpRequired: historyFollowUpFilter,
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
                          ) : filteredLabInspectionRows.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                              <History className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                              <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                {hasHistoryFilters
                                  ? 'No Matching Inspections'
                                  : 'No Inspections Recorded Yet'}
                              </h3>
                              <p className="mt-1 text-xs text-[#94A3B8]">
                                {hasHistoryFilters
                                  ? 'No inspection records match your current filters.'
                                  : 'Completed inspections for this laboratory will appear here.'}
                              </p>
                              {hasHistoryFilters && (
                                <button
                                  type="button"
                                  onClick={clearHistoryFilters}
                                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                                >
                                  Clear Filters
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {filteredLabInspectionRows.map((inspection) => {
                                const inspector = getFaultActorInfo(inspection.inspectedBy);
                                const statusBadge =
                                  INSPECTION_STATUS_BADGE_MAP[inspection.overallStatus] || {
                                    label: inspection.overallStatus || 'Unknown',
                                    className:
                                      'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                    dotClass: 'bg-[#94A3B8]',
                                  };

                                return (
                                  <div
                                    key={inspection._id}
                                    className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 transition-colors hover:border-slate-700"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                      <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                            {formatInspectionTypeLabel(
                                              inspection.inspectionType
                                            )}{' '}
                                            Inspection
                                          </span>
                                          <span
                                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                          >
                                            <span
                                              className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                            />
                                            {statusBadge.label}
                                          </span>
                                          <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                              inspection.followUpRequired
                                                ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                                                : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                            }`}
                                          >
                                            {inspection.followUpRequired
                                              ? 'Follow-up flagged at submission'
                                              : 'No follow-up flagged'}
                                          </span>
                                        </div>
                                        <p className="text-xs text-[#94A3B8]">
                                          Inspector:{' '}
                                          <strong className="text-[#F1F5F9]">
                                            {inspector.name || '—'}
                                          </strong>
                                          <span className="mx-1.5 text-slate-600">|</span>
                                          <span>
                                            {formatTimestampInTimezone(
                                              inspection.inspectedAt || inspection.createdAt,
                                              collegeTimezone
                                            )}
                                          </span>
                                        </p>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          openInspectionDetailsModal(inspection, 'history')
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                        View Details
                                      </button>
                                    </div>

                                    {inspection.generalRemarks && (
                                      <p className="mt-2.5 line-clamp-2 rounded-lg border border-slate-800/80 bg-[#111C2E]/60 px-3 py-2 text-xs text-[#94A3B8]">
                                        {inspection.generalRemarks}
                                      </p>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </Motion.div>
                  ) : (
                    <Motion.div
                      key="inspection-tab-my"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                          <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                            <input
                              type="text"
                              value={myInspSearch}
                              onChange={(e) => setMyInspSearch(e.target.value)}
                              placeholder="Search your inspections by laboratory, type, or remarks..."
                              aria-label="Search my inspections"
                              className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>

                          {hasMyInspFilters && (
                            <button
                              type="button"
                              onClick={clearMyInspFilters}
                              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Clear Filters
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                          <select
                            value={myInspOverallStatusFilter}
                            onChange={(e) => setMyInspOverallStatusFilter(e.target.value)}
                            aria-label="Filter my inspections by overall status"
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Overall Statuses</option>
                            {INSPECTION_OVERALL_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </select>

                          <select
                            value={myInspTypeFilter}
                            onChange={(e) => setMyInspTypeFilter(e.target.value)}
                            aria-label="Filter my inspections by type"
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Inspection Types</option>
                            {INSPECTION_TYPES.map((t) => (
                              <option key={t.value} value={t.value}>
                                {t.label}
                              </option>
                            ))}
                          </select>

                          <select
                            value={myInspFollowUpFilter}
                            onChange={(e) => setMyInspFollowUpFilter(e.target.value)}
                            aria-label="Filter my inspections by follow-up requirement"
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">Follow-Up: All</option>
                            <option value="true">Follow-Up Required</option>
                            <option value="false">No Follow-Up Required</option>
                          </select>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#94A3B8] shrink-0">From</span>
                            <input
                              type="date"
                              value={myInspFromDate}
                              onChange={(e) => setMyInspFromDate(e.target.value)}
                              aria-label="My inspections from date"
                              className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#94A3B8] shrink-0">To</span>
                            <input
                              type="date"
                              value={myInspToDate}
                              onChange={(e) => setMyInspToDate(e.target.value)}
                              aria-label="My inspections to date"
                              className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {isLoadingMyInspections && !hasFetchedMyInspections ? (
                        <div className="space-y-3">
                          {Array.from({ length: 4 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                            />
                          ))}
                        </div>
                      ) : myInspectionsError ? (
                        <div className="rounded-xl border border-[#EF4444]/40 bg-[#080F1C]/70 p-8 text-center">
                          <AlertCircle className="mx-auto h-9 w-9 text-[#F87171]" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            Unable to Load Your Inspections
                          </h3>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            {myInspectionsError}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              const { from, to } = buildTimezoneDateBounds(
                                myInspFromDate,
                                myInspToDate,
                                collegeTimezone
                              );
                              fetchMyInspectionsList({
                                overallStatus: myInspOverallStatusFilter,
                                inspectionType: myInspTypeFilter,
                                followUpRequired: myInspFollowUpFilter,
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
                      ) : filteredMyInspectionRows.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                          <FileText className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            {hasMyInspFilters
                              ? 'No Matching Personal Inspections'
                              : 'No Personal Inspections Recorded Yet'}
                          </h3>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            {hasMyInspFilters
                              ? 'No inspections match your current filter criteria.'
                              : 'Inspections you submit will appear here as immutable historical records.'}
                          </p>
                          {hasMyInspFilters && (
                            <button
                              type="button"
                              onClick={clearMyInspFilters}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                            >
                              Clear Filters
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredMyInspectionRows.map((inspection) => {
                            const labInfo = getFaultLabInfo(inspection);
                            const isLabAssigned = Boolean(
                              labInfo.id && assignedLabIdSet.has(String(labInfo.id))
                            );
                            const statusBadge =
                              INSPECTION_STATUS_BADGE_MAP[inspection.overallStatus] || {
                                label: inspection.overallStatus || 'Unknown',
                                className:
                                  'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                dotClass: 'bg-[#94A3B8]',
                              };

                            return (
                              <div
                                key={inspection._id}
                                className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 transition-colors hover:border-slate-700 space-y-3"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F9]">
                                        {labInfo.name}
                                        {labInfo.code ? ` (${labInfo.code})` : ''}
                                      </h3>
                                      {!isLabAssigned && (
                                        <span className="rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                                          Historical Lab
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
                                    <p className="text-xs text-[#94A3B8]">
                                      {formatInspectionTypeLabel(inspection.inspectionType)} •{' '}
                                      {formatTimestampInTimezone(
                                        inspection.inspectedAt || inspection.createdAt,
                                        collegeTimezone
                                      )}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => openInspectionDetailsModal(inspection, 'my')}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View Details
                                  </button>
                                </div>

                                {Array.isArray(inspection.checklist) &&
                                  inspection.checklist.length > 0 && (
                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-[11px]">
                                      {inspection.checklist.map((item) => {
                                        const itemBadge =
                                          INSPECTION_STATUS_BADGE_MAP[item.status] || {
                                            label: item.status || '—',
                                            className:
                                              'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                          };
                                        return (
                                          <div
                                            key={item.category}
                                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#111C2E]/65 px-2.5 py-1.5"
                                          >
                                            <span className="truncate text-[#94A3B8]">
                                              {formatChecklistCategoryLabel(item.category)}
                                            </span>
                                            <span
                                              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${itemBadge.className}`}
                                            >
                                              {itemBadge.label}
                                            </span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Motion.div>
                  )}
                </AnimatePresence>
              </Motion.div>
            ) : (
              /* ============================================================ */
              /* PROCUREMENT REQUESTS SECTION (LAB ASSISTANT)                 */
              /* ============================================================ */
              <Motion.div
                key="lab-assistant-procurement"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Header & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Monitor low-stock inventory items needing replenishment and track the status
                      of your submitted procurement requests.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Motion.button
                      type="button"
                      onClick={() => openProcurementModal(null)}
                      whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Request Procurement
                    </Motion.button>

                    <Motion.button
                      type="button"
                      onClick={() => {
                        if (procurementTab === 'lowStock') {
                          fetchLowStockList({ isRefresh: true });
                        } else {
                          fetchMyProcurementRequests(
                            { status: procurementStatusFilter },
                            { isRefresh: true, alsoRefreshUnfiltered: true }
                          );
                        }
                      }}
                      disabled={
                        procurementTab === 'lowStock'
                          ? isLoadingLowStock || isRefreshingLowStock
                          : isLoadingProcurements || isRefreshingProcurements
                      }
                      whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          (procurementTab === 'lowStock'
                            ? isRefreshingLowStock
                            : isRefreshingProcurements)
                            ? 'animate-spin'
                            : ''
                        }`}
                      />
                      Refresh
                    </Motion.button>
                  </div>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {[
                    {
                      label: 'Low-Stock Items',
                      value: lowStockItems.length,
                      color: '#F59E0B',
                    },
                    {
                      label: 'My Total Requests',
                      value: procurementSummaryCounts.total,
                      color: '#F1F5F9',
                    },
                    {
                      label: 'Pending Review',
                      value: procurementSummaryCounts.pending,
                      color: '#FBBF24',
                    },
                    {
                      label: 'Approved / In Progress',
                      value:
                        procurementSummaryCounts.approved +
                        procurementSummaryCounts.ordered +
                        procurementSummaryCounts.partially_received,
                      color: '#22D3EE',
                    },
                    {
                      label: 'Received',
                      value: procurementSummaryCounts.received,
                      color: '#4ADE80',
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="rounded-xl border border-slate-800/90 bg-[#111C2E]/90 p-4"
                    >
                      <p className="text-[11px] font-medium text-[#94A3B8]">{card.label}</p>
                      <p
                        className="mt-1.5 font-display text-2xl font-bold"
                        style={{ color: card.color }}
                      >
                        <AnimatedNumber value={card.value} />
                      </p>
                    </div>
                  ))}
                </div>

                {/* Internal Tabs */}
                <div
                  role="tablist"
                  aria-label="Procurement management tabs"
                  className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-[#111C2E]/90 p-1"
                >
                  {[
                    {
                      id: 'lowStock',
                      label: `Low-Stock Inventory (${lowStockItems.length})`,
                      icon: Boxes,
                    },
                    {
                      id: 'requests',
                      label: `My Procurement Requests (${procurementSummaryCounts.total})`,
                      icon: ShoppingCart,
                    },
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    const active = procurementTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setProcurementTab(tab.id)}
                        className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#22D3EE] text-[#080F1C] font-semibold'
                            : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  {procurementTab === 'lowStock' ? (
                    <Motion.div
                      key="procurement-tab-low-stock"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="space-y-4"
                    >
                      {/* Low-Stock Search & Category Filter */}
                      <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                          <div className="relative md:col-span-6">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                            <input
                              type="text"
                              value={lowStockSearch}
                              onChange={(e) => setLowStockSearch(e.target.value)}
                              placeholder="Search low-stock items by name, SKU, or storage location..."
                              aria-label="Search low-stock inventory"
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>

                          <div className="md:col-span-4">
                            <select
                              aria-label="Filter low-stock by category"
                              value={lowStockCategoryFilter}
                              onChange={(e) => setLowStockCategoryFilter(e.target.value)}
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            >
                              <option value="all">All Categories</option>
                              {INVENTORY_CATEGORY_OPTIONS.map((cat) => (
                                <option key={cat.value} value={cat.value}>
                                  {cat.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center justify-end md:col-span-2">
                            {hasLowStockFilters && (
                              <button
                                type="button"
                                onClick={clearLowStockFilters}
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
                          <strong className="text-[#F1F5F9]">{filteredLowStockItems.length}</strong>{' '}
                          low-stock {filteredLowStockItems.length === 1 ? 'item' : 'items'} requiring
                          replenishment attention
                        </div>
                      </div>

                      {lowStockError && !isLoadingLowStock && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{lowStockError}</span>
                        </div>
                      )}

                      {isLoadingLowStock && !hasFetchedLowStock ? (
                        <InspectionsSkeleton />
                      ) : isRefreshingLowStock ? (
                        <InspectionsSkeleton />
                      ) : filteredLowStockItems.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                          <Boxes className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            {hasLowStockFilters
                              ? 'No Matching Low-Stock Items'
                              : 'No Low-Stock Items Right Now'}
                          </h2>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            {hasLowStockFilters
                              ? 'Adjust your search or category filter to view other low-stock items.'
                              : 'All active institutional inventory items are currently above minimum stock thresholds. You can still submit a procurement request for any active item.'}
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                          {filteredLowStockItems.map((item) => {
                            const currentQty = item.quantity ?? 0;
                            const minLevel = item.minimumStockLevel ?? 0;
                            const isOutOfStock = currentQty <= 0;
                            const categoryLabel =
                              INVENTORY_CATEGORY_LABELS[item.category] || item.category || 'Other';

                            return (
                              <div
                                key={item._id}
                                className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 space-y-4 hover:border-slate-700 transition-colors"
                              >
                                <div className="space-y-3">
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                                        {item.name}
                                      </h3>
                                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                                        {item.sku && (
                                          <span className="font-mono-tech text-[#22D3EE]">
                                            {item.sku}
                                          </span>
                                        )}
                                        <span className="rounded-md border border-slate-700 bg-[#080F1C]/80 px-2 py-0.5 text-[11px] text-[#94A3B8]">
                                          {categoryLabel}
                                        </span>
                                      </div>
                                    </div>

                                    <span
                                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                        isOutOfStock
                                          ? 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]'
                                          : 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                                      }`}
                                    >
                                      {isOutOfStock ? 'Out of Stock' : 'Low Stock'}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-[#080F1C]/75 p-3 text-xs">
                                    <div>
                                      <span className="text-[11px] text-[#94A3B8]">Current Stock</span>
                                      <p
                                        className={`mt-0.5 font-mono-tech font-bold ${
                                          isOutOfStock ? 'text-[#F87171]' : 'text-[#FBBF24]'
                                        }`}
                                      >
                                        {currentQty} {item.unit}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] text-[#94A3B8]">Min. Level</span>
                                      <p className="mt-0.5 font-mono-tech font-semibold text-[#F1F5F9]">
                                        {minLevel} {item.unit}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] text-[#94A3B8]">Unit</span>
                                      <p className="mt-0.5 font-medium capitalize text-[#F1F5F9]">
                                        {item.unit || '—'}
                                      </p>
                                    </div>
                                  </div>

                                  {item.storageLocation && (
                                    <p className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#14B8A6]" />
                                      <span>Storage Location: {item.storageLocation}</span>
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center justify-end border-t border-slate-800/80 pt-3">
                                  <button
                                    type="button"
                                    onClick={() => openProcurementModal(item)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3.5 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                                  >
                                    <PackagePlus className="h-3.5 w-3.5" />
                                    Request Procurement
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Motion.div>
                  ) : (
                    <Motion.div
                      key="procurement-tab-requests"
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="space-y-4"
                    >
                      {/* My Procurement Requests Filters */}
                      <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                          <div className="relative md:col-span-6">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                            <input
                              type="text"
                              value={procurementSearch}
                              onChange={(e) => setProcurementSearch(e.target.value)}
                              placeholder="Search by inventory item, SKU, reason, or review notes..."
                              aria-label="Search my procurement requests"
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                            />
                          </div>

                          <div className="md:col-span-4">
                            <select
                              aria-label="Filter procurement requests by status"
                              value={procurementStatusFilter}
                              onChange={(e) => setProcurementStatusFilter(e.target.value)}
                              className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                            >
                              <option value="all">All Statuses</option>
                              {PROCUREMENT_STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center justify-end md:col-span-2">
                            {hasProcurementFilters && (
                              <button
                                type="button"
                                onClick={clearProcurementFilters}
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
                            {filteredProcurementRequests.length}
                          </strong>{' '}
                          of{' '}
                          <strong className="text-[#F1F5F9]">
                            {procurementSummaryCounts.total}
                          </strong>{' '}
                          submitted procurement{' '}
                          {procurementSummaryCounts.total === 1 ? 'request' : 'requests'}
                        </div>
                      </div>

                      {procurementsError && !isLoadingProcurements && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{procurementsError}</span>
                        </div>
                      )}

                      {isLoadingProcurements && !hasFetchedProcurements ? (
                        <InspectionsSkeleton />
                      ) : isRefreshingProcurements ? (
                        <InspectionsSkeleton />
                      ) : filteredProcurementRequests.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                          <ShoppingCart className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Procurement Requests Found
                          </h2>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            {hasProcurementFilters
                              ? 'No procurement requests match your current filters.'
                              : 'Submit a procurement request from the Low-Stock Inventory tab when supplies run low.'}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredProcurementRequests.map((req) => {
                            const itemObj =
                              req.inventoryItemId && typeof req.inventoryItemId === 'object'
                                ? req.inventoryItemId
                                : null;
                            const statusBadge = PROCUREMENT_STATUS_BADGE_MAP[req.status] || {
                              label: req.status || 'Unknown',
                              className: 'bg-slate-700/45 text-[#94A3B8] border-slate-600/60',
                              dotClass: 'bg-[#94A3B8]',
                            };
                            const unitLabel = itemObj?.unit ? ` ${itemObj.unit}` : '';
                            const categoryLabel = itemObj?.category
                              ? INVENTORY_CATEGORY_LABELS[itemObj.category] || itemObj.category
                              : null;

                            return (
                              <div
                                key={req._id}
                                className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 space-y-3"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                                        {itemObj?.name || 'Inventory Item'}
                                      </h3>
                                      {itemObj?.sku && (
                                        <span className="font-mono-tech text-xs text-[#22D3EE]">
                                          {itemObj.sku}
                                        </span>
                                      )}
                                      {categoryLabel && (
                                        <span className="rounded-md border border-slate-700 bg-[#080F1C]/80 px-2 py-0.5 text-[11px] text-[#94A3B8]">
                                          {categoryLabel}
                                        </span>
                                      )}
                                    </div>
                                    <p className="font-mono-tech text-[11px] text-[#94A3B8]">
                                      Submitted:{' '}
                                      {formatTimestampInTimezone(req.createdAt, collegeTimezone)}
                                      {req.reviewedAt
                                        ? ` • Reviewed: ${formatTimestampInTimezone(
                                            req.reviewedAt,
                                            collegeTimezone
                                          )}`
                                        : ''}
                                    </p>
                                  </div>

                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                                    />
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
                                  <span className="text-[#94A3B8]">
                                    Approved:{' '}
                                    <strong className="font-mono-tech text-[#22D3EE]">
                                      {req.status === 'pending' && !(req.quantityApproved > 0)
                                        ? 'Pending'
                                        : `${req.quantityApproved ?? 0}${unitLabel}`}
                                    </strong>
                                  </span>
                                  <span className="text-[#94A3B8]">
                                    Received:{' '}
                                    <strong className="font-mono-tech text-[#4ADE80]">
                                      {req.quantityReceived ?? 0}
                                      {unitLabel}
                                    </strong>
                                  </span>
                                  {typeof itemObj?.quantity === 'number' && (
                                    <span className="ml-auto font-mono-tech text-[11px] text-[#94A3B8]">
                                      Current Stock: {itemObj.quantity}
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
                                    <strong className="text-[#F1F5F9]">
                                      Administrator Review Notes:{' '}
                                    </strong>
                                    {req.reviewNotes}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Motion.div>
                  )}
                </AnimatePresence>
              </Motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* ==================================================================== */}
      {/* Laboratory Details Modal (Read-Only)                                 */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {labDetailModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLabDetailModalOpen(false)}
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
              aria-labelledby="assistant-lab-detail-title"
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="assistant-lab-detail-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      {detailLabData?.name || 'Laboratory Details'}
                    </h2>
                    {detailLabData?.code && (
                      <p className="font-mono-tech text-xs text-[#22D3EE]">
                        {detailLabData.code}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLabDetailModalOpen(false)}
                  aria-label="Close laboratory details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingLabDetail ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#22D3EE]" />
                  <p className="mt-3 text-xs text-[#94A3B8]">Loading laboratory details...</p>
                </div>
              ) : labDetailError ? (
                <div className="mt-5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-5 text-center text-xs text-[#F87171]">
                  <AlertCircle className="mx-auto h-6 w-6" />
                  <p className="mt-2">{labDetailError}</p>
                  {detailLabTargetId && (
                    <button
                      type="button"
                      onClick={() => openLabDetailsModal(detailLabTargetId)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 px-3 py-1.5 font-semibold hover:bg-[#EF4444]/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  )}
                </div>
              ) : detailLabData ? (
                <div className="mt-5 space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Department</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {detailLabData.department || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Location</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {detailLabData.location || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Laboratory Type</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {formatLabTypeLabel(detailLabData.type)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Seating Capacity</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {detailLabData.capacity ?? '—'} seats
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Status</span>
                      <p className="mt-0.5 font-medium text-[#14B8A6]">
                        {detailLabData.isActive ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Last Updated</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {formatDateTime(detailLabData.updatedAt || detailLabData.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                    <span className="text-[#94A3B8]">Description</span>
                    <p className="mt-1 leading-relaxed text-[#F1F5F9]">
                      {detailLabData.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
                    <button
                      type="button"
                      onClick={() => setLabDetailModalOpen(false)}
                      className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = detailLabData._id;
                        setLabDetailModalOpen(false);
                        handleViewLabEquipment(targetId);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <Cpu className="h-3.5 w-3.5" />
                      View Equipment
                    </button>
                  </div>
                </div>
              ) : null}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Equipment Details Modal (Read-Only)                                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {eqDetailModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEqDetailModalOpen(false)}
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
              aria-labelledby="assistant-equipment-detail-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {eqDetailData?.assetCode && (
                      <span className="font-mono-tech rounded-md border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 text-xs font-semibold text-[#22D3EE]">
                        {eqDetailData.assetCode}
                      </span>
                    )}
                    {eqDetailData?.status && (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          EQUIPMENT_STATUS_BADGE_MAP[eqDetailData.status]?.className ||
                          'bg-slate-700/40 text-[#94A3B8] border-slate-600/50'
                        }`}
                      >
                        {EQUIPMENT_STATUS_BADGE_MAP[eqDetailData.status]?.label ||
                          eqDetailData.status}
                      </span>
                    )}
                    {eqDetailData?.condition && (
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          EQUIPMENT_CONDITION_BADGE_MAP[eqDetailData.condition] ||
                          'bg-slate-700/40 text-[#94A3B8] border-slate-600/50'
                        }`}
                      >
                        {formatConditionLabel(eqDetailData.condition)}
                      </span>
                    )}
                  </div>
                  <h2
                    id="assistant-equipment-detail-title"
                    className="mt-2 font-display text-lg font-bold text-[#F1F5F9]"
                  >
                    {eqDetailData?.name || 'Equipment Details'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEqDetailModalOpen(false)}
                  aria-label="Close equipment details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingEqDetail ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#22D3EE]" />
                  <p className="mt-3 text-xs text-[#94A3B8]">Loading equipment specifications...</p>
                </div>
              ) : eqDetailError ? (
                <div className="mt-5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-5 text-center text-xs text-[#F87171]">
                  <AlertCircle className="mx-auto h-6 w-6" />
                  <p className="mt-2">{eqDetailError}</p>
                  {eqDetailTargetId && selectedLabId && (
                    <button
                      type="button"
                      onClick={() => openEquipmentDetailsModal(eqDetailTargetId)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 px-3 py-1.5 font-semibold hover:bg-[#EF4444]/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  )}
                </div>
              ) : eqDetailData ? (
                <div className="mt-5 space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Category</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {formatCategoryLabel(eqDetailData.category)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Manufacturer</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {eqDetailData.manufacturer || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Model Number</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {eqDetailData.modelNumber || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                      <span className="text-[#94A3B8]">Serial Number</span>
                      <p className="mt-0.5 font-mono-tech font-medium text-[#F1F5F9]">
                        {eqDetailData.serialNumber || '—'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 sm:col-span-2">
                      <span className="text-[#94A3B8]">Warranty Expiry Date</span>
                      <p className="mt-0.5 font-medium text-[#F1F5F9]">
                        {formatCalendarDate(eqDetailData.warrantyExpiryDate)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                    <span className="text-[#94A3B8]">Description</span>
                    <p className="mt-1 leading-relaxed text-[#F1F5F9]">
                      {eqDetailData.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                    <div className="mb-2 flex items-center gap-2">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#22D3EE]" />
                      <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Technical Specifications (
                        {extractSpecificationEntries(eqDetailData.specifications).length})
                      </span>
                    </div>
                    {extractSpecificationEntries(eqDetailData.specifications).length === 0 ? (
                      <p className="text-[#94A3B8]">No specifications recorded.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {extractSpecificationEntries(eqDetailData.specifications).map((spec) => (
                          <div
                            key={spec.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#111C2E]/80 px-3 py-2"
                          >
                            <span className="text-[#94A3B8]">{spec.key}</span>
                            <span className="font-medium text-[#F1F5F9]">{spec.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                    <span className="text-[11px] text-[#94A3B8]">
                      Read-only equipment record
                    </span>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {eqDetailData.status !== 'retired' && (
                        <button
                          type="button"
                          onClick={() =>
                            openReportFaultForEquipment(selectedLabId, eqDetailData)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-4 py-2 text-xs font-semibold text-[#FBBF24] hover:bg-[#F59E0B]/25"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Report Fault
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEqDetailModalOpen(false)}
                        className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Fault Report Details Modal                                           */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {faultDetailModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFaultDetailModalOpen(false)}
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
              aria-labelledby="fault-detail-modal-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {faultDetailData && (
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          FAULT_STATUS_BADGE_MAP[faultDetailData.status]?.className ||
                          'bg-slate-700/40 text-[#94A3B8] border-slate-600/50'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            FAULT_STATUS_BADGE_MAP[faultDetailData.status]?.dotClass ||
                            'bg-[#94A3B8]'
                          }`}
                        />
                        {FAULT_STATUS_BADGE_MAP[faultDetailData.status]?.label ||
                          faultDetailData.status}
                      </span>
                      <span className="rounded-md border border-slate-700 bg-[#080F1C] px-2 py-0.5 text-[11px] text-[#94A3B8]">
                        {formatFaultCategoryLabel(faultDetailData.category)}
                      </span>
                    </div>
                  )}
                  <h2
                    id="fault-detail-modal-title"
                    className="font-display text-lg font-bold text-[#F1F5F9]"
                  >
                    {faultDetailData?.title || 'Fault Report Details'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFaultDetailModalOpen(false)}
                  aria-label="Close fault details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingFaultDetail ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#22D3EE]" />
                  <p className="mt-3 text-xs text-[#94A3B8]">Loading fault report details...</p>
                </div>
              ) : faultDetailError ? (
                <div className="mt-5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-5 text-center text-xs text-[#F87171]">
                  <AlertCircle className="mx-auto h-6 w-6" />
                  <p className="mt-2">{faultDetailError}</p>
                  {faultDetailTarget && (
                    <button
                      type="button"
                      onClick={() =>
                        openFaultReportDetailsModal(faultDetailTarget, faultDetailSource)
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 px-3 py-1.5 font-semibold hover:bg-[#EF4444]/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  )}
                </div>
              ) : faultDetailData ? (
                (() => {
                  const eqInfo = getFaultEquipmentInfo(faultDetailData);
                  const labInfo = getFaultLabInfo(faultDetailData);
                  const reporter = getFaultActorInfo(faultDetailData.reportedBy);
                  const reviewer = getFaultActorInfo(faultDetailData.reviewedBy);
                  const resolver = getFaultActorInfo(faultDetailData.resolvedBy);
                  const timeline = buildFaultActivityTimeline(faultDetailData);
                  const reportedSevBadge =
                    FAULT_SEVERITY_BADGE_MAP[faultDetailData.reportedSeverity];
                  const verifiedSevBadge = faultDetailData.verifiedSeverity
                    ? FAULT_SEVERITY_BADGE_MAP[faultDetailData.verifiedSeverity]
                    : null;

                  return (
                    <div className="mt-5 space-y-4 text-xs">
                      {faultDetailSource === 'my' && !faultDetailLabAssigned && (
                        <div className="flex items-start gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3 text-[#94A3B8]">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                          <span>
                            This report belongs to a laboratory that is no longer assigned to your
                            account. Displaying details returned by your personal reports view.
                          </span>
                        </div>
                      )}

                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                        <span className="text-[#94A3B8]">Description</span>
                        <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#F1F5F9]">
                          {faultDetailData.description || '—'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Equipment</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {eqInfo.name}
                            {eqInfo.assetCode ? ` (${eqInfo.assetCode})` : ''}
                          </p>
                          {(eqInfo.category || eqInfo.status) && (
                            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                              {eqInfo.category ? formatCategoryLabel(eqInfo.category) : ''}
                              {eqInfo.category && eqInfo.status ? ' • ' : ''}
                              {eqInfo.status
                                ? EQUIPMENT_STATUS_BADGE_MAP[eqInfo.status]?.label ||
                                  eqInfo.status
                                : ''}
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Laboratory</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {labInfo.name}
                            {labInfo.code ? ` (${labInfo.code})` : ''}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Reported Severity</span>
                          <div className="mt-1">
                            {reportedSevBadge ? (
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${reportedSevBadge.className}`}
                              >
                                {reportedSevBadge.label}
                              </span>
                            ) : (
                              '—'
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Verified Severity</span>
                          <div className="mt-1">
                            {verifiedSevBadge ? (
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${verifiedSevBadge.className}`}
                              >
                                {verifiedSevBadge.label}
                              </span>
                            ) : (
                              <span className="text-[#94A3B8]">Not verified yet</span>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Reported By</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {reporter.name || '—'}
                            {reporter.role ? ` (${formatRoleLabel(reporter.role)})` : ''}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Submission Date</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatDateTime(faultDetailData.createdAt)}
                          </p>
                        </div>
                      </div>

                      {(faultDetailData.reviewedAt ||
                        reviewer.name ||
                        faultDetailData.reviewNotes) && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-2">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Review Details
                          </span>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                              <span className="text-[#94A3B8]">Reviewed By: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {reviewer.name || '—'}
                                {reviewer.role ? ` (${formatRoleLabel(reviewer.role)})` : ''}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#94A3B8]">Review Date: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {formatDateTime(faultDetailData.reviewedAt)}
                              </span>
                            </div>
                          </div>
                          {faultDetailData.reviewNotes && (
                            <div>
                              <span className="text-[#94A3B8]">Review Notes: </span>
                              <p className="mt-0.5 text-[#F1F5F9]">
                                {faultDetailData.reviewNotes}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {(faultDetailData.resolvedAt ||
                        resolver.name ||
                        faultDetailData.resolutionNotes) && (
                        <div className="rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 p-3.5 space-y-2">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                            Resolution Details
                          </span>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                              <span className="text-[#94A3B8]">Resolved By: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {resolver.name || '—'}
                                {resolver.role ? ` (${formatRoleLabel(resolver.role)})` : ''}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#94A3B8]">Resolution Date: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {formatDateTime(faultDetailData.resolvedAt)}
                              </span>
                            </div>
                          </div>
                          {faultDetailData.resolutionNotes && (
                            <div>
                              <span className="text-[#94A3B8]">Resolution Notes: </span>
                              <p className="mt-0.5 text-[#F1F5F9]">
                                {faultDetailData.resolutionNotes}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Chronological Activity Timeline from Actual Timestamps */}
                      {timeline.length > 0 && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-3">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Activity Timeline
                          </span>
                          <div className="space-y-3 border-l border-slate-700 pl-4 ml-1.5">
                            {timeline.map((event) => (
                              <div key={event.id} className="relative">
                                <span
                                  className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#080F1C]"
                                  style={{ backgroundColor: event.accent }}
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-[#F1F5F9]">
                                    {event.label}
                                  </span>
                                  <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                                    {formatDateTime(event.timestamp)}
                                  </span>
                                </div>
                                {event.actor && (
                                  <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                    By: <span className="text-[#F1F5F9]">{event.actor}</span>
                                  </p>
                                )}
                                {event.detail && (
                                  <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                    {event.detail}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {faultDetailLabAssigned && faultDetailData.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  const target = faultDetailData;
                                  setFaultDetailModalOpen(false);
                                  openVerifyModal(target);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-3.5 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#14B8A6]/25"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Verify
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const target = faultDetailData;
                                  setFaultDetailModalOpen(false);
                                  openRejectModal(target);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-3.5 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                          {faultDetailLabAssigned && faultDetailData.status === 'verified' && (
                            <button
                              type="button"
                              onClick={() => {
                                const target = faultDetailData;
                                setFaultDetailModalOpen(false);
                                openResolveModal(target);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-3.5 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/25"
                            >
                              <Wrench className="h-3.5 w-3.5" />
                              Resolve
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setFaultDetailModalOpen(false)}
                          className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : null}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Verify Fault Report Confirmation Modal                               */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {verifyModalReport && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isVerifyingFault && setVerifyModalReport(null)}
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
              aria-labelledby="verify-fault-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#14B8A6]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmVerifyFault} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="verify-fault-modal-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Verify Fault Report
                      </h2>
                      <p className="text-xs text-[#94A3B8] line-clamp-1">
                        {verifyModalReport.title}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isVerifyingFault && setVerifyModalReport(null)}
                    aria-label="Close verify dialog"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3.5 text-xs leading-relaxed text-[#F1F5F9]">
                  <p className="font-semibold text-[#FBBF24]">Equipment Status Notice</p>
                  <p className="mt-1 text-[#94A3B8]">
                    Verifying this report transitions <strong>operational</strong> equipment to{' '}
                    <strong>faulty</strong>. Equipment that is already faulty or under maintenance
                    retains its current status.
                  </p>
                </div>

                {verifyError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{verifyError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="verify-fault-severity"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Verified Severity <span className="text-[#F87171]">*</span>
                  </label>
                  <select
                    id="verify-fault-severity"
                    value={verifySeverity}
                    onChange={(e) => {
                      setVerifySeverity(e.target.value);
                      if (verifyError) setVerifyError('');
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#14B8A6] focus:outline-none"
                  >
                    {FAULT_SEVERITIES.map((sev) => (
                      <option key={sev.value} value={sev.value}>
                        {sev.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="verify-fault-notes"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Review Notes (Optional)
                    </label>
                    <span className="text-[11px] text-[#94A3B8]">
                      {verifyNotes.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="verify-fault-notes"
                    rows={3}
                    value={verifyNotes}
                    onChange={(e) => {
                      setVerifyNotes(e.target.value);
                      if (verifyError) setVerifyError('');
                    }}
                    placeholder="Optional verification observations (max 1000 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#14B8A6] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => !isVerifyingFault && setVerifyModalReport(null)}
                    disabled={isVerifyingFault}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isVerifyingFault}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#2DD4BF] disabled:opacity-60"
                  >
                    {isVerifyingFault && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isVerifyingFault ? 'Verifying...' : 'Confirm Verification'}
                  </Motion.button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Reject Fault Report Confirmation Modal                               */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {rejectModalReport && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isRejectingFault && setRejectModalReport(null)}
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
              aria-labelledby="reject-fault-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#EF4444]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmRejectFault} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]">
                      <XCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="reject-fault-modal-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Reject Fault Report
                      </h2>
                      <p className="text-xs text-[#94A3B8] line-clamp-1">
                        {rejectModalReport.title}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isRejectingFault && setRejectModalReport(null)}
                    aria-label="Close reject dialog"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3.5 text-xs leading-relaxed text-[#94A3B8]">
                  Rejecting this report marks it as <strong className="text-[#F87171]">rejected</strong>{' '}
                  and does <strong className="text-[#F1F5F9]">not</strong> change the equipment’s
                  status.
                </div>

                {rejectError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{rejectError}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="reject-fault-notes"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Rejection Reason <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="text-[11px] text-[#94A3B8]">
                      {rejectNotes.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="reject-fault-notes"
                    rows={3}
                    value={rejectNotes}
                    onChange={(e) => {
                      setRejectNotes(e.target.value);
                      if (rejectError) setRejectError('');
                    }}
                    placeholder="Explain why this fault report is rejected (5–1000 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#EF4444] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => !isRejectingFault && setRejectModalReport(null)}
                    disabled={isRejectingFault}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isRejectingFault}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#F87171] disabled:opacity-60"
                  >
                    {isRejectingFault && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isRejectingFault ? 'Rejecting...' : 'Confirm Rejection'}
                  </Motion.button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Resolve Verified Fault Report Modal                                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {resolveModalReport && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isResolvingFault) {
                setResolveModalReport(null);
                setResolveResultSummary(null);
              }
            }}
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
              aria-labelledby="resolve-fault-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              {resolveResultSummary ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <div>
                        <h2
                          id="resolve-fault-modal-title"
                          className="font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          Fault Resolved
                        </h2>
                        <p className="text-xs text-[#94A3B8]">
                          {resolveResultSummary.message}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[#94A3B8]">Remaining Confirmed Faults</span>
                      <span className="font-mono-tech text-sm font-bold text-[#22D3EE]">
                        {resolveResultSummary.remainingFaults}
                      </span>
                    </div>

                    {resolveResultSummary.remainingFaults > 0 ? (
                      <p className="leading-relaxed text-[#FBBF24]">
                        Unresolved confirmed faults remain on this equipment (
                        {resolveResultSummary.remainingFaults} remaining).
                      </p>
                    ) : resolveResultSummary.eligibleForOperationalReview ? (
                      <p className="leading-relaxed text-[#2DD4BF]">
                        No confirmed faults remain. This equipment is now eligible for
                        operational review; it has not been automatically restored to operational
                        status.
                      </p>
                    ) : (
                      <p className="leading-relaxed text-[#94A3B8]">
                        Equipment status remains controlled by administrative review and active
                        maintenance state.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResolveModalReport(null);
                        setResolveResultSummary(null);
                      }}
                      className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmResolveFault} className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]">
                        <Wrench className="h-5 w-5" />
                      </div>
                      <div>
                        <h2
                          id="resolve-fault-modal-title"
                          className="font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          Resolve Fault Report
                        </h2>
                        <p className="text-xs text-[#94A3B8] line-clamp-1">
                          {resolveModalReport.title}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => !isResolvingFault && setResolveModalReport(null)}
                      aria-label="Close resolve dialog"
                      className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3.5 text-xs leading-relaxed text-[#94A3B8]">
                    Resolving this verified fault documents the completed action. Equipment is{' '}
                    <strong className="text-[#F1F5F9]">not</strong> automatically restored to
                    operational status.
                  </div>

                  {resolveError && (
                    <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{resolveError}</span>
                    </div>
                  )}

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label
                        htmlFor="resolve-fault-notes"
                        className="text-xs font-medium text-[#F1F5F9]"
                      >
                        Resolution Notes <span className="text-[#F87171]">*</span>
                      </label>
                      <span className="text-[11px] text-[#94A3B8]">
                        {resolveNotes.trim().length}/2000
                      </span>
                    </div>
                    <textarea
                      id="resolve-fault-notes"
                      rows={4}
                      value={resolveNotes}
                      onChange={(e) => {
                        setResolveNotes(e.target.value);
                        if (resolveError) setResolveError('');
                      }}
                      placeholder="Document how the verified fault was resolved (10–2000 characters)..."
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => !isResolvingFault && setResolveModalReport(null)}
                      disabled={isResolvingFault}
                      className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <Motion.button
                      type="submit"
                      disabled={isResolvingFault}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                    >
                      {isResolvingFault && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      {isResolvingFault ? 'Resolving...' : 'Confirm Resolution'}
                    </Motion.button>
                  </div>
                </form>
              )}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Booking Details Modal (Read-Only)                                    */}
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
              aria-labelledby="booking-detail-modal-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const req = getBookingRequesterInfo(detailBooking);
                const labInfo = getFaultLabInfo(detailBooking);
                const statusBadge = BOOKING_STATUS_BADGE_MAP[detailBooking.status] || {
                  label: detailBooking.status || 'Unknown',
                  className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                  dotClass: 'bg-[#94A3B8]',
                };
                const reviewer = getFaultActorInfo(detailBooking.reviewedBy);
                const cancelledBy = getFaultActorInfo(detailBooking.cancelledBy);
                const isPending = detailBooking.status === 'pending';
                const startMs = new Date(detailBooking.startTime).getTime();
                const startPassed = Number.isFinite(startMs) && startMs <= bookingClockMs;

                return (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${statusBadge.dotClass}`}
                            />
                            {statusBadge.label}
                          </span>
                          <span className="rounded-md border border-slate-700 bg-[#080F1C] px-2 py-0.5 text-[11px] text-[#94A3B8]">
                            {formatBookingTypeLabel(detailBooking.bookingType)}
                          </span>
                        </div>
                        <h2
                          id="booking-detail-modal-title"
                          className="font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          {detailBooking.purpose || 'Laboratory Booking Details'}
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
                      {isPending && startPassed && (
                        <div className="flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-[#FBBF24]">
                          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>
                            The scheduled start time for this pending request has already passed.
                            Approval is disabled; you may still reject it.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Requester</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {req.name}
                            {req.role ? ` (${formatRoleLabel(req.role)})` : ''}
                          </p>
                          {req.email && (
                            <p className="mt-0.5 text-[11px] text-[#94A3B8]">{req.email}</p>
                          )}
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Department</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {req.department || '—'}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Laboratory</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {labInfo.name}
                            {labInfo.code ? ` (${labInfo.code})` : ''}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Booking Type & Seats</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatBookingTypeLabel(detailBooking.bookingType)} •{' '}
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
                      </div>

                      {(detailBooking.reviewedAt ||
                        reviewer.name ||
                        detailBooking.reviewNotes) && (
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-2">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Review Information
                          </span>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                              <span className="text-[#94A3B8]">Reviewed By: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {reviewer.name || '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-[#94A3B8]">Review Timestamp: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {formatTimestampInTimezone(
                                  detailBooking.reviewedAt,
                                  collegeTimezone
                                )}
                              </span>
                            </div>
                          </div>
                          {detailBooking.reviewNotes && (
                            <div>
                              <span className="text-[#94A3B8]">Review Notes: </span>
                              <p className="mt-0.5 text-[#F1F5F9]">{detailBooking.reviewNotes}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {(detailBooking.status === 'cancelled' ||
                        detailBooking.cancelledAt ||
                        detailBooking.cancellationReason) && (
                        <div className="rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3.5 space-y-2">
                          <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Cancellation Information
                          </span>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div>
                              <span className="text-[#94A3B8]">Cancelled At: </span>
                              <span className="font-medium text-[#F1F5F9]">
                                {formatTimestampInTimezone(
                                  detailBooking.cancelledAt,
                                  collegeTimezone
                                )}
                              </span>
                            </div>
                            {cancelledBy.name && (
                              <div>
                                <span className="text-[#94A3B8]">Cancelled By: </span>
                                <span className="font-medium text-[#F1F5F9]">
                                  {cancelledBy.name}
                                </span>
                              </div>
                            )}
                          </div>
                          {detailBooking.cancellationReason && (
                            <div>
                              <span className="text-[#94A3B8]">Cancellation Reason: </span>
                              <p className="mt-0.5 text-[#F1F5F9]">
                                {detailBooking.cancellationReason}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-800 pt-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {isPending && !startPassed && (
                            <button
                              type="button"
                              onClick={() => {
                                const target = detailBooking;
                                setDetailBooking(null);
                                openApproveBookingModal(target);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 px-3.5 py-2 text-xs font-semibold text-[#2DD4BF] hover:bg-[#14B8A6]/25"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}
                          {isPending && (
                            <button
                              type="button"
                              onClick={() => {
                                const target = detailBooking;
                                setDetailBooking(null);
                                openRejectBookingModal(target);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-3.5 py-2 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                        </div>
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
      {/* Approve Booking Confirmation Modal                                   */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {approveModalBooking && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isApprovingBooking && setApproveModalBooking(null)}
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
              aria-labelledby="approve-booking-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#14B8A6]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const req = getBookingRequesterInfo(approveModalBooking);
                const labMeta =
                  assignedLabs.find(
                    (lab) => lab._id === (getFaultLabInfo(approveModalBooking).id || bookingLabId)
                  ) || null;
                return (
                  <form onSubmit={handleConfirmApproveBooking} className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]">
                          <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                          <h2
                            id="approve-booking-modal-title"
                            className="font-display text-lg font-bold text-[#F1F5F9]"
                          >
                            Approve Booking Request
                          </h2>
                          <p className="text-xs text-[#94A3B8] line-clamp-1">
                            {approveModalBooking.purpose || 'Laboratory reservation'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => !isApprovingBooking && setApproveModalBooking(null)}
                        aria-label="Close approve booking dialog"
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1.5">
                      <p>
                        <span className="text-[#94A3B8]">Requester: </span>
                        <strong className="text-[#F1F5F9]">
                          {req.name}
                          {req.role ? ` (${formatRoleLabel(req.role)})` : ''}
                        </strong>
                      </p>
                      <p>
                        <span className="text-[#94A3B8]">Laboratory: </span>
                        <strong className="text-[#F1F5F9]">
                          {labMeta
                            ? `${labMeta.name} (${labMeta.code})`
                            : getFaultLabInfo(approveModalBooking).name}
                        </strong>
                      </p>
                      <p>
                        <span className="text-[#94A3B8]">Booking Type: </span>
                        <strong className="text-[#F1F5F9]">
                          {formatBookingTypeLabel(approveModalBooking.bookingType)}
                        </strong>
                      </p>
                      <p>
                        <span className="text-[#94A3B8]">Requested Seats: </span>
                        <strong className="text-[#22D3EE]">
                          {approveModalBooking.seatsRequired ?? 1}
                        </strong>
                      </p>
                      <p>
                        <span className="text-[#94A3B8]">Scheduled Time: </span>
                        <strong className="text-[#F1F5F9]">
                          {formatBookingTimeRange(
                            approveModalBooking.startTime,
                            approveModalBooking.endTime,
                            collegeTimezone
                          )}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-start gap-2 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 p-3 text-xs text-[#94A3B8]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                      <span>
                        The backend will recheck laboratory capacity, requester eligibility, and
                        booking policies before confirming approval.
                      </span>
                    </div>

                    {approveError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{approveError}</span>
                      </div>
                    )}

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label
                          htmlFor="approve-booking-notes"
                          className="text-xs font-medium text-[#F1F5F9]"
                        >
                          Review Notes (Optional)
                        </label>
                        <span className="text-[11px] text-[#94A3B8]">
                          {approveReviewNotes.trim().length}/1000
                        </span>
                      </div>
                      <textarea
                        id="approve-booking-notes"
                        rows={3}
                        value={approveReviewNotes}
                        onChange={(e) => {
                          setApproveReviewNotes(e.target.value);
                          if (approveError) setApproveError('');
                        }}
                        placeholder="Optional approval instructions or notes (max 1000 characters)..."
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#14B8A6] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => !isApprovingBooking && setApproveModalBooking(null)}
                        disabled={isApprovingBooking}
                        className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <Motion.button
                        type="submit"
                        disabled={isApprovingBooking}
                        whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#2DD4BF] disabled:opacity-60"
                      >
                        {isApprovingBooking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isApprovingBooking ? 'Approving...' : 'Confirm Approval'}
                      </Motion.button>
                    </div>
                  </form>
                );
              })()}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Reject Booking Confirmation Modal                                    */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {rejectModalBooking && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isRejectingBooking && setRejectModalBooking(null)}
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
              aria-labelledby="reject-booking-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#EF4444]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmRejectBooking} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]">
                      <XCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="reject-booking-modal-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Reject Booking Request
                      </h2>
                      <p className="text-xs text-[#94A3B8] line-clamp-1">
                        {getBookingRequesterInfo(rejectModalBooking).name} •{' '}
                        {formatBookingTimeRange(
                          rejectModalBooking.startTime,
                          rejectModalBooking.endTime,
                          collegeTimezone
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isRejectingBooking && setRejectModalBooking(null)}
                    aria-label="Close reject booking dialog"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {rejectBookingError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{rejectBookingError}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="reject-booking-notes"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Rejection Reason <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="text-[11px] text-[#94A3B8]">
                      {rejectBookingNotes.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="reject-booking-notes"
                    rows={3}
                    value={rejectBookingNotes}
                    onChange={(e) => {
                      setRejectBookingNotes(e.target.value);
                      if (rejectBookingError) setRejectBookingError('');
                    }}
                    placeholder="Provide a clear reason for rejecting this booking (5–1000 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#EF4444] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => !isRejectingBooking && setRejectModalBooking(null)}
                    disabled={isRejectingBooking}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isRejectingBooking}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#F87171] disabled:opacity-60"
                  >
                    {isRejectingBooking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isRejectingBooking ? 'Rejecting...' : 'Confirm Rejection'}
                  </Motion.button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Inspection Submission Confirmation Modal                             */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {confirmInspectionOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingInspection && setConfirmInspectionOpen(false)}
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
              aria-labelledby="confirm-inspection-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="confirm-inspection-modal-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Submit Laboratory Inspection
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {assignedLabs.find((lab) => lab._id === conductLabId)?.name ||
                        'Selected Laboratory'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isSubmittingInspection && setConfirmInspectionOpen(false)}
                  aria-label="Close submit confirmation dialog"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1.5">
                <p>
                  <span className="text-[#94A3B8]">Inspection Type: </span>
                  <strong className="text-[#F1F5F9]">
                    {formatInspectionTypeLabel(inspectionType)}
                  </strong>
                </p>
                <p>
                  <span className="text-[#94A3B8]">Satisfactory: </span>
                  <strong className="text-[#14B8A6]">
                    {inspectionChecklistProgress.satisfactory}
                  </strong>{' '}
                  • <span className="text-[#94A3B8]">Needs Attention: </span>
                  <strong className="text-[#FBBF24]">
                    {inspectionChecklistProgress.needsAttention}
                  </strong>{' '}
                  • <span className="text-[#94A3B8]">Unsatisfactory: </span>
                  <strong className="text-[#F87171]">
                    {inspectionChecklistProgress.unsatisfactory}
                  </strong>{' '}
                  • <span className="text-[#94A3B8]">N/A: </span>
                  <strong className="text-[#94A3B8]">
                    {inspectionChecklistProgress.notApplicable}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3 text-xs text-[#94A3B8]">
                Once submitted, this inspection becomes an immutable historical record. The backend
                will compute and record the overall status and follow-up flag without creating fault
                tickets or modifying equipment status.
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => !isSubmittingInspection && setConfirmInspectionOpen(false)}
                  disabled={isSubmittingInspection}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                >
                  Review Form
                </button>
                <Motion.button
                  type="button"
                  onClick={handleConfirmSubmitInspection}
                  disabled={isSubmittingInspection}
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                >
                  {isSubmittingInspection && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isSubmittingInspection ? 'Submitting...' : 'Confirm & Submit'}
                </Motion.button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Inspection Details Modal (Immutable Historical Record)               */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {inspectionDetailModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectionDetailModalOpen(false)}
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
              aria-labelledby="inspection-detail-modal-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  {inspectionDetailData && (
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          INSPECTION_STATUS_BADGE_MAP[inspectionDetailData.overallStatus]
                            ?.className || 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50'
                        }`}
                      >
                        {INSPECTION_STATUS_BADGE_MAP[inspectionDetailData.overallStatus]
                          ?.label || inspectionDetailData.overallStatus}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          inspectionDetailData.followUpRequired
                            ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]'
                            : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                        }`}
                      >
                        {inspectionDetailData.followUpRequired
                          ? 'Follow-up required at submission'
                          : 'No follow-up required at submission'}
                      </span>
                    </div>
                  )}
                  <h2
                    id="inspection-detail-modal-title"
                    className="font-display text-lg font-bold text-[#F1F5F9]"
                  >
                    {inspectionDetailData
                      ? `${formatInspectionTypeLabel(
                          inspectionDetailData.inspectionType
                        )} Inspection Record`
                      : 'Inspection Details'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectionDetailModalOpen(false)}
                  aria-label="Close inspection details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingInspectionDetail ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-[#22D3EE]" />
                  <p className="mt-3 text-xs text-[#94A3B8]">Loading inspection record...</p>
                </div>
              ) : inspectionDetailError ? (
                <div className="mt-5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-5 text-center text-xs text-[#F87171]">
                  <AlertCircle className="mx-auto h-6 w-6" />
                  <p className="mt-2">{inspectionDetailError}</p>
                  {inspectionDetailTarget && (
                    <button
                      type="button"
                      onClick={() =>
                        openInspectionDetailsModal(
                          inspectionDetailTarget,
                          inspectionDetailSource
                        )
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 px-3 py-1.5 font-semibold hover:bg-[#EF4444]/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Retry
                    </button>
                  )}
                </div>
              ) : inspectionDetailData ? (
                (() => {
                  const labInfo = getFaultLabInfo(inspectionDetailData);
                  const inspector = getFaultActorInfo(inspectionDetailData.inspectedBy);
                  const checklist = Array.isArray(inspectionDetailData.checklist)
                    ? inspectionDetailData.checklist
                    : [];

                  return (
                    <div className="mt-5 space-y-4 text-xs">
                      {inspectionDetailSource === 'my' && !inspectionDetailLabAssigned && (
                        <div className="flex items-start gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3 text-[#94A3B8]">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                          <span>
                            This inspection belongs to a laboratory no longer assigned to your
                            account. Displaying the complete checklist from your personal records.
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Laboratory</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {labInfo.name}
                            {labInfo.code ? ` (${labInfo.code})` : ''}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Inspector</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {inspector.name || '—'}
                            {inspector.role ? ` (${formatRoleLabel(inspector.role)})` : ''}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Inspection Type</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatInspectionTypeLabel(inspectionDetailData.inspectionType)}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Inspection Timestamp</span>
                          <p className="mt-0.5 font-medium text-[#F1F5F9]">
                            {formatTimestampInTimezone(
                              inspectionDetailData.inspectedAt || inspectionDetailData.createdAt,
                              collegeTimezone
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                        <span className="text-[#94A3B8]">General Remarks</span>
                        <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[#F1F5F9]">
                          {inspectionDetailData.generalRemarks || 'No general remarks recorded.'}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 space-y-2.5">
                        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                          Checklist Categories ({checklist.length})
                        </span>
                        <div className="space-y-2">
                          {checklist.map((entry) => {
                            const itemBadge = INSPECTION_STATUS_BADGE_MAP[entry.status] || {
                              label: entry.status || '—',
                              className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                            };
                            return (
                              <div
                                key={entry.category}
                                className="rounded-lg border border-slate-800 bg-[#111C2E]/80 p-3 space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-[#F1F5F9]">
                                    {formatChecklistCategoryLabel(entry.category)}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${itemBadge.className}`}
                                  >
                                    {itemBadge.label}
                                  </span>
                                </div>
                                <p className="text-[#94A3B8]">
                                  {entry.remarks || 'No category remarks recorded.'}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                        <span className="text-[11px] text-[#94A3B8]">
                          Immutable historical record • Follow-up flag reflects submission state
                          only
                        </span>
                        <button
                          type="button"
                          onClick={() => setInspectionDetailModalOpen(false)}
                          className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  );
                })()
              ) : null}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Discard Unfinished Inspection Confirmation Modal                     */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {pendingDiscardModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              pendingDiscardActionRef.current = null;
              setPendingDiscardModalOpen(false);
            }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="discard-inspection-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#F59E0B]/45 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="discard-inspection-modal-title"
                    className="font-display text-lg font-bold text-[#F1F5F9]"
                  >
                    Discard Unfinished Inspection?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                    You have unsaved checklist selections or remarks in the Conduct Inspection
                    form. Navigating away or switching laboratories will discard these entries.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    pendingDiscardActionRef.current = null;
                    setPendingDiscardModalOpen(false);
                  }}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={confirmDiscardInspection}
                  className="rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#FBBF24]"
                >
                  Discard & Continue
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Request Procurement Modal                                            */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {procurementModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingProcurement && setProcurementModalOpen(false)}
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
              aria-labelledby="assistant-request-procurement-title"
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#22D3EE]/35 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleSubmitProcurementRequest} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]">
                      <PackagePlus className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="assistant-request-procurement-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Request Procurement
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        Submit an inventory replenishment request for administrator approval.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingProcurement}
                    onClick={() => setProcurementModalOpen(false)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {procurementSubmitError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{procurementSubmitError}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="assistant-procurement-item"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Inventory Item <span className="text-[#F87171]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={fetchActiveInventoryCatalog}
                      disabled={isLoadingActiveInventory || isSubmittingProcurement}
                      className="inline-flex items-center gap-1 text-[11px] text-[#22D3EE] hover:underline disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${isLoadingActiveInventory ? 'animate-spin' : ''}`}
                      />
                      Refresh Items
                    </button>
                  </div>
                  <select
                    id="assistant-procurement-item"
                    value={procurementForm.inventoryItemId}
                    onChange={(e) =>
                      handleProcurementFieldChange('inventoryItemId', e.target.value)
                    }
                    disabled={isSubmittingProcurement || isLoadingActiveInventory}
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                  >
                    <option value="">
                      {isLoadingActiveInventory
                        ? 'Loading active inventory items...'
                        : 'Select an active inventory item'}
                    </option>
                    {modalInventoryOptions.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.name} ({item.sku}) — Stock: {item.quantity ?? 0} {item.unit}
                      </option>
                    ))}
                  </select>
                  {activeInventoryError && (
                    <p className="mt-1 text-[11px] text-[#FBBF24]">{activeInventoryError}</p>
                  )}
                  {procurementFormErrors.inventoryItemId && (
                    <p className="mt-1 text-xs text-[#FCA5A5]">
                      {procurementFormErrors.inventoryItemId}
                    </p>
                  )}
                </div>

                {selectedModalInventoryItem && (
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                    <div>
                      <span className="text-[11px] text-[#94A3B8]">Current Stock</span>
                      <p className="font-mono-tech font-semibold text-[#FBBF24]">
                        {selectedModalInventoryItem.quantity ?? 0}{' '}
                        {selectedModalInventoryItem.unit}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#94A3B8]">Min. Level</span>
                      <p className="font-mono-tech font-semibold text-[#F1F5F9]">
                        {selectedModalInventoryItem.minimumStockLevel ?? 0}{' '}
                        {selectedModalInventoryItem.unit}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#94A3B8]">Category</span>
                      <p className="truncate font-medium text-[#F1F5F9]">
                        {INVENTORY_CATEGORY_LABELS[selectedModalInventoryItem.category] ||
                          selectedModalInventoryItem.category ||
                          '—'}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="assistant-procurement-qty"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Quantity Requested
                    {selectedModalInventoryItem?.unit
                      ? ` (${selectedModalInventoryItem.unit})`
                      : ''}{' '}
                    <span className="text-[#F87171]">*</span>
                  </label>
                  <input
                    id="assistant-procurement-qty"
                    type="number"
                    min="1"
                    step="1"
                    value={procurementForm.quantityRequested}
                    onChange={(e) =>
                      handleProcurementFieldChange('quantityRequested', e.target.value)
                    }
                    disabled={isSubmittingProcurement}
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                  />
                  {procurementFormErrors.quantityRequested && (
                    <p className="mt-1 text-xs text-[#FCA5A5]">
                      {procurementFormErrors.quantityRequested}
                    </p>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="assistant-procurement-reason"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Procurement Reason <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {procurementForm.reason.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="assistant-procurement-reason"
                    rows={4}
                    value={procurementForm.reason}
                    onChange={(e) => handleProcurementFieldChange('reason', e.target.value)}
                    disabled={isSubmittingProcurement}
                    placeholder="Explain why replenishment is needed (e.g., stock below threshold for upcoming semester labs)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                  />
                  {procurementFormErrors.reason && (
                    <p className="mt-1 text-xs text-[#FCA5A5]">{procurementFormErrors.reason}</p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-3">
                  <button
                    type="button"
                    disabled={isSubmittingProcurement}
                    onClick={() => setProcurementModalOpen(false)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingProcurement}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                  >
                    {isSubmittingProcurement && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Submit Procurement Request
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

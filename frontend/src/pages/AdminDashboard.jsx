import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion as Motion, useReducedMotion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
  ArrowRightLeft,
  Ban,
  Boxes,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FlaskConical,
  Globe,
  GraduationCap,
  Info,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  Mail,
  MailCheck,
  MailPlus,
  MailWarning,
  MapPin,
  Menu,
  Monitor,
  PauseCircle,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Unlink,
  User,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  approveStudent,
  getStaff,
  getStudents,
  reactivateStaff,
  reactivateStudent,
  rejectStudent,
  suspendStaff,
  suspendStudent,
} from '../services/membership.service';
import {
  createInvitation,
  getInvitations,
  revokeInvitation,
} from '../services/invitation.service';
import {
  assignLabAssistant,
  createLaboratory,
  deactivateLaboratory,
  getLaboratories,
  reactivateLaboratory,
  removeLabAssistant,
  updateLaboratory,
} from '../services/laboratory.service';
import {
  allocateEquipment,
  createEquipment,
  generateEquipmentQR,
  getEquipment,
  retireEquipment,
  unallocateEquipment,
  updateEquipment,
  updateEquipmentStatus,
} from '../services/equipment.service';
import { getAdminDashboard } from '../services/dashboard.service';
import {
  getCollegeProfile,
  updateCollegeProfile,
  updateCollegeSettings,
} from '../services/college.service';
import {
  approveMaintenanceTask,
  assignTechnician,
  cancelMaintenanceTask,
  createMaintenanceTask,
  getEligibleFaultReports,
  getEligibleTechnicians,
  getMaintenanceTaskDetails,
  getMaintenanceTasks,
  reassignTechnician,
  returnMaintenanceTask,
} from '../services/maintenance.service';
import { getInventoryItems, getLowStockItems } from '../services/inventory.service';
import {
  getSparePartRequests,
  issueSpareParts,
  reviewSparePartRequest,
} from '../services/sparePartRequest.service';
import {
  getProcurementRequests,
  receiveProcurementStock,
  reviewProcurementRequest,
} from '../services/procurementRequest.service';
import { formatRoleLabel } from '../utils/rolePaths';
import { formatTimestampInTimezone, zonedDateTimeToUtcIso } from '../utils/timezone';

/* -------------------------------------------------------------------------- */
/* Constants & Navigation Configuration                                       */
/* -------------------------------------------------------------------------- */

const SIDEBAR_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Student Management', icon: GraduationCap },
  { id: 'staff', label: 'Staff Management', icon: UserCog },
  { id: 'laboratories', label: 'Laboratories', icon: FlaskConical },
  { id: 'equipment', label: 'Equipment', icon: Cpu },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'spareParts', label: 'Spare-Part Requests', icon: ClipboardCheck },
  { id: 'procurement', label: 'Procurement Requests', icon: ShoppingCart },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'analytics', label: 'Analytics', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'revoked', label: 'Revoked' },
];

const STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.4)',
  },
  active: {
    label: 'Active',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.4)',
  },
  suspended: {
    label: 'Suspended',
    color: '#F97316',
    bg: 'rgba(249, 115, 22, 0.14)',
    border: 'rgba(249, 115, 22, 0.4)',
  },
  rejected: {
    label: 'Rejected',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.4)',
  },
  revoked: {
    label: 'Revoked',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.35)',
  },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LAB_CODE_REGEX = /^[A-Z0-9-]+$/;

const LAB_TYPE_OPTIONS = [
  { value: 'computer', label: 'Computer' },
  { value: 'other', label: 'Other' },
];

const LAB_STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

const INITIAL_LAB_FORM = {
  name: '',
  code: '',
  department: '',
  location: '',
  type: 'computer',
  capacity: '',
  description: '',
};

const ASSET_CODE_REGEX = /^[A-Z0-9-]+$/;
const SPEC_KEY_REGEX = /^[A-Za-z][A-Za-z0-9 _-]{0,49}$/;
const FORBIDDEN_SPEC_KEYS = new Set(['constructor', 'prototype', '__proto__']);
const MAX_SPECIFICATIONS = 30;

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

const EQUIPMENT_CONDITIONS = [
  { value: 'excellent', label: 'Excellent' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'poor', label: 'Poor' },
];

const EQUIPMENT_STATUS_BADGE_MAP = {
  operational: {
    label: 'Operational',
    className: 'bg-[#14B8A6]/15 text-[#14B8A6] border-[#14B8A6]/35',
  },
  faulty: {
    label: 'Faulty',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/35',
  },
  under_maintenance: {
    label: 'Under Maintenance',
    className: 'bg-[#8B5CF6]/15 text-[#A78BFA] border-[#8B5CF6]/35',
  },
  retired: {
    label: 'Retired',
    className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
  },
};

const EQUIPMENT_CONDITION_BADGE_MAP = {
  excellent: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/35',
  good: 'bg-[#14B8A6]/15 text-[#14B8A6] border-[#14B8A6]/35',
  fair: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/35',
  poor: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/35',
};

const EQUIPMENT_STATUS_TRANSITIONS = {
  operational: ['faulty'],
  faulty: ['under_maintenance'],
  under_maintenance: ['operational', 'faulty'],
  retired: [],
};

const MAINTENANCE_STATUS_OPTIONS = [
  { value: 'pending_assignment', label: 'Pending Assignment' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'awaiting_review', label: 'Awaiting Review' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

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

const MAINTENANCE_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

const MAINTENANCE_PRIORITY_BADGE_MAP = {
  low: {
    label: 'Low',
    className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
  },
  medium: {
    label: 'Medium',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
  },
  high: {
    label: 'High',
    className: 'bg-[#F59E0B]/15 text-[#FBBF24] border-[#F59E0B]/40',
  },
  critical: {
    label: 'Critical',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
};

const MAINTENANCE_OUTCOME_LABELS = {
  repaired: 'Repaired',
  partially_repaired: 'Partially Repaired',
  unrepairable: 'Unrepairable',
  no_fault_found: 'No Fault Found',
};

const INITIAL_MAINTENANCE_FORM = {
  equipmentId: '',
  title: '',
  description: '',
  maintenanceType: 'corrective',
  priority: 'medium',
  dueDateYmd: '',
  dueTimeHm: '17:00',
};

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
  },
  approved: {
    label: 'Approved',
    className: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/40',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-[#EF4444]/15 text-[#F87171] border-[#EF4444]/40',
  },
  ordered: {
    label: 'Ordered',
    className: 'bg-[#38BDF8]/15 text-[#38BDF8] border-[#38BDF8]/40',
  },
  partially_received: {
    label: 'Partially Received',
    className: 'bg-[#8B5CF6]/15 text-[#C4B5FD] border-[#8B5CF6]/40',
  },
  received: {
    label: 'Received',
    className: 'bg-[#22C55E]/15 text-[#4ADE80] border-[#22C55E]/40',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
  },
};

const SPEC_SUGGESTIONS_BY_CATEGORY = {
  computer: ['Processor', 'RAM', 'Storage', 'Operating System'],
  monitor: ['Screen Size', 'Resolution', 'Panel Type', 'Refresh Rate'],
  printer: ['Print Technology', 'Color Support', 'Connectivity'],
  router: ['Ports', 'Wi-Fi Standard', 'Throughput'],
  switch: ['Port Count', 'Port Speed', 'Managed'],
  projector: ['Resolution', 'Lumens', 'Connectivity'],
  ups: ['Capacity VA', 'Battery Backup', 'Output Sockets'],
  keyboard: ['Layout', 'Switch Type', 'Connectivity'],
  mouse: ['DPI', 'Sensor Type', 'Connectivity'],
  other: ['Model Variant', 'Power Rating', 'Interface'],
};

const INITIAL_EQUIPMENT_FORM = {
  name: '',
  assetCode: '',
  category: 'computer',
  laboratoryId: '',
  manufacturer: '',
  modelNumber: '',
  serialNumber: '',
  purchaseDate: '',
  warrantyExpiryDate: '',
  purchaseCost: '',
  condition: 'good',
  description: '',
};

const STAFF_ROLES = [
  { value: 'faculty', label: 'Faculty' },
  { value: 'lab_assistant', label: 'Lab Assistant' },
  { value: 'technician', label: 'Technician' },
];

const INVITATION_STATUS_FILTERS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'expired', label: 'Expired' },
  { value: 'revoked', label: 'Revoked' },
];

const INVITATION_STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.4)',
  },
  accepted: {
    label: 'Accepted',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.4)',
  },
  expired: {
    label: 'Expired',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.35)',
  },
  revoked: {
    label: 'Revoked',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.4)',
  },
};

const ACTION_CONFIG = {
  approve: {
    label: 'Approve',
    confirmLabel: 'Approve Student',
    title: 'Approve Student Membership',
    targetKind: 'Student',
    consequence:
      'Approving will activate this student’s institutional membership and grant access to college laboratory workflows.',
    accent: '#22C55E',
    buttonClass: 'bg-[#22C55E] text-[#080F1C] hover:bg-[#4ADE80]',
    domain: 'student',
    serviceFn: approveStudent,
  },
  reject: {
    label: 'Reject',
    confirmLabel: 'Reject Registration',
    title: 'Reject Student Registration',
    targetKind: 'Student',
    consequence:
      'Rejecting will decline this registration request. The student will not gain access to your institution’s laboratories.',
    accent: '#EF4444',
    buttonClass: 'bg-[#EF4444] text-[#F1F5F9] hover:bg-[#F87171]',
    domain: 'student',
    serviceFn: rejectStudent,
  },
  suspend: {
    label: 'Suspend',
    confirmLabel: 'Suspend Student',
    title: 'Suspend Student Membership',
    targetKind: 'Student',
    consequence:
      'Suspending will temporarily revoke this student’s active laboratory access until an administrator reactivates their membership.',
    accent: '#F59E0B',
    buttonClass: 'bg-[#F59E0B] text-[#080F1C] hover:bg-[#FBBF24]',
    domain: 'student',
    serviceFn: suspendStudent,
  },
  reactivate: {
    label: 'Reactivate',
    confirmLabel: 'Reactivate Student',
    title: 'Reactivate Student Membership',
    targetKind: 'Student',
    consequence:
      'Reactivating will restore active membership status and laboratory access for this student within your institution.',
    accent: '#22D3EE',
    buttonClass: 'bg-[#22D3EE] text-[#080F1C] hover:bg-[#38BDF8]',
    domain: 'student',
    serviceFn: reactivateStudent,
  },
  suspendStaff: {
    label: 'Suspend',
    confirmLabel: 'Suspend Staff Member',
    title: 'Suspend Staff Membership',
    targetKind: 'Staff Member',
    consequence:
      'Suspending will temporarily revoke this staff member’s active institutional access until reactivated by an administrator.',
    accent: '#F59E0B',
    buttonClass: 'bg-[#F59E0B] text-[#080F1C] hover:bg-[#FBBF24]',
    domain: 'staff',
    serviceFn: suspendStaff,
  },
  reactivateStaff: {
    label: 'Reactivate',
    confirmLabel: 'Reactivate Staff Member',
    title: 'Reactivate Staff Membership',
    targetKind: 'Staff Member',
    consequence:
      'Reactivating will restore active institutional access for this staff member.',
    accent: '#22D3EE',
    buttonClass: 'bg-[#22D3EE] text-[#080F1C] hover:bg-[#38BDF8]',
    domain: 'staff',
    serviceFn: reactivateStaff,
  },
  revokeInvitation: {
    label: 'Revoke',
    confirmLabel: 'Revoke Invitation',
    title: 'Revoke Staff Invitation',
    targetKind: 'Invitation',
    consequence:
      'Revoking this invitation invalidates the link immediately so it can no longer be used to register.',
    accent: '#EF4444',
    buttonClass: 'bg-[#EF4444] text-[#F1F5F9] hover:bg-[#F87171]',
    domain: 'invitation',
    serviceFn: revokeInvitation,
  },
  deactivateLab: {
    label: 'Deactivate',
    confirmLabel: 'Deactivate Laboratory',
    title: 'Deactivate Laboratory',
    targetKind: 'Laboratory',
    consequence:
      'Deactivating marks this laboratory inactive for new operations. It does not permanently delete the laboratory or its historical information.',
    accent: '#F59E0B',
    buttonClass: 'bg-[#F59E0B] text-[#080F1C] hover:bg-[#FBBF24]',
    domain: 'laboratory',
    serviceFn: deactivateLaboratory,
  },
  reactivateLab: {
    label: 'Reactivate',
    confirmLabel: 'Reactivate Laboratory',
    title: 'Reactivate Laboratory',
    targetKind: 'Laboratory',
    consequence:
      'Reactivating restores active operational status for this laboratory so assistants can be assigned and campus workflows can resume.',
    accent: '#22C55E',
    buttonClass: 'bg-[#22C55E] text-[#080F1C] hover:bg-[#4ADE80]',
    domain: 'laboratory',
    serviceFn: reactivateLaboratory,
  },
  removeLabAssistant: {
    label: 'Remove',
    confirmLabel: 'Remove Assistant',
    title: 'Remove Assigned Lab Assistant',
    targetKind: 'Lab Assistant',
    consequence:
      'Removing this lab assistant unassigns them from this laboratory only. Their institutional staff membership remains intact.',
    accent: '#EF4444',
    buttonClass: 'bg-[#EF4444] text-[#F1F5F9] hover:bg-[#F87171]',
    domain: 'laboratoryAssistant',
  },
  unallocateEquipment: {
    label: 'Unallocate',
    confirmLabel: 'Confirm Unallocation',
    title: 'Unallocate Equipment from Laboratory',
    targetKind: 'Equipment',
    consequence:
      'Unallocating removes the laboratory association from this equipment item. The equipment record and QR token remain intact so it can be reallocated later.',
    accent: '#F59E0B',
    buttonClass: 'bg-[#F59E0B] text-[#080F1C] hover:bg-[#FBBF24]',
    serviceFn: unallocateEquipment,
    domain: 'equipment',
  },
};

/* -------------------------------------------------------------------------- */
/* Helper Utilities                                                           */
/* -------------------------------------------------------------------------- */

function getStudentName(student) {
  return student?.userId?.fullName?.trim() || 'Unavailable User';
}

function getStudentEmail(student) {
  return student?.userId?.email?.trim() || '—';
}

function getActivationEligibility(membership, subjectLabel = 'Student') {
  const userObj = membership?.userId;
  if (!userObj) {
    return {
      allowed: false,
      reason: 'User account information is missing or unavailable.',
    };
  }
  if (!userObj.isEmailVerified) {
    return {
      allowed: false,
      reason: `${subjectLabel} must verify their email address before activation.`,
    };
  }
  if (userObj.isActive === false) {
    return {
      allowed: false,
      reason: `${subjectLabel} user account is inactive and cannot be activated.`,
    };
  }
  return { allowed: true, reason: '' };
}

function getEffectiveInvitationStatus(invitation) {
  if (!invitation) return 'unknown';
  if (
    invitation.status === 'pending' &&
    invitation.expiresAt &&
    new Date(invitation.expiresAt).getTime() <= Date.now()
  ) {
    return 'expired';
  }
  return invitation.status || 'unknown';
}

function canRevokeInvitation(invitation) {
  return getEffectiveInvitationStatus(invitation) === 'pending';
}

function getPopulatedUserDisplay(userField) {
  if (!userField) return '—';
  if (typeof userField === 'string') return userField;
  return userField.fullName?.trim() || userField.email?.trim() || '—';
}

function getLabAssistantCount(lab) {
  return Array.isArray(lab?.assignedLabAssistants) ? lab.assignedLabAssistants.length : 0;
}

function formatLabTypeLabel(type) {
  return type === 'computer' ? 'Computer' : 'Other';
}

function validateLaboratoryForm(form) {
  const errors = {};
  const name = form.name.trim();
  const code = form.code.trim().toUpperCase();
  const department = form.department.trim();
  const location = form.location.trim();
  const description = form.description.trim();
  const capacityStr = String(form.capacity ?? '').trim();

  if (!name) {
    errors.name = 'Laboratory name is required.';
  } else if (name.length < 2 || name.length > 100) {
    errors.name = 'Laboratory name must be between 2 and 100 characters.';
  }

  if (!code) {
    errors.code = 'Laboratory code is required.';
  } else if (code.length > 30) {
    errors.code = 'Laboratory code must not exceed 30 characters.';
  } else if (!LAB_CODE_REGEX.test(code)) {
    errors.code = 'Use uppercase letters, numbers, and hyphens only (e.g., CS-LAB-01).';
  }

  if (!department) {
    errors.department = 'Department is required.';
  } else if (department.length > 100) {
    errors.department = 'Department must not exceed 100 characters.';
  }

  if (!location) {
    errors.location = 'Location is required.';
  } else if (location.length > 200) {
    errors.location = 'Location must not exceed 200 characters.';
  }

  if (form.type !== 'computer' && form.type !== 'other') {
    errors.type = 'Select a valid laboratory type.';
  }

  if (!capacityStr) {
    errors.capacity = 'Seating capacity is required.';
  } else {
    const parsedCapacity = Number(capacityStr);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
      errors.capacity = 'Capacity must be a positive whole number.';
    }
  }

  if (description.length > 1000) {
    errors.description = 'Description must not exceed 1000 characters.';
  }

  return errors;
}

function formatDate(dateString) {
  if (!dateString) return '—';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function toDateInputValue(dateString) {
  if (!dateString) return '';
  const str = String(dateString).trim();
  const isoMatch = /^(\d{4}-\d{2}-\d{2})/.exec(str);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '';
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatCalendarDate(dateString) {
  const normalized = toDateInputValue(dateString);
  if (!normalized) return '—';
  const [y, m, d] = normalized.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return utcDate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatCurrencyINR(amount) {
  if (amount === null || amount === undefined || amount === '') return '—';
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(numeric);
}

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

function formatEquipmentStatusLabel(status) {
  return EQUIPMENT_STATUS_BADGE_MAP[status]?.label || status || 'Unknown';
}

function getEquipmentLabInfo(item) {
  const lab = item?.laboratoryId;
  if (!lab) {
    return { id: null, name: null, code: null, isActive: null, isAllocated: false };
  }
  if (typeof lab === 'object') {
    return {
      id: lab._id || null,
      name: lab.name || 'Assigned Laboratory',
      code: lab.code || '',
      department: lab.department || '',
      isActive: typeof lab.isActive === 'boolean' ? lab.isActive : true,
      isAllocated: Boolean(lab._id),
    };
  }
  return {
    id: String(lab),
    name: 'Assigned Laboratory',
    code: '',
    department: '',
    isActive: true,
    isAllocated: true,
  };
}

function extractSpecificationsEntries(specifications) {
  if (!specifications || typeof specifications !== 'object' || Array.isArray(specifications)) {
    return [];
  }
  return Object.entries(specifications)
    .filter(([, val]) => val !== undefined && val !== null)
    .map(([key, value], idx) => ({
      id: `spec-${idx}-${key}`,
      key: String(key),
      value: String(value),
    }));
}

function validateEquipmentForm(form, specRows) {
  const errors = {};
  const name = form.name.trim();
  const assetCode = form.assetCode.trim().toUpperCase();
  const manufacturer = form.manufacturer.trim();
  const modelNumber = form.modelNumber.trim();
  const serialNumber = form.serialNumber.trim();
  const description = form.description.trim();
  const purchaseDate = form.purchaseDate.trim();
  const warrantyExpiryDate = form.warrantyExpiryDate.trim();
  const purchaseCostStr = String(form.purchaseCost ?? '').trim();

  if (!name) {
    errors.name = 'Equipment name is required.';
  } else if (name.length < 2 || name.length > 100) {
    errors.name = 'Equipment name must be between 2 and 100 characters.';
  }

  if (!assetCode) {
    errors.assetCode = 'Asset code is required.';
  } else if (assetCode.length > 50) {
    errors.assetCode = 'Asset code must not exceed 50 characters.';
  } else if (!ASSET_CODE_REGEX.test(assetCode)) {
    errors.assetCode = 'Use uppercase letters, numbers, and hyphens only (e.g., PC-001).';
  }

  if (!EQUIPMENT_CATEGORIES.some((cat) => cat.value === form.category)) {
    errors.category = 'Select a valid equipment category.';
  }

  if (!EQUIPMENT_CONDITIONS.some((cond) => cond.value === form.condition)) {
    errors.condition = 'Select a valid equipment condition.';
  }

  if (manufacturer.length > 100) {
    errors.manufacturer = 'Manufacturer must not exceed 100 characters.';
  }
  if (modelNumber.length > 100) {
    errors.modelNumber = 'Model number must not exceed 100 characters.';
  }
  if (serialNumber.length > 100) {
    errors.serialNumber = 'Serial number must not exceed 100 characters.';
  }
  if (description.length > 1000) {
    errors.description = 'Description must not exceed 1000 characters.';
  }

  if (purchaseCostStr !== '') {
    const costNum = Number(purchaseCostStr);
    if (!Number.isFinite(costNum) || costNum < 0) {
      errors.purchaseCost = 'Purchase cost must be a valid non-negative number.';
    }
  }

  if (purchaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)) {
    errors.purchaseDate = 'Enter a valid purchase date (YYYY-MM-DD).';
  }

  if (warrantyExpiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(warrantyExpiryDate)) {
    errors.warrantyExpiryDate = 'Enter a valid warranty expiry date (YYYY-MM-DD).';
  }

  if (
    purchaseDate &&
    warrantyExpiryDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(purchaseDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(warrantyExpiryDate) &&
    warrantyExpiryDate < purchaseDate
  ) {
    errors.warrantyExpiryDate = 'Warranty expiry date cannot precede the purchase date.';
  }

  if (specRows.length > MAX_SPECIFICATIONS) {
    errors.specifications = `Maximum ${MAX_SPECIFICATIONS} specifications allowed.`;
  } else {
    const seenKeys = new Set();
    const rowErrors = {};
    for (const row of specRows) {
      const trimmedKey = row.key.trim();
      const trimmedVal = row.value.trim();

      if (!trimmedKey && !trimmedVal) {
        rowErrors[row.id] = 'Enter both a specification name and value, or remove this row.';
        continue;
      }

      if (!trimmedKey) {
        rowErrors[row.id] = 'Specification name is required.';
        continue;
      }

      if (FORBIDDEN_SPEC_KEYS.has(trimmedKey.toLowerCase()) || FORBIDDEN_SPEC_KEYS.has(trimmedKey)) {
        rowErrors[row.id] = `"${trimmedKey}" is a reserved key and cannot be used.`;
        continue;
      }

      if (!SPEC_KEY_REGEX.test(trimmedKey)) {
        rowErrors[row.id] =
          'Start with an English letter; use letters, numbers, spaces, underscores, or hyphens (max 50 chars).';
        continue;
      }

      const normalizedKey = trimmedKey.toLowerCase();
      if (seenKeys.has(normalizedKey)) {
        rowErrors[row.id] = `Duplicate specification key "${trimmedKey}".`;
        continue;
      }
      seenKeys.add(normalizedKey);

      if (!trimmedVal) {
        rowErrors[row.id] = 'Specification value is required.';
      } else if (trimmedVal.length > 200) {
        rowErrors[row.id] = 'Specification value must not exceed 200 characters.';
      }
    }

    if (Object.keys(rowErrors).length > 0) {
      errors.specRows = rowErrors;
      errors.specifications = 'Please fix the highlighted specification entries.';
    }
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
        stroke="url(#labops-admin-logo-stroke)"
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
          id="labops-admin-logo-stroke"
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
/* Internal Sub-Components                                                    */
/* -------------------------------------------------------------------------- */

function MembershipStatusBadge({ status }) {
  const config = STATUS_BADGE_MAP[status] || {
    label: status || 'Unknown',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.35)',
  };

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize whitespace-nowrap"
      style={{
        color: config.color,
        backgroundColor: config.bg,
        borderColor: config.border,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: config.color }} />
      {config.label}
    </span>
  );
}

function EmailVerificationBadge({ userObj }) {
  if (!userObj) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-[11px] text-[#94A3B8]">
        <AlertCircle className="h-3 w-3" />
        Unavailable
      </span>
    );
  }

  if (userObj.isEmailVerified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#14B8A6]/40 bg-[#14B8A6]/12 px-2 py-0.5 text-[11px] font-medium text-[#2DD4BF]">
        <MailCheck className="h-3 w-3" />
        Verified
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-2 py-0.5 text-[11px] font-medium text-[#FBBF24]">
      <MailWarning className="h-3 w-3" />
      Unverified
    </span>
  );
}

function InvitationStatusBadge({ status }) {
  const config = INVITATION_STATUS_BADGE_MAP[status] || {
    label: status || 'Unknown',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.35)',
  };

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize whitespace-nowrap"
      style={{
        color: config.color,
        backgroundColor: config.bg,
        borderColor: config.border,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: config.color }} />
      {config.label}
    </span>
  );
}

function StudentLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading student records">
      {/* Skeleton Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-xl border border-slate-800 bg-[#111C2E]/85 p-4"
          >
            <div className="h-3 w-24 rounded bg-slate-800" />
            <div className="mt-3 h-7 w-12 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>

      {/* Skeleton Table */}
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="h-10 flex-1 min-w-[200px] rounded-xl bg-slate-800" />
          <div className="h-10 w-36 rounded-xl bg-slate-800" />
          <div className="h-10 w-36 rounded-xl bg-slate-800" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 w-full rounded-xl bg-slate-800/70" />
          ))}
        </div>
      </div>
    </div>
  );
}

const FALLBACK_TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'Europe/London',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Europe/Berlin',
  'Europe/Paris',
];

const MEMBERSHIP_BREAKDOWN_ITEMS = [
  { key: 'active', label: 'Active', color: '#22C55E' },
  { key: 'pending', label: 'Pending', color: '#F59E0B' },
  { key: 'suspended', label: 'Suspended', color: '#F97316' },
  { key: 'rejected', label: 'Rejected', color: '#EF4444' },
  { key: 'revoked', label: 'Revoked', color: '#94A3B8' },
];

const COLLEGE_VERIFICATION_BADGE_MAP = {
  approved: {
    label: 'Approved',
    className: 'border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]',
  },
  pending: {
    label: 'Pending Verification',
    className: 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]',
  },
};

function getSupportedTimezones(extraTimezone) {
  let supported = [];
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      supported = Intl.supportedValuesOf('timeZone');
    }
  } catch {
    supported = [];
  }

  const combined = new Set([...FALLBACK_TIMEZONES, ...supported]);
  if (extraTimezone && String(extraTimezone).trim()) {
    combined.add(String(extraTimezone).trim());
  }
  return Array.from(combined).sort((a, b) => a.localeCompare(b));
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

function validateCollegeProfileForm(form) {
  const errors = {};
  const name = form.name.trim();
  const website = form.website.trim();
  const city = form.city.trim();
  const state = form.state.trim();

  if (!name) {
    errors.name = 'College name is required.';
  } else if (name.length < 2 || name.length > 200) {
    errors.name = 'College name must be between 2 and 200 characters.';
  }

  if (!website) {
    errors.website = 'Official website URL is required.';
  } else if (website.length > 2048) {
    errors.website = 'Website URL must not exceed 2048 characters.';
  } else {
    try {
      const parsed = new URL(website);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.website = 'Website URL must use the http:// or https:// protocol.';
      } else if (parsed.username || parsed.password) {
        errors.website = 'Website URL must not contain embedded credentials.';
      }
    } catch {
      errors.website = 'Please enter a valid HTTP or HTTPS website URL.';
    }
  }

  if (!city) {
    errors.city = 'City is required.';
  } else if (city.length > 100) {
    errors.city = 'City must not exceed 100 characters.';
  }

  if (!state) {
    errors.state = 'State is required.';
  } else if (state.length > 100) {
    errors.state = 'State must not exceed 100 characters.';
  }

  return errors;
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

function EquipmentCategoryTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  return (
    <div className="rounded-xl border border-slate-700 bg-[#080F1C]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md">
      <p className="font-semibold text-[#F1F5F9]">{entry.label}</p>
      <p className="mt-0.5 font-mono-tech text-[11px] text-[#22D3EE]">
        Assets: {entry.count}
      </p>
    </div>
  );
}

function PolicyToggleSwitch({
  id,
  label,
  description,
  checked,
  disabled = false,
  disabledHint = '',
  onToggle,
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
        disabled
          ? 'border-slate-800/70 bg-[#080F1C]/45 opacity-65'
          : 'border-slate-800 bg-[#080F1C]/75 hover:border-slate-700'
      }`}
    >
      <div className="space-y-1">
        <label
          htmlFor={id}
          className={`block text-sm font-medium ${
            disabled ? 'text-[#94A3B8]' : 'cursor-pointer text-[#F1F5F9]'
          }`}
        >
          {label}
        </label>
        <p className="text-xs leading-relaxed text-[#94A3B8]">{description}</p>
        {disabled && disabledHint && (
          <p className="text-[11px] font-medium text-[#FBBF24]">{disabledHint}</p>
        )}
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        aria-disabled={disabled}
        disabled={disabled}
        onClick={onToggle}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/50 ${
          checked
            ? 'border-[#22D3EE]/60 bg-[#22D3EE]/30'
            : 'border-slate-700 bg-slate-800'
        } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <Motion.span
          layout
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 520, damping: 34 }
          }
          className={`inline-block h-4 w-4 rounded-full shadow-sm ${
            checked ? 'translate-x-5 bg-[#22D3EE]' : 'translate-x-0 bg-[#94A3B8]'
          }`}
        />
      </button>
    </div>
  );
}

function OverviewLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading overview statistics">
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6">
        <div className="h-5 w-56 rounded bg-slate-800" />
        <div className="mt-2 h-3.5 w-80 rounded bg-slate-800/80" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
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
        {Array.from({ length: 2 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 h-72"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 h-60"
          />
        ))}
      </div>
    </div>
  );
}

function getMaintActorDisplayName(actor) {
  if (!actor || typeof actor !== 'object') return null;
  if (actor.fullName && typeof actor.fullName === 'string') return actor.fullName;
  if (actor.userId && typeof actor.userId === 'object' && actor.userId.fullName) {
    return actor.userId.fullName;
  }
  if (actor.user && typeof actor.user === 'object' && actor.user.fullName) {
    return actor.user.fullName;
  }
  return null;
}

function getMaintEquipmentInfo(task) {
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

function getMaintLabInfo(task) {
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

function MaintenanceLoadingSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading maintenance tasks">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse rounded-xl border border-slate-800 bg-[#111C2E]/85 p-4"
          >
            <div className="h-3 w-20 rounded bg-slate-800" />
            <div className="mt-2 h-6 w-10 rounded bg-slate-700/80" />
          </div>
        ))}
      </div>
      <div className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-14 rounded-xl bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}

function SettingsLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading institution settings">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 space-y-4"
        >
          <div className="h-5 w-48 rounded bg-slate-800" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="h-12 rounded-xl bg-slate-800/70" />
            <div className="h-12 rounded-xl bg-slate-800/70" />
            <div className="h-12 rounded-xl bg-slate-800/70" />
            <div className="h-12 rounded-xl bg-slate-800/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ComingSoonSection({ section, collegeName, onNavigateToOverview }) {
  const Icon = section.icon;

  return (
    <Motion.div
      key={section.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/85 p-8 sm:p-12 text-center shadow-xl"
    >
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/12">
        <Icon className="h-7 w-7 text-[#8B5CF6]" />
      </div>
      <span className="font-mono-tech text-[11px] uppercase tracking-widest text-[#22D3EE]">
        Upcoming Module
      </span>
      <h2 className="mt-2 font-display text-2xl font-bold text-[#F1F5F9]">{section.label}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#94A3B8]">
        The {section.label} module for{' '}
        <span className="font-medium text-[#F1F5F9]">{collegeName || 'your institution'}</span>{' '}
        will be implemented in a subsequent development phase.
      </p>
      <div className="mt-6">
        <Motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onNavigateToOverview}
          className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8]"
        >
          <LayoutDashboard className="h-4 w-4" />
          Go to Overview
        </Motion.button>
      </div>
    </Motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main AdminDashboard Component                                              */
/* -------------------------------------------------------------------------- */

export default function AdminDashboard() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { user, membership, college, logout, refreshUser } = useAuth();

  // Sidebar & navigation state
  const [activeSection, setActiveSection] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Overview Dashboard statistics state
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isRefreshingDashboard, setIsRefreshingDashboard] = useState(false);
  const [dashboardFetchError, setDashboardFetchError] = useState('');
  const [hasFetchedDashboard, setHasFetchedDashboard] = useState(false);
  const [dashboardStale, setDashboardStale] = useState(false);

  // Institution Profile & Settings state
  const [collegeProfile, setCollegeProfile] = useState(null);
  const [isLoadingCollegeProfile, setIsLoadingCollegeProfile] = useState(false);
  const [isRefreshingCollegeProfile, setIsRefreshingCollegeProfile] = useState(false);
  const [collegeProfileError, setCollegeProfileError] = useState('');
  const [hasFetchedCollegeProfile, setHasFetchedCollegeProfile] = useState(false);
  const [collegeProfileStale, setCollegeProfileStale] = useState(false);

  // Institution Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    website: '',
    city: '',
    state: '',
  });
  const [profileFormErrors, setProfileFormErrors] = useState({});
  const [profileSubmitError, setProfileSubmitError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileRefreshWarning, setProfileRefreshWarning] = useState('');

  // Booking Policies settings state
  const [settingsForm, setSettingsForm] = useState({
    timezone: 'Asia/Kolkata',
    studentBookingEnabled: false,
    bookingApprovalRequired: true,
  });
  const [timezoneSearch, setTimezoneSearch] = useState('');
  const [timezoneDropdownOpen, setTimezoneDropdownOpen] = useState(false);
  const [settingsSubmitError, setSettingsSubmitError] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Student Management data & query state
  const [students, setStudents] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [hasFetchedStudents, setHasFetchedStudents] = useState(false);

  // Search & filter state (preserved across mutations/refreshes)
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  // Action, modal & toast state
  const [mutatingId, setMutatingId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [detailStudent, setDetailStudent] = useState(null);
  const [toasts, setToasts] = useState([]);
  const toastCounterRef = useRef(0);

  // Staff Management state
  const [staffTab, setStaffTab] = useState('members');
  const [staffList, setStaffList] = useState([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);
  const [isRefreshingStaff, setIsRefreshingStaff] = useState(false);
  const [staffFetchError, setStaffFetchError] = useState('');
  const [hasFetchedStaff, setHasFetchedStaff] = useState(false);
  const [staffSearch, setStaffSearch] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('all');
  const [staffStatusFilter, setStaffStatusFilter] = useState('all');
  const [detailStaff, setDetailStaff] = useState(null);

  // Invitations state
  const [invitations, setInvitations] = useState([]);
  const [isLoadingInvitations, setIsLoadingInvitations] = useState(false);
  const [isRefreshingInvitations, setIsRefreshingInvitations] = useState(false);
  const [invitationsFetchError, setInvitationsFetchError] = useState('');
  const [hasFetchedInvitations, setHasFetchedInvitations] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteRoleFilter, setInviteRoleFilter] = useState('all');
  const [inviteStatusFilter, setInviteStatusFilter] = useState('all');
  const [detailInvitation, setDetailInvitation] = useState(null);

  // Invite Staff dialog state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('faculty');
  const [inviteFormError, setInviteFormError] = useState('');
  const [inviteResultNotice, setInviteResultNotice] = useState(null);
  const [isSendingInvite, setIsSendingInvite] = useState(false);

  // Laboratory Management state
  const [laboratories, setLaboratories] = useState([]);
  const [isLoadingLabs, setIsLoadingLabs] = useState(false);
  const [isRefreshingLabs, setIsRefreshingLabs] = useState(false);
  const [labsFetchError, setLabsFetchError] = useState('');
  const [hasFetchedLabs, setHasFetchedLabs] = useState(false);
  const [labSearch, setLabSearch] = useState('');
  const [labDepartmentFilter, setLabDepartmentFilter] = useState('all');
  const [labTypeFilter, setLabTypeFilter] = useState('all');
  const [labStatusFilter, setLabStatusFilter] = useState('all');

  // Create / Edit Laboratory modal state
  const [labFormModalOpen, setLabFormModalOpen] = useState(false);
  const [editingLab, setEditingLab] = useState(null);
  const [labForm, setLabForm] = useState(INITIAL_LAB_FORM);
  const [labFormErrors, setLabFormErrors] = useState({});
  const [labFormSubmitError, setLabFormSubmitError] = useState('');
  const [isSavingLab, setIsSavingLab] = useState(false);

  // Laboratory Details & Manage Lab Assistants modal state
  const [detailLabId, setDetailLabId] = useState(null);
  const [assistantsModalLabId, setAssistantsModalLabId] = useState(null);
  const [availableAssistants, setAvailableAssistants] = useState([]);
  const [isLoadingAvailableAssistants, setIsLoadingAvailableAssistants] = useState(false);
  const [availableAssistantsError, setAvailableAssistantsError] = useState('');
  const [assigningAssistantId, setAssigningAssistantId] = useState(null);

  // Equipment Management state
  const [equipmentList, setEquipmentList] = useState([]);
  const [isLoadingEquipment, setIsLoadingEquipment] = useState(false);
  const [isRefreshingEquipment, setIsRefreshingEquipment] = useState(false);
  const [equipmentFetchError, setEquipmentFetchError] = useState('');
  const [hasFetchedEquipment, setHasFetchedEquipment] = useState(false);
  const [eqSearch, setEqSearch] = useState('');
  const [eqCategoryFilter, setEqCategoryFilter] = useState('all');
  const [eqLabFilter, setEqLabFilter] = useState('all');
  const [eqStatusFilter, setEqStatusFilter] = useState('all');
  const [eqConditionFilter, setEqConditionFilter] = useState('all');
  const [eqAllocationFilter, setEqAllocationFilter] = useState('all');

  // Register / Edit Equipment modal state
  const [eqFormModalOpen, setEqFormModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState(null);
  const [eqForm, setEqForm] = useState(INITIAL_EQUIPMENT_FORM);
  const [eqSpecRows, setEqSpecRows] = useState([]);
  const [eqFormErrors, setEqFormErrors] = useState({});
  const [eqFormSubmitError, setEqFormSubmitError] = useState('');
  const [isSavingEquipment, setIsSavingEquipment] = useState(false);

  // Equipment Details, Allocate/Transfer, Status, Retire, QR modal states
  const [detailEquipmentId, setDetailEquipmentId] = useState(null);
  const [allocateModalEquipment, setAllocateModalEquipment] = useState(null);
  const [allocateTargetLabId, setAllocateTargetLabId] = useState('');
  const [isAllocatingEquipment, setIsAllocatingEquipment] = useState(false);
  const [allocateError, setAllocateError] = useState('');
  const [statusModalEquipment, setStatusModalEquipment] = useState(null);
  const [targetEquipmentStatus, setTargetEquipmentStatus] = useState('');
  const [confirmStatusStep, setConfirmStatusStep] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusModalError, setStatusModalError] = useState('');
  const [retireModalEquipment, setRetireModalEquipment] = useState(null);
  const [retirementReason, setRetirementReason] = useState('');
  const [retireError, setRetireError] = useState('');
  const [isRetiringEquipment, setIsRetiringEquipment] = useState(false);
  const [qrModalEquipment, setQrModalEquipment] = useState(null);
  const [qrModalData, setQrModalData] = useState(null);
  const [isLoadingQR, setIsLoadingQR] = useState(false);
  const [qrModalError, setQrModalError] = useState('');
  const [copiedQrUrl, setCopiedQrUrl] = useState(false);

  // Maintenance Management state
  const [maintenanceTasks, setMaintenanceTasks] = useState([]);
  const [unfilteredMaintCounts, setUnfilteredMaintCounts] = useState(null);
  const [isLoadingMaintenance, setIsLoadingMaintenance] = useState(false);
  const [isRefreshingMaintenance, setIsRefreshingMaintenance] = useState(false);
  const [maintenanceFetchError, setMaintenanceFetchError] = useState('');
  const [hasFetchedMaintenance, setHasFetchedMaintenance] = useState(false);
  const maintenanceReqRef = useRef(0);

  const [maintSearch, setMaintSearch] = useState('');
  const [maintStatusFilter, setMaintStatusFilter] = useState('all');
  const [maintPriorityFilter, setMaintPriorityFilter] = useState('all');
  const [maintTypeFilter, setMaintTypeFilter] = useState('all');
  const [maintLabFilter, setMaintLabFilter] = useState('all');
  const [maintEquipmentFilter, setMaintEquipmentFilter] = useState('all');
  const [maintTechFilter, setMaintTechFilter] = useState('all');

  const [eligibleTechnicians, setEligibleTechnicians] = useState([]);
  const [isLoadingTechnicians, setIsLoadingTechnicians] = useState(false);
  const [techniciansError, setTechniciansError] = useState('');

  // Create Maintenance Task modal state
  const [createMaintModalOpen, setCreateMaintModalOpen] = useState(false);
  const [maintForm, setMaintForm] = useState(INITIAL_MAINTENANCE_FORM);
  const [maintFormErrors, setMaintFormErrors] = useState({});
  const [maintFormSubmitError, setMaintFormSubmitError] = useState('');
  const [isCreatingMaint, setIsCreatingMaint] = useState(false);
  const [eligibleFaults, setEligibleFaults] = useState([]);
  const [isLoadingEligibleFaults, setIsLoadingEligibleFaults] = useState(false);
  const [eligibleFaultsError, setEligibleFaultsError] = useState('');
  const [selectedFaultIds, setSelectedFaultIds] = useState([]);
  const eligibleFaultsReqRef = useRef(0);

  // Assign / Reassign Technician modal state
  const [assignModalState, setAssignModalState] = useState(null); // null | { task, mode: 'assign' | 'reassign' }
  const [selectedTechnicianId, setSelectedTechnicianId] = useState('');
  const [assignError, setAssignError] = useState('');
  const [isAssigningTech, setIsAssigningTech] = useState(false);

  // Maintenance Task Details modal state
  const [detailMaintTaskId, setDetailMaintTaskId] = useState(null);
  const [detailMaintTaskData, setDetailMaintTaskData] = useState(null);
  const [isLoadingMaintDetail, setIsLoadingMaintDetail] = useState(false);
  const [maintDetailError, setMaintDetailError] = useState('');
  const maintDetailReqRef = useRef(0);

  // Administrator Review (Approve / Return) modal state
  const [reviewModalTask, setReviewModalTask] = useState(null);
  const [reviewDecisionMode, setReviewDecisionMode] = useState('approve'); // 'approve' | 'return'
  const [reviewNotesInput, setReviewNotesInput] = useState('');
  const [restoreEquipmentChecked, setRestoreEquipmentChecked] = useState(false);
  const [reviewModalError, setReviewModalError] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Cancel Maintenance Task modal state
  const [cancelMaintModalTask, setCancelMaintModalTask] = useState(null);
  const [cancelMaintReason, setCancelMaintReason] = useState('');
  const [cancelMaintError, setCancelMaintError] = useState('');
  const [isCancellingMaint, setIsCancellingMaint] = useState(false);

  // Spare-Part Requests state
  const [adminSparePartRequests, setAdminSparePartRequests] = useState([]);
  const [unfilteredAdminSpareCounts, setUnfilteredAdminSpareCounts] = useState(null);
  const [isLoadingAdminSpareParts, setIsLoadingAdminSpareParts] = useState(false);
  const [isRefreshingAdminSpareParts, setIsRefreshingAdminSpareParts] = useState(false);
  const [adminSparePartsError, setAdminSparePartsError] = useState('');
  const [hasFetchedAdminSpareParts, setHasFetchedAdminSpareParts] = useState(false);
  const adminSparePartsReqRef = useRef(0);
  const [sparePartStatusFilter, setSparePartStatusFilter] = useState('all');
  const [sparePartTaskFilter, setSparePartTaskFilter] = useState('all');
  const [sparePartSearch, setSparePartSearch] = useState('');

  // Review Spare-Part Request modal state
  const [reviewSparePartModalState, setReviewSparePartModalState] = useState(null); // null | { request, decision: 'approved' | 'rejected' }
  const [spareApprovedQtyInput, setSpareApprovedQtyInput] = useState('1');
  const [spareReviewNotesInput, setSpareReviewNotesInput] = useState('');
  const [spareReviewError, setSpareReviewError] = useState('');
  const [isSubmittingSpareReview, setIsSubmittingSpareReview] = useState(false);

  // Issue Spare Parts modal state
  const [issueSparePartModalRequest, setIssueSparePartModalRequest] = useState(null);
  const [issueQtyInput, setIssueQtyInput] = useState('1');
  const [issueSpareError, setIssueSpareError] = useState('');
  const [isIssuingSpareParts, setIsIssuingSpareParts] = useState(false);

  // Inventory stock view state (read-only reflection of backend inventory)
  const [inventoryItems, setInventoryItems] = useState([]);
  const [isLoadingInventory, setIsLoadingInventory] = useState(false);
  const [isRefreshingInventory, setIsRefreshingInventory] = useState(false);
  const [inventoryFetchError, setInventoryFetchError] = useState('');
  const [hasFetchedInventory, setHasFetchedInventory] = useState(false);
  const [invSearch, setInvSearch] = useState('');
  const [invCategoryFilter, setInvCategoryFilter] = useState('all');
  const [invStatusFilter, setInvStatusFilter] = useState('all');
  const [invLowStockOnly, setInvLowStockOnly] = useState(false);
  const [adminLowStockItems, setAdminLowStockItems] = useState([]);

  // Procurement Requests management state
  const [adminProcurementRequests, setAdminProcurementRequests] = useState([]);
  const [unfilteredAdminProcCounts, setUnfilteredAdminProcCounts] = useState(null);
  const [isLoadingAdminProcurements, setIsLoadingAdminProcurements] = useState(false);
  const [isRefreshingAdminProcurements, setIsRefreshingAdminProcurements] = useState(false);
  const [adminProcurementsError, setAdminProcurementsError] = useState('');
  const [hasFetchedAdminProcurements, setHasFetchedAdminProcurements] = useState(false);
  const adminProcurementsReqRef = useRef(0);
  const [procurementStatusFilter, setProcurementStatusFilter] = useState('all');
  const [procurementSearch, setProcurementSearch] = useState('');

  // Review Procurement Request modal state
  const [reviewProcurementModalState, setReviewProcurementModalState] = useState(null); // null | { request, decision: 'approved' | 'rejected' }
  const [procApprovedQtyInput, setProcApprovedQtyInput] = useState('1');
  const [procReviewNotesInput, setProcReviewNotesInput] = useState('');
  const [procReviewError, setProcReviewError] = useState('');
  const [isSubmittingProcReview, setIsSubmittingProcReview] = useState(false);

  // Receive Procurement Stock modal state
  const [receiveStockModalRequest, setReceiveStockModalRequest] = useState(null);
  const [receiveQtyInput, setReceiveQtyInput] = useState('1');
  const [receiveStockError, setReceiveStockError] = useState('');
  const [isReceivingProcStock, setIsReceivingProcStock] = useState(false);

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

  const applyStudentsSuccess = useCallback((responseBody) => {
    const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
    setStudents(list);
    setHasFetchedStudents(true);
    setFetchError('');
    return { ok: true, list };
  }, []);

  const applyStudentsError = useCallback((err) => {
    const message = !err?.response
      ? 'Unable to connect to the server. Please check your network and try again.'
      : err?.response?.data?.message ||
        err?.message ||
        'Failed to load student registrations.';
    setFetchError(message);
    return { ok: false, message };
  }, []);

  const applyDashboardSuccess = useCallback((responseBody) => {
    const data = responseBody?.data || null;
    setDashboardData(data);
    setHasFetchedDashboard(true);
    setDashboardFetchError('');
    setDashboardStale(false);
    return { ok: true, data };
  }, []);

  const applyDashboardError = useCallback((err, hadExistingData = false) => {
    const message = !err?.response
      ? 'Unable to connect to the server. Please check your network and try again.'
      : err?.response?.data?.message ||
        err?.message ||
        'Failed to load administrator overview statistics.';
    setDashboardFetchError(message);
    if (hadExistingData) {
      setDashboardStale(true);
    }
    return { ok: false, message };
  }, []);

  const fetchAdminDashboard = useCallback(
    async ({ isRefresh = false, showErrorToast = false } = {}) => {
      const hadExisting = Boolean(dashboardData);
      if (isRefresh || hadExisting) {
        setIsRefreshingDashboard(true);
      } else {
        setIsLoadingDashboard(true);
      }
      setDashboardFetchError('');

      try {
        const responseBody = await getAdminDashboard();
        return applyDashboardSuccess(responseBody);
      } catch (err) {
        const result = applyDashboardError(err, hadExisting);
        if (hadExisting && showErrorToast) {
          addToast('error', 'Overview Refresh Failed', result.message);
        }
        return result;
      } finally {
        setIsLoadingDashboard(false);
        setIsRefreshingDashboard(false);
      }
    },
    [addToast, applyDashboardError, applyDashboardSuccess, dashboardData]
  );

  // Fetch initial Administrator Overview statistics on mount
  useEffect(() => {
    let active = true;
    getAdminDashboard()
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

  const syncCollegeSettingsForm = useCallback((settingsObj) => {
    const settings = settingsObj || {};
    setSettingsForm({
      timezone: settings.timezone || 'Asia/Kolkata',
      studentBookingEnabled: Boolean(settings.studentBookingEnabled),
      bookingApprovalRequired:
        settings.bookingApprovalRequired !== undefined
          ? Boolean(settings.bookingApprovalRequired)
          : true,
    });
  }, []);

  const fetchCollegeProfile = useCallback(
    async ({ isRefresh = false, showErrorToast = false } = {}) => {
      const hadExisting = Boolean(collegeProfile);
      if (isRefresh || hadExisting) {
        setIsRefreshingCollegeProfile(true);
      } else {
        setIsLoadingCollegeProfile(true);
      }
      setCollegeProfileError('');

      try {
        const responseBody = await getCollegeProfile();
        const profile = responseBody?.data || null;
        setCollegeProfile(profile);
        setHasFetchedCollegeProfile(true);
        setCollegeProfileStale(false);
        if (profile) {
          syncCollegeSettingsForm(profile.settings);
        }
        return { ok: true, profile };
      } catch (err) {
        const message = !err?.response
          ? 'Unable to connect to the server. Please check your network and try again.'
          : err?.response?.data?.message ||
            err?.message ||
            'Failed to load institution profile and settings.';
        setCollegeProfileError(message);
        if (hadExisting) {
          setCollegeProfileStale(true);
          if (showErrorToast) {
            addToast('error', 'Settings Refresh Failed', message);
          }
        }
        return { ok: false, message };
      } finally {
        setIsLoadingCollegeProfile(false);
        setIsRefreshingCollegeProfile(false);
      }
    },
    [addToast, collegeProfile, syncCollegeSettingsForm]
  );

  // Fetch complete student list from backend
  const fetchStudents = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoadingStudents(true);
      }
      setFetchError('');

      try {
        const responseBody = await getStudents();
        return applyStudentsSuccess(responseBody);
      } catch (err) {
        return applyStudentsError(err);
      } finally {
        setIsLoadingStudents(false);
        setIsRefreshing(false);
      }
    },
    [applyStudentsError, applyStudentsSuccess]
  );

  // Fetch complete staff list from backend
  const fetchStaff = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setIsRefreshingStaff(true);
    } else {
      setIsLoadingStaff(true);
    }
    setStaffFetchError('');

    try {
      const responseBody = await getStaff();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setStaffList(list);
      setHasFetchedStaff(true);
      return { ok: true, list };
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Failed to load staff memberships.';
      setStaffFetchError(message);
      return { ok: false, message };
    } finally {
      setIsLoadingStaff(false);
      setIsRefreshingStaff(false);
    }
  }, []);

  // Fetch complete invitations list from backend
  const fetchInvitations = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setIsRefreshingInvitations(true);
    } else {
      setIsLoadingInvitations(true);
    }
    setInvitationsFetchError('');

    try {
      const responseBody = await getInvitations();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setInvitations(list);
      setHasFetchedInvitations(true);
      return { ok: true, list };
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Failed to load staff invitations.';
      setInvitationsFetchError(message);
      return { ok: false, message };
    } finally {
      setIsLoadingInvitations(false);
      setIsRefreshingInvitations(false);
    }
  }, []);

  // Fetch complete laboratories list from backend
  const fetchLaboratories = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setIsRefreshingLabs(true);
    } else {
      setIsLoadingLabs(true);
    }
    setLabsFetchError('');

    try {
      const responseBody = await getLaboratories();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setLaboratories(list);
      setHasFetchedLabs(true);
      return { ok: true, list };
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Failed to load laboratories.';
      setLabsFetchError(message);
      return { ok: false, message };
    } finally {
      setIsLoadingLabs(false);
      setIsRefreshingLabs(false);
    }
  }, []);

  // Fetch active verified lab assistants for assignment modal
  const fetchAvailableAssistants = useCallback(async () => {
    setIsLoadingAvailableAssistants(true);
    setAvailableAssistantsError('');

    try {
      const responseBody = await getStaff({ role: 'lab_assistant', status: 'active' });
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setAvailableAssistants(list);
      return { ok: true, list };
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Failed to load available lab assistants.';
      setAvailableAssistantsError(message);
      return { ok: false, message };
    } finally {
      setIsLoadingAvailableAssistants(false);
    }
  }, []);

  // Fetch complete equipment list for Equipment Management and Laboratory details counts
  const fetchEquipment = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setIsRefreshingEquipment(true);
    } else {
      setIsLoadingEquipment(true);
    }
    setEquipmentFetchError('');

    try {
      const responseBody = await getEquipment();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setEquipmentList(list);
      setHasFetchedEquipment(true);
      return { ok: true, list };
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Failed to load equipment.';
      setEquipmentFetchError(message);
      return { ok: false, message };
    } finally {
      setIsLoadingEquipment(false);
      setIsRefreshingEquipment(false);
    }
  }, []);

  const adminCollegeTimezone =
    collegeProfile?.settings?.timezone || college?.settings?.timezone || 'Asia/Kolkata';

  const computeMaintenanceCounts = useCallback((list) => {
    const counts = {
      total: list.length,
      pending_assignment: 0,
      assigned: 0,
      in_progress: 0,
      blocked: 0,
      awaiting_review: 0,
      completed: 0,
      cancelled: 0,
    };
    list.forEach((task) => {
      if (Object.prototype.hasOwnProperty.call(counts, task.status)) {
        counts[task.status] += 1;
      }
    });
    return counts;
  }, []);

  const fetchEligibleTechniciansList = useCallback(async () => {
    setIsLoadingTechnicians(true);
    setTechniciansError('');
    try {
      const responseBody = await getEligibleTechnicians();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setEligibleTechnicians(list);
      return { ok: true, list };
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message || err?.message || 'Failed to load eligible technicians.';
      setTechniciansError(msg);
      return { ok: false, message: msg };
    } finally {
      setIsLoadingTechnicians(false);
    }
  }, []);

  const buildCurrentMaintBackendFilters = useCallback(
    () => ({
      status: maintStatusFilter,
      priority: maintPriorityFilter,
      maintenanceType: maintTypeFilter,
      laboratoryId: maintLabFilter,
      equipmentId: maintEquipmentFilter,
      assignedTechnician: maintTechFilter,
    }),
    [
      maintEquipmentFilter,
      maintLabFilter,
      maintPriorityFilter,
      maintStatusFilter,
      maintTechFilter,
      maintTypeFilter,
    ]
  );

  const fetchMaintenanceTasksList = useCallback(
    async (filters, { isRefresh = false, alsoRefreshUnfiltered = false } = {}) => {
      const reqVersion = ++maintenanceReqRef.current;

      if (isRefresh) {
        setIsRefreshingMaintenance(true);
      } else {
        setIsLoadingMaintenance(true);
      }
      setMaintenanceFetchError('');

      const activeFilters = filters || {};
      const isUnfiltered =
        (!activeFilters.status || activeFilters.status === 'all') &&
        (!activeFilters.priority || activeFilters.priority === 'all') &&
        (!activeFilters.maintenanceType || activeFilters.maintenanceType === 'all') &&
        (!activeFilters.laboratoryId || activeFilters.laboratoryId === 'all') &&
        (!activeFilters.equipmentId || activeFilters.equipmentId === 'all') &&
        (!activeFilters.assignedTechnician || activeFilters.assignedTechnician === 'all');

      try {
        const [filteredResp, unfilteredResp] = await Promise.all([
          getMaintenanceTasks(activeFilters),
          !isUnfiltered && alsoRefreshUnfiltered
            ? getMaintenanceTasks()
            : Promise.resolve(null),
        ]);

        if (reqVersion !== maintenanceReqRef.current) {
          return { ok: false, stale: true };
        }

        const list = Array.isArray(filteredResp?.data) ? filteredResp.data : [];
        setMaintenanceTasks(list);
        setHasFetchedMaintenance(true);

        if (isUnfiltered) {
          setUnfilteredMaintCounts(computeMaintenanceCounts(list));
        } else if (unfilteredResp) {
          const allList = Array.isArray(unfilteredResp?.data) ? unfilteredResp.data : [];
          setUnfilteredMaintCounts(computeMaintenanceCounts(allList));
        }

        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== maintenanceReqRef.current) {
          return { ok: false, stale: true };
        }
        const message = !err?.response
          ? 'Unable to connect to the server. Please check your network and try again.'
          : err?.response?.data?.message ||
            err?.message ||
            'Failed to load maintenance tasks.';
        setMaintenanceFetchError(message);
        return { ok: false, message };
      } finally {
        if (reqVersion === maintenanceReqRef.current) {
          setIsLoadingMaintenance(false);
          setIsRefreshingMaintenance(false);
        }
      }
    },
    [computeMaintenanceCounts]
  );

  // Sync Maintenance Tasks whenever the Maintenance section or its backend filters change
  useEffect(() => {
    if (activeSection !== 'maintenance') return;

    const filters = buildCurrentMaintBackendFilters();
    const timer = setTimeout(() => {
      fetchMaintenanceTasksList(filters, {
        alsoRefreshUnfiltered: unfilteredMaintCounts === null,
      });
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    buildCurrentMaintBackendFilters,
    fetchMaintenanceTasksList,
    unfilteredMaintCounts,
  ]);

  const computeAdminSpareCounts = useCallback((list) => {
    const counts = {
      total: list.length,
      pending: 0,
      approved: 0,
      partially_issued: 0,
      issued: 0,
      rejected: 0,
      cancelled: 0,
    };
    list.forEach((req) => {
      if (Object.prototype.hasOwnProperty.call(counts, req.status)) {
        counts[req.status] += 1;
      }
    });
    return counts;
  }, []);

  const fetchAdminInventoryItems = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setIsRefreshingInventory(true);
    } else {
      setIsLoadingInventory(true);
    }
    setInventoryFetchError('');

    try {
      const responseBody = await getInventoryItems();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setInventoryItems(list);
      setHasFetchedInventory(true);
      return { ok: true, list };
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message || err?.message || 'Failed to load inventory items.';
      setInventoryFetchError(message);
      return { ok: false, message };
    } finally {
      setIsLoadingInventory(false);
      setIsRefreshingInventory(false);
    }
  }, []);

  const fetchAdminSparePartRequests = useCallback(
    async (filters, { isRefresh = false, alsoRefreshUnfiltered = false } = {}) => {
      const reqVersion = ++adminSparePartsReqRef.current;

      if (isRefresh) {
        setIsRefreshingAdminSpareParts(true);
      } else {
        setIsLoadingAdminSpareParts(true);
      }
      setAdminSparePartsError('');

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

        if (reqVersion !== adminSparePartsReqRef.current) {
          return { ok: false, stale: true };
        }

        const list = Array.isArray(filteredResp?.data) ? filteredResp.data : [];
        setAdminSparePartRequests(list);
        setHasFetchedAdminSpareParts(true);

        if (isUnfiltered) {
          setUnfilteredAdminSpareCounts(computeAdminSpareCounts(list));
        } else if (unfilteredResp) {
          const allList = Array.isArray(unfilteredResp?.data) ? unfilteredResp.data : [];
          setUnfilteredAdminSpareCounts(computeAdminSpareCounts(allList));
        }

        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== adminSparePartsReqRef.current) {
          return { ok: false, stale: true };
        }
        const message = !err?.response
          ? 'Unable to connect to the server. Please check your network and try again.'
          : err?.response?.data?.message ||
            err?.message ||
            'Failed to load spare-part requests.';
        setAdminSparePartsError(message);
        return { ok: false, message };
      } finally {
        if (reqVersion === adminSparePartsReqRef.current) {
          setIsLoadingAdminSpareParts(false);
          setIsRefreshingAdminSpareParts(false);
        }
      }
    },
    [computeAdminSpareCounts]
  );

  // Sync Spare-Part Requests whenever the section or backend filters change
  useEffect(() => {
    if (activeSection !== 'spareParts') return;

    const timer = setTimeout(() => {
      fetchAdminSparePartRequests(
        {
          status: sparePartStatusFilter,
          maintenanceTaskId: sparePartTaskFilter,
        },
        { alsoRefreshUnfiltered: unfilteredAdminSpareCounts === null }
      );
      if (!hasFetchedMaintenance && !isLoadingMaintenance) {
        fetchMaintenanceTasksList({}, { alsoRefreshUnfiltered: true });
      }
      if (!hasFetchedInventory && !isLoadingInventory) {
        fetchAdminInventoryItems();
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    fetchAdminInventoryItems,
    fetchAdminSparePartRequests,
    fetchMaintenanceTasksList,
    hasFetchedInventory,
    hasFetchedMaintenance,
    isLoadingInventory,
    isLoadingMaintenance,
    sparePartStatusFilter,
    sparePartTaskFilter,
    unfilteredAdminSpareCounts,
  ]);

  const computeAdminProcurementCounts = useCallback((list) => {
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

  const fetchAdminLowStockItems = useCallback(async () => {
    try {
      const responseBody = await getLowStockItems();
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setAdminLowStockItems(list);
      return { ok: true, list };
    } catch {
      return { ok: false };
    }
  }, []);

  const fetchAdminProcurementRequests = useCallback(
    async (filters, { isRefresh = false, alsoRefreshUnfiltered = false } = {}) => {
      const reqVersion = ++adminProcurementsReqRef.current;

      if (isRefresh) {
        setIsRefreshingAdminProcurements(true);
      } else {
        setIsLoadingAdminProcurements(true);
      }
      setAdminProcurementsError('');

      const activeFilters = filters || {};
      const isUnfiltered = !activeFilters.status || activeFilters.status === 'all';

      try {
        const [filteredResp, unfilteredResp] = await Promise.all([
          getProcurementRequests(activeFilters),
          !isUnfiltered && alsoRefreshUnfiltered
            ? getProcurementRequests()
            : Promise.resolve(null),
        ]);

        if (reqVersion !== adminProcurementsReqRef.current) {
          return { ok: false, stale: true };
        }

        const list = Array.isArray(filteredResp?.data) ? filteredResp.data : [];
        setAdminProcurementRequests(list);
        setHasFetchedAdminProcurements(true);

        if (isUnfiltered) {
          setUnfilteredAdminProcCounts(computeAdminProcurementCounts(list));
        } else if (unfilteredResp) {
          const allList = Array.isArray(unfilteredResp?.data) ? unfilteredResp.data : [];
          setUnfilteredAdminProcCounts(computeAdminProcurementCounts(allList));
        }

        return { ok: true, list };
      } catch (err) {
        if (reqVersion !== adminProcurementsReqRef.current) {
          return { ok: false, stale: true };
        }
        const message = !err?.response
          ? 'Unable to connect to the server. Please check your network and try again.'
          : err?.response?.data?.message ||
            err?.message ||
            'Failed to load procurement requests.';
        setAdminProcurementsError(message);
        return { ok: false, message };
      } finally {
        if (reqVersion === adminProcurementsReqRef.current) {
          setIsLoadingAdminProcurements(false);
          setIsRefreshingAdminProcurements(false);
        }
      }
    },
    [computeAdminProcurementCounts]
  );

  // Sync Procurement Requests whenever the section or status filter changes
  useEffect(() => {
    if (activeSection !== 'procurement') return;

    const timer = setTimeout(() => {
      fetchAdminProcurementRequests(
        { status: procurementStatusFilter },
        { alsoRefreshUnfiltered: unfilteredAdminProcCounts === null }
      );
      if (!hasFetchedInventory && !isLoadingInventory) {
        fetchAdminInventoryItems();
      }
      fetchAdminLowStockItems();
    }, 0);

    return () => clearTimeout(timer);
  }, [
    activeSection,
    fetchAdminInventoryItems,
    fetchAdminLowStockItems,
    fetchAdminProcurementRequests,
    hasFetchedInventory,
    isLoadingInventory,
    procurementStatusFilter,
    unfilteredAdminProcCounts,
  ]);

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === 'overview') {
      if (!hasFetchedDashboard && !isLoadingDashboard) {
        fetchAdminDashboard();
      } else if (hasFetchedDashboard && !isLoadingDashboard && !isRefreshingDashboard) {
        fetchAdminDashboard({ isRefresh: true });
      }
    } else if (sectionId === 'students') {
      if (!hasFetchedStudents && !isLoadingStudents) {
        fetchStudents();
      }
    } else if (sectionId === 'staff') {
      if (!hasFetchedStaff && !isLoadingStaff) {
        fetchStaff();
      }
      if (!hasFetchedInvitations && !isLoadingInvitations) {
        fetchInvitations();
      }
    } else if (sectionId === 'laboratories') {
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchLaboratories();
      }
      if (!hasFetchedEquipment && !isLoadingEquipment) {
        fetchEquipment();
      }
    } else if (sectionId === 'equipment') {
      if (!hasFetchedEquipment && !isLoadingEquipment) {
        fetchEquipment();
      }
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchLaboratories();
      }
    } else if (sectionId === 'maintenance') {
      if (!hasFetchedEquipment && !isLoadingEquipment) {
        fetchEquipment();
      }
      if (!hasFetchedLabs && !isLoadingLabs) {
        fetchLaboratories();
      }
      if (!hasFetchedCollegeProfile && !isLoadingCollegeProfile) {
        fetchCollegeProfile();
      }
      fetchEligibleTechniciansList();
    } else if (sectionId === 'inventory') {
      if (!hasFetchedInventory && !isLoadingInventory) {
        fetchAdminInventoryItems();
      } else if (hasFetchedInventory && !isLoadingInventory && !isRefreshingInventory) {
        fetchAdminInventoryItems({ isRefresh: true });
      }
      fetchAdminLowStockItems();
    } else if (sectionId === 'settings') {
      if (!hasFetchedCollegeProfile && !isLoadingCollegeProfile) {
        fetchCollegeProfile();
      }
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Overview Derived Charts, Requires Attention & Quick Actions              */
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

  const equipmentCategoryChartData = useMemo(() => {
    const cats = dashboardData?.equipment?.categories;
    if (!Array.isArray(cats)) return [];
    return cats
      .map((entry) => ({
        category: entry.category,
        label: formatCategoryLabel(entry.category),
        count: Number(entry.count) || 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [dashboardData]);

  const navigateFromAttentionItem = (targetType) => {
    if (targetType === 'pendingStudents') {
      setSearchQuery('');
      setDepartmentFilter('all');
      setStatusFilter('pending');
      handleSelectSection('students');
      if (hasFetchedStudents) fetchStudents({ isRefresh: true });
    } else if (targetType === 'pendingInvitations') {
      setStaffTab('invitations');
      setInviteSearch('');
      setInviteRoleFilter('all');
      setInviteStatusFilter('pending');
      handleSelectSection('staff');
      if (hasFetchedInvitations) fetchInvitations({ isRefresh: true });
    } else if (targetType === 'faultyEquipment') {
      setEqSearch('');
      setEqCategoryFilter('all');
      setEqLabFilter('all');
      setEqConditionFilter('all');
      setEqAllocationFilter('all');
      setEqStatusFilter('faulty');
      handleSelectSection('equipment');
      if (hasFetchedEquipment) fetchEquipment({ isRefresh: true });
    } else if (targetType === 'maintenanceEquipment') {
      setEqSearch('');
      setEqCategoryFilter('all');
      setEqLabFilter('all');
      setEqConditionFilter('all');
      setEqAllocationFilter('all');
      setEqStatusFilter('under_maintenance');
      handleSelectSection('equipment');
      if (hasFetchedEquipment) fetchEquipment({ isRefresh: true });
    } else if (targetType === 'unallocatedEquipment') {
      setEqSearch('');
      setEqCategoryFilter('all');
      setEqLabFilter('all');
      setEqStatusFilter('all');
      setEqConditionFilter('all');
      setEqAllocationFilter('unallocated');
      handleSelectSection('equipment');
      if (hasFetchedEquipment) fetchEquipment({ isRefresh: true });
    }
  };

  const handleQuickRegisterEquipment = () => {
    handleSelectSection('equipment');
    openCreateEquipmentModal();
  };

  const handleQuickCreateLaboratory = () => {
    handleSelectSection('laboratories');
    openCreateLabModal();
  };

  const handleQuickInviteStaff = () => {
    setStaffTab('invitations');
    handleSelectSection('staff');
    openInviteModal();
  };

  const handleQuickReviewPendingStudents = () => {
    navigateFromAttentionItem('pendingStudents');
  };

  /* ------------------------------------------------------------------------ */
  /* Institution Profile & Booking Policies Settings Handlers                 */
  /* ------------------------------------------------------------------------ */

  const startEditProfile = () => {
    if (!collegeProfile) return;
    setProfileForm({
      name: collegeProfile.name || '',
      website: collegeProfile.website || '',
      city: collegeProfile.address?.city || '',
      state: collegeProfile.address?.state || '',
    });
    setProfileFormErrors({});
    setProfileSubmitError('');
    setProfileRefreshWarning('');
    setIsEditingProfile(true);
  };

  const cancelEditProfile = () => {
    if (isSavingProfile) return;
    setIsEditingProfile(false);
    setProfileFormErrors({});
    setProfileSubmitError('');
  };

  const handleProfileFieldChange = (field, value) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }));
    if (profileFormErrors[field]) {
      setProfileFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (profileSubmitError) setProfileSubmitError('');
  };

  const handleSaveCollegeProfile = async (e) => {
    e.preventDefault();
    if (isSavingProfile) return;

    const validationErrors = validateCollegeProfileForm(profileForm);
    if (Object.keys(validationErrors).length > 0) {
      setProfileFormErrors(validationErrors);
      return;
    }

    const payload = {
      name: profileForm.name.trim(),
      website: profileForm.website.trim(),
      address: {
        city: profileForm.city.trim(),
        state: profileForm.state.trim(),
      },
    };

    setIsSavingProfile(true);
    setProfileSubmitError('');
    setProfileRefreshWarning('');

    try {
      const responseBody = await updateCollegeProfile(payload);
      const updatedCollege = responseBody?.data || null;
      if (updatedCollege) {
        setCollegeProfile(updatedCollege);
      }
      setIsEditingProfile(false);
      setCollegeProfileStale(false);

      const successMsg =
        responseBody?.message || 'Institution profile updated successfully.';

      // Refresh AuthContext so updated college name propagates across header & sidebar
      const refreshed = await refreshUser();
      if (refreshed) {
        addToast('success', 'Institution Profile Updated', successMsg);
      } else {
        setProfileRefreshWarning(
          'Your institution profile changes were saved, but refreshing your active workspace session failed. Refresh the page if the updated college name does not appear in the top bar.'
        );
        addToast(
          'warning',
          'Profile Saved — Session Refresh Failed',
          `${successMsg} However, refreshing your session header failed.`
        );
      }
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to update institution profile.';
      setProfileSubmitError(message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const savedSettingsValues = useMemo(
    () => ({
      timezone: collegeProfile?.settings?.timezone || 'Asia/Kolkata',
      studentBookingEnabled: Boolean(collegeProfile?.settings?.studentBookingEnabled),
      bookingApprovalRequired:
        collegeProfile?.settings?.bookingApprovalRequired !== undefined
          ? Boolean(collegeProfile.settings.bookingApprovalRequired)
          : true,
    }),
    [collegeProfile]
  );

  const hasUnsavedSettingsChanges = useMemo(
    () =>
      Boolean(collegeProfile) &&
      (settingsForm.timezone !== savedSettingsValues.timezone ||
        settingsForm.studentBookingEnabled !== savedSettingsValues.studentBookingEnabled ||
        settingsForm.bookingApprovalRequired !== savedSettingsValues.bookingApprovalRequired),
    [collegeProfile, settingsForm, savedSettingsValues]
  );

  const supportedTimezones = useMemo(
    () => getSupportedTimezones(collegeProfile?.settings?.timezone || settingsForm.timezone),
    [collegeProfile, settingsForm.timezone]
  );

  const filteredTimezones = useMemo(() => {
    const query = timezoneSearch.trim().toLowerCase();
    if (!query) return supportedTimezones;
    return supportedTimezones.filter((tz) => tz.toLowerCase().includes(query));
  }, [supportedTimezones, timezoneSearch]);

  const handleResetSettings = () => {
    if (isSavingSettings || !collegeProfile) return;
    syncCollegeSettingsForm(collegeProfile.settings);
    setTimezoneSearch('');
    setTimezoneDropdownOpen(false);
    setSettingsSubmitError('');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (isSavingSettings || !collegeProfile) return;

    const payload = {
      timezone: settingsForm.timezone,
      studentBookingEnabled: Boolean(settingsForm.studentBookingEnabled),
      bookingApprovalRequired: Boolean(settingsForm.bookingApprovalRequired),
    };

    setIsSavingSettings(true);
    setSettingsSubmitError('');

    try {
      const responseBody = await updateCollegeSettings(payload);
      // Settings PATCH returns only the updated settings object
      const updatedSettings = responseBody?.data || payload;
      setCollegeProfile((prev) =>
        prev
          ? {
              ...prev,
              settings: {
                ...(prev.settings || {}),
                ...updatedSettings,
              },
            }
          : prev
      );
      syncCollegeSettingsForm(updatedSettings);
      setTimezoneDropdownOpen(false);
      setCollegeProfileStale(false);
      addToast(
        'success',
        'Booking Policies Saved',
        responseBody?.message || 'Booking policies updated successfully.'
      );
    } catch (err) {
      const message = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to save booking policies.';
      setSettingsSubmitError(message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Logout handler via AuthContext
  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      const message = !err?.response
        ? 'Unable to reach the server to end your session. Your session may still be active.'
        : err?.response?.data?.message ||
          err?.message ||
          'Logout failed on the server. Your session may still be active.';
      addToast('error', 'Logout Failed', message);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Summary counts computed from COMPLETE student list
  const summaryCounts = useMemo(() => {
    const counts = {
      total: students.length,
      pending: 0,
      active: 0,
      suspended: 0,
      rejected: 0,
    };

    for (const item of students) {
      if (item.status === 'pending') counts.pending += 1;
      else if (item.status === 'active') counts.active += 1;
      else if (item.status === 'suspended') counts.suspended += 1;
      else if (item.status === 'rejected') counts.rejected += 1;
    }

    return counts;
  }, [students]);

  // Dynamic sorted departments derived from COMPLETE student list
  const departmentOptions = useMemo(() => {
    const set = new Set();
    for (const item of students) {
      if (item.department && item.department.trim()) {
        set.add(item.department.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [students]);

  // Local searching and filtering
  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return students.filter((student) => {
      if (statusFilter !== 'all' && student.status !== statusFilter) {
        return false;
      }

      if (
        departmentFilter !== 'all' &&
        (student.department || '').trim() !== departmentFilter
      ) {
        return false;
      }

      if (query) {
        const name = getStudentName(student).toLowerCase();
        const email = getStudentEmail(student).toLowerCase();
        const enrollment = (student.enrollmentNumber || '').toLowerCase();
        if (!name.includes(query) && !email.includes(query) && !enrollment.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [students, searchQuery, statusFilter, departmentFilter]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || statusFilter !== 'all' || departmentFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setDepartmentFilter('all');
  };

  // Open confirmation dialog (Student, Staff, Invitation, Laboratory, or Lab Assistant removal)
  const openActionConfirm = (target, actionType, extra = null) => {
    if (mutatingId) return;
    if (actionType === 'approve' || actionType === 'reactivate') {
      const eligibility = getActivationEligibility(target, 'Student');
      if (!eligibility.allowed) return;
    }
    if (actionType === 'reactivateStaff') {
      const eligibility = getActivationEligibility(target, 'Staff member');
      if (!eligibility.allowed) return;
    }
    if (actionType === 'revokeInvitation' && !canRevokeInvitation(target)) {
      return;
    }
    setConfirmAction({ target, actionType, extra });
  };

  // Execute confirmed mutation across Student, Staff, Invitation, or Laboratory domains
  const handleConfirmMutation = async () => {
    if (!confirmAction || mutatingId) return;

    const { target, actionType, extra } = confirmAction;
    const config = ACTION_CONFIG[actionType];
    if (!config) return;

    const targetId = target._id;
    setMutatingId(targetId);

    try {
      let responseBody;
      let targetName = '';

      if (config.domain === 'laboratoryAssistant') {
        const labId = extra?.labId;
        if (!labId) return;
        responseBody = await removeLabAssistant(labId, targetId);
        targetName = getStudentName(target);
      } else {
        responseBody = await config.serviceFn(targetId);
        targetName =
          config.domain === 'invitation'
            ? target.email
            : config.domain === 'laboratory' || config.domain === 'equipment'
            ? target.name
            : getStudentName(target);
      }

      const successMsg =
        responseBody?.message || `${config.label} completed for ${targetName}.`;

      setConfirmAction(null);
      if (detailStudent?._id === targetId) setDetailStudent(null);
      if (detailStaff?._id === targetId) setDetailStaff(null);
      if (detailInvitation?._id === targetId) setDetailInvitation(null);

      // Refresh corresponding complete list while preserving search & filters
      const refreshResult =
        config.domain === 'staff'
          ? await fetchStaff({ isRefresh: true })
          : config.domain === 'invitation'
          ? await fetchInvitations({ isRefresh: true })
          : config.domain === 'laboratory' || config.domain === 'laboratoryAssistant'
          ? await fetchLaboratories({ isRefresh: true })
          : config.domain === 'equipment'
          ? await fetchEquipment({ isRefresh: true })
          : await fetchStudents({ isRefresh: true });

      if (config.domain === 'laboratoryAssistant' && assistantsModalLabId) {
        await fetchAvailableAssistants();
      }

      if (
        hasFetchedMaintenance &&
        (config.domain === 'staff' ||
          config.domain === 'laboratory' ||
          config.domain === 'equipment')
      ) {
        await fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
          isRefresh: true,
          alsoRefreshUnfiltered: true,
        });
      }

      if (refreshResult.ok) {
        addToast('success', 'Action Completed', successMsg);
      } else {
        addToast(
          'warning',
          'Action Succeeded — List Refresh Failed',
          `${successMsg} However, refreshing the records failed, so displayed data may be outdated.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        `Unable to complete ${config.label.toLowerCase()} action.`;

      setConfirmAction(null);

      if (status === 409) {
        addToast('error', 'Action Conflict', errorMsg);
        if (config.domain === 'staff') {
          await fetchStaff({ isRefresh: true });
        } else if (config.domain === 'invitation') {
          await fetchInvitations({ isRefresh: true });
        } else if (config.domain === 'laboratory' || config.domain === 'laboratoryAssistant') {
          await fetchLaboratories({ isRefresh: true });
          if (config.domain === 'laboratoryAssistant' && assistantsModalLabId) {
            await fetchAvailableAssistants();
          }
        } else if (config.domain === 'equipment') {
          await fetchEquipment({ isRefresh: true });
        } else {
          await fetchStudents({ isRefresh: true });
        }
      } else {
        addToast('error', 'Action Failed', errorMsg);
      }
    } finally {
      setMutatingId(null);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Staff & Invitation Derived Summaries & Handlers                          */
  /* ------------------------------------------------------------------------ */

  const staffSummaryCounts = useMemo(() => {
    const counts = {
      total: staffList.length,
      faculty: 0,
      labAssistant: 0,
      technician: 0,
      active: 0,
      suspended: 0,
    };

    for (const member of staffList) {
      if (member.role === 'faculty') counts.faculty += 1;
      else if (member.role === 'lab_assistant') counts.labAssistant += 1;
      else if (member.role === 'technician') counts.technician += 1;

      if (member.status === 'active') counts.active += 1;
      else if (member.status === 'suspended') counts.suspended += 1;
    }

    return counts;
  }, [staffList]);

  const filteredStaff = useMemo(() => {
    const query = staffSearch.trim().toLowerCase();
    return staffList.filter((member) => {
      if (staffRoleFilter !== 'all' && member.role !== staffRoleFilter) {
        return false;
      }
      if (staffStatusFilter !== 'all' && member.status !== staffStatusFilter) {
        return false;
      }
      if (query) {
        const name = getStudentName(member).toLowerCase();
        const email = getStudentEmail(member).toLowerCase();
        if (!name.includes(query) && !email.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [staffList, staffSearch, staffRoleFilter, staffStatusFilter]);

  const hasStaffFilters =
    Boolean(staffSearch.trim()) || staffRoleFilter !== 'all' || staffStatusFilter !== 'all';

  const clearStaffFilters = () => {
    setStaffSearch('');
    setStaffRoleFilter('all');
    setStaffStatusFilter('all');
  };

  const invitationSummaryCounts = useMemo(() => {
    const counts = { pending: 0, accepted: 0, expired: 0, revoked: 0 };
    for (const inv of invitations) {
      const effective = getEffectiveInvitationStatus(inv);
      if (effective === 'pending') counts.pending += 1;
      else if (effective === 'accepted') counts.accepted += 1;
      else if (effective === 'expired') counts.expired += 1;
      else if (effective === 'revoked') counts.revoked += 1;
    }
    return counts;
  }, [invitations]);

  const filteredInvitations = useMemo(() => {
    const query = inviteSearch.trim().toLowerCase();
    return invitations.filter((inv) => {
      const effectiveStatus = getEffectiveInvitationStatus(inv);
      if (inviteRoleFilter !== 'all' && inv.role !== inviteRoleFilter) {
        return false;
      }
      if (inviteStatusFilter !== 'all' && effectiveStatus !== inviteStatusFilter) {
        return false;
      }
      if (query) {
        const email = (inv.email || '').toLowerCase();
        if (!email.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [invitations, inviteSearch, inviteRoleFilter, inviteStatusFilter]);

  const hasInvitationFilters =
    Boolean(inviteSearch.trim()) || inviteRoleFilter !== 'all' || inviteStatusFilter !== 'all';

  const clearInvitationFilters = () => {
    setInviteSearch('');
    setInviteRoleFilter('all');
    setInviteStatusFilter('all');
  };

  const openInviteModal = () => {
    setInviteEmail('');
    setInviteRole('faculty');
    setInviteFormError('');
    setInviteResultNotice(null);
    setInviteModalOpen(true);
  };

  const closeInviteModal = () => {
    if (isSendingInvite) return;
    setInviteModalOpen(false);
    setInviteFormError('');
    setInviteResultNotice(null);
  };

  const handleSendInvitation = async (e) => {
    e.preventDefault();
    if (isSendingInvite) return;

    const trimmedEmail = inviteEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      setInviteFormError('Institutional email is required.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setInviteFormError('Please enter a valid institutional email address.');
      return;
    }

    // Only validate institutional domain if backend explicitly provided college.emailDomain
    if (college?.emailDomain) {
      const expectedDomain = college.emailDomain.trim().toLowerCase();
      const emailDomainPart = trimmedEmail.split('@')[1] || '';
      if (expectedDomain && emailDomainPart !== expectedDomain) {
        setInviteFormError(`Email must belong to the institutional domain (${expectedDomain}).`);
        return;
      }
    }

    setInviteFormError('');
    setInviteResultNotice(null);
    setIsSendingInvite(true);

    try {
      const responseBody = await createInvitation({
        email: trimmedEmail,
        role: inviteRole,
      });

      const createdData = responseBody?.data || {};
      const emailSent = createdData.invitationEmailSent !== false;
      const backendMessage =
        responseBody?.message || 'Invitation created and submitted for email delivery.';

      const refreshResult = await fetchInvitations({ isRefresh: true });

      if (emailSent) {
        setInviteModalOpen(false);
        setInviteEmail('');
        if (refreshResult.ok) {
          addToast('success', 'Invitation Sent', backendMessage);
        } else {
          addToast(
            'warning',
            'Invitation Created — Refresh Failed',
            `${backendMessage} Refreshing the invitation list failed, so displayed records may be outdated.`
          );
        }
      } else {
        setInviteResultNotice({
          type: 'warning',
          title: 'Invitation Created — Email Delivery Failed',
          message:
            'The invitation was created, but sending the invitation email failed. You can close this dialog, revoke the pending invitation from the Invitations tab, and create a new one.',
        });
        if (refreshResult.ok) {
          addToast(
            'warning',
            'Email Delivery Failed',
            'Invitation created, but email delivery failed. You may revoke it and issue a new invitation.'
          );
        } else {
          addToast(
            'warning',
            'Email Delivery Failed — Refresh Failed',
            'Invitation created without email delivery, and refreshing the list failed.'
          );
        }
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to send staff invitation. Please try again.';

      setInviteFormError(errorMsg);
      if (status === 409) {
        await fetchInvitations({ isRefresh: true });
      }
    } finally {
      setIsSendingInvite(false);
    }
  };

  const renderStaffActions = (member, compact = false) => {
    const isBusy = mutatingId === member._id;
    const isAnyBusy = Boolean(mutatingId);
    const eligibility = getActivationEligibility(member, 'Staff member');
    const status = member.status;

    const buttons = [];

    if (status === 'active') {
      buttons.push(
        <button
          key="suspend-staff"
          type="button"
          disabled={isAnyBusy}
          onClick={() => openActionConfirm(member, 'suspendStaff')}
          title="Suspend staff member"
          className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-medium text-[#FCD34D] transition-colors hover:bg-[#F59E0B]/25 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldOff className="h-3 w-3" />}
          Suspend
        </button>
      );
    } else if (status === 'suspended') {
      buttons.push(
        <button
          key="reactivate-staff"
          type="button"
          disabled={!eligibility.allowed || isAnyBusy}
          onClick={() => openActionConfirm(member, 'reactivateStaff')}
          title={!eligibility.allowed ? eligibility.reason : 'Reactivate staff member'}
          className="inline-flex items-center gap-1 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-2.5 py-1 text-xs font-medium text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/25 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
          Reactivate
        </button>
      );
    }

    buttons.push(
      <button
        key="staff-details"
        type="button"
        onClick={() => setDetailStaff(member)}
        title="View staff member details"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#080F1C]/80 px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
      >
        <Eye className="h-3 w-3" />
        {compact ? 'View Details' : 'Details'}
      </button>
    );

    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">{buttons}</div>
        {status === 'suspended' && !eligibility.allowed && (
          <p className="text-[11px] leading-snug text-[#FBBF24]/90">{eligibility.reason}</p>
        )}
      </div>
    );
  };

  const renderInvitationActions = (invitation, compact = false) => {
    const isBusy = mutatingId === invitation._id;
    const isAnyBusy = Boolean(mutatingId);
    const revocable = canRevokeInvitation(invitation);

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {revocable && (
          <button
            type="button"
            disabled={isAnyBusy}
            onClick={() => openActionConfirm(invitation, 'revokeInvitation')}
            title="Revoke pending invitation"
            className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-2.5 py-1 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/25 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Ban className="h-3 w-3" />}
            Revoke
          </button>
        )}
        <button
          type="button"
          onClick={() => setDetailInvitation(invitation)}
          title="View invitation details"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#080F1C]/80 px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
        >
          <Eye className="h-3 w-3" />
          {compact ? 'View Details' : 'Details'}
        </button>
      </div>
    );
  };

  /* ------------------------------------------------------------------------ */
  /* Laboratory Derived Summaries & Handlers                                  */
  /* ------------------------------------------------------------------------ */

  const labSummaryCounts = useMemo(() => {
    const counts = {
      total: laboratories.length,
      active: 0,
      inactive: 0,
      activeCapacity: 0,
    };

    for (const lab of laboratories) {
      if (lab.isActive) {
        counts.active += 1;
        counts.activeCapacity += Number(lab.capacity) || 0;
      } else {
        counts.inactive += 1;
      }
    }

    return counts;
  }, [laboratories]);

  const labDepartmentOptions = useMemo(() => {
    const set = new Set();
    for (const lab of laboratories) {
      if (lab.department && lab.department.trim()) {
        set.add(lab.department.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [laboratories]);

  const filteredLaboratories = useMemo(() => {
    const query = labSearch.trim().toLowerCase();

    return laboratories.filter((lab) => {
      if (labDepartmentFilter !== 'all' && (lab.department || '').trim() !== labDepartmentFilter) {
        return false;
      }
      if (labTypeFilter !== 'all' && lab.type !== labTypeFilter) {
        return false;
      }
      if (labStatusFilter === 'active' && !lab.isActive) {
        return false;
      }
      if (labStatusFilter === 'inactive' && lab.isActive) {
        return false;
      }
      if (query) {
        const name = (lab.name || '').toLowerCase();
        const code = (lab.code || '').toLowerCase();
        const dept = (lab.department || '').toLowerCase();
        const location = (lab.location || '').toLowerCase();
        if (
          !name.includes(query) &&
          !code.includes(query) &&
          !dept.includes(query) &&
          !location.includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [laboratories, labSearch, labDepartmentFilter, labTypeFilter, labStatusFilter]);

  const hasLabFilters =
    Boolean(labSearch.trim()) ||
    labDepartmentFilter !== 'all' ||
    labTypeFilter !== 'all' ||
    labStatusFilter !== 'all';

  const clearLabFilters = () => {
    setLabSearch('');
    setLabDepartmentFilter('all');
    setLabTypeFilter('all');
    setLabStatusFilter('all');
  };

  const detailLab = useMemo(
    () => laboratories.find((lab) => lab._id === detailLabId) || null,
    [laboratories, detailLabId]
  );

  const assistantsModalLab = useMemo(
    () => laboratories.find((lab) => lab._id === assistantsModalLabId) || null,
    [laboratories, assistantsModalLabId]
  );

  const eligibleAvailableAssistants = useMemo(() => {
    if (!assistantsModalLab) return [];
    const assignedIds = new Set(
      (assistantsModalLab.assignedLabAssistants || []).map((item) =>
        String(item?._id || item)
      )
    );

    return availableAssistants.filter((member) => {
      if (!member || member.role !== 'lab_assistant' || member.status !== 'active') {
        return false;
      }
      if (!member.userId || member.userId.isActive !== true || !member.userId.isEmailVerified) {
        return false;
      }
      return !assignedIds.has(String(member._id));
    });
  }, [assistantsModalLab, availableAssistants]);

  const openCreateLabModal = () => {
    setEditingLab(null);
    setLabForm(INITIAL_LAB_FORM);
    setLabFormErrors({});
    setLabFormSubmitError('');
    setLabFormModalOpen(true);
  };

  const openEditLabModal = (lab) => {
    setEditingLab(lab);
    setLabForm({
      name: lab.name || '',
      code: lab.code || '',
      department: lab.department || '',
      location: lab.location || '',
      type: lab.type === 'other' ? 'other' : 'computer',
      capacity: lab.capacity != null ? String(lab.capacity) : '',
      description: lab.description || '',
    });
    setLabFormErrors({});
    setLabFormSubmitError('');
    setLabFormModalOpen(true);
  };

  const closeLabFormModal = () => {
    if (isSavingLab) return;
    setLabFormModalOpen(false);
    setEditingLab(null);
    setLabFormErrors({});
    setLabFormSubmitError('');
  };

  const handleLabFieldChange = (field, value) => {
    setLabForm((prev) => ({ ...prev, [field]: value }));
    if (labFormErrors[field]) {
      setLabFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (labFormSubmitError) setLabFormSubmitError('');
  };

  const handleSaveLaboratory = async (e) => {
    e.preventDefault();
    if (isSavingLab) return;

    const validationErrors = validateLaboratoryForm(labForm);
    setLabFormErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const payload = {
      name: labForm.name.trim(),
      code: labForm.code.trim().toUpperCase(),
      department: labForm.department.trim(),
      location: labForm.location.trim(),
      type: labForm.type,
      capacity: Number(String(labForm.capacity).trim()),
      description: labForm.description.trim(),
    };

    setIsSavingLab(true);
    setLabFormSubmitError('');

    try {
      const responseBody = editingLab
        ? await updateLaboratory(editingLab._id, payload)
        : await createLaboratory(payload);

      const successMessage =
        responseBody?.message ||
        (editingLab ? 'Laboratory updated successfully.' : 'Laboratory created successfully.');

      setLabFormModalOpen(false);
      setEditingLab(null);

      const refreshResult = await fetchLaboratories({ isRefresh: true });
      if (refreshResult.ok) {
        addToast('success', editingLab ? 'Laboratory Updated' : 'Laboratory Created', successMessage);
      } else {
        addToast(
          'warning',
          'Saved — List Refresh Failed',
          `${successMessage} Refreshing the laboratory list failed, so displayed data may be stale.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        `Unable to ${editingLab ? 'update' : 'create'} laboratory.`;

      setLabFormSubmitError(errorMsg);
      if (status === 409) {
        await fetchLaboratories({ isRefresh: true });
      }
    } finally {
      setIsSavingLab(false);
    }
  };

  const openManageAssistantsModal = (lab) => {
    setAssistantsModalLabId(lab._id);
    fetchAvailableAssistants();
  };

  const closeManageAssistantsModal = () => {
    if (assigningAssistantId || mutatingId) return;
    setAssistantsModalLabId(null);
    setAvailableAssistantsError('');
  };

  const handleAssignAssistant = async (membership) => {
    if (!assistantsModalLab || !assistantsModalLab.isActive) return;
    if (assigningAssistantId || mutatingId) return;

    const membershipId = membership._id;
    setAssigningAssistantId(membershipId);

    try {
      const responseBody = await assignLabAssistant(assistantsModalLab._id, membershipId);
      const successMsg =
        responseBody?.message ||
        `${getStudentName(membership)} assigned to ${assistantsModalLab.name}.`;

      const [labsRefresh] = await Promise.all([
        fetchLaboratories({ isRefresh: true }),
        fetchAvailableAssistants(),
      ]);

      if (labsRefresh.ok) {
        addToast('success', 'Assistant Assigned', successMsg);
      } else {
        addToast(
          'warning',
          'Assigned — Refresh Failed',
          `${successMsg} Refreshing the laboratory list failed, so displayed data may be stale.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Unable to assign lab assistant.';

      if (status === 409) {
        addToast('error', 'Assignment Conflict', errorMsg);
        await Promise.all([fetchLaboratories({ isRefresh: true }), fetchAvailableAssistants()]);
      } else {
        addToast('error', 'Assignment Failed', errorMsg);
      }
    } finally {
      setAssigningAssistantId(null);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Equipment Management Derived Summaries, Filters & Handlers               */
  /* ------------------------------------------------------------------------ */

  const equipmentSummaryCounts = useMemo(() => {
    const counts = {
      total: equipmentList.length,
      operational: 0,
      faulty: 0,
      underMaintenance: 0,
      retired: 0,
      unallocated: 0,
    };

    for (const item of equipmentList) {
      if (item.status === 'operational') counts.operational += 1;
      else if (item.status === 'faulty') counts.faulty += 1;
      else if (item.status === 'under_maintenance') counts.underMaintenance += 1;
      else if (item.status === 'retired') counts.retired += 1;

      if (!getEquipmentLabInfo(item).isAllocated) {
        counts.unallocated += 1;
      }
    }

    return counts;
  }, [equipmentList]);

  const labEquipmentCountsMap = useMemo(() => {
    const map = {};
    for (const item of equipmentList) {
      const labInfo = getEquipmentLabInfo(item);
      if (!labInfo.isAllocated || !labInfo.id) continue;
      if (!map[labInfo.id]) {
        map[labInfo.id] = { total: 0, operational: 0, nonOperational: 0 };
      }
      map[labInfo.id].total += 1;
      if (item.status === 'operational') {
        map[labInfo.id].operational += 1;
      } else {
        map[labInfo.id].nonOperational += 1;
      }
    }
    return map;
  }, [equipmentList]);

  const activeLaboratoriesList = useMemo(
    () => laboratories.filter((lab) => lab.isActive),
    [laboratories]
  );

  const equipmentLabFilterOptions = useMemo(() => {
    const seen = new Map();
    for (const lab of laboratories) {
      if (lab?._id) {
        seen.set(lab._id, {
          id: lab._id,
          label: `${lab.name} (${lab.code})${lab.isActive ? '' : ' — Inactive'}`,
        });
      }
    }
    for (const item of equipmentList) {
      const labInfo = getEquipmentLabInfo(item);
      if (labInfo.isAllocated && labInfo.id && !seen.has(labInfo.id)) {
        seen.set(labInfo.id, {
          id: labInfo.id,
          label: `${labInfo.name}${labInfo.code ? ` (${labInfo.code})` : ''}${
            labInfo.isActive === false ? ' — Inactive' : ''
          }`,
        });
      }
    }
    return Array.from(seen.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [laboratories, equipmentList]);

  const filteredEquipment = useMemo(() => {
    const query = eqSearch.trim().toLowerCase();
    return equipmentList.filter((item) => {
      const labInfo = getEquipmentLabInfo(item);

      if (eqCategoryFilter !== 'all' && item.category !== eqCategoryFilter) {
        return false;
      }
      if (eqStatusFilter !== 'all' && item.status !== eqStatusFilter) {
        return false;
      }
      if (eqConditionFilter !== 'all' && item.condition !== eqConditionFilter) {
        return false;
      }
      if (eqAllocationFilter === 'allocated' && !labInfo.isAllocated) {
        return false;
      }
      if (eqAllocationFilter === 'unallocated' && labInfo.isAllocated) {
        return false;
      }
      if (
        eqAllocationFilter === 'inactive_lab' &&
        (!labInfo.isAllocated || labInfo.isActive !== false)
      ) {
        return false;
      }
      if (eqLabFilter === 'unallocated' && labInfo.isAllocated) {
        return false;
      }
      if (
        eqLabFilter !== 'all' &&
        eqLabFilter !== 'unallocated' &&
        labInfo.id !== eqLabFilter
      ) {
        return false;
      }

      if (!query) return true;

      return (
        String(item.name || '').toLowerCase().includes(query) ||
        String(item.assetCode || '').toLowerCase().includes(query) ||
        String(item.manufacturer || '').toLowerCase().includes(query) ||
        String(item.modelNumber || '').toLowerCase().includes(query) ||
        String(item.serialNumber || '').toLowerCase().includes(query)
      );
    });
  }, [
    equipmentList,
    eqSearch,
    eqCategoryFilter,
    eqLabFilter,
    eqStatusFilter,
    eqConditionFilter,
    eqAllocationFilter,
  ]);

  const detailEquipment = useMemo(
    () => equipmentList.find((item) => item._id === detailEquipmentId) || null,
    [equipmentList, detailEquipmentId]
  );

  const hasEquipmentFilters =
    eqSearch.trim() !== '' ||
    eqCategoryFilter !== 'all' ||
    eqLabFilter !== 'all' ||
    eqStatusFilter !== 'all' ||
    eqConditionFilter !== 'all' ||
    eqAllocationFilter !== 'all';

  const clearEquipmentFilters = () => {
    setEqSearch('');
    setEqCategoryFilter('all');
    setEqLabFilter('all');
    setEqStatusFilter('all');
    setEqConditionFilter('all');
    setEqAllocationFilter('all');
  };

  const openCreateEquipmentModal = () => {
    setEditingEquipment(null);
    setEqForm(INITIAL_EQUIPMENT_FORM);
    setEqSpecRows([]);
    setEqFormErrors({});
    setEqFormSubmitError('');
    setEqFormModalOpen(true);
    if (!hasFetchedLabs && !isLoadingLabs) {
      fetchLaboratories();
    }
  };

  const openEditEquipmentModal = (item) => {
    setEditingEquipment(item);
    setEqForm({
      name: item.name || '',
      assetCode: item.assetCode || '',
      category: item.category || 'computer',
      laboratoryId: getEquipmentLabInfo(item).id || '',
      manufacturer: item.manufacturer || '',
      modelNumber: item.modelNumber || '',
      serialNumber: item.serialNumber || '',
      purchaseDate: toDateInputValue(item.purchaseDate),
      warrantyExpiryDate: toDateInputValue(item.warrantyExpiryDate),
      purchaseCost:
        item.purchaseCost !== null && item.purchaseCost !== undefined
          ? String(item.purchaseCost)
          : '',
      condition: item.condition || 'good',
      description: item.description || '',
    });
    setEqSpecRows(extractSpecificationsEntries(item.specifications));
    setEqFormErrors({});
    setEqFormSubmitError('');
    setEqFormModalOpen(true);
  };

  const closeEquipmentFormModal = () => {
    if (isSavingEquipment) return;
    setEqFormModalOpen(false);
    setEditingEquipment(null);
    setEqFormErrors({});
    setEqFormSubmitError('');
  };

  const handleEqFormChange = (field, value) => {
    const nextValue = field === 'assetCode' ? value.toUpperCase() : value;
    setEqForm((prev) => ({ ...prev, [field]: nextValue }));
    if (eqFormErrors[field]) {
      setEqFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (field === 'purchaseDate' && eqFormErrors.warrantyExpiryDate) {
      setEqFormErrors((prev) => {
        const next = { ...prev };
        delete next.warrantyExpiryDate;
        return next;
      });
    }
    if (eqFormSubmitError) setEqFormSubmitError('');
  };

  const handleAddSpecRow = (prefillKey = '') => {
    if (eqSpecRows.length >= MAX_SPECIFICATIONS) return;
    const newId = `spec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setEqSpecRows((prev) => [...prev, { id: newId, key: prefillKey, value: '' }]);
    if (eqFormErrors.specifications) {
      setEqFormErrors((prev) => {
        const next = { ...prev };
        delete next.specifications;
        return next;
      });
    }
  };

  const handleRemoveSpecRow = (rowId) => {
    setEqSpecRows((prev) => prev.filter((row) => row.id !== rowId));
    setEqFormErrors((prev) => {
      const next = { ...prev };
      if (next.specRows) {
        const updatedRowErrors = { ...next.specRows };
        delete updatedRowErrors[rowId];
        if (Object.keys(updatedRowErrors).length === 0) {
          delete next.specRows;
          delete next.specifications;
        } else {
          next.specRows = updatedRowErrors;
        }
      }
      return next;
    });
  };

  const handleSpecRowChange = (rowId, field, value) => {
    setEqSpecRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row))
    );
    setEqFormErrors((prev) => {
      if (!prev.specRows?.[rowId] && !prev.specifications) return prev;
      const next = { ...prev };
      if (next.specRows) {
        const updatedRowErrors = { ...next.specRows };
        delete updatedRowErrors[rowId];
        if (Object.keys(updatedRowErrors).length === 0) {
          delete next.specRows;
          delete next.specifications;
        } else {
          next.specRows = updatedRowErrors;
        }
      }
      return next;
    });
    if (eqFormSubmitError) setEqFormSubmitError('');
  };

  const handleSaveEquipment = async (e) => {
    e.preventDefault();
    if (isSavingEquipment) return;

    const validationErrors = validateEquipmentForm(eqForm, eqSpecRows);
    if (Object.keys(validationErrors).length > 0) {
      setEqFormErrors(validationErrors);
      return;
    }

    const specifications = {};
    for (const row of eqSpecRows) {
      const key = row.key.trim();
      const val = row.value.trim();
      if (key && !FORBIDDEN_SPEC_KEYS.has(key) && !FORBIDDEN_SPEC_KEYS.has(key.toLowerCase())) {
        specifications[key] = val;
      }
    }

    const costStr = String(eqForm.purchaseCost ?? '').trim();
    const basePayload = {
      name: eqForm.name.trim(),
      assetCode: eqForm.assetCode.trim().toUpperCase(),
      category: eqForm.category,
      manufacturer: eqForm.manufacturer.trim(),
      modelNumber: eqForm.modelNumber.trim(),
      serialNumber: eqForm.serialNumber.trim(),
      specifications,
      purchaseDate: eqForm.purchaseDate.trim() || null,
      warrantyExpiryDate: eqForm.warrantyExpiryDate.trim() || null,
      purchaseCost: costStr === '' ? null : Number(costStr),
      condition: eqForm.condition,
      description: eqForm.description.trim(),
    };

    const isEditing = Boolean(editingEquipment);
    const payload = isEditing
      ? basePayload
      : {
          ...basePayload,
          laboratoryId: eqForm.laboratoryId ? eqForm.laboratoryId : null,
        };

    setIsSavingEquipment(true);
    setEqFormSubmitError('');

    try {
      const responseBody = isEditing
        ? await updateEquipment(editingEquipment._id, payload)
        : await createEquipment(payload);

      const successMsg =
        responseBody?.message ||
        (isEditing
          ? `${payload.name} updated successfully.`
          : `${payload.name} registered successfully.`);

      setEqFormModalOpen(false);
      setEditingEquipment(null);

      const refreshResult = await fetchEquipment({ isRefresh: true });
      if (refreshResult.ok) {
        addToast(
          'success',
          isEditing ? 'Equipment Updated' : 'Equipment Registered',
          successMsg
        );
      } else {
        addToast(
          'warning',
          'Saved — Refresh Failed',
          `${successMsg} Refreshing the equipment list failed, so displayed records may be stale.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          (isEditing ? 'Unable to update equipment.' : 'Unable to register equipment.');

      setEqFormSubmitError(errorMsg);
      if (status === 409) {
        await fetchEquipment({ isRefresh: true });
      }
    } finally {
      setIsSavingEquipment(false);
    }
  };

  const openAllocateModal = (item) => {
    const currentLabId = getEquipmentLabInfo(item).id;
    const candidate = activeLaboratoriesList.find((lab) => lab._id !== currentLabId);
    setAllocateModalEquipment(item);
    setAllocateTargetLabId(candidate?._id || '');
    setAllocateError('');
    if (!hasFetchedLabs && !isLoadingLabs) {
      fetchLaboratories();
    }
  };

  const handleConfirmAllocate = async (e) => {
    e.preventDefault();
    if (!allocateModalEquipment || isAllocatingEquipment) return;

    if (!allocateTargetLabId) {
      setAllocateError('Please select an active destination laboratory.');
      return;
    }

    setIsAllocatingEquipment(true);
    setAllocateError('');
    const currentLabId = getEquipmentLabInfo(allocateModalEquipment).id;
    const isTransfer = Boolean(currentLabId);

    try {
      const responseBody = await allocateEquipment(
        allocateModalEquipment._id,
        allocateTargetLabId
      );
      const successMsg =
        responseBody?.message ||
        (isTransfer
          ? `${allocateModalEquipment.name} transferred successfully.`
          : `${allocateModalEquipment.name} allocated successfully.`);

      setAllocateModalEquipment(null);
      const refreshResult = await fetchEquipment({ isRefresh: true });
      if (hasFetchedMaintenance) {
        await fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
          isRefresh: true,
          alsoRefreshUnfiltered: true,
        });
      }
      if (refreshResult.ok) {
        addToast(
          'success',
          isTransfer ? 'Equipment Transferred' : 'Equipment Allocated',
          successMsg
        );
      } else {
        addToast(
          'warning',
          'Allocation Saved — Refresh Failed',
          `${successMsg} Refreshing the equipment list failed, so displayed records may be outdated.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to allocate equipment.';
      setAllocateError(errorMsg);
      if (status === 409) {
        await fetchEquipment({ isRefresh: true });
      }
    } finally {
      setIsAllocatingEquipment(false);
    }
  };

  const openStatusModal = (item) => {
    const allowed = EQUIPMENT_STATUS_TRANSITIONS[item.status] || [];
    setStatusModalEquipment(item);
    setTargetEquipmentStatus(allowed[0] || '');
    setConfirmStatusStep(false);
    setStatusModalError('');
  };

  const handleConfirmStatusUpdate = async () => {
    if (!statusModalEquipment || !targetEquipmentStatus || isUpdatingStatus) return;

    setIsUpdatingStatus(true);
    setStatusModalError('');

    try {
      const responseBody = await updateEquipmentStatus(
        statusModalEquipment._id,
        targetEquipmentStatus
      );
      const successMsg =
        responseBody?.message ||
        `Status updated to ${formatEquipmentStatusLabel(targetEquipmentStatus)}.`;

      setStatusModalEquipment(null);
      setConfirmStatusStep(false);
      const refreshResult = await fetchEquipment({ isRefresh: true });
      if (hasFetchedMaintenance) {
        await fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
          isRefresh: true,
          alsoRefreshUnfiltered: true,
        });
      }
      if (refreshResult.ok) {
        addToast('success', 'Status Updated', successMsg);
      } else {
        addToast(
          'warning',
          'Status Updated — Refresh Failed',
          `${successMsg} Refreshing the equipment list failed, so displayed records may be outdated.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to update equipment status.';
      setStatusModalError(errorMsg);
      setConfirmStatusStep(false);
      if (status === 409) {
        await fetchEquipment({ isRefresh: true });
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const openRetireModal = (item) => {
    setRetireModalEquipment(item);
    setRetirementReason('');
    setRetireError('');
  };

  const handleConfirmRetire = async (e) => {
    e.preventDefault();
    if (!retireModalEquipment || isRetiringEquipment) return;

    const trimmedReason = retirementReason.trim();
    if (!trimmedReason) {
      setRetireError('Retirement reason is required.');
      return;
    }
    if (trimmedReason.length < 5 || trimmedReason.length > 500) {
      setRetireError('Retirement reason must be between 5 and 500 characters.');
      return;
    }

    setIsRetiringEquipment(true);
    setRetireError('');

    try {
      const responseBody = await retireEquipment(retireModalEquipment._id, trimmedReason);
      const successMsg =
        responseBody?.message || `${retireModalEquipment.name} has been permanently retired.`;

      setRetireModalEquipment(null);
      const refreshResult = await fetchEquipment({ isRefresh: true });
      if (hasFetchedMaintenance) {
        await fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
          isRefresh: true,
          alsoRefreshUnfiltered: true,
        });
      }
      if (refreshResult.ok) {
        addToast('success', 'Equipment Retired', successMsg);
      } else {
        addToast(
          'warning',
          'Equipment Retired — Refresh Failed',
          `${successMsg} Refreshing the equipment list failed, so displayed records may be outdated.`
        );
      }
    } catch (err) {
      const status = err?.response?.status;
      const errorMsg = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to retire equipment.';
      setRetireError(errorMsg);
      if (status === 409) {
        await fetchEquipment({ isRefresh: true });
      }
    } finally {
      setIsRetiringEquipment(false);
    }
  };

  const openQrModal = async (item) => {
    setQrModalEquipment(item);
    setQrModalData(null);
    setQrModalError('');
    setCopiedQrUrl(false);
    setIsLoadingQR(true);

    try {
      const responseBody = await generateEquipmentQR(item._id);
      setQrModalData(responseBody?.data || null);
    } catch (err) {
      const errorMsg = !err?.response
        ? 'Unable to connect to the server. Please check your network and try again.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to generate QR code for this equipment.';
      setQrModalError(errorMsg);
    } finally {
      setIsLoadingQR(false);
    }
  };

  const handleCopyQrUrl = async () => {
    const scanUrl = qrModalData?.scanUrl;
    if (!scanUrl) return;
    try {
      await navigator.clipboard.writeText(scanUrl);
      setCopiedQrUrl(true);
      addToast('success', 'Copied Scan URL', 'Equipment QR scan link copied to clipboard.');
      setTimeout(() => setCopiedQrUrl(false), 2500);
    } catch {
      addToast('error', 'Copy Failed', 'Unable to access clipboard. Copy the link manually.');
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrModalData?.qrCodeDataUrl) return;
    const rawCode = qrModalData.assetCode || qrModalEquipment?.assetCode || 'equipment';
    const safeCode = String(rawCode).replace(/[^A-Za-z0-9-_]/g, '_');
    const link = document.createElement('a');
    link.href = qrModalData.qrCodeDataUrl;
    link.download = `labops-qr-${safeCode}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintQrLabel = () => {
    window.print();
  };

  /* ------------------------------------------------------------------------ */
  /* Maintenance Management Derived Data & Handlers                           */
  /* ------------------------------------------------------------------------ */

  const maintenanceSummaryCounts = useMemo(() => {
    if (unfilteredMaintCounts) return unfilteredMaintCounts;
    return computeMaintenanceCounts(maintenanceTasks);
  }, [computeMaintenanceCounts, maintenanceTasks, unfilteredMaintCounts]);

  const filteredMaintenanceTasks = useMemo(() => {
    const query = maintSearch.trim().toLowerCase();
    if (!query) return maintenanceTasks;
    return maintenanceTasks.filter((task) => {
      const eq = getMaintEquipmentInfo(task);
      return (
        String(task.title || '').toLowerCase().includes(query) ||
        String(eq.name || '').toLowerCase().includes(query) ||
        String(eq.assetCode || '').toLowerCase().includes(query)
      );
    });
  }, [maintSearch, maintenanceTasks]);

  const hasMaintFilters =
    maintSearch.trim() !== '' ||
    maintStatusFilter !== 'all' ||
    maintPriorityFilter !== 'all' ||
    maintTypeFilter !== 'all' ||
    maintLabFilter !== 'all' ||
    maintEquipmentFilter !== 'all' ||
    maintTechFilter !== 'all';

  const clearMaintFilters = () => {
    setMaintSearch('');
    setMaintStatusFilter('all');
    setMaintPriorityFilter('all');
    setMaintTypeFilter('all');
    setMaintLabFilter('all');
    setMaintEquipmentFilter('all');
    setMaintTechFilter('all');
  };

  const eligibleEquipmentForMaintenance = useMemo(() => {
    return equipmentList.filter((item) => {
      const labInfo = getEquipmentLabInfo(item);
      if (item.status === 'retired' || item.status === 'under_maintenance') return false;
      if (!labInfo.isAllocated || labInfo.isActive === false) return false;
      return true;
    });
  }, [equipmentList]);

  const selectedCreateMaintEquipment = useMemo(
    () => equipmentList.find((item) => item._id === maintForm.equipmentId) || null,
    [equipmentList, maintForm.equipmentId]
  );

  const loadEligibleFaultsForEquipment = useCallback(async (equipmentId) => {
    const reqVersion = ++eligibleFaultsReqRef.current;
    if (!equipmentId) {
      setEligibleFaults([]);
      setEligibleFaultsError('');
      setIsLoadingEligibleFaults(false);
      return;
    }

    setIsLoadingEligibleFaults(true);
    setEligibleFaultsError('');
    setEligibleFaults([]);

    try {
      const responseBody = await getEligibleFaultReports(equipmentId);
      if (reqVersion !== eligibleFaultsReqRef.current) return;
      const list = Array.isArray(responseBody?.data) ? responseBody.data : [];
      setEligibleFaults(list);
    } catch (err) {
      if (reqVersion !== eligibleFaultsReqRef.current) return;
      const msg = !err?.response
        ? 'Unable to connect to the server while checking verified faults.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to fetch eligible fault reports.';
      setEligibleFaultsError(msg);
    } finally {
      if (reqVersion === eligibleFaultsReqRef.current) {
        setIsLoadingEligibleFaults(false);
      }
    }
  }, []);

  const refreshMaintenanceAndLinked = useCallback(
    async (taskId = null) => {
      const jobs = [
        fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
          isRefresh: true,
          alsoRefreshUnfiltered: true,
        }),
        fetchEligibleTechniciansList(),
      ];
      if (hasFetchedEquipment) {
        jobs.push(fetchEquipment({ isRefresh: true }));
      }
      if (hasFetchedStaff) {
        jobs.push(fetchStaff({ isRefresh: true }));
      }
      if (hasFetchedDashboard) {
        jobs.push(fetchAdminDashboard({ isRefresh: true }));
      }
      await Promise.all(jobs);
      if (taskId && detailMaintTaskId === taskId) {
        try {
          const resp = await getMaintenanceTaskDetails(taskId);
          setDetailMaintTaskData(resp?.data || null);
        } catch {
          // Ignore detail refresh failure if task closed
        }
      }
    },
    [
      buildCurrentMaintBackendFilters,
      detailMaintTaskId,
      fetchAdminDashboard,
      fetchEligibleTechniciansList,
      fetchEquipment,
      fetchMaintenanceTasksList,
      fetchStaff,
      hasFetchedDashboard,
      hasFetchedEquipment,
      hasFetchedStaff,
    ]
  );

  const openCreateMaintModal = () => {
    setMaintForm(INITIAL_MAINTENANCE_FORM);
    setMaintFormErrors({});
    setMaintFormSubmitError('');
    setEligibleFaults([]);
    setEligibleFaultsError('');
    setSelectedFaultIds([]);
    eligibleFaultsReqRef.current += 1;
    setCreateMaintModalOpen(true);
    if (!hasFetchedEquipment && !isLoadingEquipment) fetchEquipment();
    if (!hasFetchedLabs && !isLoadingLabs) fetchLaboratories();
    if (!hasFetchedCollegeProfile && !isLoadingCollegeProfile) fetchCollegeProfile();
  };

  const handleMaintFormChange = (field, value) => {
    setMaintForm((prev) => ({ ...prev, [field]: value }));

    if (field === 'equipmentId') {
      setSelectedFaultIds([]);
      setEligibleFaults([]);
      setEligibleFaultsError('');
      if (maintForm.maintenanceType === 'corrective' && value) {
        loadEligibleFaultsForEquipment(value);
      } else {
        eligibleFaultsReqRef.current += 1;
      }
    } else if (field === 'maintenanceType') {
      setSelectedFaultIds([]);
      setEligibleFaults([]);
      setEligibleFaultsError('');
      if (value === 'corrective' && maintForm.equipmentId) {
        loadEligibleFaultsForEquipment(maintForm.equipmentId);
      } else {
        eligibleFaultsReqRef.current += 1;
      }
    }

    if (maintFormErrors[field] || field === 'maintenanceType' || field === 'equipmentId') {
      setMaintFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        if (field === 'maintenanceType' || field === 'equipmentId') {
          delete next.faultReportIds;
        }
        if (field === 'dueDateYmd' || field === 'dueTimeHm') {
          delete next.dueDate;
        }
        return next;
      });
    }
    if (maintFormSubmitError) setMaintFormSubmitError('');
  };

  const toggleFaultSelection = (faultId) => {
    setSelectedFaultIds((prev) => {
      if (prev.includes(faultId)) {
        return prev.filter((id) => id !== faultId);
      }
      if (prev.length >= 50) return prev;
      return [...prev, faultId];
    });
    if (maintFormErrors.faultReportIds) {
      setMaintFormErrors((prev) => {
        const next = { ...prev };
        delete next.faultReportIds;
        return next;
      });
    }
  };

  const handleCreateMaintenanceSubmit = async (e) => {
    e.preventDefault();
    if (isCreatingMaint) return;

    const errors = {};
    const title = maintForm.title.trim();
    const description = maintForm.description.trim();
    const uniqueFaultIds = Array.from(new Set(selectedFaultIds));

    if (!maintForm.equipmentId) {
      errors.equipmentId = 'Please select an eligible equipment item.';
    }
    if (!title || title.length < 5 || title.length > 150) {
      errors.title = 'Task title must be between 5 and 150 characters.';
    }
    if (!description || description.length < 10 || description.length > 2000) {
      errors.description = 'Description must be between 10 and 2000 characters.';
    }

    if (maintForm.maintenanceType === 'corrective') {
      if (uniqueFaultIds.length === 0) {
        errors.faultReportIds = 'Select at least one verified fault report for corrective maintenance.';
      } else if (uniqueFaultIds.length > 50) {
        errors.faultReportIds = 'You may link at most 50 unique fault reports.';
      }
    } else if (
      selectedCreateMaintEquipment &&
      selectedCreateMaintEquipment.status !== 'operational'
    ) {
      errors.equipmentId = 'Preventive maintenance requires operational equipment.';
    }

    let dueDateIso = null;
    if (maintForm.dueDateYmd) {
      const conv = zonedDateTimeToUtcIso(
        maintForm.dueDateYmd,
        maintForm.dueTimeHm || '17:00',
        adminCollegeTimezone
      );
      if (!conv.ok) {
        errors.dueDate = conv.error;
      } else if (conv.ms <= Date.now()) {
        errors.dueDate = 'Due date must be in the future (in the college timezone).';
      } else {
        dueDateIso = conv.iso;
      }
    }

    if (Object.keys(errors).length > 0) {
      setMaintFormErrors(errors);
      return;
    }

    setIsCreatingMaint(true);
    setMaintFormSubmitError('');

    try {
      const payload = {
        equipmentId: maintForm.equipmentId,
        title,
        description,
        maintenanceType: maintForm.maintenanceType,
        priority: maintForm.priority,
        faultReportIds: maintForm.maintenanceType === 'corrective' ? uniqueFaultIds : [],
        dueDate: dueDateIso,
      };
      const responseBody = await createMaintenanceTask(payload);
      setCreateMaintModalOpen(false);
      addToast(
        'success',
        'Maintenance Task Created',
        responseBody?.message || 'Maintenance task created successfully.'
      );
      await refreshMaintenanceAndLinked();
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to create maintenance task.';
      setMaintFormSubmitError(msg);
      if (err?.response?.status === 409 && maintForm.maintenanceType === 'corrective' && maintForm.equipmentId) {
        loadEligibleFaultsForEquipment(maintForm.equipmentId);
      }
    } finally {
      setIsCreatingMaint(false);
    }
  };

  const openAssignTechnicianModal = (task, mode) => {
    setAssignModalState({ task, mode });
    setSelectedTechnicianId('');
    setAssignError('');
    fetchEligibleTechniciansList();
  };

  const handleConfirmAssignTechnician = async (e) => {
    e.preventDefault();
    if (!assignModalState?.task?._id || isAssigningTech) return;

    if (!selectedTechnicianId) {
      setAssignError('Please select a technician.');
      return;
    }

    setIsAssigningTech(true);
    setAssignError('');

    try {
      const { task, mode } = assignModalState;
      const responseBody =
        mode === 'reassign'
          ? await reassignTechnician(task._id, selectedTechnicianId)
          : await assignTechnician(task._id, selectedTechnicianId);

      setAssignModalState(null);
      addToast(
        'success',
        mode === 'reassign' ? 'Technician Reassigned' : 'Technician Assigned',
        responseBody?.message || 'Technician assignment updated successfully.'
      );
      await refreshMaintenanceAndLinked(task._id);
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to update technician assignment.';
      setAssignError(msg);
      if (err?.response?.status === 409) {
        fetchEligibleTechniciansList();
        refreshMaintenanceAndLinked(assignModalState.task._id);
      }
    } finally {
      setIsAssigningTech(false);
    }
  };

  const openMaintTaskDetails = useCallback(async (taskId) => {
    if (!taskId) return;
    const reqVersion = ++maintDetailReqRef.current;
    setDetailMaintTaskId(taskId);
    setDetailMaintTaskData(null);
    setMaintDetailError('');
    setIsLoadingMaintDetail(true);

    try {
      const responseBody = await getMaintenanceTaskDetails(taskId);
      if (reqVersion !== maintDetailReqRef.current) return;
      setDetailMaintTaskData(responseBody?.data || null);
    } catch (err) {
      if (reqVersion !== maintDetailReqRef.current) return;
      setMaintDetailError(
        !err?.response
          ? 'Unable to connect to the server.'
          : err?.response?.data?.message ||
              err?.message ||
              'Unable to load maintenance task details.'
      );
    } finally {
      if (reqVersion === maintDetailReqRef.current) {
        setIsLoadingMaintDetail(false);
      }
    }
  }, []);

  const openReviewMaintModal = async (task, initialMode = 'approve') => {
    setReviewModalTask(task);
    setReviewDecisionMode(initialMode);
    setReviewNotesInput('');
    setRestoreEquipmentChecked(false);
    setReviewModalError('');
    // Fetch full details so diagnosis/workPerformed/resolutionNotes are always available in review modal
    try {
      const resp = await getMaintenanceTaskDetails(task._id);
      if (resp?.data) {
        setReviewModalTask(resp.data);
      }
    } catch {
      // Fall back to existing task object
    }
  };

  const handleConfirmReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModalTask?._id || isSubmittingReview) return;

    const trimmedNotes = reviewNotesInput.trim();
    if (!trimmedNotes || trimmedNotes.length < 10 || trimmedNotes.length > 2000) {
      setReviewModalError('Review notes must be between 10 and 2000 characters.');
      return;
    }

    setIsSubmittingReview(true);
    setReviewModalError('');

    try {
      const taskId = reviewModalTask._id;
      let responseBody;
      if (reviewDecisionMode === 'approve') {
        const allowRestore =
          reviewModalTask.outcome === 'repaired' && Boolean(restoreEquipmentChecked);
        responseBody = await approveMaintenanceTask(taskId, {
          reviewNotes: trimmedNotes,
          restoreEquipment: allowRestore,
        });
      } else {
        responseBody = await returnMaintenanceTask(taskId, {
          reviewNotes: trimmedNotes,
        });
      }

      setReviewModalTask(null);
      addToast(
        'success',
        reviewDecisionMode === 'approve' ? 'Maintenance Approved' : 'Task Returned for Further Work',
        responseBody?.message || 'Maintenance review submitted successfully.'
      );
      await refreshMaintenanceAndLinked(taskId);
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to complete maintenance review.';
      // Never silently retry with restoreEquipment: false on 409 conflict
      setReviewModalError(msg);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const openCancelMaintModal = (task) => {
    setCancelMaintModalTask(task);
    setCancelMaintReason('');
    setCancelMaintError('');
  };

  const handleConfirmCancelMaint = async (e) => {
    e.preventDefault();
    if (!cancelMaintModalTask?._id || isCancellingMaint) return;

    const trimmedReason = cancelMaintReason.trim();
    if (!trimmedReason || trimmedReason.length < 5 || trimmedReason.length > 1000) {
      setCancelMaintError('Cancellation reason must be between 5 and 1000 characters.');
      return;
    }

    setIsCancellingMaint(true);
    setCancelMaintError('');

    try {
      const taskId = cancelMaintModalTask._id;
      const responseBody = await cancelMaintenanceTask(taskId, {
        cancellationReason: trimmedReason,
      });
      setCancelMaintModalTask(null);
      addToast(
        'success',
        'Maintenance Task Cancelled',
        responseBody?.message || 'Maintenance task cancelled.'
      );
      await refreshMaintenanceAndLinked(taskId);
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to cancel maintenance task.';
      setCancelMaintError(msg);
      if (err?.response?.status === 409) {
        refreshMaintenanceAndLinked(cancelMaintModalTask._id);
      }
    } finally {
      setIsCancellingMaint(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Spare-Part Request Review, Issuance & Inventory Derived Helpers          */
  /* ------------------------------------------------------------------------ */

  const adminSparePartSummaryCounts = useMemo(() => {
    if (unfilteredAdminSpareCounts) return unfilteredAdminSpareCounts;
    return computeAdminSpareCounts(adminSparePartRequests);
  }, [adminSparePartRequests, computeAdminSpareCounts, unfilteredAdminSpareCounts]);

  const inventoryByIdMap = useMemo(() => {
    const map = new Map();
    inventoryItems.forEach((item) => {
      if (item?._id) map.set(item._id, item);
    });
    return map;
  }, [inventoryItems]);

  const filteredAdminSpareParts = useMemo(() => {
    const query = sparePartSearch.trim().toLowerCase();
    if (!query) return adminSparePartRequests;
    return adminSparePartRequests.filter((req) => {
      const item =
        req.inventoryItemId && typeof req.inventoryItemId === 'object'
          ? req.inventoryItemId
          : null;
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
  }, [adminSparePartRequests, sparePartSearch]);

  const hasAdminSparePartFilters =
    sparePartStatusFilter !== 'all' ||
    sparePartTaskFilter !== 'all' ||
    sparePartSearch.trim() !== '';

  const clearAdminSparePartFilters = () => {
    setSparePartStatusFilter('all');
    setSparePartTaskFilter('all');
    setSparePartSearch('');
  };

  const inventorySummaryCounts = useMemo(() => {
    const counts = { total: inventoryItems.length, active: 0, lowStock: 0, inactive: 0 };
    inventoryItems.forEach((item) => {
      if (item.isActive) {
        counts.active += 1;
        if ((item.quantity ?? 0) <= (item.minimumStockLevel ?? 0)) {
          counts.lowStock += 1;
        }
      } else {
        counts.inactive += 1;
      }
    });
    return counts;
  }, [inventoryItems]);

  const filteredInventoryItems = useMemo(() => {
    const query = invSearch.trim().toLowerCase();
    return inventoryItems.filter((item) => {
      if (invCategoryFilter !== 'all' && item.category !== invCategoryFilter) return false;
      if (invStatusFilter === 'active' && !item.isActive) return false;
      if (invStatusFilter === 'inactive' && item.isActive) return false;
      if (invLowStockOnly && (item.quantity ?? 0) > (item.minimumStockLevel ?? 0)) return false;
      if (!query) return true;
      return (
        String(item.name || '').toLowerCase().includes(query) ||
        String(item.sku || '').toLowerCase().includes(query) ||
        String(item.manufacturer || '').toLowerCase().includes(query) ||
        String(item.storageLocation || '').toLowerCase().includes(query)
      );
    });
  }, [invCategoryFilter, invLowStockOnly, invSearch, invStatusFilter, inventoryItems]);

  const hasInventoryFilters =
    invSearch.trim() !== '' ||
    invCategoryFilter !== 'all' ||
    invStatusFilter !== 'all' ||
    invLowStockOnly;

  const clearInventoryFilters = () => {
    setInvSearch('');
    setInvCategoryFilter('all');
    setInvStatusFilter('all');
    setInvLowStockOnly(false);
  };

  const openReviewSparePartModal = (request, decision) => {
    setReviewSparePartModalState({ request, decision });
    setSpareApprovedQtyInput(String(request?.quantityRequested ?? 1));
    setSpareReviewNotesInput('');
    setSpareReviewError('');
  };

  const handleSubmitSparePartReview = async (e) => {
    e.preventDefault();
    if (!reviewSparePartModalState?.request?._id || isSubmittingSpareReview) return;

    const { request, decision } = reviewSparePartModalState;
    const trimmedNotes = spareReviewNotesInput.trim();
    if (trimmedNotes.length > 500) {
      setSpareReviewError('Review notes cannot exceed 500 characters.');
      return;
    }

    const payload = { decision };
    if (trimmedNotes) {
      payload.reviewNotes = trimmedNotes;
    }

    if (decision === 'approved') {
      const qtyApproved = Number(spareApprovedQtyInput);
      if (!Number.isInteger(qtyApproved) || qtyApproved < 1) {
        setSpareReviewError('Approved quantity must be a positive whole number.');
        return;
      }
      if (qtyApproved > request.quantityRequested) {
        setSpareReviewError(
          `Approved quantity cannot exceed requested quantity (${request.quantityRequested}).`
        );
        return;
      }
      payload.quantityApproved = qtyApproved;
    }

    setIsSubmittingSpareReview(true);
    setSpareReviewError('');

    try {
      const responseBody = await reviewSparePartRequest(request._id, payload);
      setReviewSparePartModalState(null);
      addToast(
        'success',
        decision === 'approved' ? 'Spare-Part Request Approved' : 'Spare-Part Request Rejected',
        responseBody?.message || `Spare-part request ${decision} successfully.`
      );
      await fetchAdminSparePartRequests(
        {
          status: sparePartStatusFilter,
          maintenanceTaskId: sparePartTaskFilter,
        },
        { isRefresh: true, alsoRefreshUnfiltered: true }
      );
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message || err?.message || 'Unable to review spare-part request.';
      setSpareReviewError(msg);
      if (err?.response?.status === 409) {
        fetchAdminSparePartRequests(
          {
            status: sparePartStatusFilter,
            maintenanceTaskId: sparePartTaskFilter,
          },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        );
      }
    } finally {
      setIsSubmittingSpareReview(false);
    }
  };

  const openIssueSparePartModal = (request) => {
    const remaining = Math.max(
      (request?.quantityApproved ?? 0) - (request?.quantityIssued ?? 0),
      0
    );
    setIssueSparePartModalRequest(request);
    setIssueQtyInput(String(remaining > 0 ? remaining : 1));
    setIssueSpareError('');
    if (!hasFetchedInventory && !isLoadingInventory) {
      fetchAdminInventoryItems();
    }
  };

  const handleSubmitIssueSpareParts = async (e) => {
    e.preventDefault();
    if (!issueSparePartModalRequest?._id || isIssuingSpareParts) return;

    const req = issueSparePartModalRequest;
    const remainingApproved = Math.max(
      (req.quantityApproved ?? 0) - (req.quantityIssued ?? 0),
      0
    );
    const qtyToIssue = Number(issueQtyInput);

    if (!Number.isInteger(qtyToIssue) || qtyToIssue < 1) {
      setIssueSpareError('Quantity to issue must be a positive whole number.');
      return;
    }
    if (qtyToIssue > remainingApproved) {
      setIssueSpareError(
        `Issue quantity cannot exceed the remaining approved quantity (${remainingApproved}).`
      );
      return;
    }

    setIsIssuingSpareParts(true);
    setIssueSpareError('');

    try {
      const responseBody = await issueSpareParts(req._id, {
        quantityToIssue: qtyToIssue,
      });
      const stockInfo = responseBody?.data?.stock;
      const updatedReq = responseBody?.data?.request;
      setIssueSparePartModalRequest(null);

      const stockNote =
        stockInfo && typeof stockInfo.newQuantity === 'number'
          ? ` Remaining stock: ${stockInfo.newQuantity}.`
          : '';
      const statusNote = updatedReq?.status
        ? ` Request status: ${
            SPARE_PART_STATUS_BADGE_MAP[updatedReq.status]?.label || updatedReq.status
          }.`
        : '';

      addToast(
        'success',
        'Spare Parts Issued',
        `${responseBody?.message || 'Spare parts issued successfully.'}${statusNote}${stockNote}`
      );

      // Refresh both spare-part requests and inventory stock quantities after issuance
      await Promise.all([
        fetchAdminSparePartRequests(
          {
            status: sparePartStatusFilter,
            maintenanceTaskId: sparePartTaskFilter,
          },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        ),
        fetchAdminInventoryItems({ isRefresh: true }),
      ]);
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message || err?.message || 'Unable to issue spare parts.';
      setIssueSpareError(msg);
      if (err?.response?.status === 409) {
        fetchAdminSparePartRequests(
          {
            status: sparePartStatusFilter,
            maintenanceTaskId: sparePartTaskFilter,
          },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        );
        fetchAdminInventoryItems({ isRefresh: true });
      }
    } finally {
      setIsIssuingSpareParts(false);
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Procurement Request Management Derived Data & Handlers                   */
  /* ------------------------------------------------------------------------ */

  const adminProcurementSummaryCounts = useMemo(() => {
    if (unfilteredAdminProcCounts) return unfilteredAdminProcCounts;
    return computeAdminProcurementCounts(adminProcurementRequests);
  }, [adminProcurementRequests, computeAdminProcurementCounts, unfilteredAdminProcCounts]);

  const filteredAdminProcurements = useMemo(() => {
    const query = procurementSearch.trim().toLowerCase();
    if (!query) return adminProcurementRequests;
    return adminProcurementRequests.filter((req) => {
      const item =
        req.inventoryItemId && typeof req.inventoryItemId === 'object'
          ? req.inventoryItemId
          : null;
      const requesterName = getMaintActorDisplayName(req.requestedBy) || '';
      const requesterRole =
        req.requestedBy && typeof req.requestedBy === 'object'
          ? formatRoleLabel(req.requestedBy.role || '')
          : '';
      return (
        String(item?.name || '').toLowerCase().includes(query) ||
        String(item?.sku || '').toLowerCase().includes(query) ||
        requesterName.toLowerCase().includes(query) ||
        requesterRole.toLowerCase().includes(query) ||
        String(req.reason || '').toLowerCase().includes(query) ||
        String(req.reviewNotes || '').toLowerCase().includes(query)
      );
    });
  }, [adminProcurementRequests, procurementSearch]);

  const hasAdminProcurementFilters =
    procurementStatusFilter !== 'all' || procurementSearch.trim() !== '';

  const clearAdminProcurementFilters = () => {
    setProcurementStatusFilter('all');
    setProcurementSearch('');
  };

  const openReviewProcurementModal = (request, decision) => {
    setReviewProcurementModalState({ request, decision });
    setProcApprovedQtyInput(String(request?.quantityRequested ?? 1));
    setProcReviewNotesInput('');
    setProcReviewError('');
  };

  const handleSubmitProcurementReview = async (e) => {
    e.preventDefault();
    if (!reviewProcurementModalState?.request?._id || isSubmittingProcReview) return;

    const { request, decision } = reviewProcurementModalState;
    const trimmedNotes = procReviewNotesInput.trim();
    if (trimmedNotes.length > 1000) {
      setProcReviewError('Review notes cannot exceed 1000 characters.');
      return;
    }

    const payload = {
      decision,
      reviewNotes: trimmedNotes,
    };

    if (decision === 'approved') {
      const qtyApproved = Number(procApprovedQtyInput);
      if (!Number.isInteger(qtyApproved) || qtyApproved < 1) {
        setProcReviewError('Approved quantity must be a positive whole number.');
        return;
      }
      if (qtyApproved > request.quantityRequested) {
        setProcReviewError(
          `Approved quantity cannot exceed requested quantity (${request.quantityRequested}).`
        );
        return;
      }
      payload.quantityApproved = qtyApproved;
    }

    setIsSubmittingProcReview(true);
    setProcReviewError('');

    try {
      const responseBody = await reviewProcurementRequest(request._id, payload);
      const updated = responseBody?.data;

      setReviewProcurementModalState(null);

      // Update visible request immediately while keeping populated fields intact
      if (updated) {
        setAdminProcurementRequests((prev) =>
          prev.map((item) =>
            item._id === request._id
              ? {
                  ...item,
                  status: updated.status ?? decision,
                  quantityApproved:
                    updated.quantityApproved ??
                    (decision === 'approved' ? payload.quantityApproved : 0),
                  reviewNotes: updated.reviewNotes ?? trimmedNotes,
                  reviewedAt: updated.reviewedAt ?? new Date().toISOString(),
                }
              : item
          )
        );
      }

      addToast(
        'success',
        decision === 'approved'
          ? 'Procurement Request Approved'
          : 'Procurement Request Rejected',
        responseBody?.message || `Procurement request ${decision} successfully.`
      );

      await fetchAdminProcurementRequests(
        { status: procurementStatusFilter },
        { isRefresh: true, alsoRefreshUnfiltered: true }
      );
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to review procurement request.';
      setProcReviewError(msg);
      if (err?.response?.status === 409) {
        fetchAdminProcurementRequests(
          { status: procurementStatusFilter },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        );
      }
    } finally {
      setIsSubmittingProcReview(false);
    }
  };

  const openReceiveStockModal = (request) => {
    const remaining = Math.max(
      (request?.quantityApproved ?? 0) - (request?.quantityReceived ?? 0),
      0
    );
    setReceiveStockModalRequest(request);
    setReceiveQtyInput(String(remaining > 0 ? remaining : 1));
    setReceiveStockError('');
    if (!hasFetchedInventory && !isLoadingInventory) {
      fetchAdminInventoryItems();
    }
  };

  const handleSubmitReceiveProcurementStock = async (e) => {
    e.preventDefault();
    if (!receiveStockModalRequest?._id || isReceivingProcStock) return;

    const req = receiveStockModalRequest;
    const remainingApproved = Math.max(
      (req.quantityApproved ?? 0) - (req.quantityReceived ?? 0),
      0
    );
    const qtyReceived = Number(receiveQtyInput);

    if (!Number.isInteger(qtyReceived) || qtyReceived < 1) {
      setReceiveStockError('Received quantity must be a positive whole number.');
      return;
    }
    if (qtyReceived > remainingApproved) {
      setReceiveStockError(
        `Received quantity cannot exceed the remaining approved quantity (${remainingApproved}).`
      );
      return;
    }

    setIsReceivingProcStock(true);
    setReceiveStockError('');

    try {
      const responseBody = await receiveProcurementStock(req._id, {
        quantityReceived: qtyReceived,
      });
      const updated = responseBody?.data;
      setReceiveStockModalRequest(null);

      // Update request immediately while refreshing authoritative procurement and inventory data
      const nextReceivedTotal =
        updated?.quantityReceived ?? (req.quantityReceived ?? 0) + qtyReceived;
      const nextStatus =
        updated?.status ||
        (nextReceivedTotal >= (req.quantityApproved ?? 0) ? 'received' : 'partially_received');

      setAdminProcurementRequests((prev) =>
        prev.map((item) =>
          item._id === req._id
            ? {
                ...item,
                quantityReceived: nextReceivedTotal,
                status: nextStatus,
              }
            : item
        )
      );

      const statusLabel = PROCUREMENT_STATUS_BADGE_MAP[nextStatus]?.label || nextStatus;
      addToast(
        'success',
        'Procurement Stock Received',
        `${responseBody?.message || 'Stock received successfully.'} Total received: ${nextReceivedTotal}/${req.quantityApproved ?? 0} • Status: ${statusLabel}.`
      );

      await Promise.all([
        fetchAdminProcurementRequests(
          { status: procurementStatusFilter },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        ),
        fetchAdminInventoryItems({ isRefresh: true }),
        fetchAdminLowStockItems(),
      ]);
    } catch (err) {
      const msg = !err?.response
        ? 'Unable to connect to the server. Please check your network.'
        : err?.response?.data?.message ||
          err?.message ||
          'Unable to receive procurement stock.';
      setReceiveStockError(msg);
      if (err?.response?.status === 409) {
        fetchAdminProcurementRequests(
          { status: procurementStatusFilter },
          { isRefresh: true, alsoRefreshUnfiltered: true }
        );
        fetchAdminInventoryItems({ isRefresh: true });
        fetchAdminLowStockItems();
      }
    } finally {
      setIsReceivingProcStock(false);
    }
  };

  // Escape key support for open dialogs
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (confirmAction && !mutatingId) {
        setConfirmAction(null);
      } else if (reviewProcurementModalState && !isSubmittingProcReview) {
        setReviewProcurementModalState(null);
      } else if (receiveStockModalRequest && !isReceivingProcStock) {
        setReceiveStockModalRequest(null);
      } else if (eqFormModalOpen && !isSavingEquipment) {
        setEqFormModalOpen(false);
        setEditingEquipment(null);
      } else if (allocateModalEquipment && !isAllocatingEquipment) {
        setAllocateModalEquipment(null);
      } else if (statusModalEquipment && !isUpdatingStatus) {
        setStatusModalEquipment(null);
        setConfirmStatusStep(false);
      } else if (retireModalEquipment && !isRetiringEquipment) {
        setRetireModalEquipment(null);
      } else if (qrModalEquipment && !isLoadingQR) {
        setQrModalEquipment(null);
      } else if (detailEquipmentId) {
        setDetailEquipmentId(null);
      } else if (labFormModalOpen && !isSavingLab) {
        setLabFormModalOpen(false);
        setEditingLab(null);
      } else if (assistantsModalLabId && !assigningAssistantId && !mutatingId) {
        setAssistantsModalLabId(null);
      } else if (detailLabId) {
        setDetailLabId(null);
      } else if (inviteModalOpen && !isSendingInvite) {
        setInviteModalOpen(false);
      } else if (detailStudent) {
        setDetailStudent(null);
      } else if (detailStaff) {
        setDetailStaff(null);
      } else if (detailInvitation) {
        setDetailInvitation(null);
      } else if (timezoneDropdownOpen) {
        setTimezoneDropdownOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    confirmAction,
    mutatingId,
    eqFormModalOpen,
    isSavingEquipment,
    allocateModalEquipment,
    isAllocatingEquipment,
    statusModalEquipment,
    isUpdatingStatus,
    retireModalEquipment,
    isRetiringEquipment,
    qrModalEquipment,
    isLoadingQR,
    detailEquipmentId,
    labFormModalOpen,
    isSavingLab,
    assistantsModalLabId,
    assigningAssistantId,
    detailLabId,
    inviteModalOpen,
    isSendingInvite,
    detailStudent,
    detailStaff,
    detailInvitation,
    timezoneDropdownOpen,
    reviewProcurementModalState,
    isSubmittingProcReview,
    receiveStockModalRequest,
    isReceivingProcStock,
  ]);

  const activeSectionMeta =
    SIDEBAR_SECTIONS.find((item) => item.id === activeSection) || SIDEBAR_SECTIONS[0];

  const renderStudentActions = (student, compact = false) => {
    const isBusy = mutatingId === student._id;
    const isAnyBusy = Boolean(mutatingId);
    const eligibility = getActivationEligibility(student);
    const status = student.status;

    const actionButtons = [];

    if (status === 'pending') {
      actionButtons.push(
        <button
          key="approve"
          type="button"
          disabled={!eligibility.allowed || isAnyBusy}
          onClick={() => openActionConfirm(student, 'approve')}
          title={!eligibility.allowed ? eligibility.reason : 'Approve student registration'}
          className="inline-flex items-center gap-1 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 py-1 text-xs font-medium text-[#4ADE80] transition-colors hover:bg-[#22C55E]/25 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
          Approve
        </button>
      );
      actionButtons.push(
        <button
          key="reject"
          type="button"
          disabled={isAnyBusy}
          onClick={() => openActionConfirm(student, 'reject')}
          title="Reject student registration"
          className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-2.5 py-1 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/25 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <XCircle className="h-3 w-3" />
          Reject
        </button>
      );
    } else if (status === 'active') {
      actionButtons.push(
        <button
          key="suspend"
          type="button"
          disabled={isAnyBusy}
          onClick={() => openActionConfirm(student, 'suspend')}
          title="Suspend active student"
          className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-medium text-[#FCD34D] transition-colors hover:bg-[#F59E0B]/25 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldOff className="h-3 w-3" />}
          Suspend
        </button>
      );
    } else if (status === 'suspended') {
      actionButtons.push(
        <button
          key="reactivate"
          type="button"
          disabled={!eligibility.allowed || isAnyBusy}
          onClick={() => openActionConfirm(student, 'reactivate')}
          title={!eligibility.allowed ? eligibility.reason : 'Reactivate student membership'}
          className="inline-flex items-center gap-1 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-2.5 py-1 text-xs font-medium text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/25 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
          Reactivate
        </button>
      );
    }

    actionButtons.push(
      <button
        key="details"
        type="button"
        onClick={() => setDetailStudent(student)}
        title="View student details"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#080F1C]/80 px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
      >
        <Eye className="h-3 w-3" />
        {compact ? 'View Details' : 'Details'}
      </button>
    );

    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">{actionButtons}</div>
        {(status === 'pending' || status === 'suspended') && !eligibility.allowed && (
          <p className="text-[11px] leading-snug text-[#FBBF24]/90">{eligibility.reason}</p>
        )}
      </div>
    );
  };

  /* ------------------------------------------------------------------------ */
  /* Sidebar Navigation Content                                               */
  /* ------------------------------------------------------------------------ */

  const renderSidebarNav = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Row */}
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-4">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <LabOpsLogoMark className="h-8 w-8 shrink-0" />
            {(!sidebarCollapsed || isMobile) && (
              <div className="min-w-0">
                <span className="block truncate font-display text-base font-bold text-[#F1F5F9]">
                  LabOps <span className="text-[#22D3EE]">AI</span>
                </span>
                <span className="block truncate font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  Administrator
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

        {/* Section Links */}
        <nav className="space-y-1 p-3" aria-label="Administrator Sections">
          {SIDEBAR_SECTIONS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <Motion.button
                key={item.id}
                type="button"
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  handleSelectSection(item.id);
                  if (isMobile) setMobileSidebarOpen(false);
                }}
                title={sidebarCollapsed && !isMobile ? item.label : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-[#22D3EE]/35 bg-[#22D3EE]/12 text-[#22D3EE]'
                    : 'border border-transparent text-[#94A3B8] hover:bg-slate-800/60 hover:text-[#F1F5F9]'
                } ${sidebarCollapsed && !isMobile ? 'justify-center px-2' : ''}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {(!sidebarCollapsed || isMobile) && (
                  <span className="truncate">{item.label}</span>
                )}
              </Motion.button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Bottom: Admin Summary + Logout */}
      <div className="border-t border-slate-800/80 p-3 space-y-2.5">
        {(!sidebarCollapsed || isMobile) && (
          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
            <p className="truncate font-semibold text-[#F1F5F9]">
              {user?.fullName || 'Administrator'}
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
          whileTap={isLoggingOut ? undefined : { scale: 0.98 }}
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

  return (
    <div className="relative min-h-screen flex bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 lab-grid-bg opacity-40" />

      {/* Desktop Collapsible Sidebar */}
      <Motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 78 : 256 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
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
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-800 bg-[#0B1424] lg:hidden"
            >
              {renderSidebarNav(true)}
            </Motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Workspace Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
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
                <ShieldCheck className="h-4 w-4 text-[#22D3EE]" />
                <div className="text-right">
                  <p className="font-semibold text-[#F1F5F9]">{user?.fullName || 'Admin'}</p>
                  <p className="font-mono-tech text-[10px] text-[#94A3B8]">ADMINISTRATOR</p>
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
                key="overview-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Welcome & Sync Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 sm:p-6">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-0.5 font-mono-tech text-[11px] font-medium text-[#22D3EE]">
                        <Sparkles className="h-3 w-3" />
                        Institutional Command Overview
                      </span>
                      {college?.code && (
                        <span className="rounded-full border border-slate-700 bg-[#080F1C]/80 px-2.5 py-0.5 font-mono-tech text-[11px] text-[#94A3B8]">
                          {college.code}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F1F5F9]">
                      Welcome back, {user?.fullName || 'Administrator'}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#94A3B8]">
                      Live operational overview for{' '}
                      <span className="font-medium text-[#F1F5F9]">
                        {college?.name || 'your institution'}
                      </span>
                      .
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {dashboardData?.generatedAt && (
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3.5 py-2 text-xs">
                        <span className="block text-[10px] font-mono-tech uppercase tracking-wider text-[#94A3B8]">
                          Last Updated
                        </span>
                        <span className="font-medium text-[#F1F5F9]">
                          {formatDateTime(dashboardData.generatedAt)}
                        </span>
                      </div>
                    )}

                    <Motion.button
                      type="button"
                      onClick={() =>
                        fetchAdminDashboard({ isRefresh: true, showErrorToast: true })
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
                        Latest refresh failed ({dashboardFetchError || 'network error'}). Showing
                        previously loaded statistics, which may be outdated.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        fetchAdminDashboard({ isRefresh: true, showErrorToast: true })
                      }
                      disabled={isRefreshingDashboard}
                      className="rounded-lg border border-[#F59E0B]/40 px-3 py-1 font-semibold hover:bg-[#F59E0B]/15 disabled:opacity-50"
                    >
                      Retry Refresh
                    </button>
                  </div>
                )}

                {isLoadingDashboard && !dashboardData ? (
                  <OverviewLoadingSkeleton />
                ) : dashboardFetchError && !dashboardData ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h3 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Overview Statistics
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                      {dashboardFetchError}
                    </p>
                    <Motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      onClick={() => fetchAdminDashboard()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : dashboardData ? (
                  <>
                    {/* Four Primary Summary Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {[
                        {
                          id: 'students',
                          label: 'Total Students',
                          value: dashboardData.students?.total ?? 0,
                          icon: GraduationCap,
                          accent: '#22D3EE',
                          subItems: [
                            {
                              label: 'Active',
                              value: dashboardData.students?.active ?? 0,
                              color: 'text-[#14B8A6]',
                            },
                            {
                              label: 'Pending',
                              value: dashboardData.students?.pending ?? 0,
                              color: 'text-[#FBBF24]',
                            },
                          ],
                        },
                        {
                          id: 'staff',
                          label: 'Staff Members',
                          value: dashboardData.staff?.total ?? 0,
                          icon: UserCog,
                          accent: '#8B5CF6',
                          subItems: [
                            {
                              label: 'Active',
                              value: dashboardData.staff?.active ?? 0,
                              color: 'text-[#14B8A6]',
                            },
                            {
                              label: 'Suspended',
                              value: dashboardData.staff?.suspended ?? 0,
                              color: 'text-[#F97316]',
                            },
                          ],
                        },
                        {
                          id: 'laboratories',
                          label: 'Laboratories',
                          value: dashboardData.laboratories?.total ?? 0,
                          icon: FlaskConical,
                          accent: '#14B8A6',
                          subItems: [
                            {
                              label: 'Active',
                              value: dashboardData.laboratories?.active ?? 0,
                              color: 'text-[#14B8A6]',
                            },
                            {
                              label: 'Inactive',
                              value: dashboardData.laboratories?.inactive ?? 0,
                              color: 'text-[#94A3B8]',
                            },
                          ],
                        },
                        {
                          id: 'equipment',
                          label: 'Total Equipment',
                          value: dashboardData.equipment?.total ?? 0,
                          icon: Cpu,
                          accent: '#38BDF8',
                          subItems: [
                            {
                              label: 'Operational',
                              value: dashboardData.equipment?.operational ?? 0,
                              color: 'text-[#14B8A6]',
                            },
                          ],
                        },
                      ].map((card, idx) => {
                        const CardIcon = card.icon;
                        return (
                          <Motion.div
                            key={card.id}
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.28,
                              delay: prefersReducedMotion ? 0 : idx * 0.05,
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
                            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#94A3B8]">
                              {card.subItems.map((sub) => (
                                <span key={sub.label}>
                                  {sub.label}:{' '}
                                  <strong className={sub.color}>
                                    <AnimatedNumber value={sub.value} />
                                  </strong>
                                </span>
                              ))}
                            </div>
                          </Motion.div>
                        );
                      })}
                    </div>

                    {/* Charts Row: Equipment Health Donut & Category Distribution Bar */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Equipment Health Chart */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.08 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Equipment Health Breakdown
                            </h3>
                            <p className="mt-0.5 text-xs text-[#94A3B8]">
                              Operational percentage includes retired assets in total equipment.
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
                              No Equipment Registered Yet
                            </p>
                            <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                              Register equipment to visualize operational, faulty, maintenance,
                              and retired statuses.
                            </p>
                            <button
                              type="button"
                              onClick={handleQuickRegisterEquipment}
                              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-3.5 py-1.5 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Register Equipment
                            </button>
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

                      {/* Equipment Category Distribution */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.12 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Equipment Category Distribution
                            </h3>
                            <p className="mt-0.5 text-xs text-[#94A3B8]">
                              Asset counts grouped by registered equipment category.
                            </p>
                          </div>
                          <span className="rounded-lg border border-slate-800 bg-[#080F1C]/80 px-2.5 py-1 font-mono-tech text-[11px] text-[#94A3B8]">
                            {equipmentCategoryChartData.length} Categories
                          </span>
                        </div>

                        {equipmentCategoryChartData.length === 0 ? (
                          <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 px-4 text-center">
                            <Boxes className="h-9 w-9 text-[#94A3B8]/60" />
                            <p className="mt-2.5 text-sm font-medium text-[#F1F5F9]">
                              No Category Data Available
                            </p>
                            <p className="mt-1 max-w-xs text-xs text-[#94A3B8]">
                              Category counts will appear once institutional equipment assets are
                              registered.
                            </p>
                          </div>
                        ) : (
                          <div
                            className="mt-4 w-full"
                            style={{
                              height: Math.max(220, equipmentCategoryChartData.length * 36),
                            }}
                          >
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={equipmentCategoryChartData}
                                layout="vertical"
                                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
                              >
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  stroke="rgba(148,163,184,0.12)"
                                  horizontal={false}
                                />
                                <XAxis
                                  type="number"
                                  allowDecimals={false}
                                  stroke="#94A3B8"
                                  fontSize={11}
                                  tickLine={false}
                                />
                                <YAxis
                                  type="category"
                                  dataKey="label"
                                  width={88}
                                  stroke="#94A3B8"
                                  fontSize={11}
                                  tickLine={false}
                                />
                                <Tooltip
                                  cursor={{ fill: 'rgba(34, 211, 238, 0.08)' }}
                                  content={<EquipmentCategoryTooltip />}
                                />
                                <Bar
                                  dataKey="count"
                                  name="Assets"
                                  fill="#22D3EE"
                                  radius={[0, 6, 6, 0]}
                                  barSize={18}
                                  isAnimationActive={!prefersReducedMotion}
                                />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </Motion.div>
                    </div>

                    {/* Membership Statistics & Laboratory Overview */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Membership Statistics */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.16 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5"
                      >
                        <div>
                          <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                            Membership Statistics
                          </h3>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            Status breakdown for student and staff memberships.
                          </p>
                        </div>

                        {[
                          {
                            title: 'Student Memberships',
                            counts: dashboardData.students || {},
                          },
                          {
                            title: 'Staff Memberships',
                            counts: dashboardData.staff || {},
                          },
                        ].map((group) => {
                          const totalGroup = Number(group.counts.total) || 0;
                          return (
                            <div
                              key={group.title}
                              className="rounded-xl border border-slate-800/80 bg-[#080F1C]/65 p-4 space-y-3"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#F1F5F9]">
                                  {group.title}
                                </span>
                                <span className="font-mono-tech text-[#94A3B8]">
                                  Total: {totalGroup}
                                </span>
                              </div>

                              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                                {totalGroup > 0 &&
                                  MEMBERSHIP_BREAKDOWN_ITEMS.map((item) => {
                                    const val = Number(group.counts[item.key]) || 0;
                                    if (val <= 0) return null;
                                    const widthPct = (val / totalGroup) * 100;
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

                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                                {MEMBERSHIP_BREAKDOWN_ITEMS.map((item) => (
                                  <div
                                    key={item.key}
                                    className="rounded-lg border border-slate-800 bg-[#111C2E]/75 px-2.5 py-1.5 text-[11px]"
                                  >
                                    <span className="flex items-center gap-1.5 text-[#94A3B8]">
                                      <span
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{ backgroundColor: item.color }}
                                      />
                                      {item.label}
                                    </span>
                                    <p className="mt-0.5 font-mono-tech font-semibold text-[#F1F5F9]">
                                      {group.counts[item.key] ?? 0}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}

                        {/* Pending Staff Invitations kept separate from staff membership counts */}
                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-4 py-3 text-xs">
                          <div className="flex items-center gap-2.5">
                            <MailPlus className="h-4 w-4 text-[#A78BFA]" />
                            <div>
                              <p className="font-semibold text-[#F1F5F9]">
                                Pending Staff Invitations
                              </p>
                              <p className="text-[11px] text-[#94A3B8]">
                                Tracked separately from registered staff memberships
                              </p>
                            </div>
                          </div>
                          <span className="font-display text-lg font-bold text-[#A78BFA]">
                            {dashboardData.staff?.pendingInvitations ?? 0}
                          </span>
                        </div>
                      </Motion.div>

                      {/* Laboratory Overview */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.2 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 flex flex-col justify-between space-y-5"
                      >
                        <div>
                          <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                            Laboratory Overview
                          </h3>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            Campus laboratory availability status and seating capacity.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4">
                            <span className="text-xs text-[#94A3B8]">Total Laboratories</span>
                            <p className="mt-1.5 font-display text-2xl font-bold text-[#F1F5F9]">
                              <AnimatedNumber
                                value={dashboardData.laboratories?.total ?? 0}
                              />
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4">
                            <span className="text-xs text-[#94A3B8]">Active Laboratories</span>
                            <p className="mt-1.5 font-display text-2xl font-bold text-[#14B8A6]">
                              <AnimatedNumber
                                value={dashboardData.laboratories?.active ?? 0}
                              />
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4">
                            <span className="text-xs text-[#94A3B8]">Inactive Laboratories</span>
                            <p className="mt-1.5 font-display text-2xl font-bold text-[#94A3B8]">
                              <AnimatedNumber
                                value={dashboardData.laboratories?.inactive ?? 0}
                              />
                            </p>
                          </div>

                          <div className="rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/10 p-4">
                            <span className="text-xs text-[#22D3EE]">
                              Active Seating Capacity
                            </span>
                            <p className="mt-1.5 font-display text-2xl font-bold text-[#F1F5F9]">
                              <AnimatedNumber
                                value={dashboardData.laboratories?.totalActiveCapacity ?? 0}
                              />
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/65 p-3 text-xs text-[#94A3B8]">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                          <span>
                            Active seating capacity reflects the combined seat count across active
                            laboratories, not equipment inventory count or live occupancy.
                          </span>
                        </div>
                      </Motion.div>
                    </div>

                    {/* Requires Attention & Quick Actions Row */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      {/* Requires Attention */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.24 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                              Requires Attention
                            </h3>
                            <p className="mt-0.5 text-xs text-[#94A3B8]">
                              Jump directly to filtered records needing administrative action.
                            </p>
                          </div>
                          {(dashboardData.students?.pending ?? 0) === 0 &&
                            (dashboardData.staff?.pendingInvitations ?? 0) === 0 &&
                            (dashboardData.equipment?.faulty ?? 0) === 0 &&
                            (dashboardData.equipment?.underMaintenance ?? 0) === 0 &&
                            (dashboardData.equipment?.unallocated ?? 0) === 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#14B8A6]/40 bg-[#14B8A6]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#2DD4BF]">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                All Clear
                              </span>
                            )}
                        </div>

                        <div className="space-y-2.5">
                          {[
                            {
                              key: 'pendingStudents',
                              label: 'Pending student approvals',
                              count: dashboardData.students?.pending ?? 0,
                              icon: GraduationCap,
                              activeBadge:
                                'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]',
                            },
                            {
                              key: 'pendingInvitations',
                              label: 'Pending staff invitations',
                              count: dashboardData.staff?.pendingInvitations ?? 0,
                              icon: MailPlus,
                              activeBadge:
                                'border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#A78BFA]',
                            },
                            {
                              key: 'faultyEquipment',
                              label: 'Faulty equipment',
                              count: dashboardData.equipment?.faulty ?? 0,
                              icon: AlertTriangle,
                              activeBadge:
                                'border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]',
                            },
                            {
                              key: 'maintenanceEquipment',
                              label: 'Equipment under maintenance',
                              count: dashboardData.equipment?.underMaintenance ?? 0,
                              icon: Wrench,
                              activeBadge:
                                'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FBBF24]',
                            },
                            {
                              key: 'unallocatedEquipment',
                              label: 'Unallocated equipment',
                              count: dashboardData.equipment?.unallocated ?? 0,
                              icon: Unlink,
                              activeBadge:
                                'border-[#22D3EE]/40 bg-[#22D3EE]/15 text-[#22D3EE]',
                            },
                          ].map((item) => {
                            const ItemIcon = item.icon;
                            const hasItems = item.count > 0;
                            return (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => navigateFromAttentionItem(item.key)}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/75 px-4 py-3 text-left transition-colors hover:border-[#22D3EE]/50 hover:bg-[#080F1C]"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <ItemIcon
                                    className={`h-4 w-4 shrink-0 ${
                                      hasItems ? 'text-[#22D3EE]' : 'text-[#94A3B8]'
                                    }`}
                                  />
                                  <span className="truncate text-xs sm:text-sm font-medium text-[#F1F5F9]">
                                    {item.label}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2.5 shrink-0">
                                  <span
                                    className={`rounded-full border px-2.5 py-0.5 font-mono-tech text-xs font-semibold ${
                                      hasItems
                                        ? item.activeBadge
                                        : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                    }`}
                                  >
                                    {item.count}
                                  </span>
                                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </Motion.div>

                      {/* Quick Actions */}
                      <Motion.div
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.3, delay: 0.28 }}
                        className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-4"
                      >
                        <div>
                          <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                            Quick Actions
                          </h3>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            Launch common institutional workflows directly from the overview.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Motion.button
                            type="button"
                            onClick={handleQuickRegisterEquipment}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-left transition-colors hover:border-[#22D3EE]/50 hover:bg-[#080F1C]"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                              <Cpu className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#F1F5F9]">
                                Register Equipment
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                Add a new asset & generate QR label
                              </p>
                            </div>
                          </Motion.button>

                          <Motion.button
                            type="button"
                            onClick={handleQuickCreateLaboratory}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-left transition-colors hover:border-[#14B8A6]/50 hover:bg-[#080F1C]"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#14B8A6]/35 bg-[#14B8A6]/10 text-[#14B8A6]">
                              <FlaskConical className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#F1F5F9]">
                                Create Laboratory
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                Set up a new campus lab room
                              </p>
                            </div>
                          </Motion.button>

                          <Motion.button
                            type="button"
                            onClick={handleQuickInviteStaff}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-left transition-colors hover:border-[#8B5CF6]/50 hover:bg-[#080F1C]"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#A78BFA]">
                              <UserPlus className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#F1F5F9]">
                                Invite Staff Member
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                Invite faculty, assistants, or technicians
                              </p>
                            </div>
                          </Motion.button>

                          <Motion.button
                            type="button"
                            onClick={handleQuickReviewPendingStudents}
                            whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                            className="flex flex-col items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 text-left transition-colors hover:border-[#F59E0B]/50 hover:bg-[#080F1C]"
                          >
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24]">
                              <UserCheck className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-[#F1F5F9]">
                                Review Pending Students
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                                Approve or reject student memberships
                              </p>
                            </div>
                          </Motion.button>
                        </div>
                      </Motion.div>
                    </div>
                  </>
                ) : null}
              </Motion.div>
            ) : activeSection === 'settings' ? (
              <Motion.div
                key="settings-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                {/* Settings Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Manage institution profile details, laboratory booking policies, and view
                      your administrator account information.
                    </p>
                  </div>
                  <Motion.button
                    type="button"
                    onClick={() =>
                      fetchCollegeProfile({ isRefresh: true, showErrorToast: true })
                    }
                    disabled={isLoadingCollegeProfile || isRefreshingCollegeProfile}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${isRefreshingCollegeProfile ? 'animate-spin' : ''}`}
                    />
                    {isRefreshingCollegeProfile ? 'Refreshing...' : 'Refresh Settings'}
                  </Motion.button>
                </div>

                {collegeProfileStale && collegeProfile && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-xs text-[#FBBF24]">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Failed to refresh institution settings ({collegeProfileError || 'network error'}).
                        Showing previously loaded values, which may be outdated.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        fetchCollegeProfile({ isRefresh: true, showErrorToast: true })
                      }
                      disabled={isRefreshingCollegeProfile}
                      className="rounded-lg border border-[#F59E0B]/40 px-3 py-1 font-semibold hover:bg-[#F59E0B]/15 disabled:opacity-50"
                    >
                      Retry Refresh
                    </button>
                  </div>
                )}

                {isLoadingCollegeProfile && !collegeProfile ? (
                  <SettingsLoadingSkeleton />
                ) : collegeProfileError && !collegeProfile ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Institution Settings
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                      {collegeProfileError}
                    </p>
                    <Motion.button
                      type="button"
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      onClick={() => fetchCollegeProfile()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* 1. Institution Profile Section */}
                    {collegeProfile && (
                      <section className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                              <Building2 className="h-5 w-5" />
                            </div>
                            <div>
                              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                                Institution Profile
                              </h2>
                              <p className="text-xs text-[#94A3B8]">
                                Official campus identity, verification records, and location.
                              </p>
                            </div>
                          </div>

                          {!isEditingProfile && (
                            <Motion.button
                              type="button"
                              onClick={startEditProfile}
                              whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                              className="inline-flex items-center gap-2 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/20"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit Profile
                            </Motion.button>
                          )}
                        </div>

                        {profileRefreshWarning && (
                          <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-xs text-[#FBBF24]">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{profileRefreshWarning}</span>
                          </div>
                        )}

                        <AnimatePresence mode="wait">
                          {isEditingProfile ? (
                            <Motion.form
                              key="profile-edit-form"
                              initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
                              onSubmit={handleSaveCollegeProfile}
                              noValidate
                              className="space-y-4 overflow-hidden rounded-xl border border-[#22D3EE]/30 bg-[#080F1C]/80 p-4 sm:p-5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#22D3EE]">
                                  Editing Institution Details
                                </span>
                                <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#FBBF24]">
                                  Edit Mode
                                </span>
                              </div>

                              {profileSubmitError && (
                                <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                  <span>{profileSubmitError}</span>
                                </div>
                              )}

                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                  <label
                                    htmlFor="college-profile-name"
                                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                                  >
                                    College Name <span className="text-[#F87171]">*</span>
                                  </label>
                                  <input
                                    id="college-profile-name"
                                    type="text"
                                    value={profileForm.name}
                                    onChange={(e) =>
                                      handleProfileFieldChange('name', e.target.value)
                                    }
                                    placeholder="Institution full name"
                                    className="w-full rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                                  />
                                  {profileFormErrors.name && (
                                    <p className="mt-1 text-[11px] text-[#F87171]">
                                      {profileFormErrors.name}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label
                                    htmlFor="college-profile-website"
                                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                                  >
                                    Official Website <span className="text-[#F87171]">*</span>
                                  </label>
                                  <input
                                    id="college-profile-website"
                                    type="url"
                                    value={profileForm.website}
                                    onChange={(e) =>
                                      handleProfileFieldChange('website', e.target.value)
                                    }
                                    placeholder="https://www.example.edu"
                                    className="w-full rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                                  />
                                  {profileFormErrors.website && (
                                    <p className="mt-1 text-[11px] text-[#F87171]">
                                      {profileFormErrors.website}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label
                                    htmlFor="college-profile-city"
                                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                                  >
                                    City <span className="text-[#F87171]">*</span>
                                  </label>
                                  <input
                                    id="college-profile-city"
                                    type="text"
                                    value={profileForm.city}
                                    onChange={(e) =>
                                      handleProfileFieldChange('city', e.target.value)
                                    }
                                    placeholder="City"
                                    className="w-full rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                                  />
                                  {profileFormErrors.city && (
                                    <p className="mt-1 text-[11px] text-[#F87171]">
                                      {profileFormErrors.city}
                                    </p>
                                  )}
                                </div>

                                <div>
                                  <label
                                    htmlFor="college-profile-state"
                                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                                  >
                                    State <span className="text-[#F87171]">*</span>
                                  </label>
                                  <input
                                    id="college-profile-state"
                                    type="text"
                                    value={profileForm.state}
                                    onChange={(e) =>
                                      handleProfileFieldChange('state', e.target.value)
                                    }
                                    placeholder="State"
                                    className="w-full rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                                  />
                                  {profileFormErrors.state && (
                                    <p className="mt-1 text-[11px] text-[#F87171]">
                                      {profileFormErrors.state}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
                                <button
                                  type="button"
                                  onClick={cancelEditProfile}
                                  disabled={isSavingProfile}
                                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                                <Motion.button
                                  type="submit"
                                  disabled={isSavingProfile}
                                  whileHover={
                                    prefersReducedMotion || isSavingProfile
                                      ? undefined
                                      : { scale: 1.02 }
                                  }
                                  whileTap={
                                    prefersReducedMotion || isSavingProfile
                                      ? undefined
                                      : { scale: 0.98 }
                                  }
                                  className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                                >
                                  {isSavingProfile && (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  )}
                                  {isSavingProfile ? 'Saving Changes...' : 'Save Changes'}
                                </Motion.button>
                              </div>
                            </Motion.form>
                          ) : (
                            <Motion.div
                              key="profile-readonly-view"
                              initial={prefersReducedMotion ? false : { opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
                              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
                              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs"
                            >
                              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                                <span className="text-[#94A3B8]">College Name</span>
                                <p className="mt-1 font-semibold text-[#F1F5F9]">
                                  {collegeProfile.name || '—'}
                                </p>
                              </div>

                              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                                <span className="text-[#94A3B8]">Official Website</span>
                                <p className="mt-1 truncate font-medium text-[#22D3EE]">
                                  {collegeProfile.website ? (
                                    <a
                                      href={collegeProfile.website}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 hover:underline"
                                    >
                                      {collegeProfile.website}
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                    </a>
                                  ) : (
                                    <span className="text-[#94A3B8]">—</span>
                                  )}
                                </p>
                              </div>

                              <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                                <span className="text-[#94A3B8]">City & State</span>
                                <p className="mt-1 font-medium text-[#F1F5F9]">
                                  {[collegeProfile.address?.city, collegeProfile.address?.state]
                                    .filter(Boolean)
                                    .join(', ') || '—'}
                                </p>
                              </div>
                            </Motion.div>
                          )}
                        </AnimatePresence>

                        {/* Read-Only Institutional Metadata */}
                        <div>
                          <p className="mb-2.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                            Read-Only Institution Records
                          </p>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5">
                              <span className="text-[#94A3B8]">College Code</span>
                              <p className="mt-1 font-mono-tech font-semibold text-[#22D3EE]">
                                {collegeProfile.code || '—'}
                              </p>
                            </div>

                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5">
                              <span className="text-[#94A3B8]">Institutional Email Domain</span>
                              <p className="mt-1 font-mono-tech font-medium text-[#F1F5F9]">
                                {collegeProfile.emailDomain || '—'}
                              </p>
                            </div>

                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5">
                              <span className="text-[#94A3B8]">Verification Status</span>
                              <div className="mt-1.5">
                                {(() => {
                                  const badge = COLLEGE_VERIFICATION_BADGE_MAP[
                                    collegeProfile.verificationStatus
                                  ] || {
                                    label: collegeProfile.verificationStatus || 'Unknown',
                                    className:
                                      'border-slate-700 bg-slate-800/70 text-[#94A3B8]',
                                  };
                                  return (
                                    <span
                                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                                    >
                                      {badge.label}
                                    </span>
                                  );
                                })()}
                              </div>
                            </div>

                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5">
                              <span className="text-[#94A3B8]">Institution Status</span>
                              <div className="mt-1.5">
                                <span
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                    collegeProfile.isActive
                                      ? 'border-[#22C55E]/40 bg-[#22C55E]/14 text-[#4ADE80]'
                                      : 'border-[#EF4444]/40 bg-[#EF4444]/14 text-[#F87171]'
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      collegeProfile.isActive ? 'bg-[#22C55E]' : 'bg-[#EF4444]'
                                    }`}
                                  />
                                  {collegeProfile.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            </div>

                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5">
                              <span className="text-[#94A3B8]">Created By</span>
                              <p className="mt-1 truncate font-medium text-[#F1F5F9]">
                                {getPopulatedUserDisplay(collegeProfile.createdBy)}
                              </p>
                            </div>

                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5">
                              <span className="text-[#94A3B8]">Verification Date</span>
                              <p className="mt-1 font-medium text-[#F1F5F9]">
                                {formatDateTime(collegeProfile.verifiedAt)}
                              </p>
                            </div>

                            <div className="rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-3.5 sm:col-span-2">
                              <span className="text-[#94A3B8]">Registration Date</span>
                              <p className="mt-1 font-medium text-[#F1F5F9]">
                                {formatDateTime(collegeProfile.createdAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </section>
                    )}

                    {/* 2. Booking Policies Section */}
                    {collegeProfile && (
                      <section className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#A78BFA]">
                              <CalendarCheck className="h-5 w-5" />
                            </div>
                            <div>
                              <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                                Booking Policies
                              </h2>
                              <p className="text-xs text-[#94A3B8]">
                                Configure institutional timezone and student laboratory booking
                                rules.
                              </p>
                            </div>
                          </div>

                          {hasUnsavedSettingsChanges && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3 py-1 text-xs font-medium text-[#FBBF24]">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
                              Unsaved changes
                            </span>
                          )}
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl border border-[#22D3EE]/30 bg-[#22D3EE]/10 p-3.5 text-xs text-[#F1F5F9]">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                          <span>
                            These booking policies are stored in your institution configuration and
                            will be enforced automatically once the laboratory booking module
                            becomes available.
                          </span>
                        </div>

                        <form onSubmit={handleSaveSettings} className="space-y-4">
                          {settingsSubmitError && (
                            <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>{settingsSubmitError}</span>
                            </div>
                          )}

                          {/* Searchable Institutional Timezone Selector */}
                          <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label
                                htmlFor="settings-timezone-trigger"
                                className="flex items-center gap-2 text-sm font-medium text-[#F1F5F9]"
                              >
                                <Globe className="h-4 w-4 text-[#22D3EE]" />
                                Institutional Timezone
                              </label>
                              <span className="font-mono-tech text-xs text-[#22D3EE]">
                                {settingsForm.timezone}
                              </span>
                            </div>
                            <p className="text-xs text-[#94A3B8]">
                              Used for scheduling slots, maintenance windows, and institutional
                              booking timestamps.
                            </p>

                            <div className="relative">
                              <button
                                id="settings-timezone-trigger"
                                type="button"
                                aria-expanded={timezoneDropdownOpen}
                                aria-haspopup="listbox"
                                onClick={() => setTimezoneDropdownOpen((prev) => !prev)}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2.5 text-left text-sm text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 focus:border-[#22D3EE] focus:outline-none"
                              >
                                <span className="truncate font-mono-tech text-xs sm:text-sm">
                                  {settingsForm.timezone}
                                </span>
                                <ChevronDown
                                  className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${
                                    timezoneDropdownOpen ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              <AnimatePresence>
                                {timezoneDropdownOpen && (
                                  <Motion.div
                                    initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                                    transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
                                    className="absolute left-0 right-0 z-30 mt-2 rounded-xl border border-slate-700 bg-[#0B1424] p-2.5 shadow-2xl"
                                  >
                                    <div className="relative mb-2">
                                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                                      <input
                                        type="text"
                                        value={timezoneSearch}
                                        onChange={(e) => setTimezoneSearch(e.target.value)}
                                        placeholder="Search timezone (e.g., Asia/Kolkata, UTC, Europe/London)..."
                                        aria-label="Search institutional timezone"
                                        className="w-full rounded-lg border border-slate-700 bg-[#080F1C] py-2 pl-8 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none"
                                      />
                                    </div>

                                    <ul
                                      role="listbox"
                                      aria-label="Available timezones"
                                      className="max-h-52 overflow-y-auto space-y-1 pr-1"
                                    >
                                      {filteredTimezones.length === 0 ? (
                                        <li className="px-3 py-3 text-center text-xs text-[#94A3B8]">
                                          No timezones matching &ldquo;{timezoneSearch}&rdquo;.
                                        </li>
                                      ) : (
                                        filteredTimezones.map((tz) => {
                                          const selected = tz === settingsForm.timezone;
                                          return (
                                            <li key={tz}>
                                              <button
                                                type="button"
                                                role="option"
                                                aria-selected={selected}
                                                onClick={() => {
                                                  setSettingsForm((prev) => ({
                                                    ...prev,
                                                    timezone: tz,
                                                  }));
                                                  setTimezoneDropdownOpen(false);
                                                  setTimezoneSearch('');
                                                  if (settingsSubmitError) setSettingsSubmitError('');
                                                }}
                                                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left font-mono-tech text-xs transition-colors ${
                                                  selected
                                                    ? 'bg-[#22D3EE]/15 text-[#22D3EE]'
                                                    : 'text-[#F1F5F9] hover:bg-slate-800/80'
                                                }`}
                                              >
                                                <span>{tz}</span>
                                                {selected && <Check className="h-3.5 w-3.5" />}
                                              </button>
                                            </li>
                                          );
                                        })
                                      )}
                                    </ul>
                                  </Motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>

                          {/* Accessible Booking Policy Toggles */}
                          <div className="space-y-3">
                            <PolicyToggleSwitch
                              id="policy-student-booking-enabled"
                              label="Student Booking Enabled"
                              description="Controls whether students can submit laboratory booking requests once the booking module is implemented."
                              checked={settingsForm.studentBookingEnabled}
                              onToggle={() => {
                                setSettingsForm((prev) => ({
                                  ...prev,
                                  studentBookingEnabled: !prev.studentBookingEnabled,
                                }));
                                if (settingsSubmitError) setSettingsSubmitError('');
                              }}
                            />

                            <PolicyToggleSwitch
                              id="policy-booking-approval-required"
                              label="Booking Approval Required"
                              description="Controls whether student booking requests require manual approval before confirmation."
                              checked={settingsForm.bookingApprovalRequired}
                              disabled={!settingsForm.studentBookingEnabled}
                              disabledHint="Enable Student Booking above to adjust approval policy. Existing value is preserved."
                              onToggle={() => {
                                if (!settingsForm.studentBookingEnabled) return;
                                setSettingsForm((prev) => ({
                                  ...prev,
                                  bookingApprovalRequired: !prev.bookingApprovalRequired,
                                }));
                                if (settingsSubmitError) setSettingsSubmitError('');
                              }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
                            <button
                              type="button"
                              onClick={handleResetSettings}
                              disabled={isSavingSettings || !hasUnsavedSettingsChanges}
                              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                            >
                              Reset Changes
                            </button>
                            <Motion.button
                              type="submit"
                              disabled={isSavingSettings || !hasUnsavedSettingsChanges}
                              whileHover={
                                prefersReducedMotion || isSavingSettings || !hasUnsavedSettingsChanges
                                  ? undefined
                                  : { scale: 1.02 }
                              }
                              whileTap={
                                prefersReducedMotion || isSavingSettings || !hasUnsavedSettingsChanges
                                  ? undefined
                                  : { scale: 0.98 }
                              }
                              className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-55"
                            >
                              {isSavingSettings && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              {isSavingSettings ? 'Saving Settings...' : 'Save Settings'}
                            </Motion.button>
                          </div>
                        </form>
                      </section>
                    )}

                    {/* 3. Account Information Section */}
                    <section className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 sm:p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 text-[#14B8A6]">
                            <User className="h-5 w-5" />
                          </div>
                          <div>
                            <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                              Account Information
                            </h2>
                            <p className="text-xs text-[#94A3B8]">
                              Authenticated administrator session details from your workspace.
                            </p>
                          </div>
                        </div>

                        <Motion.button
                          type="button"
                          onClick={handleLogout}
                          disabled={isLoggingOut}
                          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2 text-xs font-semibold text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/20 disabled:opacity-60"
                        >
                          {isLoggingOut ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <LogOut className="h-3.5 w-3.5" />
                          )}
                          {isLoggingOut ? 'Signing Out...' : 'Logout'}
                        </Motion.button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                          <span className="text-[#94A3B8]">Full Name</span>
                          <p className="mt-1 font-semibold text-[#F1F5F9]">
                            {user?.fullName || '—'}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                          <span className="text-[#94A3B8]">Email Address</span>
                          <p className="mt-1 truncate font-medium text-[#F1F5F9]">
                            {user?.email || '—'}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                          <span className="text-[#94A3B8]">Administrator Role</span>
                          <p className="mt-1 flex items-center gap-1.5 font-medium text-[#22D3EE]">
                            <Shield className="h-3.5 w-3.5" />
                            {formatRoleLabel(membership?.role || 'administrator')}
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                          <span className="text-[#94A3B8]">Email Verification Status</span>
                          <div className="mt-1.5">
                            <EmailVerificationBadge userObj={user} />
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 sm:col-span-2">
                          <span className="text-[#94A3B8]">Associated College</span>
                          <p className="mt-1 font-medium text-[#F1F5F9]">
                            {college?.name || '—'}
                            {college?.code ? (
                              <span className="ml-2 font-mono-tech text-[11px] text-[#22D3EE]">
                                ({college.code})
                              </span>
                            ) : null}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/60 p-3 text-xs text-[#94A3B8]">
                        <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#94A3B8]" />
                        <span>
                          Account information is read-only. Self-service password updates, email
                          changes, and account deletion are not available in this phase.
                        </span>
                      </div>
                    </section>
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'staff' ? (
              <Motion.div
                key="staff-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {/* Section Header: Description + Tabs + Invite Staff Button */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Manage institution faculty, lab assistants, and technicians, or issue
                      time-limited staff invitations.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Motion.button
                      type="button"
                      onClick={() =>
                        staffTab === 'members'
                          ? fetchStaff({ isRefresh: true })
                          : fetchInvitations({ isRefresh: true })
                      }
                      disabled={
                        staffTab === 'members'
                          ? isLoadingStaff || isRefreshingStaff
                          : isLoadingInvitations || isRefreshingInvitations
                      }
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${
                          (staffTab === 'members' ? isRefreshingStaff : isRefreshingInvitations)
                            ? 'animate-spin'
                            : ''
                        }`}
                      />
                      Refresh
                    </Motion.button>

                    <Motion.button
                      type="button"
                      onClick={openInviteModal}
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
                    >
                      <UserPlus className="h-4 w-4" />
                      Invite Staff
                    </Motion.button>
                  </div>
                </div>

                {/* Staff Tabs */}
                <div
                  role="tablist"
                  aria-label="Staff management views"
                  className="inline-flex rounded-xl border border-slate-800 bg-[#111C2E]/90 p-1"
                >
                  {[
                    { id: 'members', label: 'Staff Members', icon: Users, count: staffList.length },
                    {
                      id: 'invitations',
                      label: 'Invitations',
                      icon: MailPlus,
                      count: invitations.length,
                    },
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    const active = staffTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setStaffTab(tab.id)}
                        className={`relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors ${
                          active ? 'text-[#080F1C]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {active && (
                          <Motion.span
                            layoutId="staff-tab-pill"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-lg bg-[#22D3EE]"
                          />
                        )}
                        <TabIcon className="relative z-10 h-4 w-4" />
                        <span className="relative z-10">{tab.label}</span>
                        <span
                          className={`relative z-10 rounded-full px-2 py-0.5 font-mono-tech text-[10px] ${
                            active
                              ? 'bg-[#080F1C]/15 text-[#080F1C]'
                              : 'bg-slate-800 text-[#94A3B8]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  {staffTab === 'members' ? (
                    <Motion.div
                      key="staff-members-tab"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      {isLoadingStaff ? (
                        <StudentLoadingSkeleton />
                      ) : staffFetchError ? (
                        <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/90 p-8 text-center">
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15">
                            <AlertTriangle className="h-6 w-6 text-[#EF4444]" />
                          </div>
                          <h2 className="mt-4 font-display text-lg font-bold text-[#F1F5F9]">
                            Unable to Load Staff Members
                          </h2>
                          <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
                            {staffFetchError}
                          </p>
                          <Motion.button
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={() => fetchStaff()}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                          >
                            <RefreshCw className="h-4 w-4" />
                            Retry
                          </Motion.button>
                        </div>
                      ) : (
                        <>
                          {/* 6 Staff Summary Cards (From Complete List) */}
                          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
                            {[
                              {
                                label: 'Total Staff',
                                value: staffSummaryCounts.total,
                                color: '#F1F5F9',
                                icon: Users,
                              },
                              {
                                label: 'Faculty',
                                value: staffSummaryCounts.faculty,
                                color: '#8B5CF6',
                                icon: GraduationCap,
                              },
                              {
                                label: 'Lab Assistants',
                                value: staffSummaryCounts.labAssistant,
                                color: '#14B8A6',
                                icon: FlaskConical,
                              },
                              {
                                label: 'Technicians',
                                value: staffSummaryCounts.technician,
                                color: '#22D3EE',
                                icon: Wrench,
                              },
                              {
                                label: 'Active Staff',
                                value: staffSummaryCounts.active,
                                color: '#22C55E',
                                icon: UserCheck,
                              },
                              {
                                label: 'Suspended Staff',
                                value: staffSummaryCounts.suspended,
                                color: '#F97316',
                                icon: ShieldOff,
                              },
                            ].map((card) => {
                              const Icon = card.icon;
                              return (
                                <Motion.div
                                  key={card.label}
                                  whileHover={{ y: -2 }}
                                  className="rounded-xl border border-slate-800/90 bg-[#111C2E]/90 p-4 transition-colors hover:border-slate-700"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-[#94A3B8]">
                                      {card.label}
                                    </span>
                                    <Icon
                                      className="h-4 w-4 shrink-0"
                                      style={{ color: card.color }}
                                    />
                                  </div>
                                  <p
                                    className="mt-2 font-display text-2xl font-bold"
                                    style={{ color: card.color }}
                                  >
                                    {card.value}
                                  </p>
                                </Motion.div>
                              );
                            })}
                          </div>

                          {/* Search & Filter Toolbar */}
                          <div className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-4 sm:p-5 space-y-5">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                              <div className="relative flex-1">
                                <Search
                                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                                  aria-hidden="true"
                                />
                                <input
                                  type="search"
                                  aria-label="Search staff members by name or email"
                                  value={staffSearch}
                                  onChange={(e) => setStaffSearch(e.target.value)}
                                  placeholder="Search staff by name or institutional email..."
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/90 py-2.5 pl-10 pr-4 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <select
                                  aria-label="Filter staff by role"
                                  value={staffRoleFilter}
                                  onChange={(e) => setStaffRoleFilter(e.target.value)}
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  <option value="all">All Roles</option>
                                  {STAFF_ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>
                                      {r.label}
                                    </option>
                                  ))}
                                </select>

                                <select
                                  aria-label="Filter staff by membership status"
                                  value={staffStatusFilter}
                                  onChange={(e) => setStaffStatusFilter(e.target.value)}
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  {STATUS_FILTERS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>

                                {hasStaffFilters && (
                                  <button
                                    type="button"
                                    onClick={clearStaffFilters}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] transition-colors hover:border-[#22D3EE]/60"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Clear Filters
                                  </button>
                                )}
                              </div>
                            </div>

                            {staffList.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                                <UserCog className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                                <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                  No Staff Members Yet
                                </h3>
                                <p className="mt-1 text-xs text-[#94A3B8]">
                                  Use Invite Staff to onboard faculty, lab assistants, and
                                  technicians for your institution.
                                </p>
                              </div>
                            ) : filteredStaff.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                                <Search className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                                <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                  No Matching Staff Members
                                </h3>
                                <p className="mt-1 text-xs text-[#94A3B8]">
                                  No staff memberships match your current search or filter criteria.
                                </p>
                                <button
                                  type="button"
                                  onClick={clearStaffFilters}
                                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                                >
                                  Clear Filters
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="hidden md:block overflow-x-auto">
                                  <table className="w-full min-w-[820px] text-left text-xs">
                                    <thead>
                                      <tr className="border-b border-slate-800 text-[11px] font-mono-tech uppercase tracking-wider text-[#94A3B8]">
                                        <th className="pb-3 pr-4">Full Name</th>
                                        <th className="pb-3 pr-4">Institutional Email</th>
                                        <th className="pb-3 pr-4">Role</th>
                                        <th className="pb-3 pr-4">Email Verification</th>
                                        <th className="pb-3 pr-4">Membership Status</th>
                                        <th className="pb-3 pr-4">Joining Date</th>
                                        <th className="pb-3">Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/75">
                                      {filteredStaff.map((member) => (
                                        <tr
                                          key={member._id}
                                          className="transition-colors hover:bg-[#080F1C]/55"
                                        >
                                          <td className="py-3.5 pr-4 font-semibold text-[#F1F5F9]">
                                            <div>{getStudentName(member)}</div>
                                            {member.userId && member.userId.isActive === false && (
                                              <span className="mt-0.5 inline-block text-[10px] font-normal text-[#FCA5A5]">
                                                Account Inactive
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-3.5 pr-4 text-[#94A3B8]">
                                            {getStudentEmail(member)}
                                          </td>
                                          <td className="py-3.5 pr-4">
                                            <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[11px] font-medium text-[#DDD6FE]">
                                              {formatRoleLabel(member.role)}
                                            </span>
                                          </td>
                                          <td className="py-3.5 pr-4">
                                            <EmailVerificationBadge userObj={member.userId} />
                                          </td>
                                          <td className="py-3.5 pr-4">
                                            <MembershipStatusBadge status={member.status} />
                                          </td>
                                          <td className="py-3.5 pr-4 whitespace-nowrap text-[#94A3B8]">
                                            {formatDate(member.joinedAt || member.createdAt)}
                                          </td>
                                          <td className="py-3.5">{renderStaffActions(member)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>

                                <div className="space-y-3 md:hidden">
                                  {filteredStaff.map((member) => (
                                    <div
                                      key={member._id}
                                      className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <p className="truncate font-semibold text-sm text-[#F1F5F9]">
                                            {getStudentName(member)}
                                          </p>
                                          <p className="truncate text-xs text-[#94A3B8]">
                                            {getStudentEmail(member)}
                                          </p>
                                        </div>
                                        <MembershipStatusBadge status={member.status} />
                                      </div>

                                      <div className="grid grid-cols-2 gap-2 text-xs border-y border-slate-800/80 py-2.5">
                                        <div>
                                          <span className="text-[10px] text-[#94A3B8]">Role</span>
                                          <p className="font-medium text-[#DDD6FE]">
                                            {formatRoleLabel(member.role)}
                                          </p>
                                        </div>
                                        <div>
                                          <span className="text-[10px] text-[#94A3B8]">
                                            Joining Date
                                          </span>
                                          <p className="text-[#F1F5F9]">
                                            {formatDate(member.joinedAt || member.createdAt)}
                                          </p>
                                        </div>
                                        <div className="col-span-2">
                                          <span className="text-[10px] text-[#94A3B8]">
                                            Email Status
                                          </span>
                                          <div className="mt-0.5">
                                            <EmailVerificationBadge userObj={member.userId} />
                                          </div>
                                        </div>
                                      </div>

                                      <div>{renderStaffActions(member, true)}</div>
                                    </div>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        </>
                      )}
                    </Motion.div>
                  ) : (
                    /* INVITATIONS TAB */
                    <Motion.div
                      key="staff-invitations-tab"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      {isLoadingInvitations ? (
                        <StudentLoadingSkeleton />
                      ) : invitationsFetchError ? (
                        <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/90 p-8 text-center">
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15">
                            <AlertTriangle className="h-6 w-6 text-[#EF4444]" />
                          </div>
                          <h2 className="mt-4 font-display text-lg font-bold text-[#F1F5F9]">
                            Unable to Load Invitations
                          </h2>
                          <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
                            {invitationsFetchError}
                          </p>
                          <Motion.button
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={() => fetchInvitations()}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                          >
                            <RefreshCw className="h-4 w-4" />
                            Retry
                          </Motion.button>
                        </div>
                      ) : (
                        <>
                          {/* 4 Invitation Summary Cards (From Complete List) */}
                          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                            {[
                              {
                                label: 'Pending',
                                value: invitationSummaryCounts.pending,
                                color: '#F59E0B',
                                icon: Clock,
                              },
                              {
                                label: 'Accepted',
                                value: invitationSummaryCounts.accepted,
                                color: '#22C55E',
                                icon: CheckCircle2,
                              },
                              {
                                label: 'Expired',
                                value: invitationSummaryCounts.expired,
                                color: '#94A3B8',
                                icon: AlertCircle,
                              },
                              {
                                label: 'Revoked',
                                value: invitationSummaryCounts.revoked,
                                color: '#EF4444',
                                icon: Ban,
                              },
                            ].map((card) => {
                              const Icon = card.icon;
                              return (
                                <Motion.div
                                  key={card.label}
                                  whileHover={{ y: -2 }}
                                  className="rounded-xl border border-slate-800/90 bg-[#111C2E]/90 p-4 transition-colors hover:border-slate-700"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-medium text-[#94A3B8]">
                                      {card.label}
                                    </span>
                                    <Icon
                                      className="h-4 w-4 shrink-0"
                                      style={{ color: card.color }}
                                    />
                                  </div>
                                  <p
                                    className="mt-2 font-display text-2xl font-bold"
                                    style={{ color: card.color }}
                                  >
                                    {card.value}
                                  </p>
                                </Motion.div>
                              );
                            })}
                          </div>

                          {/* Search & Filter Toolbar */}
                          <div className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-4 sm:p-5 space-y-5">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                              <div className="relative flex-1">
                                <Search
                                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                                  aria-hidden="true"
                                />
                                <input
                                  type="search"
                                  aria-label="Search invitations by email"
                                  value={inviteSearch}
                                  onChange={(e) => setInviteSearch(e.target.value)}
                                  placeholder="Search invitations by email..."
                                  className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/90 py-2.5 pl-10 pr-4 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-3">
                                <select
                                  aria-label="Filter invitations by role"
                                  value={inviteRoleFilter}
                                  onChange={(e) => setInviteRoleFilter(e.target.value)}
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  <option value="all">All Roles</option>
                                  {STAFF_ROLES.map((r) => (
                                    <option key={r.value} value={r.value}>
                                      {r.label}
                                    </option>
                                  ))}
                                </select>

                                <select
                                  aria-label="Filter invitations by status"
                                  value={inviteStatusFilter}
                                  onChange={(e) => setInviteStatusFilter(e.target.value)}
                                  className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                                >
                                  {INVITATION_STATUS_FILTERS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>

                                {hasInvitationFilters && (
                                  <button
                                    type="button"
                                    onClick={clearInvitationFilters}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] transition-colors hover:border-[#22D3EE]/60"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Clear Filters
                                  </button>
                                )}
                              </div>
                            </div>

                            {invitations.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                                <MailPlus className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                                <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                  No Invitations Found
                                </h3>
                                <p className="mt-1 text-xs text-[#94A3B8]">
                                  Click Invite Staff to send an invitation link to faculty, lab
                                  assistants, or technicians.
                                </p>
                              </div>
                            ) : filteredInvitations.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                                <Search className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                                <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                                  No Matching Invitations
                                </h3>
                                <p className="mt-1 text-xs text-[#94A3B8]">
                                  No invitations match your current search or filter criteria.
                                </p>
                                <button
                                  type="button"
                                  onClick={clearInvitationFilters}
                                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                                >
                                  Clear Filters
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="hidden md:block overflow-x-auto">
                                  <table className="w-full min-w-[920px] text-left text-xs">
                                    <thead>
                                      <tr className="border-b border-slate-800 text-[11px] font-mono-tech uppercase tracking-wider text-[#94A3B8]">
                                        <th className="pb-3 pr-4">Invited Email</th>
                                        <th className="pb-3 pr-4">Assigned Role</th>
                                        <th className="pb-3 pr-4">Invitation Status</th>
                                        <th className="pb-3 pr-4">Invited By</th>
                                        <th className="pb-3 pr-4">Created Date</th>
                                        <th className="pb-3 pr-4">Expiry Date</th>
                                        <th className="pb-3 pr-4">Accepted Date</th>
                                        <th className="pb-3">Actions</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/75">
                                      {filteredInvitations.map((inv) => {
                                        const effectiveStatus = getEffectiveInvitationStatus(inv);
                                        return (
                                          <tr
                                            key={inv._id}
                                            className="transition-colors hover:bg-[#080F1C]/55"
                                          >
                                            <td className="py-3.5 pr-4 font-semibold text-[#F1F5F9]">
                                              {inv.email || '—'}
                                            </td>
                                            <td className="py-3.5 pr-4">
                                              <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[11px] font-medium text-[#DDD6FE]">
                                                {formatRoleLabel(inv.role)}
                                              </span>
                                            </td>
                                            <td className="py-3.5 pr-4">
                                              <InvitationStatusBadge status={effectiveStatus} />
                                            </td>
                                            <td className="py-3.5 pr-4 text-[#94A3B8]">
                                              {getPopulatedUserDisplay(inv.invitedBy)}
                                            </td>
                                            <td className="py-3.5 pr-4 whitespace-nowrap text-[#94A3B8]">
                                              {formatDate(inv.createdAt)}
                                            </td>
                                            <td className="py-3.5 pr-4 whitespace-nowrap text-[#94A3B8]">
                                              {formatDate(inv.expiresAt)}
                                            </td>
                                            <td className="py-3.5 pr-4 whitespace-nowrap text-[#94A3B8]">
                                              {formatDate(inv.acceptedAt)}
                                            </td>
                                            <td className="py-3.5">
                                              {renderInvitationActions(inv)}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>

                                <div className="space-y-3 md:hidden">
                                  {filteredInvitations.map((inv) => {
                                    const effectiveStatus = getEffectiveInvitationStatus(inv);
                                    return (
                                      <div
                                        key={inv._id}
                                        className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3"
                                      >
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="min-w-0">
                                            <p className="truncate font-semibold text-sm text-[#F1F5F9]">
                                              {inv.email || '—'}
                                            </p>
                                            <p className="mt-0.5 text-xs text-[#DDD6FE]">
                                              {formatRoleLabel(inv.role)}
                                            </p>
                                          </div>
                                          <InvitationStatusBadge status={effectiveStatus} />
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs border-y border-slate-800/80 py-2.5">
                                          <div>
                                            <span className="text-[10px] text-[#94A3B8]">
                                              Invited By
                                            </span>
                                            <p className="truncate text-[#F1F5F9]">
                                              {getPopulatedUserDisplay(inv.invitedBy)}
                                            </p>
                                          </div>
                                          <div>
                                            <span className="text-[10px] text-[#94A3B8]">
                                              Expires
                                            </span>
                                            <p className="text-[#94A3B8]">
                                              {formatDate(inv.expiresAt)}
                                            </p>
                                          </div>
                                        </div>

                                        <div>{renderInvitationActions(inv, true)}</div>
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
                  )}
                </AnimatePresence>
              </Motion.div>
            ) : activeSection === 'laboratories' ? (
              <Motion.div
                key="laboratories-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {/* Section Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Manage campus laboratories, seating capacities, operational statuses, and
                      assigned lab assistants.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Motion.button
                      type="button"
                      onClick={() => fetchLaboratories({ isRefresh: true })}
                      disabled={isLoadingLabs || isRefreshingLabs}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isRefreshingLabs ? 'animate-spin' : ''}`}
                      />
                      {isRefreshingLabs ? 'Refreshing...' : 'Refresh'}
                    </Motion.button>

                    <Motion.button
                      type="button"
                      onClick={openCreateLabModal}
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Laboratory
                    </Motion.button>
                  </div>
                </div>

                {/* Loading / Error / Content */}
                {isLoadingLabs ? (
                  <StudentLoadingSkeleton />
                ) : labsFetchError ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/90 p-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15">
                      <AlertTriangle className="h-6 w-6 text-[#EF4444]" />
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold text-[#F1F5F9]">
                      Unable to Load Laboratories
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
                      {labsFetchError}
                    </p>
                    <Motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => fetchLaboratories()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : (
                  <>
                    {/* 4 Summary Cards (Computed from Complete List) */}
                    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                      {[
                        {
                          label: 'Total Laboratories',
                          value: labSummaryCounts.total,
                          color: '#22D3EE',
                          icon: FlaskConical,
                        },
                        {
                          label: 'Active Laboratories',
                          value: labSummaryCounts.active,
                          color: '#22C55E',
                          icon: CheckCircle2,
                        },
                        {
                          label: 'Inactive Laboratories',
                          value: labSummaryCounts.inactive,
                          color: '#F59E0B',
                          icon: PowerOff,
                        },
                        {
                          label: 'Active Seating Capacity',
                          value: labSummaryCounts.activeCapacity,
                          color: '#8B5CF6',
                          icon: Users,
                        },
                      ].map((card) => {
                        const Icon = card.icon;
                        return (
                          <Motion.div
                            key={card.label}
                            whileHover={{ y: -2 }}
                            className="rounded-xl border border-slate-800/90 bg-[#111C2E]/90 p-4 transition-colors hover:border-slate-700"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-[#94A3B8]">
                                {card.label}
                              </span>
                              <Icon className="h-4 w-4 shrink-0" style={{ color: card.color }} />
                            </div>
                            <p
                              className="mt-2 font-display text-2xl font-bold"
                              style={{ color: card.color }}
                            >
                              {card.value}
                            </p>
                          </Motion.div>
                        );
                      })}
                    </div>

                    {/* Search, Filters & Laboratory Grid */}
                    <div className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-4 sm:p-5 space-y-5">
                      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                        <div className="relative flex-1">
                          <Search
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            aria-label="Search laboratories by name, code, department or location"
                            value={labSearch}
                            onChange={(e) => setLabSearch(e.target.value)}
                            placeholder="Search by laboratory name, code, department, or location..."
                            className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/90 py-2.5 pl-10 pr-4 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            aria-label="Filter laboratories by department"
                            value={labDepartmentFilter}
                            onChange={(e) => setLabDepartmentFilter(e.target.value)}
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Departments</option>
                            {labDepartmentOptions.map((dept) => (
                              <option key={dept} value={dept}>
                                {dept}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Filter laboratories by type"
                            value={labTypeFilter}
                            onChange={(e) => setLabTypeFilter(e.target.value)}
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Types</option>
                            {LAB_TYPE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Filter laboratories by status"
                            value={labStatusFilter}
                            onChange={(e) => setLabStatusFilter(e.target.value)}
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            {LAB_STATUS_FILTERS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          {hasLabFilters && (
                            <button
                              type="button"
                              onClick={clearLabFilters}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] transition-colors hover:border-[#22D3EE]/60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Clear Filters
                            </button>
                          )}
                        </div>
                      </div>

                      {laboratories.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                          <FlaskConical className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Laboratories Created Yet
                          </h3>
                          <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                            Create your institution’s first laboratory to define seating capacity
                            and assign lab assistants.
                          </p>
                          <Motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={openCreateLabModal}
                            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                          >
                            <Plus className="h-4 w-4" />
                            Add Laboratory
                          </Motion.button>
                        </div>
                      ) : filteredLaboratories.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                          <Search className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Matching Laboratories
                          </h3>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            No laboratories match your current search or filter criteria.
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
                        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                          {filteredLaboratories.map((lab, idx) => {
                            const assistantCount = getLabAssistantCount(lab);
                            const isBusy = mutatingId === lab._id;
                            const isAnyBusy = Boolean(mutatingId);
                            return (
                              <Motion.article
                                key={lab._id}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                                whileHover={{ y: -2 }}
                                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#080F1C]/85 p-5 transition-colors hover:border-slate-700"
                              >
                                <div className="space-y-3.5">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3 min-w-0">
                                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10">
                                        {lab.type === 'computer' ? (
                                          <Monitor className="h-5 w-5 text-[#22D3EE]" />
                                        ) : (
                                          <FlaskConical className="h-5 w-5 text-[#14B8A6]" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <h3 className="truncate font-display text-base font-bold text-[#F1F5F9]">
                                          {lab.name}
                                        </h3>
                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                          <span className="font-mono-tech text-xs text-[#22D3EE]">
                                            {lab.code}
                                          </span>
                                          <span className="rounded-md border border-[#8B5CF6]/35 bg-[#8B5CF6]/12 px-2 py-0.5 text-[10px] font-medium text-[#DDD6FE]">
                                            {formatLabTypeLabel(lab.type)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <span
                                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                                        lab.isActive
                                          ? 'border-[#22C55E]/40 bg-[#22C55E]/14 text-[#22C55E]'
                                          : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                      }`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                          lab.isActive ? 'bg-[#22C55E]' : 'bg-[#94A3B8]'
                                        }`}
                                      />
                                      {lab.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs text-[#94A3B8]">
                                    <div className="flex items-center gap-1.5 truncate">
                                      <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#14B8A6]" />
                                      <span className="truncate">{lab.department || '—'}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 truncate">
                                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
                                      <span className="truncate">{lab.location || '—'}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Users className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                                      <span>
                                        Capacity:{' '}
                                        <strong className="font-mono-tech text-[#F1F5F9]">
                                          {lab.capacity ?? '—'}
                                        </strong>
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#14B8A6]" />
                                      <span>
                                        Assistants:{' '}
                                        <strong className="font-mono-tech text-[#F1F5F9]">
                                          {assistantCount}
                                        </strong>
                                      </span>
                                    </div>
                                  </div>

                                  {lab.description ? (
                                    <p className="line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                                      {lab.description}
                                    </p>
                                  ) : (
                                    <p className="text-xs italic text-[#94A3B8]/60">
                                      No description provided.
                                    </p>
                                  )}
                                </div>

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5">
                                  <span className="text-[11px] text-[#94A3B8]">
                                    Created {formatDate(lab.createdAt)}
                                  </span>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => setDetailLabId(lab._id)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                                    >
                                      <Eye className="h-3 w-3" />
                                      Details
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditLabModal(lab)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                                    >
                                      <Pencil className="h-3 w-3" />
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openManageAssistantsModal(lab)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/12 px-2.5 py-1 text-xs font-medium text-[#DDD6FE] transition-colors hover:bg-[#8B5CF6]/25"
                                    >
                                      <UserCog className="h-3 w-3" />
                                      Manage Assistants
                                    </button>
                                    {lab.isActive ? (
                                      <button
                                        type="button"
                                        disabled={isAnyBusy}
                                        onClick={() => openActionConfirm(lab, 'deactivateLab')}
                                        className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-medium text-[#FCD34D] transition-colors hover:bg-[#F59E0B]/25 disabled:opacity-45"
                                      >
                                        {isBusy ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <PowerOff className="h-3 w-3" />
                                        )}
                                        Deactivate
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isAnyBusy}
                                        onClick={() => openActionConfirm(lab, 'reactivateLab')}
                                        className="inline-flex items-center gap-1 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/15 px-2.5 py-1 text-xs font-medium text-[#4ADE80] transition-colors hover:bg-[#22C55E]/25 disabled:opacity-45"
                                      >
                                        {isBusy ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Power className="h-3 w-3" />
                                        )}
                                        Reactivate
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </Motion.article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </Motion.div>
            ) : activeSection === 'equipment' ? (
              <Motion.div
                key="equipment-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {/* Section Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Register institutional equipment, manage laboratory allocations, track
                      operational status, and generate QR labels.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Motion.button
                      type="button"
                      onClick={() => fetchEquipment({ isRefresh: true })}
                      disabled={isLoadingEquipment || isRefreshingEquipment}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isRefreshingEquipment ? 'animate-spin' : ''}`}
                      />
                      {isRefreshingEquipment ? 'Refreshing...' : 'Refresh'}
                    </Motion.button>

                    <Motion.button
                      type="button"
                      onClick={openCreateEquipmentModal}
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
                    >
                      <Plus className="h-4 w-4" />
                      Add Equipment
                    </Motion.button>
                  </div>
                </div>

                {/* Equipment Summary Cards (computed from complete equipment list) */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    {
                      label: 'Total Equipment',
                      value: equipmentSummaryCounts.total,
                      icon: Cpu,
                      color: 'text-[#22D3EE]',
                      border: 'border-slate-800 hover:border-[#22D3EE]/40',
                    },
                    {
                      label: 'Operational',
                      value: equipmentSummaryCounts.operational,
                      icon: CheckCircle2,
                      color: 'text-[#14B8A6]',
                      border: 'border-slate-800 hover:border-[#14B8A6]/40',
                    },
                    {
                      label: 'Faulty',
                      value: equipmentSummaryCounts.faulty,
                      icon: AlertTriangle,
                      color: 'text-[#FBBF24]',
                      border: 'border-slate-800 hover:border-[#F59E0B]/40',
                    },
                    {
                      label: 'Under Maintenance',
                      value: equipmentSummaryCounts.underMaintenance,
                      icon: Wrench,
                      color: 'text-[#A78BFA]',
                      border: 'border-slate-800 hover:border-[#8B5CF6]/40',
                    },
                    {
                      label: 'Retired',
                      value: equipmentSummaryCounts.retired,
                      icon: Archive,
                      color: 'text-[#94A3B8]',
                      border: 'border-slate-800 hover:border-slate-600/70',
                    },
                    {
                      label: 'Unallocated',
                      value: equipmentSummaryCounts.unallocated,
                      icon: Unlink,
                      color: 'text-[#38BDF8]',
                      border: 'border-slate-800 hover:border-[#38BDF8]/40',
                    },
                  ].map((card, index) => {
                    const CardIcon = card.icon;
                    return (
                      <Motion.div
                        key={card.label}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: index * 0.04 }}
                        className={`rounded-2xl border bg-[#111C2E]/90 p-4 transition-colors ${card.border}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-[#94A3B8]">
                            {card.label}
                          </span>
                          <CardIcon className={`h-4 w-4 shrink-0 ${card.color}`} />
                        </div>
                        <div className="mt-2 font-display text-2xl font-bold text-[#F1F5F9]">
                          {isLoadingEquipment && !hasFetchedEquipment ? (
                            <span className="inline-block h-7 w-10 animate-pulse rounded bg-slate-800" />
                          ) : (
                            card.value
                          )}
                        </div>
                      </Motion.div>
                    );
                  })}
                </div>

                {/* Main Equipment Directory Card */}
                {isLoadingEquipment && !hasFetchedEquipment ? (
                  <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#080F1C]/60 p-4"
                      >
                        <div className="space-y-2 flex-1">
                          <div className="h-4 w-48 animate-pulse rounded bg-slate-800" />
                          <div className="h-3 w-72 animate-pulse rounded bg-slate-800/80" />
                        </div>
                        <div className="flex gap-2">
                          <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-800" />
                          <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-800" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : equipmentFetchError && equipmentList.length === 0 ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/95 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-semibold text-[#F1F5F9]">
                      Unable to Load Equipment
                    </h2>
                    <p className="mx-auto mt-1 max-w-md text-sm text-[#94A3B8]">
                      {equipmentFetchError}
                    </p>
                    <Motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => fetchEquipment()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-5">
                    {/* Search & Filters */}
                    <div className="space-y-3">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                          <input
                            type="text"
                            value={eqSearch}
                            onChange={(e) => setEqSearch(e.target.value)}
                            placeholder="Search by equipment name, asset code, manufacturer, model, or serial number..."
                            aria-label="Search equipment"
                            className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/80 py-2.5 pl-10 pr-4 text-xs sm:text-sm text-[#F1F5F9] placeholder-[#94A3B8]/60 transition-colors focus:border-[#22D3EE] focus:outline-none"
                          />
                        </div>

                        {hasEquipmentFilters && (
                          <button
                            type="button"
                            onClick={clearEquipmentFilters}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] transition-colors hover:border-[#22D3EE]/60"
                          >
                            <X className="h-3.5 w-3.5" />
                            Clear Filters
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                        <select
                          value={eqCategoryFilter}
                          onChange={(e) => setEqCategoryFilter(e.target.value)}
                          aria-label="Filter by category"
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
                          value={eqLabFilter}
                          onChange={(e) => setEqLabFilter(e.target.value)}
                          aria-label="Filter by laboratory"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Laboratories</option>
                          <option value="unallocated">Unallocated Only</option>
                          {equipmentLabFilterOptions.map((labOpt) => (
                            <option key={labOpt.id} value={labOpt.id}>
                              {labOpt.label}
                            </option>
                          ))}
                        </select>

                        <select
                          value={eqStatusFilter}
                          onChange={(e) => setEqStatusFilter(e.target.value)}
                          aria-label="Filter by status"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Statuses</option>
                          <option value="operational">Operational</option>
                          <option value="faulty">Faulty</option>
                          <option value="under_maintenance">Under Maintenance</option>
                          <option value="retired">Retired</option>
                        </select>

                        <select
                          value={eqConditionFilter}
                          onChange={(e) => setEqConditionFilter(e.target.value)}
                          aria-label="Filter by condition"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Conditions</option>
                          {EQUIPMENT_CONDITIONS.map((cond) => (
                            <option key={cond.value} value={cond.value}>
                              {cond.label}
                            </option>
                          ))}
                        </select>

                        <select
                          value={eqAllocationFilter}
                          onChange={(e) => setEqAllocationFilter(e.target.value)}
                          aria-label="Filter by allocation"
                          className="rounded-xl border border-slate-700/80 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="all">All Allocation States</option>
                          <option value="allocated">Allocated to Lab</option>
                          <option value="unallocated">Unallocated</option>
                          <option value="inactive_lab">In Inactive Lab</option>
                        </select>
                      </div>
                    </div>

                    {equipmentList.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                        <Cpu className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                        <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                          No Equipment Registered Yet
                        </h3>
                        <p className="mx-auto mt-1 max-w-md text-xs text-[#94A3B8]">
                          Register your institution’s laboratory equipment to track status,
                          assign assets to laboratories, and generate QR codes.
                        </p>
                        <Motion.button
                          type="button"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={openCreateEquipmentModal}
                          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                        >
                          <Plus className="h-4 w-4" />
                          Add Equipment
                        </Motion.button>
                      </div>
                    ) : filteredEquipment.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                        <Search className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                        <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                          No Matching Equipment
                        </h3>
                        <p className="mt-1 text-xs text-[#94A3B8]">
                          No equipment records match your current search or filter criteria.
                        </p>
                        <button
                          type="button"
                          onClick={clearEquipmentFilters}
                          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                        >
                          Clear Filters
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                          <span>
                            Showing{' '}
                            <strong className="text-[#F1F5F9]">
                              {filteredEquipment.length}
                            </strong>{' '}
                            of <strong className="text-[#F1F5F9]">{equipmentList.length}</strong>{' '}
                            equipment assets
                          </span>
                        </div>

                        {/* Desktop Responsive Table */}
                        <div className="hidden lg:block overflow-x-auto rounded-xl border border-slate-800">
                          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 bg-[#080F1C]/90 font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                                <th className="py-3.5 px-4 font-semibold">Equipment</th>
                                <th className="py-3.5 px-4 font-semibold">Asset Code</th>
                                <th className="py-3.5 px-4 font-semibold">Category</th>
                                <th className="py-3.5 px-4 font-semibold">Manufacturer</th>
                                <th className="py-3.5 px-4 font-semibold">Laboratory</th>
                                <th className="py-3.5 px-4 font-semibold">Status</th>
                                <th className="py-3.5 px-4 font-semibold">Condition</th>
                                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80 bg-[#080F1C]/40">
                              {filteredEquipment.map((item) => {
                                const labInfo = getEquipmentLabInfo(item);
                                const statusBadge = EQUIPMENT_STATUS_BADGE_MAP[item.status] || {
                                  label: item.status,
                                  className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                                };
                                const conditionClass =
                                  EQUIPMENT_CONDITION_BADGE_MAP[item.condition] ||
                                  'bg-slate-700/40 text-[#94A3B8] border-slate-600/50';
                                const isBusy = mutatingId === item._id;
                                const canAllocateOrTransfer = item.status === 'operational';
                                const canUnallocate =
                                  labInfo.isAllocated && item.status !== 'under_maintenance';
                                const canChangeStatus = item.status !== 'retired';
                                const canRetire = item.status !== 'retired';

                                return (
                                  <tr
                                    key={item._id}
                                    className="transition-colors hover:bg-[#111C2E]/70"
                                  >
                                    <td className="py-3.5 px-4">
                                      <div className="font-medium text-[#F1F5F9]">
                                        {item.name}
                                      </div>
                                      {(item.modelNumber || item.serialNumber) && (
                                        <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                                          {item.modelNumber || ''}
                                          {item.modelNumber && item.serialNumber ? ' • ' : ''}
                                          {item.serialNumber ? `SN: ${item.serialNumber}` : ''}
                                        </div>
                                      )}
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
                                    <td className="py-3.5 px-4">
                                      {!labInfo.isAllocated ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                                          Unallocated
                                        </span>
                                      ) : (
                                        <div className="space-y-0.5">
                                          <div className="flex items-center gap-1.5 font-medium text-[#F1F5F9]">
                                            <span>{labInfo.name}</span>
                                            {labInfo.isActive === false && (
                                              <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                                                Inactive Lab
                                              </span>
                                            )}
                                          </div>
                                          {labInfo.code && (
                                            <div className="font-mono-tech text-[10px] text-[#94A3B8]">
                                              {labInfo.code}
                                            </div>
                                          )}
                                        </div>
                                      )}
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
                                    <td className="py-3.5 px-4">
                                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => setDetailEquipmentId(item._id)}
                                          disabled={isBusy}
                                          title="View equipment details"
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-50"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                          Details
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => openEditEquipmentModal(item)}
                                          disabled={isBusy}
                                          title="Edit equipment details"
                                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1 text-[11px] font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-50"
                                        >
                                          <Pencil className="h-3.5 w-3.5" />
                                          Edit
                                        </button>

                                        {canAllocateOrTransfer && (
                                          <button
                                            type="button"
                                            onClick={() => openAllocateModal(item)}
                                            disabled={isBusy}
                                            title={
                                              labInfo.isAllocated
                                                ? 'Transfer to another active laboratory'
                                                : 'Allocate to an active laboratory'
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-1 text-[11px] font-medium text-[#22D3EE] transition-colors hover:bg-[#22D3EE]/20 disabled:opacity-50"
                                          >
                                            <ArrowRightLeft className="h-3.5 w-3.5" />
                                            {labInfo.isAllocated ? 'Transfer' : 'Allocate'}
                                          </button>
                                        )}

                                        {canUnallocate && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openActionConfirm(item, 'unallocateEquipment')
                                            }
                                            disabled={Boolean(mutatingId)}
                                            title="Remove laboratory allocation"
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2.5 py-1 text-[11px] font-medium text-[#FBBF24] transition-colors hover:bg-[#F59E0B]/20 disabled:opacity-50"
                                          >
                                            <Unlink className="h-3.5 w-3.5" />
                                            Unallocate
                                          </button>
                                        )}

                                        {canChangeStatus && (
                                          <button
                                            type="button"
                                            onClick={() => openStatusModal(item)}
                                            disabled={isBusy}
                                            title="Update operational status"
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-1 text-[11px] font-medium text-[#A78BFA] transition-colors hover:bg-[#8B5CF6]/20 disabled:opacity-50"
                                          >
                                            <Activity className="h-3.5 w-3.5" />
                                            Status
                                          </button>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => openQrModal(item)}
                                          disabled={isBusy}
                                          title="Generate & print QR code"
                                          className="inline-flex items-center gap-1 rounded-lg border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-2.5 py-1 text-[11px] font-medium text-[#14B8A6] transition-colors hover:bg-[#14B8A6]/20 disabled:opacity-50"
                                        >
                                          <QrCode className="h-3.5 w-3.5" />
                                          QR
                                        </button>

                                        {canRetire && (
                                          <button
                                            type="button"
                                            onClick={() => openRetireModal(item)}
                                            disabled={isBusy}
                                            title="Permanently retire equipment"
                                            className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-2.5 py-1 text-[11px] font-medium text-[#F87171] transition-colors hover:bg-[#EF4444]/20 disabled:opacity-50"
                                          >
                                            <Archive className="h-3.5 w-3.5" />
                                            Retire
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

                        {/* Mobile & Tablet Card View */}
                        <div className="grid grid-cols-1 gap-3.5 lg:hidden">
                          {filteredEquipment.map((item) => {
                            const labInfo = getEquipmentLabInfo(item);
                            const statusBadge = EQUIPMENT_STATUS_BADGE_MAP[item.status] || {
                              label: item.status,
                              className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                            };
                            const conditionClass =
                              EQUIPMENT_CONDITION_BADGE_MAP[item.condition] ||
                              'bg-slate-700/40 text-[#94A3B8] border-slate-600/50';
                            const isBusy = mutatingId === item._id;
                            const canAllocateOrTransfer = item.status === 'operational';
                            const canUnallocate =
                              labInfo.isAllocated && item.status !== 'under_maintenance';
                            const canChangeStatus = item.status !== 'retired';
                            const canRetire = item.status !== 'retired';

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
                                    <span className="text-[#94A3B8]">Laboratory</span>
                                    {!labInfo.isAllocated ? (
                                      <p className="text-[#94A3B8]">Unallocated</p>
                                    ) : (
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="font-medium text-[#F1F5F9]">
                                          {labInfo.name}
                                          {labInfo.code ? ` (${labInfo.code})` : ''}
                                        </span>
                                        {labInfo.isActive === false && (
                                          <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                                            Inactive Lab
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setDetailEquipmentId(item._id)}
                                    disabled={isBusy}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9]"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    Details
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditEquipmentModal(item)}
                                    disabled={isBusy}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#111C2E] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9]"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                    Edit
                                  </button>
                                  {canAllocateOrTransfer && (
                                    <button
                                      type="button"
                                      onClick={() => openAllocateModal(item)}
                                      disabled={isBusy}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#22D3EE]"
                                    >
                                      <ArrowRightLeft className="h-3.5 w-3.5" />
                                      {labInfo.isAllocated ? 'Transfer' : 'Allocate'}
                                    </button>
                                  )}
                                  {canUnallocate && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openActionConfirm(item, 'unallocateEquipment')
                                      }
                                      disabled={Boolean(mutatingId)}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#FBBF24]"
                                    >
                                      <Unlink className="h-3.5 w-3.5" />
                                      Unallocate
                                    </button>
                                  )}
                                  {canChangeStatus && (
                                    <button
                                      type="button"
                                      onClick={() => openStatusModal(item)}
                                      disabled={isBusy}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#A78BFA]"
                                    >
                                      <Activity className="h-3.5 w-3.5" />
                                      Status
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openQrModal(item)}
                                    disabled={isBusy}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#14B8A6]/35 bg-[#14B8A6]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#14B8A6]"
                                  >
                                    <QrCode className="h-3.5 w-3.5" />
                                    QR Code
                                  </button>
                                  {canRetire && (
                                    <button
                                      type="button"
                                      onClick={() => openRetireModal(item)}
                                      disabled={isBusy}
                                      className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#F87171]"
                                    >
                                      <Archive className="h-3.5 w-3.5" />
                                      Retire
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'maintenance' ? (
              /* ============================================================ */
              /* MAINTENANCE MANAGEMENT SECTION                               */
              /* ============================================================ */
              <Motion.div
                key="maintenance-section"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Schedule corrective and preventive maintenance, allocate technicians, and
                      review submitted work orders.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
                          isRefresh: true,
                          alsoRefreshUnfiltered: true,
                        })
                      }
                      disabled={isLoadingMaintenance || isRefreshingMaintenance}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isRefreshingMaintenance ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                    <Motion.button
                      type="button"
                      onClick={openCreateMaintModal}
                      whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <Plus className="h-4 w-4" />
                      Create Maintenance Task
                    </Motion.button>
                  </div>
                </div>

                {isLoadingMaintenance && !hasFetchedMaintenance ? (
                  <MaintenanceLoadingSkeleton />
                ) : maintenanceFetchError && !hasFetchedMaintenance ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/90 p-8 text-center">
                    <AlertCircle className="mx-auto h-10 w-10 text-[#F87171]" />
                    <h2 className="mt-3 font-display text-lg font-bold text-[#F1F5F9]">
                      Unable to Load Maintenance Tasks
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">{maintenanceFetchError}</p>
                    <button
                      type="button"
                      onClick={() =>
                        fetchMaintenanceTasksList(buildCurrentMaintBackendFilters(), {
                          alsoRefreshUnfiltered: true,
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
                    {/* 7 Summary Cards (Unfiltered Totals) */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
                      {[
                        {
                          status: 'pending_assignment',
                          label: 'Pending Assignment',
                          value: maintenanceSummaryCounts.pending_assignment,
                          color: '#94A3B8',
                        },
                        {
                          status: 'assigned',
                          label: 'Assigned',
                          value: maintenanceSummaryCounts.assigned,
                          color: '#22D3EE',
                        },
                        {
                          status: 'in_progress',
                          label: 'In Progress',
                          value: maintenanceSummaryCounts.in_progress,
                          color: '#14B8A6',
                        },
                        {
                          status: 'blocked',
                          label: 'Blocked',
                          value: maintenanceSummaryCounts.blocked,
                          color: '#F59E0B',
                        },
                        {
                          status: 'awaiting_review',
                          label: 'Awaiting Review',
                          value: maintenanceSummaryCounts.awaiting_review,
                          color: '#8B5CF6',
                        },
                        {
                          status: 'completed',
                          label: 'Completed',
                          value: maintenanceSummaryCounts.completed,
                          color: '#22C55E',
                        },
                        {
                          status: 'cancelled',
                          label: 'Cancelled',
                          value: maintenanceSummaryCounts.cancelled,
                          color: '#EF4444',
                        },
                      ].map((card) => (
                        <button
                          key={card.status}
                          type="button"
                          onClick={() =>
                            setMaintStatusFilter((prev) =>
                              prev === card.status ? 'all' : card.status
                            )
                          }
                          className={`rounded-xl border p-3.5 text-left transition-colors ${
                            maintStatusFilter === card.status
                              ? 'border-[#22D3EE] bg-[#22D3EE]/10'
                              : 'border-slate-800 bg-[#111C2E]/90 hover:border-slate-700'
                          }`}
                        >
                          <p className="text-[11px] font-medium text-[#94A3B8]">{card.label}</p>
                          <p
                            className="mt-1.5 font-display text-2xl font-bold"
                            style={{ color: card.color }}
                          >
                            {card.value}
                          </p>
                        </button>
                      ))}
                    </div>

                    {/* Filters Toolbar */}
                    <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="relative md:col-span-4">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                          <input
                            type="text"
                            value={maintSearch}
                            onChange={(e) => setMaintSearch(e.target.value)}
                            placeholder="Search by task title, equipment, or asset code..."
                            aria-label="Search maintenance tasks"
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <select
                            aria-label="Filter by maintenance status"
                            value={maintStatusFilter}
                            onChange={(e) => setMaintStatusFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Statuses</option>
                            {MAINTENANCE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <select
                            aria-label="Filter by priority"
                            value={maintPriorityFilter}
                            onChange={(e) => setMaintPriorityFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Priorities</option>
                            {MAINTENANCE_PRIORITY_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <select
                            aria-label="Filter by maintenance type"
                            value={maintTypeFilter}
                            onChange={(e) => setMaintTypeFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Types</option>
                            <option value="corrective">Corrective</option>
                            <option value="preventive">Preventive</option>
                          </select>
                        </div>

                        <div className="md:col-span-2">
                          <select
                            aria-label="Filter by assigned technician"
                            value={maintTechFilter}
                            onChange={(e) => setMaintTechFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Technicians</option>
                            <option value="unassigned">Unassigned Only</option>
                            {eligibleTechnicians.map((tech) => (
                              <option key={tech._id} value={tech._id}>
                                {tech.fullName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
                        <div className="md:col-span-4">
                          <select
                            aria-label="Filter by laboratory"
                            value={maintLabFilter}
                            onChange={(e) => setMaintLabFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Laboratories</option>
                            {laboratories.map((lab) => (
                              <option key={lab._id} value={lab._id}>
                                {lab.name} ({lab.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="md:col-span-4">
                          <select
                            aria-label="Filter by equipment"
                            value={maintEquipmentFilter}
                            onChange={(e) => setMaintEquipmentFilter(e.target.value)}
                            className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Equipment</option>
                            {equipmentList.map((eq) => (
                              <option key={eq._id} value={eq._id}>
                                {eq.name} ({eq.assetCode})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8] md:col-span-4">
                          <span>
                            Showing{' '}
                            <strong className="text-[#F1F5F9]">
                              {filteredMaintenanceTasks.length}
                            </strong>{' '}
                            tasks
                          </span>
                          {hasMaintFilters && (
                            <button
                              type="button"
                              onClick={clearMaintFilters}
                              className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Clear filters
                            </button>
                          )}
                        </div>
                      </div>

                      {maintenanceFetchError && (
                        <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                          {maintenanceFetchError}
                        </div>
                      )}

                      {isLoadingMaintenance || isRefreshingMaintenance ? (
                        <div className="space-y-3 py-2">
                          {Array.from({ length: 3 }).map((_, idx) => (
                            <div
                              key={idx}
                              className="h-16 animate-pulse rounded-xl bg-slate-800/70"
                            />
                          ))}
                        </div>
                      ) : filteredMaintenanceTasks.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-12 text-center">
                          <Wrench className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                          <p className="mt-3 text-sm font-semibold text-[#F1F5F9]">
                            No Maintenance Tasks Found
                          </p>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            {hasMaintFilters
                              ? 'No tasks match your active filters.'
                              : 'Create a maintenance task to start tracking repairs or preventive checks.'}
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[980px] text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-800 font-mono-tech text-[11px] uppercase text-[#94A3B8]">
                                <th className="pb-3 pr-4">Task</th>
                                <th className="pb-3 pr-4">Equipment</th>
                                <th className="pb-3 pr-4">Laboratory</th>
                                <th className="pb-3 pr-4">Type</th>
                                <th className="pb-3 pr-4">Priority</th>
                                <th className="pb-3 pr-4">Technician</th>
                                <th className="pb-3 pr-4">Status</th>
                                <th className="pb-3 pr-4">Due Date</th>
                                <th className="pb-3">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/75">
                              {filteredMaintenanceTasks.map((task) => {
                                const eq = getMaintEquipmentInfo(task);
                                const lab = getMaintLabInfo(task);
                                const techName = getMaintActorDisplayName(task.assignedTechnician);
                                const statusBadge =
                                  MAINTENANCE_STATUS_BADGE_MAP[task.status] ||
                                  MAINTENANCE_STATUS_BADGE_MAP.pending_assignment;
                                const prioBadge =
                                  MAINTENANCE_PRIORITY_BADGE_MAP[task.priority] ||
                                  MAINTENANCE_PRIORITY_BADGE_MAP.medium;
                                const canCancel = ![
                                  'completed',
                                  'cancelled',
                                ].includes(task.status);

                                return (
                                  <tr key={task._id} className="hover:bg-[#080F1C]/50">
                                    <td className="py-3.5 pr-4 font-semibold text-[#F1F5F9]">
                                      {task.title}
                                    </td>
                                    <td className="py-3.5 pr-4">
                                      <p className="text-[#F1F5F9]">{eq.name}</p>
                                      {eq.assetCode && (
                                        <span className="font-mono-tech text-[11px] text-[#22D3EE]">
                                          {eq.assetCode}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#94A3B8]">
                                      {lab.name}
                                      {lab.code ? ` (${lab.code})` : ''}
                                    </td>
                                    <td className="py-3.5 pr-4 capitalize text-[#DDD6FE]">
                                      {task.maintenanceType}
                                    </td>
                                    <td className="py-3.5 pr-4">
                                      <span
                                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${prioBadge.className}`}
                                      >
                                        {prioBadge.label}
                                      </span>
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#94A3B8]">
                                      {techName || 'Unassigned'}
                                    </td>
                                    <td className="py-3.5 pr-4">
                                      <span
                                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${statusBadge.className}`}
                                      >
                                        {statusBadge.label}
                                      </span>
                                    </td>
                                    <td className="py-3.5 pr-4 font-mono-tech text-[#94A3B8]">
                                      {task.dueDate
                                        ? formatTimestampInTimezone(
                                            task.dueDate,
                                            adminCollegeTimezone
                                          )
                                        : '—'}
                                    </td>
                                    <td className="py-3.5">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => openMaintTaskDetails(task._id)}
                                          className="rounded-lg border border-slate-700 bg-[#080F1C] px-2.5 py-1 text-[11px] text-[#F1F5F9] hover:border-[#22D3EE]/50"
                                        >
                                          Details
                                        </button>
                                        {task.status === 'pending_assignment' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openAssignTechnicianModal(task, 'assign')
                                            }
                                            className="rounded-lg bg-[#22D3EE] px-2.5 py-1 text-[11px] font-semibold text-[#080F1C]"
                                          >
                                            Assign
                                          </button>
                                        )}
                                        {task.status === 'assigned' && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openAssignTechnicianModal(task, 'reassign')
                                            }
                                            className="rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/12 px-2.5 py-1 text-[11px] font-medium text-[#22D3EE]"
                                          >
                                            Reassign
                                          </button>
                                        )}
                                        {task.status === 'awaiting_review' && (
                                          <button
                                            type="button"
                                            onClick={() => openReviewMaintModal(task, 'approve')}
                                            className="rounded-lg bg-[#8B5CF6] px-2.5 py-1 text-[11px] font-semibold text-[#F1F5F9]"
                                          >
                                            Review
                                          </button>
                                        )}
                                        {canCancel && (
                                          <button
                                            type="button"
                                            onClick={() => openCancelMaintModal(task)}
                                            className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/12 px-2.5 py-1 text-[11px] font-medium text-[#F87171]"
                                          >
                                            Cancel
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
                      )}
                    </div>
                  </>
                )}
              </Motion.div>
            ) : activeSection === 'spareParts' ? (
              /* ============================================================ */
              /* SPARE-PART REQUESTS SECTION                                  */
              /* ============================================================ */
              <Motion.div
                key="spare-parts-section"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Review technician spare-part requests, approve quantities, and issue approved
                      parts from institutional inventory.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelectSection('inventory')}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                    >
                      <Boxes className="h-3.5 w-3.5" />
                      View Inventory Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        fetchAdminSparePartRequests(
                          {
                            status: sparePartStatusFilter,
                            maintenanceTaskId: sparePartTaskFilter,
                          },
                          { isRefresh: true, alsoRefreshUnfiltered: true }
                        );
                        fetchAdminInventoryItems({ isRefresh: true });
                      }}
                      disabled={isLoadingAdminSpareParts || isRefreshingAdminSpareParts}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          isRefreshingAdminSpareParts ? 'animate-spin' : ''
                        }`}
                      />
                      Refresh
                    </button>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {[
                    {
                      status: 'all',
                      label: 'Total Requests',
                      value: adminSparePartSummaryCounts.total,
                      color: '#F1F5F9',
                    },
                    {
                      status: 'pending',
                      label: 'Pending Review',
                      value: adminSparePartSummaryCounts.pending,
                      color: '#F59E0B',
                    },
                    {
                      status: 'approved',
                      label: 'Approved',
                      value: adminSparePartSummaryCounts.approved,
                      color: '#22D3EE',
                    },
                    {
                      status: 'partially_issued',
                      label: 'Partially Issued',
                      value: adminSparePartSummaryCounts.partially_issued,
                      color: '#8B5CF6',
                    },
                    {
                      status: 'issued',
                      label: 'Issued',
                      value: adminSparePartSummaryCounts.issued,
                      color: '#22C55E',
                    },
                    {
                      status: 'rejected',
                      label: 'Rejected',
                      value: adminSparePartSummaryCounts.rejected,
                      color: '#EF4444',
                    },
                  ].map((card) => (
                    <button
                      key={card.status}
                      type="button"
                      onClick={() =>
                        setSparePartStatusFilter((prev) =>
                          card.status === 'all'
                            ? 'all'
                            : prev === card.status
                            ? 'all'
                            : card.status
                        )
                      }
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        sparePartStatusFilter === card.status && card.status !== 'all'
                          ? 'border-[#22D3EE] bg-[#22D3EE]/10'
                          : 'border-slate-800 bg-[#111C2E]/90 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-[#94A3B8]">{card.label}</p>
                      <p
                        className="mt-1.5 font-display text-2xl font-bold"
                        style={{ color: card.color }}
                      >
                        {card.value}
                      </p>
                    </button>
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
                        placeholder="Search by item name, SKU, maintenance task, or reason..."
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
                        {maintenanceTasks.map((t) => (
                          <option key={t._id} value={t._id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-end md:col-span-1">
                      {hasAdminSparePartFilters && (
                        <button
                          type="button"
                          onClick={clearAdminSparePartFilters}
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
                    <strong className="text-[#F1F5F9]">{filteredAdminSpareParts.length}</strong>{' '}
                    {filteredAdminSpareParts.length === 1 ? 'request' : 'requests'}
                  </div>
                </div>

                {adminSparePartsError && !isLoadingAdminSpareParts && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{adminSparePartsError}</span>
                  </div>
                )}

                {isLoadingAdminSpareParts && !hasFetchedAdminSpareParts ? (
                  <MaintenanceLoadingSkeleton />
                ) : isLoadingAdminSpareParts || isRefreshingAdminSpareParts ? (
                  <div className="space-y-3 py-2">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="h-24 animate-pulse rounded-xl bg-slate-800/70" />
                    ))}
                  </div>
                ) : filteredAdminSpareParts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                    <ClipboardCheck className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Spare-Part Requests Found
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {hasAdminSparePartFilters
                        ? 'No requests match your current filters.'
                        : 'Technician spare-part requests will appear here for review and issuance.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredAdminSpareParts.map((req) => {
                      const itemObj =
                        req.inventoryItemId && typeof req.inventoryItemId === 'object'
                          ? req.inventoryItemId
                          : null;
                      const liveInvItem = itemObj?._id
                        ? inventoryByIdMap.get(itemObj._id) || itemObj
                        : null;
                      const taskObj =
                        req.maintenanceTaskId && typeof req.maintenanceTaskId === 'object'
                          ? req.maintenanceTaskId
                          : null;
                      const requesterName = getMaintActorDisplayName(req.requestedBy);
                      const requesterRole =
                        req.requestedBy && typeof req.requestedBy === 'object'
                          ? formatRoleLabel(req.requestedBy.role || 'technician')
                          : 'Technician';
                      const statusBadge = SPARE_PART_STATUS_BADGE_MAP[req.status] || {
                        label: req.status || 'Unknown',
                        className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
                      };
                      const unitLabel = liveInvItem?.unit ? ` ${liveInvItem.unit}` : '';
                      const remainingApproved = Math.max(
                        (req.quantityApproved ?? 0) - (req.quantityIssued ?? 0),
                        0
                      );
                      const canReview = req.status === 'pending';
                      const canIssue =
                        (req.status === 'approved' || req.status === 'partially_issued') &&
                        remainingApproved > 0;

                      return (
                        <div
                          key={req._id}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                                  {liveInvItem?.name || 'Inventory Item'}
                                </h3>
                                {liveInvItem?.sku && (
                                  <span className="font-mono-tech text-xs text-[#22D3EE]">
                                    {liveInvItem.sku}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#94A3B8]">
                                Task:{' '}
                                <span className="font-medium text-[#F1F5F9]">
                                  {taskObj?.title || 'Maintenance Task'}
                                </span>
                                {' • '}
                                Requested by:{' '}
                                <span className="font-medium text-[#F1F5F9]">
                                  {requesterName || requesterRole}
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
                            {(req.status !== 'pending' || (req.quantityApproved ?? 0) > 0) && (
                              <span className="text-[#94A3B8]">
                                Approved:{' '}
                                <strong className="font-mono-tech text-[#22D3EE]">
                                  {req.quantityApproved ?? 0}
                                  {unitLabel}
                                </strong>
                              </span>
                            )}
                            {(req.quantityIssued > 0 ||
                              req.status === 'issued' ||
                              req.status === 'partially_issued') && (
                              <span className="text-[#94A3B8]">
                                Issued:{' '}
                                <strong className="font-mono-tech text-[#4ADE80]">
                                  {req.quantityIssued ?? 0}
                                  {unitLabel}
                                </strong>
                              </span>
                            )}
                            {(req.status === 'approved' || req.status === 'partially_issued') && (
                              <span className="text-[#94A3B8]">
                                Remaining to Issue:{' '}
                                <strong className="font-mono-tech text-[#A78BFA]">
                                  {remainingApproved}
                                  {unitLabel}
                                </strong>
                              </span>
                            )}
                            {typeof liveInvItem?.quantity === 'number' && (
                              <span className="ml-auto font-mono-tech text-[11px] text-[#94A3B8]">
                                Inventory Stock: {liveInvItem.quantity}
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
                              <strong className="text-[#F1F5F9]">Review Notes: </strong>
                              {req.reviewNotes}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
                            <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                              Requested: {formatTimestampInTimezone(req.createdAt, adminCollegeTimezone)}
                              {req.issuedAt
                                ? ` • Last Issued: ${formatTimestampInTimezone(
                                    req.issuedAt,
                                    adminCollegeTimezone
                                  )}`
                                : ''}
                            </span>

                            <div className="flex flex-wrap items-center gap-2">
                              {canReview && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openReviewSparePartModal(req, 'rejected')}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1.5 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openReviewSparePartModal(req, 'approved')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#4ADE80]"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                </>
                              )}

                              {canIssue && (
                                <button
                                  type="button"
                                  onClick={() => openIssueSparePartModal(req)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  Issue Parts
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'inventory' ? (
              /* ============================================================ */
              /* INVENTORY SECTION (READ-ONLY STOCK REFLECTION)               */
              /* ============================================================ */
              <Motion.div
                key="inventory-section"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Live institutional inventory stock quantities. Stock deductions are handled
                      automatically by the backend when approved spare parts are issued.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchAdminInventoryItems({ isRefresh: true })}
                    disabled={isLoadingInventory || isRefreshingInventory}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRefreshingInventory ? 'animate-spin' : ''}`}
                    />
                    Refresh Stock
                  </button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    {
                      label: 'Total Items',
                      value: inventorySummaryCounts.total,
                      color: '#F1F5F9',
                    },
                    {
                      label: 'Active Items',
                      value: inventorySummaryCounts.active,
                      color: '#14B8A6',
                    },
                    {
                      label: 'Low Stock Alerts',
                      value: inventorySummaryCounts.lowStock,
                      color: '#F59E0B',
                    },
                    {
                      label: 'Inactive Items',
                      value: inventorySummaryCounts.inactive,
                      color: '#94A3B8',
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="rounded-xl border border-slate-800/90 bg-[#111C2E]/90 p-4"
                    >
                      <span className="text-xs font-medium text-[#94A3B8]">{card.label}</span>
                      <p
                        className="mt-2 font-display text-2xl font-bold"
                        style={{ color: card.color }}
                      >
                        {card.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Search & Filters */}
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
                    <div className="relative md:col-span-5">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        type="text"
                        value={invSearch}
                        onChange={(e) => setInvSearch(e.target.value)}
                        placeholder="Search by item name, SKU, manufacturer, or location..."
                        aria-label="Search inventory items"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-3">
                      <select
                        aria-label="Filter by inventory category"
                        value={invCategoryFilter}
                        onChange={(e) => setInvCategoryFilter(e.target.value)}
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

                    <div className="md:col-span-2">
                      <select
                        aria-label="Filter by active status"
                        value={invStatusFilter}
                        onChange={(e) => setInvStatusFilter(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      >
                        <option value="all">All Statuses</option>
                        <option value="active">Active Only</option>
                        <option value="inactive">Inactive Only</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2 md:col-span-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#F1F5F9]">
                        <input
                          type="checkbox"
                          checked={invLowStockOnly}
                          onChange={(e) => setInvLowStockOnly(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-600 bg-[#080F1C] text-[#22D3EE]"
                        />
                        Low stock
                      </label>
                      {hasInventoryFilters && (
                        <button
                          type="button"
                          onClick={clearInventoryFilters}
                          className="text-xs text-[#22D3EE] hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {inventoryFetchError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{inventoryFetchError}</span>
                  </div>
                )}

                {isLoadingInventory && !hasFetchedInventory ? (
                  <MaintenanceLoadingSkeleton />
                ) : filteredInventoryItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                    <Boxes className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Inventory Items Found
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {hasInventoryFilters
                        ? 'No inventory items match your active filters.'
                        : 'No inventory items are currently recorded for this institution.'}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-5 overflow-x-auto">
                    <table className="w-full min-w-[840px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 font-mono-tech text-[11px] uppercase text-[#94A3B8]">
                          <th className="pb-3 pr-4">Item Name</th>
                          <th className="pb-3 pr-4">SKU</th>
                          <th className="pb-3 pr-4">Category</th>
                          <th className="pb-3 pr-4">Current Stock</th>
                          <th className="pb-3 pr-4">Min. Level</th>
                          <th className="pb-3 pr-4">Storage Location</th>
                          <th className="pb-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/75">
                        {filteredInventoryItems.map((item) => {
                          const isLow = (item.quantity ?? 0) <= (item.minimumStockLevel ?? 0);
                          return (
                            <tr key={item._id} className="hover:bg-[#080F1C]/50">
                              <td className="py-3.5 pr-4">
                                <p className="font-semibold text-[#F1F5F9]">{item.name}</p>
                                {item.manufacturer && (
                                  <span className="text-[11px] text-[#94A3B8]">
                                    {item.manufacturer}
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 pr-4 font-mono-tech text-[#22D3EE]">
                                {item.sku}
                              </td>
                              <td className="py-3.5 pr-4 text-[#94A3B8]">
                                {INVENTORY_CATEGORY_LABELS[item.category] || item.category}
                              </td>
                              <td className="py-3.5 pr-4">
                                <span
                                  className={`font-mono-tech font-semibold ${
                                    isLow ? 'text-[#FBBF24]' : 'text-[#4ADE80]'
                                  }`}
                                >
                                  {item.quantity ?? 0} {item.unit}
                                </span>
                                {isLow && item.isActive && (
                                  <span className="ml-2 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] text-[#FBBF24]">
                                    Low
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 pr-4 font-mono-tech text-[#94A3B8]">
                                {item.minimumStockLevel ?? 0} {item.unit}
                              </td>
                              <td className="py-3.5 pr-4 text-[#94A3B8]">
                                {item.storageLocation || '—'}
                              </td>
                              <td className="py-3.5">
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${
                                    item.isActive
                                      ? 'border-[#14B8A6]/40 bg-[#14B8A6]/15 text-[#2DD4BF]'
                                      : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                                  }`}
                                >
                                  {item.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Motion.div>
            ) : activeSection === 'procurement' ? (
              /* ============================================================ */
              /* PROCUREMENT REQUESTS SECTION (ADMINISTRATOR)                 */
              /* ============================================================ */
              <Motion.div
                key="procurement-section"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Review lab assistant procurement requests, approve replenishment quantities,
                      and record received stock into institutional inventory.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSelectSection('inventory')}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                    >
                      <Boxes className="h-3.5 w-3.5" />
                      View Inventory Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        fetchAdminProcurementRequests(
                          { status: procurementStatusFilter },
                          { isRefresh: true, alsoRefreshUnfiltered: true }
                        );
                        fetchAdminInventoryItems({ isRefresh: true });
                        fetchAdminLowStockItems();
                      }}
                      disabled={isLoadingAdminProcurements || isRefreshingAdminProcurements}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          isRefreshingAdminProcurements ? 'animate-spin' : ''
                        }`}
                      />
                      Refresh
                    </button>
                  </div>
                </div>

                {adminLowStockItems.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-3 text-xs">
                    <div className="flex items-center gap-2 text-[#FBBF24]">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        <strong>{adminLowStockItems.length}</strong> active inventory{' '}
                        {adminLowStockItems.length === 1 ? 'item is' : 'items are'} currently at or
                        below minimum stock levels.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setInvLowStockOnly(true);
                        handleSelectSection('inventory');
                      }}
                      className="font-semibold text-[#FBBF24] hover:underline"
                    >
                      Inspect Low-Stock Items
                    </button>
                  </div>
                )}

                {/* Summary Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
                  {[
                    {
                      status: 'all',
                      label: 'Total Requests',
                      value: adminProcurementSummaryCounts.total,
                      color: '#F1F5F9',
                    },
                    {
                      status: 'pending',
                      label: 'Pending',
                      value: adminProcurementSummaryCounts.pending,
                      color: '#F59E0B',
                    },
                    {
                      status: 'approved',
                      label: 'Approved',
                      value: adminProcurementSummaryCounts.approved,
                      color: '#22D3EE',
                    },
                    {
                      status: 'ordered',
                      label: 'Ordered',
                      value: adminProcurementSummaryCounts.ordered,
                      color: '#38BDF8',
                    },
                    {
                      status: 'partially_received',
                      label: 'Part. Received',
                      value: adminProcurementSummaryCounts.partially_received,
                      color: '#8B5CF6',
                    },
                    {
                      status: 'received',
                      label: 'Received',
                      value: adminProcurementSummaryCounts.received,
                      color: '#22C55E',
                    },
                    {
                      status: 'rejected',
                      label: 'Rejected',
                      value: adminProcurementSummaryCounts.rejected,
                      color: '#EF4444',
                    },
                  ].map((card) => (
                    <button
                      key={card.status}
                      type="button"
                      onClick={() =>
                        setProcurementStatusFilter((prev) =>
                          card.status === 'all'
                            ? 'all'
                            : prev === card.status
                            ? 'all'
                            : card.status
                        )
                      }
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        procurementStatusFilter === card.status && card.status !== 'all'
                          ? 'border-[#22D3EE] bg-[#22D3EE]/10'
                          : 'border-slate-800 bg-[#111C2E]/90 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-[11px] font-medium text-[#94A3B8]">{card.label}</p>
                      <p
                        className="mt-1.5 font-display text-2xl font-bold"
                        style={{ color: card.color }}
                      >
                        {card.value}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Filters Toolbar */}
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="relative md:col-span-7">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                      <input
                        type="text"
                        value={procurementSearch}
                        onChange={(e) => setProcurementSearch(e.target.value)}
                        placeholder="Search by item name, SKU, lab assistant, reason, or review notes..."
                        aria-label="Search procurement requests"
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 py-2 pl-9 pr-3 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/55 focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="md:col-span-3">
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
                      {hasAdminProcurementFilters && (
                        <button
                          type="button"
                          onClick={clearAdminProcurementFilters}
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
                      {filteredAdminProcurements.length}
                    </strong>{' '}
                    {filteredAdminProcurements.length === 1 ? 'request' : 'requests'}
                  </div>
                </div>

                {adminProcurementsError && !isLoadingAdminProcurements && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{adminProcurementsError}</span>
                  </div>
                )}

                {isLoadingAdminProcurements && !hasFetchedAdminProcurements ? (
                  <MaintenanceLoadingSkeleton />
                ) : isLoadingAdminProcurements || isRefreshingAdminProcurements ? (
                  <div className="space-y-3 py-2">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="h-24 animate-pulse rounded-xl bg-slate-800/70" />
                    ))}
                  </div>
                ) : filteredAdminProcurements.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111C2E]/70 p-12 text-center">
                    <ShoppingCart className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                    <h2 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                      No Procurement Requests Found
                    </h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">
                      {hasAdminProcurementFilters
                        ? 'No procurement requests match your current filters.'
                        : 'Lab assistant replenishment requests will appear here for approval and stock receiving.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredAdminProcurements.map((req) => {
                      const itemObj =
                        req.inventoryItemId && typeof req.inventoryItemId === 'object'
                          ? req.inventoryItemId
                          : null;
                      const liveInvItem = itemObj?._id
                        ? inventoryByIdMap.get(itemObj._id) || itemObj
                        : itemObj;
                      const requesterName = getMaintActorDisplayName(req.requestedBy);
                      const requesterRole =
                        req.requestedBy && typeof req.requestedBy === 'object'
                          ? formatRoleLabel(req.requestedBy.role || 'lab_assistant')
                          : 'Lab Assistant';
                      const statusBadge = PROCUREMENT_STATUS_BADGE_MAP[req.status] || {
                        label: req.status || 'Unknown',
                        className: 'bg-slate-700/45 text-slate-300 border-slate-600/60',
                      };
                      const unitLabel = liveInvItem?.unit ? ` ${liveInvItem.unit}` : '';
                      const categoryLabel = liveInvItem?.category
                        ? INVENTORY_CATEGORY_LABELS[liveInvItem.category] || liveInvItem.category
                        : null;
                      const remainingApproved = Math.max(
                        (req.quantityApproved ?? 0) - (req.quantityReceived ?? 0),
                        0
                      );
                      const canReview = req.status === 'pending';
                      const canReceive =
                        ['approved', 'ordered', 'partially_received'].includes(req.status) &&
                        remainingApproved > 0;

                      return (
                        <div
                          key={req._id}
                          className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-base font-bold text-[#F1F5F9]">
                                  {liveInvItem?.name || 'Inventory Item'}
                                </h3>
                                {liveInvItem?.sku && (
                                  <span className="font-mono-tech text-xs text-[#22D3EE]">
                                    {liveInvItem.sku}
                                  </span>
                                )}
                                {categoryLabel && (
                                  <span className="rounded-md border border-slate-700 bg-[#080F1C]/80 px-2 py-0.5 text-[11px] text-[#94A3B8]">
                                    {categoryLabel}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#94A3B8]">
                                Requested by:{' '}
                                <span className="font-medium text-[#F1F5F9]">
                                  {requesterName
                                    ? `${requesterName} (${requesterRole})`
                                    : requesterRole}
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
                            {['approved', 'ordered', 'partially_received'].includes(req.status) && (
                              <span className="text-[#94A3B8]">
                                Remaining:{' '}
                                <strong className="font-mono-tech text-[#A78BFA]">
                                  {remainingApproved}
                                  {unitLabel}
                                </strong>
                              </span>
                            )}
                            {typeof liveInvItem?.quantity === 'number' && (
                              <span className="ml-auto font-mono-tech text-[11px] text-[#94A3B8]">
                                Current Stock: {liveInvItem.quantity}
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
                              <strong className="text-[#F1F5F9]">Review Notes: </strong>
                              {req.reviewNotes}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
                            <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                              Created:{' '}
                              {formatTimestampInTimezone(req.createdAt, adminCollegeTimezone)}
                              {req.reviewedAt
                                ? ` • Reviewed: ${formatTimestampInTimezone(
                                    req.reviewedAt,
                                    adminCollegeTimezone
                                  )}`
                                : ''}
                            </span>

                            <div className="flex flex-wrap items-center gap-2">
                              {canReview && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openReviewProcurementModal(req, 'rejected')}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-3 py-1.5 text-xs font-semibold text-[#F87171] hover:bg-[#EF4444]/25"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openReviewProcurementModal(req, 'approved')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#4ADE80]"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve
                                  </button>
                                </>
                              )}

                              {canReceive && (
                                <button
                                  type="button"
                                  onClick={() => openReceiveStockModal(req)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                                >
                                  <Boxes className="h-3.5 w-3.5" />
                                  Receive Stock
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Motion.div>
            ) : activeSection !== 'students' ? (
              <ComingSoonSection
                section={activeSectionMeta}
                collegeName={college?.name}
                onNavigateToOverview={() => handleSelectSection('overview')}
              />
            ) : (
              <Motion.div
                key="students-section"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                {/* Section Title & Refresh Action */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#94A3B8]">
                      Review student registrations, verify eligibility, and manage active campus
                      laboratory memberships.
                    </p>
                  </div>
                  <Motion.button
                    type="button"
                    onClick={() => fetchStudents({ isRefresh: true })}
                    disabled={isLoadingStudents || isRefreshing}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E] px-4 py-2 text-xs sm:text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {isRefreshing ? 'Refreshing...' : 'Refresh'}
                  </Motion.button>
                </div>

                {/* Loading / Error / Content States */}
                {isLoadingStudents ? (
                  <StudentLoadingSkeleton />
                ) : fetchError ? (
                  <div className="rounded-2xl border border-[#EF4444]/40 bg-[#111C2E]/90 p-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15">
                      <AlertTriangle className="h-6 w-6 text-[#EF4444]" />
                    </div>
                    <h2 className="mt-4 font-display text-lg font-bold text-[#F1F5F9]">
                      Unable to Load Students
                    </h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">{fetchError}</p>
                    <Motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => fetchStudents()}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-5 py-2.5 text-sm font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Retry
                    </Motion.button>
                  </div>
                ) : (
                  <>
                    {/* 5 Summary Cards (Computed from Complete Student List) */}
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
                      {[
                        {
                          label: 'Total Students',
                          value: summaryCounts.total,
                          color: '#F1F5F9',
                          icon: Users,
                        },
                        {
                          label: 'Pending Registrations',
                          value: summaryCounts.pending,
                          color: '#F59E0B',
                          icon: Clock,
                        },
                        {
                          label: 'Active Students',
                          value: summaryCounts.active,
                          color: '#22C55E',
                          icon: UserCheck,
                        },
                        {
                          label: 'Suspended Students',
                          value: summaryCounts.suspended,
                          color: '#F97316',
                          icon: ShieldOff,
                        },
                        {
                          label: 'Rejected Students',
                          value: summaryCounts.rejected,
                          color: '#EF4444',
                          icon: XCircle,
                        },
                      ].map((card) => {
                        const Icon = card.icon;
                        return (
                          <Motion.div
                            key={card.label}
                            whileHover={{ y: -2 }}
                            className="rounded-xl border border-slate-800/90 bg-[#111C2E]/90 p-4 transition-colors hover:border-slate-700"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-[#94A3B8]">
                                {card.label}
                              </span>
                              <Icon className="h-4 w-4 shrink-0" style={{ color: card.color }} />
                            </div>
                            <p
                              className="mt-2 font-display text-2xl font-bold"
                              style={{ color: card.color }}
                            >
                              {card.value}
                            </p>
                          </Motion.div>
                        );
                      })}
                    </div>

                    {/* Search & Filter Toolbar */}
                    <div className="rounded-2xl border border-slate-800/90 bg-[#111C2E]/90 p-4 sm:p-5 space-y-5">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        {/* Search Input */}
                        <div className="relative flex-1">
                          <Search
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            aria-label="Search students by name, email or enrollment number"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by name, institutional email, or enrollment number..."
                            className="w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/90 py-2.5 pl-10 pr-4 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/60 focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20"
                          />
                        </div>

                        {/* Filters */}
                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            aria-label="Filter by membership status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            {STATUS_FILTERS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <select
                            aria-label="Filter by department"
                            value={departmentFilter}
                            onChange={(e) => setDepartmentFilter(e.target.value)}
                            className="rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                          >
                            <option value="all">All Departments</option>
                            {departmentOptions.map((dept) => (
                              <option key={dept} value={dept}>
                                {dept}
                              </option>
                            ))}
                          </select>

                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={clearFilters}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-xs font-medium text-[#22D3EE] transition-colors hover:border-[#22D3EE]/60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Clear Filters
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Empty States vs Student List */}
                      {students.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                          <GraduationCap className="mx-auto h-10 w-10 text-[#94A3B8]/60" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Student Registrations Found
                          </h3>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            When students register using your institution’s college code, they will
                            appear here for review.
                          </p>
                        </div>
                      ) : filteredStudents.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 py-14 px-4 text-center">
                          <Search className="mx-auto h-9 w-9 text-[#94A3B8]/60" />
                          <h3 className="mt-3 font-display text-base font-semibold text-[#F1F5F9]">
                            No Matching Students
                          </h3>
                          <p className="mt-1 text-xs text-[#94A3B8]">
                            No student memberships match your current search or filter criteria.
                          </p>
                          <button
                            type="button"
                            onClick={clearFilters}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 py-2 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
                          >
                            Clear Filters
                          </button>
                        </div>
                      ) : (
                        <>
                          {/* Desktop / Tablet Responsive Table */}
                          <div className="hidden md:block overflow-x-auto">
                            <table className="w-full min-w-[960px] text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-800 text-[11px] font-mono-tech uppercase tracking-wider text-[#94A3B8]">
                                  <th className="pb-3 pr-4">Student Name</th>
                                  <th className="pb-3 pr-4">Institutional Email</th>
                                  <th className="pb-3 pr-4">Enrollment No.</th>
                                  <th className="pb-3 pr-4">Department</th>
                                  <th className="pb-3 pr-4">Grad. Year</th>
                                  <th className="pb-3 pr-4">Email Verification</th>
                                  <th className="pb-3 pr-4">Membership Status</th>
                                  <th className="pb-3 pr-4">Registered</th>
                                  <th className="pb-3">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/75">
                                {filteredStudents.map((student) => (
                                  <tr
                                    key={student._id}
                                    className="transition-colors hover:bg-[#080F1C]/55"
                                  >
                                    <td className="py-3.5 pr-4 font-semibold text-[#F1F5F9]">
                                      <div>{getStudentName(student)}</div>
                                      {student.userId && student.userId.isActive === false && (
                                        <span className="mt-0.5 inline-block text-[10px] font-normal text-[#FCA5A5]">
                                          Account Inactive
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#94A3B8]">
                                      {getStudentEmail(student)}
                                    </td>
                                    <td className="py-3.5 pr-4 font-mono-tech text-[#F1F5F9]">
                                      {student.enrollmentNumber || '—'}
                                    </td>
                                    <td className="py-3.5 pr-4 text-[#94A3B8]">
                                      {student.department || '—'}
                                    </td>
                                    <td className="py-3.5 pr-4 font-mono-tech text-[#94A3B8]">
                                      {student.graduationYear ?? '—'}
                                    </td>
                                    <td className="py-3.5 pr-4">
                                      <EmailVerificationBadge userObj={student.userId} />
                                    </td>
                                    <td className="py-3.5 pr-4">
                                      <MembershipStatusBadge status={student.status} />
                                    </td>
                                    <td className="py-3.5 pr-4 whitespace-nowrap text-[#94A3B8]">
                                      {formatDate(student.createdAt)}
                                    </td>
                                    <td className="py-3.5">{renderStudentActions(student)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Mobile Card View */}
                          <div className="space-y-3 md:hidden">
                            {filteredStudents.map((student) => (
                              <div
                                key={student._id}
                                className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-4 space-y-3"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-sm text-[#F1F5F9]">
                                      {getStudentName(student)}
                                    </p>
                                    <p className="truncate text-xs text-[#94A3B8]">
                                      {getStudentEmail(student)}
                                    </p>
                                  </div>
                                  <MembershipStatusBadge status={student.status} />
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-xs border-y border-slate-800/80 py-2.5">
                                  <div>
                                    <span className="text-[10px] text-[#94A3B8]">Enrollment</span>
                                    <p className="font-mono-tech text-[#F1F5F9]">
                                      {student.enrollmentNumber || '—'}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-[#94A3B8]">Department</span>
                                    <p className="text-[#F1F5F9]">{student.department || '—'}</p>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-[#94A3B8]">Grad. Year</span>
                                    <p className="font-mono-tech text-[#94A3B8]">
                                      {student.graduationYear ?? '—'}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-[#94A3B8]">Email Status</span>
                                    <div className="mt-0.5">
                                      <EmailVerificationBadge userObj={student.userId} />
                                    </div>
                                  </div>
                                </div>

                                <div>{renderStudentActions(student, true)}</div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
              </Motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* ==================================================================== */}
      {/* Confirmation Modal for Membership Actions                            */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {confirmAction && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-action-title"
              className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `${ACTION_CONFIG[confirmAction.actionType].accent}50`,
                    backgroundColor: `${ACTION_CONFIG[confirmAction.actionType].accent}18`,
                  }}
                >
                  <ShieldAlert
                    className="h-5 w-5"
                    style={{ color: ACTION_CONFIG[confirmAction.actionType].accent }}
                  />
                </div>
                <button
                  type="button"
                  disabled={Boolean(mutatingId)}
                  onClick={() => setConfirmAction(null)}
                  aria-label="Close confirmation dialog"
                  className="rounded-lg p-1 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h2
                id="confirm-action-title"
                className="mt-4 font-display text-lg font-bold text-[#F1F5F9]"
              >
                {ACTION_CONFIG[confirmAction.actionType].title}
              </h2>

              <p className="mt-2 text-xs text-[#94A3B8]">
                Target {ACTION_CONFIG[confirmAction.actionType].targetKind}:{' '}
                <span className="font-semibold text-[#F1F5F9]">
                  {ACTION_CONFIG[confirmAction.actionType].domain === 'invitation'
                    ? confirmAction.target.email
                    : ACTION_CONFIG[confirmAction.actionType].domain === 'laboratory' ||
                      ACTION_CONFIG[confirmAction.actionType].domain === 'equipment'
                    ? confirmAction.target.name
                    : getStudentName(confirmAction.target)}
                </span>{' '}
                {ACTION_CONFIG[confirmAction.actionType].domain === 'invitation'
                  ? `(${formatRoleLabel(confirmAction.target.role)})`
                  : ACTION_CONFIG[confirmAction.actionType].domain === 'laboratory'
                  ? `(${confirmAction.target.code})`
                  : ACTION_CONFIG[confirmAction.actionType].domain === 'equipment'
                  ? `(${confirmAction.target.assetCode})`
                  : `(${
                      confirmAction.target.enrollmentNumber ||
                      getStudentEmail(confirmAction.target)
                    })`}
              </p>

              <p className="mt-3 rounded-xl border border-slate-800 bg-[#080F1C]/85 p-3.5 text-xs leading-relaxed text-[#94A3B8]">
                {ACTION_CONFIG[confirmAction.actionType].consequence}
              </p>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={Boolean(mutatingId)}
                  onClick={() => setConfirmAction(null)}
                  className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs sm:text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(mutatingId)}
                  onClick={handleConfirmMutation}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-65 ${
                    ACTION_CONFIG[confirmAction.actionType].buttonClass
                  }`}
                >
                  {mutatingId ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    ACTION_CONFIG[confirmAction.actionType].confirmLabel
                  )}
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Student Details Dialog                                               */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailStudent && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="student-details-title"
              className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#22D3EE]">
                    Student Membership Record
                  </span>
                  <h2
                    id="student-details-title"
                    className="mt-1 font-display text-xl font-bold text-[#F1F5F9]"
                  >
                    {getStudentName(detailStudent)}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">{getStudentEmail(detailStudent)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailStudent(null)}
                  aria-label="Close student details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Membership Status</span>
                  <div className="mt-1">
                    <MembershipStatusBadge status={detailStudent.status} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Email Verification</span>
                  <div className="mt-1">
                    <EmailVerificationBadge userObj={detailStudent.userId} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Enrollment Number</span>
                  <p className="mt-1 font-mono-tech font-medium text-[#F1F5F9]">
                    {detailStudent.enrollmentNumber || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Department</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {detailStudent.department || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Graduation Year</span>
                  <p className="mt-1 font-mono-tech font-medium text-[#F1F5F9]">
                    {detailStudent.graduationYear ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Account Status</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {!detailStudent.userId
                      ? 'Unavailable'
                      : detailStudent.userId.isActive === false
                      ? 'Inactive'
                      : 'Active'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Registration Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailStudent.createdAt)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Joined / Approved Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailStudent.joinedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1">{renderStudentActions(detailStudent)}</div>
                <button
                  type="button"
                  onClick={() => setDetailStudent(null)}
                  className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                >
                  Close
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Invite Staff Dialog                                                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {inviteModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="invite-staff-title"
              className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12">
                    <UserPlus className="h-5 w-5 text-[#22D3EE]" />
                  </div>
                  <div>
                    <h2
                      id="invite-staff-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Invite Staff Member
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Send an invitation for {college?.name || 'your institution'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSendingInvite}
                  onClick={closeInviteModal}
                  aria-label="Close invite dialog"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {inviteResultNotice && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/10 p-3.5 text-xs text-[#FDE68A]"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <div>
                    <p className="font-semibold text-[#F1F5F9]">{inviteResultNotice.title}</p>
                    <p className="mt-1 leading-relaxed">{inviteResultNotice.message}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSendInvitation} noValidate className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="invite-staff-email"
                    className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                  >
                    Institutional Email
                  </label>
                  <div className="mt-1.5 relative flex items-center rounded-xl border border-slate-700/80 bg-[#080F1C]/90 focus-within:border-[#22D3EE] focus-within:ring-2 focus-within:ring-[#22D3EE]/20">
                    <Mail className="ml-3.5 h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    <input
                      id="invite-staff-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => {
                        setInviteEmail(e.target.value);
                        if (inviteFormError) setInviteFormError('');
                      }}
                      placeholder={
                        college?.emailDomain
                          ? `staff@${college.emailDomain}`
                          : 'faculty@university.edu'
                      }
                      className="w-full bg-transparent px-3 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="invite-staff-role"
                    className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                  >
                    Staff Role
                  </label>
                  <select
                    id="invite-staff-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20"
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                {inviteFormError && (
                  <p
                    role="alert"
                    className="flex items-start gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                    <span>{inviteFormError}</span>
                  </p>
                )}

                <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs text-[#94A3B8]">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                  <p className="leading-relaxed">
                    The invitation link remains valid for{' '}
                    <span className="font-medium text-[#F1F5F9]">24 hours</span>. The recipient
                    must complete account registration and verify their email address before
                    gaining access.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSendingInvite}
                    onClick={closeInviteModal}
                    className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs sm:text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingInvite}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8] disabled:opacity-65"
                  >
                    {isSendingInvite ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending Invitation...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Send Invitation
                      </>
                    )}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Staff Member Details Dialog                                          */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailStaff && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="staff-details-title"
              className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#22D3EE]">
                    Staff Membership Record
                  </span>
                  <h2
                    id="staff-details-title"
                    className="mt-1 font-display text-xl font-bold text-[#F1F5F9]"
                  >
                    {getStudentName(detailStaff)}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">{getStudentEmail(detailStaff)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailStaff(null)}
                  aria-label="Close staff details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Assigned Role</span>
                  <p className="mt-1 font-semibold text-[#DDD6FE]">
                    {formatRoleLabel(detailStaff.role)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Membership Status</span>
                  <div className="mt-1">
                    <MembershipStatusBadge status={detailStaff.status} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Email Verification</span>
                  <div className="mt-1">
                    <EmailVerificationBadge userObj={detailStaff.userId} />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Account Status</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {!detailStaff.userId
                      ? 'Unavailable'
                      : detailStaff.userId.isActive === false
                      ? 'Inactive'
                      : 'Active'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Joined Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailStaff.joinedAt)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Created Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailStaff.createdAt)}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1">{renderStaffActions(detailStaff)}</div>
                <button
                  type="button"
                  onClick={() => setDetailStaff(null)}
                  className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                >
                  Close
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Invitation Details Dialog                                            */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailInvitation && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="invitation-details-title"
              className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8B5CF6]">
                    Staff Invitation Record
                  </span>
                  <h2
                    id="invitation-details-title"
                    className="mt-1 font-display text-lg font-bold text-[#F1F5F9] break-all"
                  >
                    {detailInvitation.email || '—'}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Assigned Role: {formatRoleLabel(detailInvitation.role)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailInvitation(null)}
                  aria-label="Close invitation details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Invitation Status</span>
                  <div className="mt-1">
                    <InvitationStatusBadge
                      status={getEffectiveInvitationStatus(detailInvitation)}
                    />
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Invited By</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {getPopulatedUserDisplay(detailInvitation.invitedBy)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Created Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailInvitation.createdAt)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Expiry Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailInvitation.expiresAt)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Accepted By</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {getPopulatedUserDisplay(detailInvitation.acceptedBy)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Accepted Date</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatDate(detailInvitation.acceptedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1">
                  {canRevokeInvitation(detailInvitation) && (
                    <button
                      type="button"
                      disabled={Boolean(mutatingId)}
                      onClick={() => openActionConfirm(detailInvitation, 'revokeInvitation')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 px-3.5 py-2 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/25 disabled:opacity-50"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Revoke Invitation
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDetailInvitation(null)}
                  className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                >
                  Close
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Create / Edit Laboratory Modal                                       */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {labFormModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="lab-form-title"
              className="my-8 w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12">
                    <FlaskConical className="h-5 w-5 text-[#22D3EE]" />
                  </div>
                  <div>
                    <h2
                      id="lab-form-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      {editingLab ? 'Edit Laboratory' : 'Add New Laboratory'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {editingLab
                        ? `Updating ${editingLab.name} (${editingLab.code})`
                        : `Register a laboratory under ${college?.name || 'your institution'}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSavingLab}
                  onClick={closeLabFormModal}
                  aria-label="Close laboratory form"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {labFormSubmitError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                  <span>{labFormSubmitError}</span>
                </div>
              )}

              <form onSubmit={handleSaveLaboratory} noValidate className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lab-name"
                      className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                    >
                      Laboratory Name
                    </label>
                    <input
                      id="lab-name"
                      type="text"
                      value={labForm.name}
                      onChange={(e) => handleLabFieldChange('name', e.target.value)}
                      placeholder="e.g., Computer Science Lab 1"
                      aria-invalid={Boolean(labFormErrors.name)}
                      className={`mt-1.5 w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
                        labFormErrors.name
                          ? 'border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20'
                          : 'border-slate-700/80 focus:border-[#22D3EE] focus:ring-2 focus:ring-[#22D3EE]/20'
                      }`}
                    />
                    {labFormErrors.name && (
                      <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                        {labFormErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lab-code"
                      className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                    >
                      Laboratory Code
                    </label>
                    <input
                      id="lab-code"
                      type="text"
                      value={labForm.code}
                      onChange={(e) => handleLabFieldChange('code', e.target.value.toUpperCase())}
                      placeholder="e.g., CS-LAB-01"
                      aria-invalid={Boolean(labFormErrors.code)}
                      className={`mt-1.5 w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-2.5 font-mono-tech text-sm uppercase text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
                        labFormErrors.code
                          ? 'border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20'
                          : 'border-slate-700/80 focus:border-[#22D3EE] focus:ring-2 focus:ring-[#22D3EE]/20'
                      }`}
                    />
                    {labFormErrors.code && (
                      <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                        {labFormErrors.code}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lab-department"
                      className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                    >
                      Department
                    </label>
                    <input
                      id="lab-department"
                      type="text"
                      value={labForm.department}
                      onChange={(e) => handleLabFieldChange('department', e.target.value)}
                      placeholder="e.g., Computer Science"
                      aria-invalid={Boolean(labFormErrors.department)}
                      className={`mt-1.5 w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
                        labFormErrors.department
                          ? 'border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20'
                          : 'border-slate-700/80 focus:border-[#22D3EE] focus:ring-2 focus:ring-[#22D3EE]/20'
                      }`}
                    />
                    {labFormErrors.department && (
                      <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                        {labFormErrors.department}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lab-location"
                      className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                    >
                      Location
                    </label>
                    <input
                      id="lab-location"
                      type="text"
                      value={labForm.location}
                      onChange={(e) => handleLabFieldChange('location', e.target.value)}
                      placeholder="e.g., CSE Building, First Floor"
                      aria-invalid={Boolean(labFormErrors.location)}
                      className={`mt-1.5 w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
                        labFormErrors.location
                          ? 'border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20'
                          : 'border-slate-700/80 focus:border-[#22D3EE] focus:ring-2 focus:ring-[#22D3EE]/20'
                      }`}
                    />
                    {labFormErrors.location && (
                      <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                        {labFormErrors.location}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lab-type"
                      className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                    >
                      Laboratory Type
                    </label>
                    <select
                      id="lab-type"
                      value={labForm.type}
                      onChange={(e) => handleLabFieldChange('type', e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none focus:ring-2 focus:ring-[#22D3EE]/20"
                    >
                      {LAB_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {labFormErrors.type && (
                      <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                        {labFormErrors.type}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="lab-capacity"
                      className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                    >
                      Seating Capacity
                    </label>
                    <input
                      id="lab-capacity"
                      type="number"
                      min="1"
                      step="1"
                      value={labForm.capacity}
                      onChange={(e) => handleLabFieldChange('capacity', e.target.value)}
                      placeholder="e.g., 60"
                      aria-invalid={Boolean(labFormErrors.capacity)}
                      className={`mt-1.5 w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
                        labFormErrors.capacity
                          ? 'border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20'
                          : 'border-slate-700/80 focus:border-[#22D3EE] focus:ring-2 focus:ring-[#22D3EE]/20'
                      }`}
                    />
                    {labFormErrors.capacity && (
                      <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                        {labFormErrors.capacity}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="lab-description"
                    className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8]"
                  >
                    Description <span className="lowercase text-[#94A3B8]/70">(optional)</span>
                  </label>
                  <textarea
                    id="lab-description"
                    rows={3}
                    value={labForm.description}
                    onChange={(e) => handleLabFieldChange('description', e.target.value)}
                    placeholder="e.g., Programming and practical sessions"
                    aria-invalid={Boolean(labFormErrors.description)}
                    className={`mt-1.5 w-full rounded-xl border bg-[#080F1C]/90 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder:text-[#94A3B8]/55 focus:outline-none ${
                      labFormErrors.description
                        ? 'border-[#EF4444] focus:ring-2 focus:ring-[#EF4444]/20'
                        : 'border-slate-700/80 focus:border-[#22D3EE] focus:ring-2 focus:ring-[#22D3EE]/20'
                    }`}
                  />
                  {labFormErrors.description && (
                    <p role="alert" className="mt-1 text-xs text-[#EF4444]">
                      {labFormErrors.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    disabled={isSavingLab}
                    onClick={closeLabFormModal}
                    className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs sm:text-sm font-medium text-[#94A3B8] hover:text-[#F1F5F9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingLab}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8] disabled:opacity-65"
                  >
                    {isSavingLab ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {editingLab ? 'Saving Changes...' : 'Creating Laboratory...'}
                      </>
                    ) : editingLab ? (
                      'Save Changes'
                    ) : (
                      'Create Laboratory'
                    )}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Laboratory Details Modal                                             */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailLab && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="lab-details-title"
              className="my-8 w-full max-w-2xl rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#22D3EE]">
                    Laboratory Record • {detailLab.code}
                  </span>
                  <h2
                    id="lab-details-title"
                    className="mt-1 font-display text-xl font-bold text-[#F1F5F9]"
                  >
                    {detailLab.name}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    {detailLab.department || '—'} • {detailLab.location || '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailLabId(null)}
                  aria-label="Close laboratory details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Operational Status</span>
                  <div className="mt-1">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        detailLab.isActive
                          ? 'border-[#22C55E]/40 bg-[#22C55E]/14 text-[#22C55E]'
                          : 'border-slate-700 bg-slate-800/70 text-[#94A3B8]'
                      }`}
                    >
                      {detailLab.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Laboratory Type</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {formatLabTypeLabel(detailLab.type)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Department</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">{detailLab.department || '—'}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Seating Capacity</span>
                  <p className="mt-1 font-mono-tech font-medium text-[#F1F5F9]">
                    {detailLab.capacity ?? '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Created By</span>
                  <p className="mt-1 font-medium text-[#F1F5F9]">
                    {getPopulatedUserDisplay(detailLab.createdBy)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <span className="text-[#94A3B8]">Timestamps</span>
                  <p className="mt-1 text-[#F1F5F9]">
                    Created: {formatDate(detailLab.createdAt)} • Updated:{' '}
                    {formatDate(detailLab.updatedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                <span className="text-[#94A3B8]">Description</span>
                <p className="mt-1 leading-relaxed text-[#F1F5F9]">
                  {detailLab.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    Equipment Inventory Summary
                  </span>
                  <span className="text-[11px] text-[#94A3B8]">
                    Distinct from seating capacity ({detailLab.capacity})
                  </span>
                </div>
                {isLoadingEquipment && !hasFetchedEquipment ? (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-12 animate-pulse rounded-lg bg-slate-800/80" />
                    <div className="h-12 animate-pulse rounded-lg bg-slate-800/80" />
                    <div className="h-12 animate-pulse rounded-lg bg-slate-800/80" />
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-slate-800 bg-[#111C2E]/80 p-2.5">
                      <span className="text-[11px] text-[#94A3B8]">Total Assigned</span>
                      <p className="mt-0.5 font-display text-base font-bold text-[#22D3EE]">
                        {labEquipmentCountsMap[detailLab._id]?.total ?? 0}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#111C2E]/80 p-2.5">
                      <span className="text-[11px] text-[#94A3B8]">Operational</span>
                      <p className="mt-0.5 font-display text-base font-bold text-[#14B8A6]">
                        {labEquipmentCountsMap[detailLab._id]?.operational ?? 0}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#111C2E]/80 p-2.5">
                      <span className="text-[11px] text-[#94A3B8]">Non-Operational</span>
                      <p className="mt-0.5 font-display text-base font-bold text-[#FBBF24]">
                        {labEquipmentCountsMap[detailLab._id]?.nonOperational ?? 0}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                    Assigned Lab Assistants ({getLabAssistantCount(detailLab)})
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailLab;
                      setDetailLabId(null);
                      openManageAssistantsModal(target);
                    }}
                    className="text-xs font-medium text-[#22D3EE] hover:underline"
                  >
                    Manage Assistants
                  </button>
                </div>

                {getLabAssistantCount(detailLab) === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 p-3 text-xs text-[#94A3B8]">
                    No lab assistants are currently assigned to this laboratory.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                    {detailLab.assignedLabAssistants.map((assistant, idx) => (
                      <div
                        key={assistant?._id || idx}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#F1F5F9]">
                            {assistant?.userId?.fullName || 'Unavailable User'}
                          </p>
                          <p className="truncate text-[11px] text-[#94A3B8]">
                            {assistant?.userId?.email || 'Email unavailable'}
                          </p>
                        </div>
                        <MembershipStatusBadge status={assistant?.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = detailLab;
                      setDetailLabId(null);
                      openEditLabModal(target);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  {detailLab.isActive ? (
                    <button
                      type="button"
                      disabled={Boolean(mutatingId)}
                      onClick={() => openActionConfirm(detailLab, 'deactivateLab')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-3.5 py-2 text-xs font-medium text-[#FCD34D] hover:bg-[#F59E0B]/25 disabled:opacity-50"
                    >
                      <PowerOff className="h-3.5 w-3.5" />
                      Deactivate
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(mutatingId)}
                      onClick={() => openActionConfirm(detailLab, 'reactivateLab')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 px-3.5 py-2 text-xs font-medium text-[#4ADE80] hover:bg-[#22C55E]/25 disabled:opacity-50"
                    >
                      <Power className="h-3.5 w-3.5" />
                      Reactivate
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDetailLabId(null)}
                  className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600"
                >
                  Close
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Manage Lab Assistants Modal                                          */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {assistantsModalLab && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="manage-assistants-title"
              className="my-8 w-full max-w-2xl rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8B5CF6]">
                    Laboratory Staff Assignment
                  </span>
                  <h2
                    id="manage-assistants-title"
                    className="mt-1 font-display text-xl font-bold text-[#F1F5F9]"
                  >
                    Manage Lab Assistants — {assistantsModalLab.name}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    {assistantsModalLab.code} •{' '}
                    {assistantsModalLab.isActive ? 'Active Laboratory' : 'Inactive Laboratory'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(assigningAssistantId || mutatingId)}
                  onClick={closeManageAssistantsModal}
                  aria-label="Close manage assistants dialog"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-6">
                {/* Currently Assigned Assistants */}
                <div>
                  <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#94A3B8]">
                    Currently Assigned Assistants ({getLabAssistantCount(assistantsModalLab)})
                  </h3>

                  {getLabAssistantCount(assistantsModalLab) === 0 ? (
                    <div className="mt-2.5 rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 p-4 text-center text-xs text-[#94A3B8]">
                      No lab assistants are currently assigned to this laboratory.
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-2.5 max-h-52 overflow-y-auto pr-1">
                      {assistantsModalLab.assignedLabAssistants.map((assistant, idx) => {
                        const membershipId = assistant?._id;
                        const isRemoving = mutatingId === membershipId;
                        return (
                          <div
                            key={membershipId || idx}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/85 px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-[#F1F5F9]">
                                {assistant?.userId?.fullName || 'Unavailable User'}
                              </p>
                              <p className="truncate text-[11px] text-[#94A3B8]">
                                {assistant?.userId?.email || 'Email unavailable'}
                              </p>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <MembershipStatusBadge status={assistant?.status} />
                              {membershipId && (
                                <button
                                  type="button"
                                  disabled={Boolean(mutatingId || assigningAssistantId)}
                                  onClick={() =>
                                    openActionConfirm(assistant, 'removeLabAssistant', {
                                      labId: assistantsModalLab._id,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/15 px-2.5 py-1 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#EF4444]/25 disabled:opacity-45"
                                >
                                  {isRemoving ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-3 w-3" />
                                  )}
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Available Assistants */}
                <div className="border-t border-slate-800 pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#94A3B8]">
                      Available Lab Assistants ({eligibleAvailableAssistants.length})
                    </h3>
                    <button
                      type="button"
                      disabled={isLoadingAvailableAssistants}
                      onClick={fetchAvailableAssistants}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#22D3EE] hover:underline disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${isLoadingAvailableAssistants ? 'animate-spin' : ''}`}
                      />
                      Refresh
                    </button>
                  </div>

                  {!assistantsModalLab.isActive && (
                    <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#FDE68A]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                      <p>
                        This laboratory is inactive. Reactivate the laboratory before assigning new
                        lab assistants (existing assignments can still be removed).
                      </p>
                    </div>
                  )}

                  {isLoadingAvailableAssistants ? (
                    <div className="mt-3 space-y-2 animate-pulse">
                      <div className="h-12 rounded-xl bg-slate-800/70" />
                      <div className="h-12 rounded-xl bg-slate-800/70" />
                    </div>
                  ) : availableAssistantsError ? (
                    <div className="mt-3 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-center text-xs text-[#FCA5A5]">
                      <p>{availableAssistantsError}</p>
                      <button
                        type="button"
                        onClick={fetchAvailableAssistants}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3 py-1.5 font-semibold text-[#080F1C]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Retry
                      </button>
                    </div>
                  ) : eligibleAvailableAssistants.length === 0 ? (
                    <div className="mt-2.5 rounded-xl border border-dashed border-slate-800 bg-[#080F1C]/60 p-4 text-center text-xs text-[#94A3B8]">
                      No additional active, verified lab assistants are available to assign.
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-2.5 max-h-52 overflow-y-auto pr-1">
                      {eligibleAvailableAssistants.map((assistant) => {
                        const isAssigning = assigningAssistantId === assistant._id;
                        const disabledAssign =
                          !assistantsModalLab.isActive ||
                          Boolean(assigningAssistantId) ||
                          Boolean(mutatingId);

                        return (
                          <div
                            key={assistant._id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#080F1C]/85 px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-[#F1F5F9]">
                                {getStudentName(assistant)}
                              </p>
                              <p className="truncate text-[11px] text-[#94A3B8]">
                                {getStudentEmail(assistant)}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={disabledAssign}
                              onClick={() => handleAssignAssistant(assistant)}
                              title={
                                !assistantsModalLab.isActive
                                  ? 'Reactivate laboratory to assign assistants'
                                  : 'Assign assistant to this laboratory'
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#22D3EE] px-3 py-1.5 text-xs font-semibold text-[#080F1C] transition-colors hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {isAssigning ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  Assigning...
                                </>
                              ) : (
                                <>
                                  <UserPlus className="h-3.5 w-3.5" />
                                  Assign
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 border-t border-slate-800 pt-4 flex justify-end">
                <button
                  type="button"
                  disabled={Boolean(assigningAssistantId || mutatingId)}
                  onClick={closeManageAssistantsModal}
                  className="rounded-xl border border-slate-700 bg-[#080F1C]/80 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                >
                  Done
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Register / Edit Equipment Modal                                      */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {eqFormModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeEquipmentFormModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="equipment-form-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                    <Tag className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="equipment-form-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      {editingEquipment ? 'Edit Equipment' : 'Register Equipment'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {editingEquipment
                        ? 'Update descriptive details, procurement dates, and specifications.'
                        : 'Register a new institutional asset. Initial status is automatically set to operational.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeEquipmentFormModal}
                  disabled={isSavingEquipment}
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9] disabled:opacity-50"
                  aria-label="Close equipment form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEquipment} noValidate className="mt-5 space-y-4">
                {eqFormSubmitError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{eqFormSubmitError}</span>
                  </div>
                )}

                {editingEquipment?.status === 'retired' && (
                  <div className="flex items-start gap-2 rounded-xl border border-slate-700 bg-[#080F1C]/80 p-3 text-xs text-[#94A3B8]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                    <span>
                      This equipment is permanently retired. Descriptive fields and specifications
                      can still be corrected, while status and retirement records remain locked.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="eq-name"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Equipment Name <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="eq-name"
                      type="text"
                      value={eqForm.name}
                      onChange={(e) => handleEqFormChange('name', e.target.value)}
                      placeholder="e.g., Dell Desktop Computer"
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.name && (
                      <p className="mt-1 text-[11px] text-[#F87171]">{eqFormErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="eq-asset-code"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Asset Code <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="eq-asset-code"
                      type="text"
                      value={eqForm.assetCode}
                      onChange={(e) => handleEqFormChange('assetCode', e.target.value)}
                      placeholder="e.g., PC-001"
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 font-mono-tech text-sm uppercase text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.assetCode && (
                      <p className="mt-1 text-[11px] text-[#F87171]">{eqFormErrors.assetCode}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="eq-category"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Category <span className="text-[#F87171]">*</span>
                    </label>
                    <select
                      id="eq-category"
                      value={eqForm.category}
                      onChange={(e) => handleEqFormChange('category', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    >
                      {EQUIPMENT_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                    {eqFormErrors.category && (
                      <p className="mt-1 text-[11px] text-[#F87171]">{eqFormErrors.category}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="eq-condition"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Physical Condition
                    </label>
                    <select
                      id="eq-condition"
                      value={eqForm.condition}
                      onChange={(e) => handleEqFormChange('condition', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    >
                      {EQUIPMENT_CONDITIONS.map((cond) => (
                        <option key={cond.value} value={cond.value}>
                          {cond.label}
                        </option>
                      ))}
                    </select>
                    {eqFormErrors.condition && (
                      <p className="mt-1 text-[11px] text-[#F87171]">{eqFormErrors.condition}</p>
                    )}
                  </div>
                </div>

                {!editingEquipment && (
                  <div>
                    <label
                      htmlFor="eq-laboratory"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Initial Laboratory Allocation (Optional)
                    </label>
                    <select
                      id="eq-laboratory"
                      value={eqForm.laboratoryId}
                      onChange={(e) => handleEqFormChange('laboratoryId', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    >
                      <option value="">Unallocated</option>
                      {activeLaboratoriesList.map((lab) => (
                        <option key={lab._id} value={lab._id}>
                          {lab.name} ({lab.code}) — {lab.department}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="eq-manufacturer"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Manufacturer
                    </label>
                    <input
                      id="eq-manufacturer"
                      type="text"
                      value={eqForm.manufacturer}
                      onChange={(e) => handleEqFormChange('manufacturer', e.target.value)}
                      placeholder="e.g., Dell"
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.manufacturer && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {eqFormErrors.manufacturer}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="eq-model"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Model Number
                    </label>
                    <input
                      id="eq-model"
                      type="text"
                      value={eqForm.modelNumber}
                      onChange={(e) => handleEqFormChange('modelNumber', e.target.value)}
                      placeholder="e.g., OptiPlex 7010"
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.modelNumber && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {eqFormErrors.modelNumber}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="eq-serial"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Serial Number
                    </label>
                    <input
                      id="eq-serial"
                      type="text"
                      value={eqForm.serialNumber}
                      onChange={(e) => handleEqFormChange('serialNumber', e.target.value)}
                      placeholder="e.g., DELL123456"
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 font-mono-tech text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.serialNumber && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {eqFormErrors.serialNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="eq-purchase-date"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Purchase Date
                    </label>
                    <input
                      id="eq-purchase-date"
                      type="date"
                      value={eqForm.purchaseDate}
                      onChange={(e) => handleEqFormChange('purchaseDate', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.purchaseDate && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {eqFormErrors.purchaseDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="eq-warranty-date"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Warranty Expiry Date
                    </label>
                    <input
                      id="eq-warranty-date"
                      type="date"
                      value={eqForm.warrantyExpiryDate}
                      onChange={(e) => handleEqFormChange('warrantyExpiryDate', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.warrantyExpiryDate && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {eqFormErrors.warrantyExpiryDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="eq-cost"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Purchase Cost (INR)
                    </label>
                    <input
                      id="eq-cost"
                      type="number"
                      min="0"
                      step="any"
                      value={eqForm.purchaseCost}
                      onChange={(e) => handleEqFormChange('purchaseCost', e.target.value)}
                      placeholder="e.g., 45000"
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                    />
                    {eqFormErrors.purchaseCost && (
                      <p className="mt-1 text-[11px] text-[#F87171]">
                        {eqFormErrors.purchaseCost}
                      </p>
                    )}
                  </div>
                </div>

                {/* Dynamic Specifications Editor */}
                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="h-4 w-4 text-[#22D3EE]" />
                      <span className="text-xs font-semibold text-[#F1F5F9]">
                        Technical Specifications ({eqSpecRows.length}/{MAX_SPECIFICATIONS})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddSpecRow('')}
                      disabled={eqSpecRows.length >= MAX_SPECIFICATIONS}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-2.5 py-1 text-[11px] font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20 disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Specification
                    </button>
                  </div>

                  {/* Optional Category-Specific Suggestions */}
                  {(SPEC_SUGGESTIONS_BY_CATEGORY[eqForm.category] || []).length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-[#94A3B8]">Suggestions:</span>
                      {(SPEC_SUGGESTIONS_BY_CATEGORY[eqForm.category] || []).map((keyName) => {
                        const alreadyAdded = eqSpecRows.some(
                          (row) => row.key.trim().toLowerCase() === keyName.toLowerCase()
                        );
                        return (
                          <button
                            key={keyName}
                            type="button"
                            disabled={alreadyAdded || eqSpecRows.length >= MAX_SPECIFICATIONS}
                            onClick={() => handleAddSpecRow(keyName)}
                            className="rounded-full border border-slate-700 bg-[#111C2E] px-2.5 py-0.5 text-[10px] font-medium text-[#94A3B8] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-40"
                          >
                            + {keyName}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {eqFormErrors.specifications && (
                    <p className="text-[11px] text-[#F87171]">{eqFormErrors.specifications}</p>
                  )}

                  {eqSpecRows.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">
                      No technical specifications added. Click &ldquo;Add Specification&rdquo; or
                      choose a suggested key above.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {eqSpecRows.map((row) => (
                        <div key={row.id} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={row.key}
                              onChange={(e) => handleSpecRowChange(row.id, 'key', e.target.value)}
                              placeholder="Specification name (e.g., Processor)"
                              aria-label="Specification name"
                              className="w-2/5 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                            />
                            <input
                              type="text"
                              value={row.value}
                              onChange={(e) =>
                                handleSpecRowChange(row.id, 'value', e.target.value)
                              }
                              placeholder="Value (e.g., Intel Core i5)"
                              aria-label="Specification value"
                              className="flex-1 rounded-lg border border-slate-700 bg-[#111C2E] px-3 py-1.5 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveSpecRow(row.id)}
                              aria-label="Remove specification"
                              className="rounded-lg border border-slate-700 bg-[#111C2E] p-1.5 text-[#94A3B8] hover:border-[#EF4444]/50 hover:text-[#F87171]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {eqFormErrors.specRows?.[row.id] && (
                            <p className="text-[11px] text-[#F87171]">
                              {eqFormErrors.specRows[row.id]}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="eq-description"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Description
                  </label>
                  <textarea
                    id="eq-description"
                    rows={3}
                    value={eqForm.description}
                    onChange={(e) => handleEqFormChange('description', e.target.value)}
                    placeholder="Optional notes on usage, accessories, or laboratory purpose..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                  />
                  {eqFormErrors.description && (
                    <p className="mt-1 text-[11px] text-[#F87171]">
                      {eqFormErrors.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={closeEquipmentFormModal}
                    disabled={isSavingEquipment}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isSavingEquipment}
                    whileHover={{ scale: isSavingEquipment ? 1 : 1.02 }}
                    whileTap={{ scale: isSavingEquipment ? 1 : 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                  >
                    {isSavingEquipment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSavingEquipment
                      ? editingEquipment
                        ? 'Saving Changes...'
                        : 'Registering...'
                      : editingEquipment
                      ? 'Save Changes'
                      : 'Register Equipment'}
                  </Motion.button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Equipment Details Modal                                              */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailEquipment && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailEquipmentId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="equipment-detail-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const labInfo = getEquipmentLabInfo(detailEquipment);
                const statusBadge = EQUIPMENT_STATUS_BADGE_MAP[detailEquipment.status] || {
                  label: detailEquipment.status,
                  className: 'bg-slate-700/40 text-[#94A3B8] border-slate-600/50',
                };
                const conditionClass =
                  EQUIPMENT_CONDITION_BADGE_MAP[detailEquipment.condition] ||
                  'bg-slate-700/40 text-[#94A3B8] border-slate-600/50';
                const specs = extractSpecificationsEntries(detailEquipment.specifications);

                return (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tech rounded-md border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 text-xs font-semibold text-[#22D3EE]">
                            {detailEquipment.assetCode}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${conditionClass}`}
                          >
                            {formatConditionLabel(detailEquipment.condition)}
                          </span>
                        </div>
                        <h2
                          id="equipment-detail-title"
                          className="mt-2 font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          {detailEquipment.name}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailEquipmentId(null)}
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                        aria-label="Close equipment details"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Category</span>
                        <p className="mt-0.5 font-medium text-[#F1F5F9]">
                          {formatCategoryLabel(detailEquipment.category)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Current Laboratory</span>
                        {!labInfo.isAllocated ? (
                          <p className="mt-0.5 text-[#94A3B8]">Unallocated</p>
                        ) : (
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium text-[#F1F5F9]">
                            <span>
                              {labInfo.name}
                              {labInfo.code ? ` (${labInfo.code})` : ''}
                            </span>
                            {labInfo.isActive === false && (
                              <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#FBBF24]">
                                Inactive Lab
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Manufacturer</span>
                        <p className="mt-0.5 font-medium text-[#F1F5F9]">
                          {detailEquipment.manufacturer || '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Model / Serial Number</span>
                        <p className="mt-0.5 font-medium text-[#F1F5F9]">
                          {detailEquipment.modelNumber || '—'}
                          {detailEquipment.serialNumber
                            ? ` • SN: ${detailEquipment.serialNumber}`
                            : ''}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Purchase Cost (INR)</span>
                        <p className="mt-0.5 font-medium text-[#F1F5F9]">
                          {formatCurrencyINR(detailEquipment.purchaseCost)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Purchase & Warranty Dates</span>
                        <p className="mt-0.5 font-medium text-[#F1F5F9]">
                          Purchased: {formatCalendarDate(detailEquipment.purchaseDate)}
                        </p>
                        <p className="mt-0.5 text-[#94A3B8]">
                          Warranty Until: {formatCalendarDate(detailEquipment.warrantyExpiryDate)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Created By</span>
                        <p className="mt-0.5 font-medium text-[#F1F5F9]">
                          {getPopulatedUserDisplay(detailEquipment.createdBy)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                        <span className="text-[#94A3B8]">Timestamps</span>
                        <p className="mt-0.5 text-[#F1F5F9]">
                          Created: {formatDate(detailEquipment.createdAt)}
                        </p>
                        <p className="mt-0.5 text-[#94A3B8]">
                          Updated: {formatDate(detailEquipment.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                      <span className="text-[#94A3B8]">Description</span>
                      <p className="mt-1 leading-relaxed text-[#F1F5F9]">
                        {detailEquipment.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="mt-3 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                      <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#94A3B8]">
                        Technical Specifications ({specs.length})
                      </span>
                      {specs.length === 0 ? (
                        <p className="mt-1.5 text-[#94A3B8]">
                          No technical specifications recorded.
                        </p>
                      ) : (
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {specs.map((spec) => (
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

                    {detailEquipment.status === 'retired' && (
                      <div className="mt-3 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3 text-xs">
                        <span className="font-mono-tech text-[11px] uppercase tracking-wider text-[#F87171]">
                          Retirement Details
                        </span>
                        <div className="mt-1.5 space-y-1 text-[#F1F5F9]">
                          <p>
                            <span className="text-[#94A3B8]">Retired On: </span>
                            {formatDate(detailEquipment.retiredAt)}
                          </p>
                          <p>
                            <span className="text-[#94A3B8]">Retired By: </span>
                            {getPopulatedUserDisplay(detailEquipment.retiredBy)}
                          </p>
                          <p>
                            <span className="text-[#94A3B8]">Reason: </span>
                            {detailEquipment.retirementReason || '—'}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          const target = detailEquipment;
                          setDetailEquipmentId(null);
                          openQrModal(target);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#14B8A6]/40 bg-[#14B8A6]/10 px-3.5 py-2 text-xs font-semibold text-[#14B8A6] hover:bg-[#14B8A6]/20"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        View QR Code
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = detailEquipment;
                          setDetailEquipmentId(null);
                          openEditEquipmentModal(target);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDetailEquipmentId(null)}
                        className="rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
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
      {/* Allocate / Transfer Equipment Modal                                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {allocateModalEquipment && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isAllocatingEquipment && setAllocateModalEquipment(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="allocate-modal-title"
              className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const currentLab = getEquipmentLabInfo(allocateModalEquipment);
                const destinationLabs = activeLaboratoriesList.filter(
                  (lab) => lab._id !== currentLab.id
                );

                return (
                  <form onSubmit={handleConfirmAllocate} className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#22D3EE]">
                          <ArrowRightLeft className="h-5 w-5" />
                        </div>
                        <div>
                          <h2
                            id="allocate-modal-title"
                            className="font-display text-lg font-bold text-[#F1F5F9]"
                          >
                            {currentLab.isAllocated
                              ? 'Transfer Equipment'
                              : 'Allocate Equipment'}
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            {allocateModalEquipment.name} ({allocateModalEquipment.assetCode})
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => !isAllocatingEquipment && setAllocateModalEquipment(null)}
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {currentLab.isAllocated && (
                      <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                        <span className="text-[#94A3B8]">Current Laboratory: </span>
                        <span className="font-medium text-[#F1F5F9]">
                          {currentLab.name}
                          {currentLab.code ? ` (${currentLab.code})` : ''}
                        </span>
                      </div>
                    )}

                    {allocateError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{allocateError}</span>
                      </div>
                    )}

                    {destinationLabs.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-700 bg-[#080F1C]/60 p-4 text-xs text-[#94A3B8]">
                        No other active laboratories are currently available for allocation.
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="allocate-lab-select"
                          className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                        >
                          Destination Active Laboratory <span className="text-[#F87171]">*</span>
                        </label>
                        <select
                          id="allocate-lab-select"
                          value={allocateTargetLabId}
                          onChange={(e) => {
                            setAllocateTargetLabId(e.target.value);
                            if (allocateError) setAllocateError('');
                          }}
                          className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                        >
                          <option value="">Select a laboratory...</option>
                          {destinationLabs.map((lab) => (
                            <option key={lab._id} value={lab._id}>
                              {lab.name} ({lab.code}) — {lab.department}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => !isAllocatingEquipment && setAllocateModalEquipment(null)}
                        disabled={isAllocatingEquipment}
                        className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] hover:border-slate-600 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <Motion.button
                        type="submit"
                        disabled={isAllocatingEquipment || destinationLabs.length === 0}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8] disabled:opacity-60"
                      >
                        {isAllocatingEquipment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isAllocatingEquipment
                          ? 'Saving...'
                          : currentLab.isAllocated
                          ? 'Confirm Transfer'
                          : 'Confirm Allocation'}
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
      {/* Change Equipment Status Modal                                        */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {statusModalEquipment && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!isUpdatingStatus) {
                setStatusModalEquipment(null);
                setConfirmStatusStep(false);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="status-modal-title"
              className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              {(() => {
                const allowedNext = EQUIPMENT_STATUS_TRANSITIONS[statusModalEquipment.status] || [];
                return (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#A78BFA]">
                          <Activity className="h-5 w-5" />
                        </div>
                        <div>
                          <h2
                            id="status-modal-title"
                            className="font-display text-lg font-bold text-[#F1F5F9]"
                          >
                            Update Equipment Status
                          </h2>
                          <p className="text-xs text-[#94A3B8]">
                            {statusModalEquipment.name} ({statusModalEquipment.assetCode})
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!isUpdatingStatus) {
                            setStatusModalEquipment(null);
                            setConfirmStatusStep(false);
                          }
                        }}
                        className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                      <span className="text-[#94A3B8]">Current Status: </span>
                      <span className="font-semibold text-[#F1F5F9]">
                        {formatEquipmentStatusLabel(statusModalEquipment.status)}
                      </span>
                    </div>

                    {statusModalError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{statusModalError}</span>
                      </div>
                    )}

                    {allowedNext.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">
                        No status transitions are available for retired equipment.
                      </p>
                    ) : !confirmStatusStep ? (
                      <>
                        <div className="space-y-2">
                          <span className="block text-xs font-medium text-[#F1F5F9]">
                            Select Allowed Next Status
                          </span>
                          <div className="space-y-2">
                            {allowedNext.map((nextStatus) => (
                              <label
                                key={nextStatus}
                                className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                                  targetEquipmentStatus === nextStatus
                                    ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#F1F5F9]'
                                    : 'border-slate-800 bg-[#080F1C]/70 text-[#94A3B8] hover:border-slate-700'
                                }`}
                              >
                                <span className="font-medium">
                                  {formatEquipmentStatusLabel(nextStatus)}
                                </span>
                                <input
                                  type="radio"
                                  name="targetEquipmentStatus"
                                  value={nextStatus}
                                  checked={targetEquipmentStatus === nextStatus}
                                  onChange={() => setTargetEquipmentStatus(nextStatus)}
                                  className="accent-[#8B5CF6]"
                                />
                              </label>
                            ))}
                          </div>
                        </div>

                        <p className="text-[11px] text-[#94A3B8]">
                          Only valid lifecycle transitions are shown. Use the Retire action to
                          permanently retire equipment.
                        </p>

                        <div className="flex items-center justify-end gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setStatusModalEquipment(null)}
                            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={!targetEquipmentStatus}
                            onClick={() => setConfirmStatusStep(true)}
                            className="rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#7C3AED] disabled:opacity-60"
                          >
                            Continue
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 p-3.5 text-xs text-[#F1F5F9]">
                          Confirm changing status of{' '}
                          <strong>{statusModalEquipment.name}</strong> from{' '}
                          <strong>
                            {formatEquipmentStatusLabel(statusModalEquipment.status)}
                          </strong>{' '}
                          to <strong>{formatEquipmentStatusLabel(targetEquipmentStatus)}</strong>?
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setConfirmStatusStep(false)}
                            disabled={isUpdatingStatus}
                            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                          >
                            Back
                          </button>
                          <Motion.button
                            type="button"
                            onClick={handleConfirmStatusUpdate}
                            disabled={isUpdatingStatus}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#7C3AED] disabled:opacity-60"
                          >
                            {isUpdatingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            {isUpdatingStatus ? 'Updating...' : 'Confirm Status Change'}
                          </Motion.button>
                        </div>
                      </>
                    )}
                  </>
                );
              })()}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Retire Equipment Modal                                               */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {retireModalEquipment && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isRetiringEquipment && setRetireModalEquipment(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="retire-modal-title"
              className="w-full max-w-md rounded-2xl border border-[#EF4444]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmRetire} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 text-[#F87171]">
                      <Archive className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="retire-modal-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Retire Equipment
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        {retireModalEquipment.name} ({retireModalEquipment.assetCode})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !isRetiringEquipment && setRetireModalEquipment(null)}
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3.5 text-xs leading-relaxed text-[#F1F5F9]">
                  <p className="font-semibold text-[#F87171]">Irreversible Lifecycle Action</p>
                  <p className="mt-1 text-[#94A3B8]">
                    Retiring this asset permanently marks it as retired. Its historical record,
                    QR code, and current laboratory association (until explicitly unallocated) remain
                    preserved for audit trails.
                  </p>
                </div>

                {retireError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{retireError}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="retirement-reason"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Retirement Reason <span className="text-[#F87171]">*</span>
                    </label>
                    <span className="text-[11px] text-[#94A3B8]">
                      {retirementReason.trim().length}/500
                    </span>
                  </div>
                  <textarea
                    id="retirement-reason"
                    rows={3}
                    value={retirementReason}
                    onChange={(e) => {
                      setRetirementReason(e.target.value);
                      if (retireError) setRetireError('');
                    }}
                    placeholder="Explain why this equipment is being retired (5–500 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#EF4444] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => !isRetiringEquipment && setRetireModalEquipment(null)}
                    disabled={isRetiringEquipment}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <Motion.button
                    type="submit"
                    disabled={isRetiringEquipment}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#F1F5F9] hover:bg-[#F87171] disabled:opacity-60"
                  >
                    {isRetiringEquipment && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isRetiringEquipment ? 'Retiring...' : 'Confirm Retirement'}
                  </Motion.button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Equipment QR Code Modal                                              */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {qrModalEquipment && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isLoadingQR && setQrModalEquipment(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F1C]/80 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="qr-modal-title"
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10 text-[#14B8A6]">
                    <QrCode className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="qr-modal-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      Equipment QR Label
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {qrModalEquipment.name} ({qrModalEquipment.assetCode})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !isLoadingQR && setQrModalEquipment(null)}
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingQR ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#22D3EE]" />
                  <p className="mt-3 text-xs text-[#94A3B8]">Generating QR code...</p>
                </div>
              ) : qrModalError ? (
                <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-center text-xs text-[#F87171]">
                  <AlertCircle className="mx-auto h-6 w-6" />
                  <p className="mt-2">{qrModalError}</p>
                  <button
                    type="button"
                    onClick={() => openQrModal(qrModalEquipment)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 px-3 py-1.5 font-semibold hover:bg-[#EF4444]/20"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : qrModalData ? (
                <>
                  {/* Printable White-Background QR Label */}
                  <div
                    id="qr-printable-label"
                    className="flex flex-col items-center rounded-2xl border border-slate-300 bg-white p-6 text-center text-slate-900 shadow-inner"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      LabOps AI Asset Tag
                    </p>
                    <h3 className="mt-1 text-base font-bold text-slate-900">
                      {qrModalData.name || qrModalEquipment.name}
                    </h3>
                    <p className="font-mono-tech text-xs font-semibold text-slate-700">
                      {qrModalData.assetCode || qrModalEquipment.assetCode}
                    </p>

                    <div className="my-4 rounded-xl bg-white p-3">
                      <img
                        src={qrModalData.qrCodeDataUrl}
                        alt={`QR code for ${qrModalData.assetCode || qrModalEquipment.assetCode}`}
                        className="h-48 w-48 object-contain"
                      />
                    </div>

                    <p className="text-[11px] text-slate-600">
                      {college?.name || 'LabOps AI Institution'}
                    </p>
                  </div>

                  {/* Localhost Notice for Mobile Scanning */}
                  {((typeof window !== 'undefined' &&
                    (window.location.hostname === 'localhost' ||
                      window.location.hostname === '127.0.0.1')) ||
                    String(qrModalData.scanUrl || '').includes('localhost')) && (
                    <div className="flex items-start gap-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-[11px] text-[#FBBF24]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        This QR scan URL currently points to <strong>localhost</strong>, so
                        external phones cannot reach it on another device until deployed or served
                        over a LAN/public host.
                      </span>
                    </div>
                  )}

                  {qrModalData.scanUrl && (
                    <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs">
                      <span className="text-[11px] text-[#94A3B8]">Scan URL</span>
                      <p className="mt-1 break-all font-mono-tech text-[11px] text-[#22D3EE]">
                        {qrModalData.scanUrl}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopyQrUrl}
                      disabled={!qrModalData.scanUrl}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-50"
                    >
                      {copiedQrUrl ? (
                        <Check className="h-3.5 w-3.5 text-[#14B8A6]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedQrUrl ? 'Copied' : 'Copy Scan URL'}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadQrPng}
                      disabled={!qrModalData.qrCodeDataUrl}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PNG
                    </button>

                    <button
                      type="button"
                      onClick={handlePrintQrLabel}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#080F1C]/80 px-3 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Print QR Label
                    </button>

                    {(qrModalData.qrToken || qrModalEquipment.qrToken) && (
                      <Link
                        to={`/equipment/scan/${qrModalData.qrToken || qrModalEquipment.qrToken}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#22D3EE] px-3 py-2 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Scan Page
                      </Link>
                    )}
                  </div>
                </>
              ) : null}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Create Maintenance Task Modal                                        */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {createMaintModalOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isCreatingMaint && setCreateMaintModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-maint-task-title"
              className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleCreateMaintenanceSubmit} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/12 text-[#22D3EE]">
                      <Wrench className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="create-maint-task-title"
                        className="font-display text-lg font-bold text-[#F1F5F9]"
                      >
                        Create Maintenance Task
                      </h2>
                      <p className="text-xs text-[#94A3B8]">
                        Schedule corrective repair or preventive inspection
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isCreatingMaint}
                    onClick={() => setCreateMaintModalOpen(false)}
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {maintFormSubmitError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{maintFormSubmitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="maint-type-select"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Maintenance Type <span className="text-[#F87171]">*</span>
                    </label>
                    <select
                      id="maint-type-select"
                      value={maintForm.maintenanceType}
                      onChange={(e) => handleMaintFormChange('maintenanceType', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    >
                      <option value="corrective">Corrective (Fault Linked)</option>
                      <option value="preventive">Preventive (Operational Asset)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="maint-priority-select"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Priority
                    </label>
                    <select
                      id="maint-priority-select"
                      value={maintForm.priority}
                      onChange={(e) => handleMaintFormChange('priority', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    >
                      {MAINTENANCE_PRIORITY_OPTIONS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="maint-equipment-select"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Select Equipment <span className="text-[#F87171]">*</span>
                  </label>
                  <select
                    id="maint-equipment-select"
                    value={maintForm.equipmentId}
                    onChange={(e) => handleMaintFormChange('equipmentId', e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                  >
                    <option value="">Choose eligible equipment...</option>
                    {eligibleEquipmentForMaintenance.map((eq) => (
                      <option key={eq._id} value={eq._id}>
                        {eq.name} ({eq.assetCode}) — {formatEquipmentStatusLabel(eq.status)}
                      </option>
                    ))}
                  </select>
                  {maintFormErrors.equipmentId && (
                    <p className="mt-1 text-xs text-[#F87171]">{maintFormErrors.equipmentId}</p>
                  )}
                </div>

                {maintForm.maintenanceType === 'corrective' ? (
                  <div className="rounded-xl border border-slate-800 bg-[#080F1C]/75 p-4 space-y-2.5">
                    <span className="block text-xs font-semibold text-[#F1F5F9]">
                      Verified Fault Reports ({selectedFaultIds.length}/50 selected)
                    </span>
                    {!maintForm.equipmentId ? (
                      <p className="text-xs text-[#94A3B8]">
                        Select equipment to load verified fault reports.
                      </p>
                    ) : isLoadingEligibleFaults ? (
                      <p className="text-xs text-[#94A3B8]">Loading verified fault reports...</p>
                    ) : eligibleFaultsError ? (
                      <p className="text-xs text-[#F87171]">{eligibleFaultsError}</p>
                    ) : eligibleFaults.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">
                        No verified fault reports available for this equipment.
                      </p>
                    ) : (
                      <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                        {eligibleFaults.map((fr) => (
                          <label
                            key={fr._id}
                            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-800 bg-[#111C2E]/80 p-2.5 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={selectedFaultIds.includes(fr._id)}
                              onChange={() => toggleFaultSelection(fr._id)}
                              className="mt-0.5 rounded border-slate-600"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-[#F1F5F9]">{fr.title}</p>
                              <p className="text-[11px] text-[#94A3B8] capitalize">
                                {fr.category} • Verified: {fr.verifiedSeverity || fr.reportedSeverity}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                    {maintFormErrors.faultReportIds && (
                      <p className="text-xs text-[#F87171]">{maintFormErrors.faultReportIds}</p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#22D3EE]/30 bg-[#080F1C]/75 p-3 text-xs text-[#94A3B8]">
                    Preventive maintenance requires operational equipment and cannot link fault
                    reports. The backend checks for confirmed faults and active maintenance.
                  </div>
                )}

                <div>
                  <label
                    htmlFor="maint-title-input"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Task Title <span className="text-[#F87171]">*</span>
                  </label>
                  <input
                    id="maint-title-input"
                    type="text"
                    value={maintForm.title}
                    onChange={(e) => handleMaintFormChange('title', e.target.value)}
                    placeholder="Title (5–150 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                  />
                  {maintFormErrors.title && (
                    <p className="mt-1 text-xs text-[#F87171]">{maintFormErrors.title}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="maint-desc-input"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Description <span className="text-[#F87171]">*</span>
                  </label>
                  <textarea
                    id="maint-desc-input"
                    rows={3}
                    value={maintForm.description}
                    onChange={(e) => handleMaintFormChange('description', e.target.value)}
                    placeholder="Detailed maintenance instructions (10–2000 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                  />
                  {maintFormErrors.description && (
                    <p className="mt-1 text-xs text-[#F87171]">{maintFormErrors.description}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="maint-due-date"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Optional Due Date ({adminCollegeTimezone})
                    </label>
                    <input
                      id="maint-due-date"
                      type="date"
                      value={maintForm.dueDateYmd}
                      onChange={(e) => handleMaintFormChange('dueDateYmd', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2 text-xs text-[#F1F5F9]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="maint-due-time"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Due Time
                    </label>
                    <input
                      id="maint-due-time"
                      type="time"
                      disabled={!maintForm.dueDateYmd}
                      value={maintForm.dueTimeHm}
                      onChange={(e) => handleMaintFormChange('dueTimeHm', e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3 py-2 text-xs text-[#F1F5F9] disabled:opacity-50"
                    />
                  </div>
                </div>
                {maintFormErrors.dueDate && (
                  <p className="text-xs text-[#F87171]">{maintFormErrors.dueDate}</p>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isCreatingMaint}
                    onClick={() => setCreateMaintModalOpen(false)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingMaint}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                  >
                    {isCreatingMaint && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isCreatingMaint ? 'Creating...' : 'Create Task'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Assign / Reassign Technician Modal                                   */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {assignModalState && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isAssigningTech && setAssignModalState(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmAssignTechnician} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                      {assignModalState.mode === 'reassign'
                        ? 'Reassign Technician'
                        : 'Assign Technician'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">{assignModalState.task.title}</p>
                  </div>
                  <button
                    type="button"
                    disabled={isAssigningTech}
                    onClick={() => setAssignModalState(null)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {assignError && (
                  <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    {assignError}
                  </div>
                )}

                {techniciansError && (
                  <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    {techniciansError}
                  </div>
                )}

                {isLoadingTechnicians ? (
                  <p className="py-6 text-center text-xs text-[#94A3B8]">
                    Loading eligible technicians...
                  </p>
                ) : eligibleTechnicians.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#94A3B8]">
                    No eligible active technicians found.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {eligibleTechnicians.map((tech) => {
                      const w = tech.workload || {};
                      return (
                        <label
                          key={tech._id}
                          className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 text-xs transition-colors ${
                            selectedTechnicianId === tech._id
                              ? 'border-[#22D3EE] bg-[#22D3EE]/12'
                              : 'border-slate-800 bg-[#080F1C]/80 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="technicianId"
                              checked={selectedTechnicianId === tech._id}
                              onChange={() => setSelectedTechnicianId(tech._id)}
                              className="mt-0.5"
                            />
                            <div>
                              <p className="font-semibold text-[#F1F5F9]">{tech.fullName}</p>
                              <p className="text-[11px] text-[#94A3B8]">
                                {tech.email}
                                {tech.department ? ` • ${tech.department}` : ''}
                              </p>
                              <p className="mt-1 text-[10px] text-[#94A3B8]">
                                Assigned: {w.assigned ?? 0} • In Progress: {w.inProgress ?? 0} •
                                Blocked: {w.blocked ?? 0} • Awaiting Review:{' '}
                                {w.awaitingReview ?? 0}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/12 px-2 py-0.5 font-mono-tech text-[11px] text-[#22D3EE]">
                            Active: {w.totalActive ?? 0}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isAssigningTech}
                    onClick={() => setAssignModalState(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isAssigningTech || !selectedTechnicianId}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-50"
                  >
                    {isAssigningTech && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {assignModalState.mode === 'reassign' ? 'Reassign' : 'Assign'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Maintenance Task Details Modal                                       */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {detailMaintTaskId && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailMaintTaskId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <span className="font-mono-tech text-[10px] uppercase text-[#22D3EE]">
                    Maintenance Task Record
                  </span>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-[#F1F5F9]">
                    {detailMaintTaskData?.title || 'Loading Task Details...'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailMaintTaskId(null)}
                  className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isLoadingMaintDetail ? (
                <p className="py-10 text-center text-xs text-[#94A3B8]">Loading task record...</p>
              ) : maintDetailError ? (
                <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-4 text-xs text-[#F87171]">
                  {maintDetailError}
                </div>
              ) : detailMaintTaskData ? (
                (() => {
                  const eq = getMaintEquipmentInfo(detailMaintTaskData);
                  const lab = getMaintLabInfo(detailMaintTaskData);
                  const techName = getMaintActorDisplayName(
                    detailMaintTaskData.assignedTechnician
                  );
                  return (
                    <div className="space-y-4 text-xs">
                      <p className="leading-relaxed text-[#F1F5F9]">
                        {detailMaintTaskData.description}
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Equipment</span>
                          <p className="mt-0.5 font-semibold text-[#F1F5F9]">
                            {eq.name} {eq.assetCode ? `(${eq.assetCode})` : ''}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Laboratory</span>
                          <p className="mt-0.5 font-semibold text-[#F1F5F9]">
                            {lab.name} {lab.code ? `(${lab.code})` : ''}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Assigned Technician</span>
                          <p className="mt-0.5 font-semibold text-[#F1F5F9]">
                            {techName || 'Unassigned'}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                          <span className="text-[#94A3B8]">Status &amp; Outcome</span>
                          <p className="mt-0.5 font-semibold text-[#22D3EE]">
                            {MAINTENANCE_STATUS_BADGE_MAP[detailMaintTaskData.status]?.label ||
                              detailMaintTaskData.status}
                            {detailMaintTaskData.outcome
                              ? ` • ${
                                  MAINTENANCE_OUTCOME_LABELS[detailMaintTaskData.outcome] ||
                                  detailMaintTaskData.outcome
                                }`
                              : ''}
                          </p>
                        </div>
                      </div>
                      {(detailMaintTaskData.diagnosis ||
                        detailMaintTaskData.workPerformed ||
                        detailMaintTaskData.resolutionNotes ||
                        detailMaintTaskData.blockedReason ||
                        detailMaintTaskData.reviewNotes ||
                        detailMaintTaskData.cancellationReason) && (
                        <div className="space-y-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                          {detailMaintTaskData.diagnosis && (
                            <p className="text-[#94A3B8]">
                              <strong className="text-[#F1F5F9]">Diagnosis: </strong>
                              {detailMaintTaskData.diagnosis}
                            </p>
                          )}
                          {detailMaintTaskData.workPerformed && (
                            <p className="text-[#94A3B8]">
                              <strong className="text-[#F1F5F9]">Work Performed: </strong>
                              {detailMaintTaskData.workPerformed}
                            </p>
                          )}
                          {detailMaintTaskData.resolutionNotes && (
                            <p className="text-[#94A3B8]">
                              <strong className="text-[#F1F5F9]">Resolution Notes: </strong>
                              {detailMaintTaskData.resolutionNotes}
                            </p>
                          )}
                          {detailMaintTaskData.blockedReason && (
                            <p className="text-[#FBBF24]">
                              <strong>Blocked Reason: </strong>
                              {detailMaintTaskData.blockedReason}
                            </p>
                          )}
                          {detailMaintTaskData.reviewNotes && (
                            <p className="text-[#94A3B8]">
                              <strong className="text-[#F1F5F9]">Review Notes: </strong>
                              {detailMaintTaskData.reviewNotes}
                            </p>
                          )}
                          {detailMaintTaskData.cancellationReason && (
                            <p className="text-[#F87171]">
                              <strong>Cancellation Reason: </strong>
                              {detailMaintTaskData.cancellationReason}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : null}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setDetailMaintTaskId(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                >
                  Close
                </button>
              </div>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Review Maintenance Task Modal                                        */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {reviewModalTask && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingReview && setReviewModalTask(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="my-auto w-full max-w-lg rounded-2xl border border-[#8B5CF6]/45 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmReviewSubmit} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                      Review Submitted Maintenance
                    </h2>
                    <p className="text-xs text-[#94A3B8]">{reviewModalTask.title}</p>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingReview}
                    onClick={() => setReviewModalTask(null)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs space-y-1.5">
                  <p className="text-[#94A3B8]">
                    <strong className="text-[#F1F5F9]">Submitted Outcome: </strong>
                    {MAINTENANCE_OUTCOME_LABELS[reviewModalTask.outcome] ||
                      reviewModalTask.outcome ||
                      '—'}
                  </p>
                  {reviewModalTask.diagnosis && (
                    <p className="text-[#94A3B8]">
                      <strong className="text-[#F1F5F9]">Diagnosis: </strong>
                      {reviewModalTask.diagnosis}
                    </p>
                  )}
                  {reviewModalTask.workPerformed && (
                    <p className="text-[#94A3B8]">
                      <strong className="text-[#F1F5F9]">Work Performed: </strong>
                      {reviewModalTask.workPerformed}
                    </p>
                  )}
                  {reviewModalTask.resolutionNotes && (
                    <p className="text-[#94A3B8]">
                      <strong className="text-[#F1F5F9]">Resolution Notes: </strong>
                      {reviewModalTask.resolutionNotes}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewDecisionMode('approve')}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      reviewDecisionMode === 'approve'
                        ? 'border-[#22C55E] bg-[#22C55E]/15 text-[#4ADE80]'
                        : 'border-slate-800 bg-[#080F1C] text-[#94A3B8]'
                    }`}
                  >
                    Approve &amp; Complete
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewDecisionMode('return')}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                      reviewDecisionMode === 'return'
                        ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]'
                        : 'border-slate-800 bg-[#080F1C] text-[#94A3B8]'
                    }`}
                  >
                    Return for Further Work
                  </button>
                </div>

                {reviewDecisionMode === 'approve' && reviewModalTask.outcome === 'repaired' && (
                  <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 text-xs text-[#F1F5F9]">
                    <input
                      type="checkbox"
                      checked={restoreEquipmentChecked}
                      onChange={(e) => setRestoreEquipmentChecked(e.target.checked)}
                      className="mt-0.5 rounded border-slate-600"
                    />
                    <span>
                      Restore equipment to <strong>Operational</strong> (requires no remaining
                      confirmed faults and an active laboratory).
                    </span>
                  </label>
                )}

                {reviewModalError && (
                  <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    {reviewModalError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="maint-review-notes"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Review Notes (10–2000 characters) <span className="text-[#F87171]">*</span>
                  </label>
                  <textarea
                    id="maint-review-notes"
                    rows={3}
                    value={reviewNotesInput}
                    onChange={(e) => {
                      setReviewNotesInput(e.target.value);
                      if (reviewModalError) setReviewModalError('');
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9]"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmittingReview}
                    onClick={() => setReviewModalTask(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-[#F1F5F9] disabled:opacity-60"
                  >
                    {isSubmittingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {reviewDecisionMode === 'approve' ? 'Approve Maintenance' : 'Return Task'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Cancel Maintenance Task Modal                                        */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {cancelMaintModalTask && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isCancellingMaint && setCancelMaintModalTask(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-md rounded-2xl border border-[#EF4444]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleConfirmCancelMaint} className="space-y-4">
                <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
                  Cancel Maintenance Task
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Cancelling after maintenance has started leaves equipment marked faulty and
                  returns linked corrective fault reports to verified.
                </p>

                {cancelMaintError && (
                  <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    {cancelMaintError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="cancel-maint-reason"
                    className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancellation Reason (5–1000 characters){' '}
                    <span className="text-[#F87171]">*</span>
                  </label>
                  <textarea
                    id="cancel-maint-reason"
                    rows={3}
                    value={cancelMaintReason}
                    onChange={(e) => {
                      setCancelMaintReason(e.target.value);
                      if (cancelMaintError) setCancelMaintError('');
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9]"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isCancellingMaint}
                    onClick={() => setCancelMaintModalTask(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Keep Task
                  </button>
                  <button
                    type="submit"
                    disabled={isCancellingMaint}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-[#F1F5F9] disabled:opacity-60"
                  >
                    {isCancellingMaint && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Confirm Cancel
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Review Spare-Part Request Modal (Approve / Reject)                   */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {reviewSparePartModalState && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingSpareReview && setReviewSparePartModalState(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-review-spare-part-title"
              className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleSubmitSparePartReview} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h2
                      id="admin-review-spare-part-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      {reviewSparePartModalState.decision === 'approved'
                        ? 'Approve Spare-Part Request'
                        : 'Reject Spare-Part Request'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {reviewSparePartModalState.request.inventoryItemId?.name || 'Inventory Item'}{' '}
                      • Requested: {reviewSparePartModalState.request.quantityRequested}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingSpareReview}
                    onClick={() => setReviewSparePartModalState(null)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {spareReviewError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{spareReviewError}</span>
                  </div>
                )}

                {reviewSparePartModalState.decision === 'approved' && (
                  <div>
                    <label
                      htmlFor="admin-spare-approved-qty"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Approved Quantity (1 to {reviewSparePartModalState.request.quantityRequested}
                      ) <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="admin-spare-approved-qty"
                      type="number"
                      min="1"
                      max={reviewSparePartModalState.request.quantityRequested}
                      step="1"
                      value={spareApprovedQtyInput}
                      onChange={(e) => {
                        setSpareApprovedQtyInput(e.target.value);
                        if (spareReviewError) setSpareReviewError('');
                      }}
                      disabled={isSubmittingSpareReview}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="admin-spare-review-notes"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Review Notes (Optional)
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {spareReviewNotesInput.trim().length}/500
                    </span>
                  </div>
                  <textarea
                    id="admin-spare-review-notes"
                    rows={3}
                    value={spareReviewNotesInput}
                    onChange={(e) => {
                      setSpareReviewNotesInput(e.target.value);
                      if (spareReviewError) setSpareReviewError('');
                    }}
                    disabled={isSubmittingSpareReview}
                    placeholder="Optional notes for the requesting technician (max 500 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmittingSpareReview}
                    onClick={() => setReviewSparePartModalState(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingSpareReview}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60 ${
                      reviewSparePartModalState.decision === 'approved'
                        ? 'bg-[#22C55E] text-[#080F1C] hover:bg-[#4ADE80]'
                        : 'bg-[#EF4444] text-[#F1F5F9] hover:bg-[#F87171]'
                    }`}
                  >
                    {isSubmittingSpareReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {reviewSparePartModalState.decision === 'approved'
                      ? 'Confirm Approval'
                      : 'Confirm Rejection'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Issue Approved Spare Parts Modal                                     */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {issueSparePartModalRequest && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isIssuingSpareParts && setIssueSparePartModalRequest(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-issue-spare-parts-title"
              className="w-full max-w-md rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const req = issueSparePartModalRequest;
                const itemObj =
                  req.inventoryItemId && typeof req.inventoryItemId === 'object'
                    ? req.inventoryItemId
                    : null;
                const liveInv = itemObj?._id
                  ? inventoryByIdMap.get(itemObj._id) || itemObj
                  : null;
                const remainingApproved = Math.max(
                  (req.quantityApproved ?? 0) - (req.quantityIssued ?? 0),
                  0
                );
                const unitLabel = liveInv?.unit ? ` ${liveInv.unit}` : '';

                return (
                  <form onSubmit={handleSubmitIssueSpareParts} className="space-y-4">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h2
                          id="admin-issue-spare-parts-title"
                          className="font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          Issue Approved Spare Parts
                        </h2>
                        <p className="text-xs text-[#94A3B8]">
                          {liveInv?.name || 'Inventory Item'}
                          {liveInv?.sku ? ` (${liveInv.sku})` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isIssuingSpareParts}
                        onClick={() => setIssueSparePartModalRequest(null)}
                        className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs">
                      <div>
                        <span className="text-[#94A3B8]">Approved</span>
                        <p className="font-mono-tech font-semibold text-[#F1F5F9]">
                          {req.quantityApproved ?? 0}
                          {unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#94A3B8]">Already Issued</span>
                        <p className="font-mono-tech font-semibold text-[#4ADE80]">
                          {req.quantityIssued ?? 0}
                          {unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#94A3B8]">Remaining Approved</span>
                        <p className="font-mono-tech font-semibold text-[#22D3EE]">
                          {remainingApproved}
                          {unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#94A3B8]">Available Stock</span>
                        <p className="font-mono-tech font-semibold text-[#F1F5F9]">
                          {typeof liveInv?.quantity === 'number'
                            ? `${liveInv.quantity}${unitLabel}`
                            : '—'}
                        </p>
                      </div>
                    </div>

                    {issueSpareError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{issueSpareError}</span>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="admin-issue-spare-qty"
                        className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                      >
                        Quantity to Issue (1 to {remainingApproved}){' '}
                        <span className="text-[#F87171]">*</span>
                      </label>
                      <input
                        id="admin-issue-spare-qty"
                        type="number"
                        min="1"
                        max={remainingApproved}
                        step="1"
                        value={issueQtyInput}
                        onChange={(e) => {
                          setIssueQtyInput(e.target.value);
                          if (issueSpareError) setIssueSpareError('');
                        }}
                        disabled={isIssuingSpareParts}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-start gap-2 rounded-xl border border-[#22D3EE]/30 bg-[#080F1C]/75 p-3 text-xs text-[#94A3B8]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                      <span>
                        Issuing parts deducts inventory stock and records a stock-out transaction on
                        the backend automatically.
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        disabled={isIssuingSpareParts}
                        onClick={() => setIssueSparePartModalRequest(null)}
                        className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isIssuingSpareParts || remainingApproved < 1}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                      >
                        {isIssuingSpareParts && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isIssuingSpareParts ? 'Issuing...' : 'Issue Parts'}
                      </button>
                    </div>
                  </form>
                );
              })()}
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Review Procurement Request Modal (Approve / Reject)                  */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {reviewProcurementModalState && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isSubmittingProcReview && setReviewProcurementModalState(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-review-procurement-title"
              className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-[#111C2E] p-6 shadow-2xl"
            >
              <form onSubmit={handleSubmitProcurementReview} className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h2
                      id="admin-review-procurement-title"
                      className="font-display text-lg font-bold text-[#F1F5F9]"
                    >
                      {reviewProcurementModalState.decision === 'approved'
                        ? 'Approve Procurement Request'
                        : 'Reject Procurement Request'}
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      {reviewProcurementModalState.request.inventoryItemId?.name ||
                        'Inventory Item'}
                      {reviewProcurementModalState.request.inventoryItemId?.sku
                        ? ` (${reviewProcurementModalState.request.inventoryItemId.sku})`
                        : ''}{' '}
                      • Requested: {reviewProcurementModalState.request.quantityRequested}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmittingProcReview}
                    onClick={() => setReviewProcurementModalState(null)}
                    className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {procReviewError && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{procReviewError}</span>
                  </div>
                )}

                {reviewProcurementModalState.decision === 'approved' && (
                  <div>
                    <label
                      htmlFor="admin-proc-approved-qty"
                      className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                    >
                      Approved Quantity (1 to{' '}
                      {reviewProcurementModalState.request.quantityRequested}){' '}
                      <span className="text-[#F87171]">*</span>
                    </label>
                    <input
                      id="admin-proc-approved-qty"
                      type="number"
                      min="1"
                      max={reviewProcurementModalState.request.quantityRequested}
                      step="1"
                      value={procApprovedQtyInput}
                      onChange={(e) => {
                        setProcApprovedQtyInput(e.target.value);
                        if (procReviewError) setProcReviewError('');
                      }}
                      disabled={isSubmittingProcReview}
                      className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="admin-proc-review-notes"
                      className="text-xs font-medium text-[#F1F5F9]"
                    >
                      Review Notes (Optional)
                    </label>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {procReviewNotesInput.trim().length}/1000
                    </span>
                  </div>
                  <textarea
                    id="admin-proc-review-notes"
                    rows={3}
                    value={procReviewNotesInput}
                    onChange={(e) => {
                      setProcReviewNotesInput(e.target.value);
                      if (procReviewError) setProcReviewError('');
                    }}
                    disabled={isSubmittingProcReview}
                    placeholder="Optional notes for the requesting lab assistant (max 1000 characters)..."
                    className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2 text-sm text-[#F1F5F9] placeholder-[#94A3B8]/50 focus:border-[#22D3EE] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={isSubmittingProcReview}
                    onClick={() => setReviewProcurementModalState(null)}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingProcReview}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60 ${
                      reviewProcurementModalState.decision === 'approved'
                        ? 'bg-[#22C55E] text-[#080F1C] hover:bg-[#4ADE80]'
                        : 'bg-[#EF4444] text-[#F1F5F9] hover:bg-[#F87171]'
                    }`}
                  >
                    {isSubmittingProcReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {reviewProcurementModalState.decision === 'approved'
                      ? 'Confirm Approval'
                      : 'Confirm Rejection'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </Motion.div>
        )}
      </AnimatePresence>

      {/* ==================================================================== */}
      {/* Receive Procurement Stock Modal                                      */}
      {/* ==================================================================== */}
      <AnimatePresence>
        {receiveStockModalRequest && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isReceivingProcStock && setReceiveStockModalRequest(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-receive-procurement-stock-title"
              className="w-full max-w-md rounded-2xl border border-[#22D3EE]/40 bg-[#111C2E] p-6 shadow-2xl"
            >
              {(() => {
                const req = receiveStockModalRequest;
                const itemObj =
                  req.inventoryItemId && typeof req.inventoryItemId === 'object'
                    ? req.inventoryItemId
                    : null;
                const liveInv = itemObj?._id
                  ? inventoryByIdMap.get(itemObj._id) || itemObj
                  : itemObj;
                const remainingApproved = Math.max(
                  (req.quantityApproved ?? 0) - (req.quantityReceived ?? 0),
                  0
                );
                const unitLabel = liveInv?.unit ? ` ${liveInv.unit}` : '';

                return (
                  <form onSubmit={handleSubmitReceiveProcurementStock} className="space-y-4">
                    <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h2
                          id="admin-receive-procurement-stock-title"
                          className="font-display text-lg font-bold text-[#F1F5F9]"
                        >
                          Receive Procurement Stock
                        </h2>
                        <p className="text-xs text-[#94A3B8]">
                          {liveInv?.name || 'Inventory Item'}
                          {liveInv?.sku ? ` (${liveInv.sku})` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isReceivingProcStock}
                        onClick={() => setReceiveStockModalRequest(null)}
                        className="rounded-lg p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5 text-xs">
                      <div>
                        <span className="text-[#94A3B8]">Approved</span>
                        <p className="font-mono-tech font-semibold text-[#F1F5F9]">
                          {req.quantityApproved ?? 0}
                          {unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#94A3B8]">Already Received</span>
                        <p className="font-mono-tech font-semibold text-[#4ADE80]">
                          {req.quantityReceived ?? 0}
                          {unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#94A3B8]">Remaining Approved</span>
                        <p className="font-mono-tech font-semibold text-[#22D3EE]">
                          {remainingApproved}
                          {unitLabel}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#94A3B8]">Current Stock</span>
                        <p className="font-mono-tech font-semibold text-[#F1F5F9]">
                          {typeof liveInv?.quantity === 'number'
                            ? `${liveInv.quantity}${unitLabel}`
                            : '—'}
                        </p>
                      </div>
                    </div>

                    {receiveStockError && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#F87171]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{receiveStockError}</span>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="admin-receive-proc-qty"
                        className="mb-1.5 block text-xs font-medium text-[#F1F5F9]"
                      >
                        Quantity Received (1 to {remainingApproved}){' '}
                        <span className="text-[#F87171]">*</span>
                      </label>
                      <input
                        id="admin-receive-proc-qty"
                        type="number"
                        min="1"
                        max={remainingApproved}
                        step="1"
                        value={receiveQtyInput}
                        onChange={(e) => {
                          setReceiveQtyInput(e.target.value);
                          if (receiveStockError) setReceiveStockError('');
                        }}
                        disabled={isReceivingProcStock}
                        className="w-full rounded-xl border border-slate-700 bg-[#080F1C]/85 px-3.5 py-2.5 text-sm text-[#F1F5F9] focus:border-[#22D3EE] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-start gap-2 rounded-xl border border-[#22D3EE]/30 bg-[#080F1C]/75 p-3 text-xs text-[#94A3B8]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                      <span>
                        Receiving stock increments inventory quantity and records a stock-in
                        transaction on the backend automatically.
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        disabled={isReceivingProcStock}
                        onClick={() => setReceiveStockModalRequest(null)}
                        className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-[#F1F5F9]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isReceivingProcStock || remainingApproved < 1}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-4 py-2 text-xs font-semibold text-[#080F1C] disabled:opacity-60"
                      >
                        {isReceivingProcStock && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        {isReceivingProcStock ? 'Recording...' : 'Confirm Receipt'}
                      </button>
                    </div>
                  </form>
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
        className="fixed bottom-4 right-4 z-[70] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((toast) => (
            <Motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3.5 shadow-xl backdrop-blur-xl text-xs ${
                toast.type === 'error'
                  ? 'border-[#EF4444]/50 bg-[#1B1220]/95 text-[#FCA5A5]'
                  : toast.type === 'warning'
                  ? 'border-[#F59E0B]/50 bg-[#1E1A16]/95 text-[#FDE68A]'
                  : 'border-[#22C55E]/50 bg-[#0F211E]/95 text-[#BBF7D0]'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
              ) : toast.type === 'warning' ? (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[#F1F5F9]">{toast.title}</p>
                <p className="mt-0.5 leading-relaxed">{toast.message}</p>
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

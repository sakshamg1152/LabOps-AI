import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Boxes,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Database,
  FileSearch,
  FlaskConical,
  Gauge,
  GraduationCap,
  Layers,
  Mail,
  Menu,
  Microscope,
  Network,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/* -------------------------------------------------------------------------- */
/* Reusable Animation Variants                                                */
/* -------------------------------------------------------------------------- */

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
};

const heroItemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const sectionRevealVariants = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

const staggerGridVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardItemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

const defaultViewport = { once: true, amount: 0.12 };

/* -------------------------------------------------------------------------- */
/* Static & Illustrative Demo Data                                            */
/* -------------------------------------------------------------------------- */

const NAV_LINKS = [
  { label: 'Home', target: 'home' },
  { label: 'Features', target: 'features' },
  { label: 'How It Works', target: 'how-it-works' },
  { label: 'AI Capabilities', target: 'ai-capabilities' },
];

const PROBLEMS_DATA = [
  {
    icon: ClipboardCheck,
    problem: 'Manual Equipment Tracking',
    limitation: 'Spreadsheets and paper logs lose calibration dates, usage history, and current unit status.',
    solution: 'Centralized digital asset registry with live operational states, serial tracking, and service logs.',
    accent: '#22D3EE',
  },
  {
    icon: AlertTriangle,
    problem: 'Unorganized Maintenance Complaints',
    limitation: 'Fault reports arrive over emails or verbal notes without diagnostics or equipment context.',
    solution: 'Structured fault intake paired with RAG retrieval of manuals and historical repair records.',
    accent: '#8B5CF6',
  },
  {
    icon: CalendarClock,
    problem: 'Laboratory Booking Conflicts',
    limitation: 'Double-booked benches and unavailable instruments disrupt lab sessions and research timelines.',
    solution: 'Conflict-aware smart scheduling that checks room capacity and equipment readiness automatically.',
    accent: '#14B8A6',
  },
  {
    icon: Boxes,
    problem: 'Inventory Shortages',
    limitation: 'Critical reagents and replacement parts run out mid-semester due to delayed restock checks.',
    solution: 'Automated threshold monitoring and procurement recommendations triggered before stock depletion.',
    accent: '#F59E0B',
  },
  {
    icon: Wrench,
    problem: 'Prolonged Equipment Downtime',
    limitation: 'Slow root-cause triage and unclear technician availability delay essential instrument repairs.',
    solution: 'Multi-agent fault analysis and automated technician allocation shorten resolution turnaround.',
    accent: '#EF4444',
  },
  {
    icon: Gauge,
    problem: 'Lack of Operational Insights',
    limitation: 'Administrators lack visibility into lab utilization, recurring faults, and maintenance bottlenecks.',
    solution: 'Real-time operational telemetry and trend charts surface actionable insights across every department.',
    accent: '#22D3EE',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Fault Reported',
    description: 'Student reports an equipment fault with symptom tags and instrument ID.',
    artifact: 'Ticket #LAB-408 • Optical Bench Drift',
    icon: AlertTriangle,
    color: '#22D3EE',
  },
  {
    step: '02',
    title: 'RAG Context Retrieval',
    description: 'AI retrieves equipment documentation, OEM manuals, and maintenance history.',
    artifact: '3 Manuals + 4 Past Logs Indexed',
    icon: FileSearch,
    color: '#14B8A6',
  },
  {
    step: '03',
    title: 'Multi-Agent Analysis',
    description: 'Specialized AI agents analyze root causes, spare parts, and scheduling windows.',
    artifact: 'Resolution Plan + Slot Drafted',
    icon: Bot,
    color: '#8B5CF6',
  },
  {
    step: '04',
    title: 'Human-in-the-Loop Approval',
    description: 'Administrator reviews diagnostic evidence and approves the maintenance plan.',
    artifact: 'Admin Sign-Off Gate Verified',
    icon: ShieldCheck,
    color: '#22D3EE',
  },
  {
    step: '05',
    title: 'Technician Resolution',
    description: 'Assigned technician receives the diagnostic brief and resolves the hardware issue.',
    artifact: 'Work Order Executed • Part Replaced',
    icon: Wrench,
    color: '#F59E0B',
  },
  {
    step: '06',
    title: 'Registry Synchronized',
    description: 'System updates maintenance records, stock levels, and live equipment status.',
    artifact: 'Status Restored: Operational',
    icon: CheckCircle2,
    color: '#22C55E',
  },
];

const SPECIALIZED_AGENTS = [
  {
    id: 'diagnostic',
    name: 'Diagnostic Agent',
    role: 'RAG fault triage & OEM manual correlation',
    icon: FileSearch,
    color: '#22D3EE',
    x: 18,
    y: 22,
  },
  {
    id: 'inventory',
    name: 'Inventory Agent',
    role: 'Spare parts & reagent availability check',
    icon: Boxes,
    color: '#14B8A6',
    x: 82,
    y: 22,
  },
  {
    id: 'scheduling',
    name: 'Scheduling Agent',
    role: 'Zero-conflict maintenance window selection',
    icon: CalendarCheck,
    color: '#8B5CF6',
    x: 14,
    y: 54,
  },
  {
    id: 'technician',
    name: 'Technician Allocation Agent',
    role: 'Skill-matched technician workload routing',
    icon: UserCog,
    color: '#F59E0B',
    x: 86,
    y: 54,
  },
  {
    id: 'notification',
    name: 'Notification Agent',
    role: 'Role-targeted alerts & approval dispatches',
    icon: Bell,
    color: '#22D3EE',
    x: 24,
    y: 84,
  },
  {
    id: 'monitoring',
    name: 'Monitoring Agent',
    role: 'Continuous health & SLA state tracking',
    icon: Activity,
    color: '#22C55E',
    x: 76,
    y: 84,
  },
];

const AGENT_DEMO_SEQUENCE = [
  {
    stage: 'Step 1 / 4',
    activity: 'Analyzing equipment complaint...',
    detail: 'Correlating FTIR Spectrometer error code E-14 against maintenance logs and calibration manuals.',
    activeAgents: ['diagnostic', 'monitoring'],
    badge: 'RAG Retrieval Active',
  },
  {
    stage: 'Step 2 / 4',
    activity: 'Checking component availability...',
    detail: 'Verifying ZnSe beam splitter inventory in Central Instrumentation Store (2 units in stock).',
    activeAgents: ['inventory', 'diagnostic'],
    badge: 'Stock Verified',
  },
  {
    stage: 'Step 3 / 4',
    activity: 'Finding maintenance slot...',
    detail: 'Reserving Lab B-204 window (14:00–15:30) and matching Optics-certified technician.',
    activeAgents: ['scheduling', 'technician'],
    badge: 'Slot & Technician Matched',
  },
  {
    stage: 'Step 4 / 4',
    activity: 'Awaiting administrator approval...',
    detail: 'Human-in-the-loop review packet dispatched with diagnostic summary and estimated downtime.',
    activeAgents: ['notification', 'monitoring'],
    badge: 'HITL Approval Gate',
  },
];

const HEALTH_CHART_DATA = [
  { day: 'Mon', operational: 93, maintenance: 5, faulty: 2 },
  { day: 'Tue', operational: 94, maintenance: 4, faulty: 2 },
  { day: 'Wed', operational: 91, maintenance: 6, faulty: 3 },
  { day: 'Thu', operational: 95, maintenance: 4, faulty: 1 },
  { day: 'Fri', operational: 94, maintenance: 5, faulty: 1 },
  { day: 'Sat', operational: 96, maintenance: 3, faulty: 1 },
];

const INITIAL_DEMO_APPROVALS = [
  {
    id: 'APR-209',
    title: 'FTIR Beam Splitter Replacement',
    lab: 'Analytical Chem Lab B-204',
    agentNote: 'Diagnostic & Inventory Agents verified spare stock.',
    status: 'pending',
  },
  {
    id: 'APR-210',
    title: 'HPLC Pump Seal Calibration Slot',
    lab: 'Biotech Research Lab C-112',
    agentNote: 'Scheduling Agent found conflict-free 90m window.',
    status: 'pending',
  },
];

const RECENT_DEMO_COMPLAINTS = [
  {
    id: 'TKT-408',
    equipment: 'Bruker Alpha II FTIR',
    lab: 'Chem Lab B-204',
    priority: 'High',
    status: 'Maintenance',
    statusColor: '#F59E0B',
  },
  {
    id: 'TKT-407',
    equipment: 'Agilent 1260 HPLC',
    lab: 'Biotech Lab C-112',
    priority: 'Critical',
    status: 'Faulty',
    statusColor: '#EF4444',
  },
  {
    id: 'TKT-405',
    equipment: 'Tektronix MSO44 Scope',
    lab: 'VLSI Lab A-301',
    priority: 'Routine',
    status: 'Operational',
    statusColor: '#22C55E',
  },
  {
    id: 'TKT-403',
    equipment: 'Eppendorf 5425R Centrifuge',
    lab: 'Microbiology Lab D-105',
    priority: 'Medium',
    status: 'Maintenance',
    statusColor: '#F59E0B',
  },
];

const USER_ROLES_DATA = [
  {
    role: 'Administrator',
    icon: ShieldCheck,
    accent: '#22D3EE',
    responsibility: 'Governs institution-wide lab policies, approves AI maintenance plans, and monitors compliance.',
    benefit: 'Complete visibility across departments with controlled human-in-the-loop oversight.',
  },
  {
    role: 'Lab Assistant',
    icon: FlaskConical,
    accent: '#14B8A6',
    responsibility: 'Manages daily lab readiness, equipment check-ins, consumable stock, and session prep.',
    benefit: 'Eliminates manual spreadsheets with automated low-stock alerts and live booking rosters.',
  },
  {
    role: 'Student',
    icon: GraduationCap,
    accent: '#8B5CF6',
    responsibility: 'Checks lab/instrument availability, submits slot requests, and reports equipment issues.',
    benefit: 'Guided fault submission and transparent booking confirmations without administrative friction.',
  },
  {
    role: 'Faculty',
    icon: Users,
    accent: '#22D3EE',
    responsibility: 'Coordinates coursework lab blocks, reserves specialized research equipment, and tracks readiness.',
    benefit: 'Reliable experiment scheduling backed by real-time equipment health verification.',
  },
  {
    role: 'Technician',
    icon: Wrench,
    accent: '#F59E0B',
    responsibility: 'Executes approved repairs, logs calibration outcomes, and updates hardware status.',
    benefit: 'Arrives on-site with AI-compiled diagnostic context, OEM references, and reserved parts.',
  },
];

/* -------------------------------------------------------------------------- */
/* Custom Brand Icon (Lab + AI Core SVG)                                      */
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
        stroke="url(#labops-logo-stroke)"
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
        <linearGradient id="labops-logo-stroke" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" stopOpacity="0.8" />
          <stop offset="1" stopColor="#8B5CF6" stopOpacity="0.6" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Hero Right Visual: Central AI Core & Animated Laboratory Topology          */
/* -------------------------------------------------------------------------- */

function HeroTopologyVisual() {
  const nodes = [
    {
      id: 'equipment',
      label: 'Equipment',
      meta: '437 Live Assets',
      icon: Microscope,
      color: '#22D3EE',
      position: 'top-3 left-2 sm:top-4 sm:left-4',
    },
    {
      id: 'scheduling',
      label: 'Scheduling',
      meta: 'Smart Slots',
      icon: CalendarCheck,
      color: '#14B8A6',
      position: 'top-3 right-2 sm:top-4 sm:right-4',
    },
    {
      id: 'maintenance',
      label: 'Maintenance',
      meta: 'Auto Triage',
      icon: Wrench,
      color: '#8B5CF6',
      position: 'bottom-12 left-2 sm:bottom-14 sm:left-4',
    },
    {
      id: 'inventory',
      label: 'Inventory',
      meta: 'Stock Alerts',
      icon: Boxes,
      color: '#14B8A6',
      position: 'bottom-12 right-2 sm:bottom-14 sm:right-4',
    },
  ];

  // SVG lines from corner hubs to central AI core
  const svgPaths = [
    { id: 'p1', d: 'M 105 75 Q 175 105 235 162', color: '#22D3EE', duration: 2.8, delay: 0 },
    { id: 'p2', d: 'M 395 75 Q 325 105 265 162', color: '#14B8A6', duration: 3.1, delay: 0.4 },
    { id: 'p3', d: 'M 105 280 Q 175 255 235 212', color: '#8B5CF6', duration: 2.9, delay: 0.8 },
    { id: 'p4', d: 'M 395 280 Q 325 255 265 212', color: '#22D3EE', duration: 3.2, delay: 1.2 },
  ];

  return (
    <div className="relative mx-auto w-full max-w-[540px] rounded-2xl border border-slate-800/90 bg-[#0B1424]/90 p-4 sm:p-6 shadow-2xl shadow-cyan-950/20 overflow-hidden">
      {/* Subtle technical grid inside hero canvas */}
      <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-65" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.12),transparent_62%)]" />

      {/* Top status bar inside visual */}
      <div className="relative z-10 mb-3 flex items-center justify-between border-b border-slate-800/80 pb-3 text-[11px] font-mono-tech text-[#94A3B8]">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
          <span className="text-[#F1F5F9]">LABOPS_CORE // TOPOLOGY</span>
        </div>
        <span className="rounded border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-2 py-0.5 text-[#C4B5FD]">
          6 AGENTS READY
        </span>
      </div>

      {/* Main interactive canvas */}
      <div className="relative h-[355px] sm:h-[395px] w-full">
        {/* Animated SVG Connections & Moving Data Particles */}
        <svg
          viewBox="0 0 500 400"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <filter id="node-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {svgPaths.map((p) => (
            <g key={p.id}>
              {/* Base structural track */}
              <path
                d={p.d}
                fill="none"
                stroke="#1E293B"
                strokeWidth="2"
              />
              {/* Animated dashed energy flow */}
              <Motion.path
                d={p.d}
                fill="none"
                stroke={p.color}
                strokeWidth="1.75"
                strokeOpacity="0.7"
                strokeDasharray="6 8"
                initial={{ pathLength: 0, strokeDashoffset: 0 }}
                animate={{ pathLength: 1, strokeDashoffset: -56 }}
                transition={{
                  pathLength: { duration: 1.1, ease: 'easeOut' },
                  strokeDashoffset: { duration: p.duration, repeat: Infinity, ease: 'linear' },
                }}
              />
              {/* Moving data particle along exact SVG path */}
              <circle r="4" fill={p.color} filter="url(#node-glow)">
                <animateMotion
                  dur={`${p.duration}s`}
                  repeatCount="indefinite"
                  begin={`${p.delay}s`}
                  path={p.d}
                />
              </circle>
              {/* Return telemetry pulse */}
              <circle r="2.8" fill="#F1F5F9" opacity="0.85">
                <animateMotion
                  dur={`${p.duration + 0.9}s`}
                  repeatCount="indefinite"
                  begin={`${p.delay + 0.6}s`}
                  keyPoints="1;0"
                  keyTimes="0;1"
                  calcMode="linear"
                  path={p.d}
                />
              </circle>
            </g>
          ))}
        </svg>

        {/* Central LabOps AI Core */}
        <div className="absolute left-1/2 top-[44%] z-20 -translate-x-1/2 -translate-y-1/2">
          <div className="relative flex h-32 w-32 sm:h-36 sm:w-36 items-center justify-center">
            {/* Outer rotating dashed telemetry ring */}
            <Motion.div
              className="absolute inset-0 rounded-full border border-dashed border-[#22D3EE]/45"
              animate={{ rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            />
            {/* Inner counter-rotating violet ring */}
            <Motion.div
              className="absolute inset-2.5 rounded-full border border-[#8B5CF6]/40"
              animate={{ rotate: -360 }}
              transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
            />
            {/* Core sphere */}
            <Motion.div
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border border-[#22D3EE]/60 bg-[#111C2E]/95 shadow-[0_0_32px_rgba(34,211,238,0.18)] backdrop-blur-md text-center"
            >
              <Cpu className="mb-1 h-5 w-5 text-[#22D3EE]" />
              <span className="font-display text-xs sm:text-sm font-bold tracking-tight text-[#F1F5F9]">
                LabOps
              </span>
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#22D3EE]">
                AI Core
              </span>
            </Motion.div>
          </div>
        </div>

        {/* 4 Corner Satellite Nodes */}
        {nodes.map((node, index) => {
          const Icon = node.icon;
          return (
            <Motion.div
              key={node.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: [0, index % 2 === 0 ? -5 : 5, 0],
              }}
              transition={{
                opacity: { duration: 0.5, delay: 0.2 + index * 0.1 },
                scale: { duration: 0.5, delay: 0.2 + index * 0.1 },
                y: {
                  duration: 4 + index * 0.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: index * 0.3,
                },
              }}
              whileHover={{ scale: 1.04, borderColor: node.color }}
              className={`absolute ${node.position} z-20 w-[144px] sm:w-[172px] rounded-xl border border-slate-700/80 bg-[#111C2E]/90 p-2.5 sm:p-3 backdrop-blur-md shadow-lg transition-colors`}
            >
              <div className="flex items-center gap-2">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: `${node.color}50`,
                    backgroundColor: `${node.color}18`,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: node.color }} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#F1F5F9]">{node.label}</p>
                  <p className="truncate text-[10px] text-[#94A3B8]">{node.meta}</p>
                </div>
              </div>
            </Motion.div>
          );
        })}

        {/* Floating Interface Micro-Telemetry Badges */}
        <Motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-1 left-1/2 z-30 -translate-x-1/2 hidden sm:flex items-center gap-3 rounded-full border border-slate-700/80 bg-[#080F1C]/90 px-3.5 py-1.5 text-[11px] font-mono-tech text-[#94A3B8] backdrop-blur-md"
        >
          <span className="flex items-center gap-1.5 text-[#22D3EE]">
            <Sparkles className="h-3 w-3" /> RAG Pipeline Indexed
          </span>
          <span className="h-3 w-px bg-slate-700" />
          <span className="text-[#14B8A6]">HITL Gate: Armed</span>
        </Motion.div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* LandingPage Main Component                                                 */
/* -------------------------------------------------------------------------- */

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);
  const [activeAgentStage, setActiveAgentStage] = useState(0);
  const [demoApprovals, setDemoApprovals] = useState(INITIAL_DEMO_APPROVALS);

  // Sequential animation loop for Section 5 (Workflow) & Section 6 (Agentic AI sequence)
  useEffect(() => {
    const workflowTimer = setInterval(() => {
      setActiveWorkflowStep((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 3000);

    const agentTimer = setInterval(() => {
      setActiveAgentStage((prev) => (prev + 1) % AGENT_DEMO_SEQUENCE.length);
    }, 2600);

    return () => {
      clearInterval(workflowTimer);
      clearInterval(agentTimer);
    };
  }, []);

  const scrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDemoApproval = (id, decision) => {
    setDemoApprovals((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: decision } : item))
    );
  };

  const resetDemoApprovals = () => {
    setDemoApprovals(INITIAL_DEMO_APPROVALS);
  };

  const currentAgentStage = AGENT_DEMO_SEQUENCE[activeAgentStage];

  return (
    <div className="min-h-screen bg-[#080F1C] text-[#F1F5F9] overflow-x-hidden">
      {/* ==================================================================== */}
      {/* SECTION 1: STICKY NAVIGATION BAR                                     */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#080F1C]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] rounded-lg"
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
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
            {NAV_LINKS.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => scrollToSection(item.target)}
                className="whitespace-nowrap text-sm font-medium text-[#94A3B8] transition-colors hover:text-[#22D3EE] focus:outline-none focus-visible:text-[#22D3EE]"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Desktop Auth CTAs (Prepared for future /login and /register routes) */}
          <div className="hidden lg:flex items-center gap-3">
            <Motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link
                to="/login"
                className="inline-flex whitespace-nowrap items-center rounded-lg border border-slate-700 bg-[#111C2E]/80 px-4 py-2 text-sm font-medium text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
              >
                Login
              </Link>
            </Motion.div>
            <Motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/register"
                className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#080F1C] shadow-sm shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Motion.div>
          </div>

          {/* Mobile & Tablet Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg border border-slate-700/80 bg-[#111C2E] p-2 text-[#F1F5F9] lg:hidden hover:border-[#22D3EE]/60"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Animated Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <Motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="overflow-hidden border-t border-slate-800/80 bg-[#0B1424] lg:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {NAV_LINKS.map((item) => (
                  <button
                    key={item.target}
                    type="button"
                    onClick={() => scrollToSection(item.target)}
                    className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#94A3B8] transition-colors hover:bg-[#111C2E] hover:text-[#22D3EE]"
                  >
                    {item.label}
                  </button>
                ))}
                <div className="mt-4 grid grid-cols-2 gap-3 pt-3 border-t border-slate-800">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center rounded-lg border border-slate-700 bg-[#111C2E] px-4 py-2.5 text-sm font-medium text-[#F1F5F9]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-lg bg-[#22D3EE] px-4 py-2.5 text-sm font-semibold text-[#080F1C]"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* ==================================================================== */}
        {/* SECTION 2: HERO SECTION                                              */}
        {/* ==================================================================== */}
        <section id="home" className="relative overflow-hidden border-b border-slate-800/70">
          {/* Technical Grid + Ambient Glows */}
          <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-55" />
          <div className="pointer-events-none absolute -top-28 left-1/4 h-80 w-80 rounded-full bg-[#22D3EE]/10 blur-[110px]" />
          <div className="pointer-events-none absolute bottom-0 right-1/5 h-80 w-80 rounded-full bg-[#8B5CF6]/10 blur-[120px]" />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
            {/* Hero Copy */}
            <Motion.div
              variants={heroContainerVariants}
              initial="hidden"
              animate="visible"
              className="lg:col-span-6"
            >
              <Motion.div
                variants={heroItemVariants}
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#111C2E]/90 px-3.5 py-1.5 text-xs font-mono-tech text-[#22D3EE]"
              >
                <span className="h-2 w-2 rounded-full bg-[#22D3EE] animate-pulse" />
                ACADEMIC LABORATORY INTELLIGENCE PLATFORM
              </Motion.div>

              <Motion.h1
                variants={heroItemVariants}
                className="font-display text-4xl font-bold tracking-tight text-[#F1F5F9] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]"
              >
                Smarter Labs.{' '}
                <span className="bg-gradient-to-r from-[#22D3EE] via-[#14B8A6] to-[#8B5CF6] bg-clip-text text-transparent">
                  Intelligent Operations.
                </span>
              </Motion.h1>

              <Motion.p
                variants={heroItemVariants}
                className="mt-5 max-w-xl text-base leading-relaxed text-[#94A3B8] sm:text-lg"
              >
                Transform laboratory management with intelligent AI agents, automated maintenance
                coordination, smart scheduling and real-time equipment monitoring.
              </Motion.p>

              <Motion.div
                variants={heroItemVariants}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <Motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-6 py-3.5 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/20 transition-colors hover:bg-[#38BDF8]"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Motion.div>

                <Motion.button
                  type="button"
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => scrollToSection('dashboard-preview')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#111C2E]/85 px-6 py-3.5 text-sm font-semibold text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                >
                  Explore Platform
                </Motion.button>
              </Motion.div>

              {/* Architectural Capabilities Strip */}
              <Motion.div
                variants={heroItemVariants}
                className="mt-10 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-6 text-xs text-[#94A3B8]"
              >
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#111C2E]/70 px-3 py-1.5">
                  <Bot className="h-3.5 w-3.5 text-[#8B5CF6]" /> Multi-Agent Orchestration
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#111C2E]/70 px-3 py-1.5">
                  <Database className="h-3.5 w-3.5 text-[#22D3EE]" /> RAG Diagnostics
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-[#111C2E]/70 px-3 py-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#14B8A6]" /> Human-in-the-Loop Control
                </span>
              </Motion.div>
            </Motion.div>

            {/* Hero Custom Animated Topology Visual */}
            <Motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <HeroTopologyVisual />
            </Motion.div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 3: PROBLEMS WE SOLVE                                         */}
        {/* ==================================================================== */}
        <section id="problems" className="relative py-20 sm:py-24 border-b border-slate-800/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="font-mono-tech text-xs uppercase tracking-widest text-[#22D3EE]">
                Operational Challenges
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                Replacing Fragmented Lab Workflows with Autonomous Precision
              </h2>
              <p className="mt-3.5 text-base text-[#94A3B8]">
                Academic laboratories face recurring coordination breakdowns when assets, schedules,
                inventory, and repairs live in disconnected tools.
              </p>
            </Motion.div>

            <Motion.div
              variants={staggerGridVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
            >
              {PROBLEMS_DATA.map((item) => {
                const Icon = item.icon;
                return (
                  <Motion.div
                    key={item.problem}
                    variants={cardItemVariants}
                    whileHover={{ y: -4 }}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#111C2E]/80 p-6 transition-colors hover:border-[#22D3EE]/45"
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-xl border"
                          style={{
                            borderColor: `${item.accent}40`,
                            backgroundColor: `${item.accent}15`,
                          }}
                        >
                          <Icon className="h-5 w-5" style={{ color: item.accent }} />
                        </div>
                        <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                          CHALLENGE → SOLUTION
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                        {item.problem}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                        {item.limitation}
                      </p>
                    </div>

                    <div className="mt-5 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3.5">
                      <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#14B8A6]">
                        LabOps AI Resolution
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#F1F5F9]/90">
                        {item.solution}
                      </p>
                    </div>
                  </Motion.div>
                );
              })}
            </Motion.div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 4: CORE FEATURES (BENTO GRID)                                */}
        {/* ==================================================================== */}
        <section id="features" className="relative py-20 sm:py-24 border-b border-slate-800/70">
          <div className="pointer-events-none absolute inset-0 lab-dot-bg opacity-35" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="font-mono-tech text-xs uppercase tracking-widest text-[#14B8A6]">
                Platform Architecture
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                Everything Your Institution Needs to Operate Modern Labs
              </h2>
              <p className="mt-3.5 text-base text-[#94A3B8]">
                Eight integrated operational modules engineered for campus laboratories, research
                centres, and technical maintenance teams.
              </p>
            </Motion.div>

            {/* Bento Grid */}
            <Motion.div
              variants={staggerGridVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12"
            >
              {/* 1. Intelligent Equipment Management */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#22D3EE]/50"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10">
                      <Microscope className="h-5 w-5 text-[#22D3EE]" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#F1F5F9]">
                      Intelligent Equipment Management
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                      Track instrument lifecycle, calibration schedules, warranty status, and live
                      health states across every campus department.
                    </p>
                  </div>
                </div>
                {/* Miniature visual */}
                <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-800/90 bg-[#080F1C]/80 p-3 text-xs">
                  <div className="rounded-lg bg-[#111C2E] p-2.5">
                    <span className="text-[10px] font-mono-tech text-[#94A3B8]">OPERATIONAL</span>
                    <p className="mt-0.5 font-display text-base font-bold text-[#22C55E]">94.2%</p>
                  </div>
                  <div className="rounded-lg bg-[#111C2E] p-2.5">
                    <span className="text-[10px] font-mono-tech text-[#94A3B8]">CALIBRATING</span>
                    <p className="mt-0.5 font-display text-base font-bold text-[#F59E0B]">4.1%</p>
                  </div>
                  <div className="rounded-lg bg-[#111C2E] p-2.5">
                    <span className="text-[10px] font-mono-tech text-[#94A3B8]">FAULTY</span>
                    <p className="mt-0.5 font-display text-base font-bold text-[#EF4444]">1.7%</p>
                  </div>
                </div>
              </Motion.div>

              {/* 2. Smart Laboratory Booking */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-6 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#14B8A6]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10">
                  <CalendarCheck className="h-5 w-5 text-[#14B8A6]" />
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F1F5F9]">
                  Smart Laboratory Booking
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Coordinate student, faculty, and maintenance schedules with automated conflict
                  resolution and real-time instrument readiness checks.
                </p>
                {/* Miniature booking slots visual */}
                <div className="mt-5 space-y-2 rounded-xl border border-slate-800/90 bg-[#080F1C]/80 p-3 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-[#111C2E] px-3 py-2">
                    <span className="font-mono-tech text-[#F1F5F9]">09:00 – 11:00 • Optics Lab A</span>
                    <span className="rounded bg-[#22C55E]/15 px-2 py-0.5 text-[10px] font-medium text-[#22C55E]">
                      Confirmed
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#111C2E] px-3 py-2">
                    <span className="font-mono-tech text-[#F1F5F9]">14:00 – 15:30 • Chem Lab B</span>
                    <span className="rounded bg-[#8B5CF6]/15 px-2 py-0.5 text-[10px] font-medium text-[#C4B5FD]">
                      AI Maintenance Hold
                    </span>
                  </div>
                </div>
              </Motion.div>

              {/* 3. AI-Powered Fault Diagnosis */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#8B5CF6]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10">
                  <FileSearch className="h-5 w-5 text-[#8B5CF6]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  AI-Powered Fault Diagnosis
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Retrieval-Augmented Generation searches OEM manuals and past repair tickets to
                  pinpoint probable root causes.
                </p>
                <div className="mt-4 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3 font-mono-tech text-[11px] text-[#94A3B8]">
                  <span className="text-[#8B5CF6]">RAG Match:</span> Manual §4.2 — Laser alignment
                  drift detected in prior 2 incidents.
                </div>
              </Motion.div>

              {/* 4. Automated Maintenance Coordination */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#22D3EE]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10">
                  <Wrench className="h-5 w-5 text-[#22D3EE]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Automated Maintenance Coordination
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Automatically packages fault logs, spare parts, and qualified technician routing
                  into structured work orders.
                </p>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3 py-2.5 text-[11px] font-mono-tech">
                  <span className="text-[#94A3B8]">Triage → Assign</span>
                  <span className="text-[#22D3EE]">Tech #04 Matched</span>
                </div>
              </Motion.div>

              {/* 5. Inventory & Procurement Management */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#14B8A6]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10">
                  <PackageCheck className="h-5 w-5 text-[#14B8A6]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Inventory & Procurement Management
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Monitor consumables, reagents, and replacement components with automated low-stock
                  thresholds and reorder queues.
                </p>
                <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 p-3">
                  <div className="flex justify-between text-[11px] text-[#94A3B8]">
                    <span>HPLC Columns</span>
                    <span className="text-[#22C55E]">78%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800">
                    <div className="h-1.5 w-[78%] rounded-full bg-[#14B8A6]" />
                  </div>
                </div>
              </Motion.div>

              {/* 6. Real-Time Analytics */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#22D3EE]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10">
                  <Activity className="h-5 w-5 text-[#22D3EE]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Real-Time Analytics
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Visualize lab utilization, fault recurrence, and maintenance turnaround in unified
                  operational telemetry charts.
                </p>
                {/* Miniature animated bars */}
                <div className="mt-4 flex h-16 items-end gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3 py-2.5">
                  {[42, 68, 54, 86, 72, 92, 80, 95].map((height, idx) => (
                    <Motion.div
                      key={idx}
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, delay: idx * 0.05 }}
                      style={{ height: `${height}%`, originY: 1 }}
                      className={`flex-1 rounded-t ${
                        idx % 3 === 0 ? 'bg-[#8B5CF6]/80' : 'bg-[#22D3EE]/80'
                      }`}
                    />
                  ))}
                </div>
              </Motion.div>

              {/* 7. Multi-Agent AI Orchestration */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#8B5CF6]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10">
                  <Network className="h-5 w-5 text-[#8B5CF6]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Multi-Agent AI Orchestration
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  A supervisor coordinator delegates diagnostics, inventory checks, scheduling, and
                  routing across specialized agents.
                </p>
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3 py-2.5 text-[11px] font-mono-tech text-[#C4B5FD]">
                  <span className="h-2 w-2 rounded-full bg-[#8B5CF6] animate-pulse" />
                  Supervisor → 6 Specialized Workers
                </div>
              </Motion.div>

              {/* 8. Human-in-the-Loop Approvals */}
              <Motion.div
                variants={cardItemVariants}
                whileHover={{ y: -4 }}
                className="lg:col-span-3 rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-6 transition-colors hover:border-[#14B8A6]/50"
              >
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#14B8A6]/35 bg-[#14B8A6]/10">
                  <UserCheck className="h-5 w-5 text-[#14B8A6]" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                  Human-in-the-Loop Approvals
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Administrators verify AI-proposed plans, costs, and downtime windows before
                  execution.
                </p>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-[#080F1C]/80 px-3 py-2 text-[11px]">
                  <span className="text-[#94A3B8]">Policy Gate</span>
                  <span className="rounded bg-[#22D3EE]/15 px-2 py-0.5 font-medium text-[#22D3EE]">
                    Sign-off Required
                  </span>
                </div>
              </Motion.div>
            </Motion.div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 5: HOW LABOPS AI WORKS                                       */}
        {/* ==================================================================== */}
        <section id="how-it-works" className="relative py-20 sm:py-24 border-b border-slate-800/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="font-mono-tech text-xs uppercase tracking-widest text-[#22D3EE]">
                Autonomous Resolution Pipeline
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                Beyond a Chatbot: Structured End-to-End Execution
              </h2>
              <p className="mt-3.5 text-base text-[#94A3B8]">
                Every reported fault triggers a deterministic, auditable workflow from initial RAG
                triage through human approval and hardware recovery.
              </p>
            </Motion.div>

            {/* Animated Pipeline Visualization */}
            <div className="mt-14 relative">
              {/* Animated SVG horizontal connector on large screens */}
              <div className="hidden lg:block pointer-events-none absolute top-[54px] left-[8%] right-[8%] h-1">
                <div className="h-0.5 w-full bg-slate-800 relative overflow-hidden rounded-full">
                  <Motion.div
                    className="h-full bg-gradient-to-r from-[#22D3EE] via-[#8B5CF6] to-[#22C55E]"
                    initial={{ width: '0%' }}
                    animate={{ width: `${((activeWorkflowStep + 1) / WORKFLOW_STEPS.length) * 100}%` }}
                    transition={{ duration: 0.55, ease: 'easeInOut' }}
                  />
                </div>
              </div>

              <Motion.div
                variants={staggerGridVariants}
                initial="hidden"
                whileInView="visible"
                viewport={defaultViewport}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6"
              >
                {WORKFLOW_STEPS.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeWorkflowStep;
                  const isCompleted = idx < activeWorkflowStep;
                  return (
                    <Motion.button
                      key={item.step}
                      type="button"
                      variants={cardItemVariants}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveWorkflowStep(idx)}
                      className={`relative flex flex-col text-left rounded-2xl border p-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] ${
                        isActive
                          ? 'border-[#22D3EE] bg-[#111C2E] shadow-lg shadow-[#22D3EE]/10'
                          : isCompleted
                          ? 'border-[#14B8A6]/40 bg-[#111C2E]/80'
                          : 'border-slate-800 bg-[#111C2E]/55 hover:border-slate-700'
                      }`}
                    >
                      <div className="mb-4 flex items-center justify-between">
                        <div
                          className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border transition-colors"
                          style={{
                            borderColor: isActive ? item.color : `${item.color}45`,
                            backgroundColor: isActive ? `${item.color}22` : `${item.color}12`,
                          }}
                        >
                          <Icon className="h-5 w-5" style={{ color: item.color }} />
                        </div>
                        <span className="font-mono-tech text-xs font-semibold text-[#94A3B8]">
                          STEP {item.step}
                        </span>
                      </div>

                      <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                        {item.description}
                      </p>

                      <div className="mt-auto pt-3">
                        <div className="rounded-lg border border-slate-800/90 bg-[#080F1C]/85 px-2.5 py-1.5 font-mono-tech text-[10px] text-[#22D3EE]">
                          {item.artifact}
                        </div>
                      </div>
                    </Motion.button>
                  );
                })}
              </Motion.div>
            </div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 6: AGENTIC AI CAPABILITIES                                   */}
        {/* ==================================================================== */}
        <section id="ai-capabilities" className="relative py-20 sm:py-24 border-b border-slate-800/70">
          <div className="pointer-events-none absolute right-0 top-1/4 h-96 w-96 rounded-full bg-[#8B5CF6]/10 blur-[120px]" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end"
            >
              <div className="max-w-2xl">
                <span className="font-mono-tech text-xs uppercase tracking-widest text-[#8B5CF6]">
                  Multi-Agent Architecture
                </span>
                <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                  Supervisor Agent & Six Specialized Workers
                </h2>
                <p className="mt-3 text-base text-[#94A3B8]">
                  A central Supervisor orchestrates six domain-specific agents that verify manuals,
                  parts, lab slots, technician skills, and notifications in concert.
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/40 bg-[#8B5CF6]/10 px-3.5 py-1.5 font-mono-tech text-xs text-[#C4B5FD]">
                <Sparkles className="h-3.5 w-3.5" />
                ILLUSTRATIVE DEMO ACTIVITY
              </span>
            </Motion.div>

            <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
              {/* Animated Agent Network Visualization */}
              <Motion.div
                variants={sectionRevealVariants}
                initial="hidden"
                whileInView="visible"
                viewport={defaultViewport}
                className="lg:col-span-7 relative rounded-2xl border border-slate-800 bg-[#0B1424]/95 p-4 sm:p-6 overflow-hidden"
              >
                <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-50" />
                <div className="relative h-[400px] sm:h-[430px] w-full">
                  {/* SVG links from Center (50, 50) to each of the 6 agent coordinates */}
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    {SPECIALIZED_AGENTS.map((agent) => {
                      const isAgentActive = currentAgentStage.activeAgents.includes(agent.id);
                      const pathD = `M 50 50 L ${agent.x} ${agent.y}`;
                      return (
                        <g key={agent.id}>
                          <line
                            x1="50"
                            y1="50"
                            x2={agent.x}
                            y2={agent.y}
                            stroke={isAgentActive ? agent.color : '#1E293B'}
                            strokeWidth={isAgentActive ? '0.65' : '0.35'}
                            strokeOpacity={isAgentActive ? 0.9 : 0.7}
                          />
                          {isAgentActive && (
                            <circle r="1.15" fill={agent.color}>
                              <animateMotion dur="1.4s" repeatCount="indefinite" path={pathD} />
                            </circle>
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Center Supervisor Agent */}
                  <div className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
                    <Motion.div
                      animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.15, 0.45] }}
                      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute -inset-2 rounded-2xl border border-[#8B5CF6]/50"
                    />
                    <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-2xl border border-[#8B5CF6]/70 bg-[#111C2E]/95 p-2 text-center shadow-xl">
                      <Bot className="h-6 w-6 text-[#8B5CF6]" />
                      <span className="mt-1 font-display text-xs font-bold text-[#F1F5F9]">
                        Supervisor
                      </span>
                      <span className="font-mono-tech text-[9px] uppercase text-[#C4B5FD]">
                        Orchestrator
                      </span>
                    </div>
                  </div>

                  {/* 6 Specialized Agent Nodes */}
                  {SPECIALIZED_AGENTS.map((agent) => {
                    const Icon = agent.icon;
                    const isActive = currentAgentStage.activeAgents.includes(agent.id);
                    return (
                      <Motion.div
                        key={agent.id}
                        animate={{
                          scale: isActive ? 1.05 : 1,
                          borderColor: isActive ? agent.color : 'rgba(51, 65, 85, 0.75)',
                        }}
                        transition={{ duration: 0.3 }}
                        style={{ left: `${agent.x}%`, top: `${agent.y}%` }}
                        className="absolute z-20 -translate-x-1/2 -translate-y-1/2 w-[122px] sm:w-[154px] rounded-xl border bg-[#111C2E]/95 p-2 sm:p-2.5 backdrop-blur-md shadow-lg"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                            style={{ backgroundColor: `${agent.color}20` }}
                          >
                            <Icon className="h-3.5 w-3.5" style={{ color: agent.color }} />
                          </div>
                          <span className="truncate text-[11px] font-semibold text-[#F1F5F9]">
                            {agent.name}
                          </span>
                        </div>
                        <p className="mt-1 hidden sm:block truncate text-[10px] text-[#94A3B8]">
                          {agent.role}
                        </p>
                      </Motion.div>
                    );
                  })}
                </div>
              </Motion.div>

              {/* Live Illustrative Agent Sequence Console */}
              <Motion.div
                variants={sectionRevealVariants}
                initial="hidden"
                whileInView="visible"
                viewport={defaultViewport}
                className="lg:col-span-5 space-y-4"
              >
                <div className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <span className="font-mono-tech text-xs text-[#22D3EE]">
                      ORCHESTRATION TRACE (DEMO)
                    </span>
                    <span className="font-mono-tech text-[11px] text-[#94A3B8]">
                      {currentAgentStage.stage}
                    </span>
                  </div>

                  {/* Animated Active Activity Card */}
                  <div className="mt-4 min-h-[116px]">
                    <AnimatePresence mode="wait">
                      <Motion.div
                        key={activeAgentStage}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3 }}
                        className="rounded-xl border border-[#22D3EE]/35 bg-[#080F1C]/90 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#22D3EE] animate-pulse" />
                            <p className="font-display text-sm font-semibold text-[#F1F5F9]">
                              {currentAgentStage.activity}
                            </p>
                          </div>
                          <span className="rounded bg-[#8B5CF6]/15 px-2 py-0.5 font-mono-tech text-[10px] text-[#C4B5FD]">
                            {currentAgentStage.badge}
                          </span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                          {currentAgentStage.detail}
                        </p>
                      </Motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Sequence Stepper Controls */}
                  <div className="mt-4 space-y-2">
                    {AGENT_DEMO_SEQUENCE.map((seq, idx) => {
                      const active = idx === activeAgentStage;
                      return (
                        <button
                          key={seq.activity}
                          type="button"
                          onClick={() => setActiveAgentStage(idx)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'border-[#22D3EE]/60 bg-[#22D3EE]/10 text-[#F1F5F9]'
                              : 'border-slate-800/90 bg-[#080F1C]/60 text-[#94A3B8] hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate font-medium">{seq.activity}</span>
                          <span className="ml-2 shrink-0 font-mono-tech text-[10px]">
                            {active ? 'ACTIVE' : seq.stage}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Motion.div>
            </div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 7: PRODUCT DASHBOARD PREVIEW (DEMO DATA ONLY)                */}
        {/* ==================================================================== */}
        <section id="dashboard-preview" className="relative py-20 sm:py-24 border-b border-slate-800/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="font-mono-tech text-xs uppercase tracking-widest text-[#22D3EE]">
                Command Centre Preview
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                Operational Visibility at a Glance
              </h2>
              <p className="mt-3.5 text-base text-[#94A3B8]">
                Explore an interactive preview of the LabOps AI command interface populated with
                representative sample laboratory data.
              </p>
            </Motion.div>

            {/* Command Centre Mockup Frame */}
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mt-12 rounded-2xl border border-slate-800 bg-[#0B1424] shadow-2xl overflow-hidden"
            >
              {/* Window Top Chrome */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#080F1C] px-4 py-3 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]/80" />
                  </div>
                  <span className="font-mono-tech text-xs text-[#94A3B8]">
                    LabOps AI Command Centre — University Science Complex
                  </span>
                </div>
                <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-0.5 font-mono-tech text-[11px] text-[#FCD34D]">
                  DEMO DATA • FRONTEND PREVIEW
                </span>
              </div>

              <div className="p-4 sm:p-6 space-y-6">
                {/* Top KPI Strip */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#94A3B8]">Total Laboratories</span>
                      <Building2 className="h-4 w-4 text-[#22D3EE]" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-[#F1F5F9]">18 Labs</p>
                    <p className="mt-1 text-xs text-[#14B8A6]">4 Departments • Sample Data</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#94A3B8]">
                        Equipment Availability
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-[#22C55E]">94.2%</p>
                    <p className="mt-1 text-xs text-[#94A3B8]">412 / 437 Instruments Ready</p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#111C2E] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#94A3B8]">
                        Open Maintenance Tickets
                      </span>
                      <Wrench className="h-4 w-4 text-[#F59E0B]" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-[#F59E0B]">7 Tickets</p>
                    <p className="mt-1 text-xs text-[#94A3B8]">2 High Priority • 5 Scheduled</p>
                  </div>
                </div>

                {/* Middle Row: Equipment Health Chart + AI Agent Activity */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Recharts Equipment Health Chart */}
                  <div className="lg:col-span-7 min-w-0 rounded-xl border border-slate-800 bg-[#111C2E] p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                          Equipment Health & Uptime Trend
                        </h3>
                        <p className="text-xs text-[#94A3B8]">
                          Weekly fleet availability % (Demo Data)
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-[11px]">
                        <span className="flex items-center gap-1.5 text-[#22D3EE]">
                          <span className="h-2 w-2 rounded-full bg-[#22D3EE]" /> Operational %
                        </span>
                        <span className="flex items-center gap-1.5 text-[#F59E0B]">
                          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Maintenance %
                        </span>
                      </div>
                    </div>

                    <div className="h-56 w-full min-w-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={HEALTH_CHART_DATA}
                          margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="healthCyanGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="healthAmberGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.28} />
                              <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                          <XAxis
                            dataKey="day"
                            stroke="#64748B"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            stroke="#64748B"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                            domain={[0, 100]}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#080F1C',
                              borderColor: '#334155',
                              borderRadius: '10px',
                              fontSize: '12px',
                              color: '#F1F5F9',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="operational"
                            name="Operational %"
                            stroke="#22D3EE"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#healthCyanGrad)"
                          />
                          <Area
                            type="monotone"
                            dataKey="maintenance"
                            name="Maintenance %"
                            stroke="#F59E0B"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#healthAmberGrad)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* AI Agent Activity Feed */}
                  <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111C2E] p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                        AI Agent Activity
                      </h3>
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] text-[#8B5CF6]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6] animate-pulse" />
                        DEMO STREAM
                      </span>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          agent: 'Diagnostic Agent',
                          task: 'Matched error E-14 on Bruker FTIR to optical path guide.',
                          time: 'Just now',
                          color: '#22D3EE',
                        },
                        {
                          agent: 'Inventory Agent',
                          task: 'Reserved 1× ZnSe Beam Splitter from Chem Store.',
                          time: '1m ago',
                          color: '#14B8A6',
                        },
                        {
                          agent: 'Scheduling Agent',
                          task: 'Held Lab B-204 slot (14:00–15:30) pending approval.',
                          time: '2m ago',
                          color: '#8B5CF6',
                        },
                        {
                          agent: 'Monitoring Agent',
                          task: 'Verified 18/18 lab telemetry heartbeats nominal.',
                          time: '4m ago',
                          color: '#22C55E',
                        },
                      ].map((log) => (
                        <div
                          key={log.agent}
                          className="rounded-lg border border-slate-800/90 bg-[#080F1C]/80 p-3"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold" style={{ color: log.color }}>
                              {log.agent}
                            </span>
                            <span className="font-mono-tech text-[10px] text-[#94A3B8]">
                              {log.time}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-[#94A3B8]">{log.task}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Pending Approvals + Recent Complaints */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Pending Approvals (Interactive Demo) */}
                  <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111C2E] p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                          Pending Approvals
                        </h3>
                        <p className="text-xs text-[#94A3B8]">
                          Human-in-the-Loop queue (Interactive Demo)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={resetDemoApprovals}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-[#94A3B8] hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                        title="Reset demo approvals"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </button>
                    </div>

                    <div className="space-y-3">
                      {demoApprovals.map((item) => (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-800 bg-[#080F1C]/85 p-3.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono-tech text-[10px] text-[#22D3EE]">
                                {item.id} • {item.lab}
                              </span>
                              <p className="mt-0.5 text-sm font-semibold text-[#F1F5F9]">
                                {item.title}
                              </p>
                              <p className="mt-1 text-xs text-[#94A3B8]">{item.agentNote}</p>
                            </div>
                          </div>

                          <div className="mt-3 flex items-center gap-2">
                            {item.status === 'pending' ? (
                              <>
                                <Motion.button
                                  type="button"
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => handleDemoApproval(item.id, 'approved')}
                                  className="rounded-lg bg-[#22D3EE] px-3 py-1.5 text-xs font-semibold text-[#080F1C] hover:bg-[#38BDF8]"
                                >
                                  Approve Plan
                                </Motion.button>
                                <Motion.button
                                  type="button"
                                  whileTap={{ scale: 0.96 }}
                                  onClick={() => handleDemoApproval(item.id, 'deferred')}
                                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
                                >
                                  Defer
                                </Motion.button>
                              </>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                                  item.status === 'approved'
                                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                                    : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                                }`}
                              >
                                <Clock className="h-3 w-3" />
                                {item.status === 'approved'
                                  ? 'Approved (Demo State)'
                                  : 'Deferred (Demo State)'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recent Complaints Table */}
                  <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111C2E] p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#F1F5F9]">
                          Recent Equipment Complaints
                        </h3>
                        <p className="text-xs text-[#94A3B8]">
                          Live status view across departments (Demo Data)
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[460px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-[11px] font-mono-tech uppercase text-[#94A3B8]">
                            <th className="pb-2.5 pr-3">Ticket</th>
                            <th className="pb-2.5 pr-3">Instrument</th>
                            <th className="pb-2.5 pr-3">Laboratory</th>
                            <th className="pb-2.5 pr-3">Priority</th>
                            <th className="pb-2.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {RECENT_DEMO_COMPLAINTS.map((row) => (
                            <tr
                              key={row.id}
                              className="transition-colors hover:bg-[#080F1C]/60"
                            >
                              <td className="py-3 pr-3 font-mono-tech text-[#22D3EE]">{row.id}</td>
                              <td className="py-3 pr-3 font-medium text-[#F1F5F9]">
                                {row.equipment}
                              </td>
                              <td className="py-3 pr-3 text-[#94A3B8]">{row.lab}</td>
                              <td className="py-3 pr-3 text-[#94A3B8]">{row.priority}</td>
                              <td className="py-3">
                                <span
                                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                                  style={{
                                    backgroundColor: `${row.statusColor}18`,
                                    color: row.statusColor,
                                  }}
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ backgroundColor: row.statusColor }}
                                  />
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </Motion.div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 8: USER ROLES                                                */}
        {/* ==================================================================== */}
        <section id="roles" className="relative py-20 sm:py-24 border-b border-slate-800/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Motion.div
              variants={sectionRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="font-mono-tech text-xs uppercase tracking-widest text-[#14B8A6]">
                Role-Based Experiences
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                Built for Every Stakeholder in the Laboratory Ecosystem
              </h2>
              <p className="mt-3.5 text-base text-[#94A3B8]">
                Five dedicated role workspaces align daily operations, academic access, and
                technical maintenance under one platform.
              </p>
            </Motion.div>

            <Motion.div
              variants={staggerGridVariants}
              initial="hidden"
              whileInView="visible"
              viewport={defaultViewport}
              className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5"
            >
              {USER_ROLES_DATA.map((item) => {
                const Icon = item.icon;
                return (
                  <Motion.div
                    key={item.role}
                    variants={cardItemVariants}
                    whileHover={{ y: -4 }}
                    className="flex flex-col rounded-2xl border border-slate-800 bg-[#111C2E]/85 p-5 transition-colors hover:border-[#22D3EE]/50"
                  >
                    <div
                      className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: `${item.accent}45`,
                        backgroundColor: `${item.accent}15`,
                      }}
                    >
                      <Icon className="h-5 w-5" style={{ color: item.accent }} />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                      {item.role}
                    </h3>

                    <div className="mt-3 space-y-3 text-xs leading-relaxed">
                      <div>
                        <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#94A3B8]">
                          Responsibilities
                        </span>
                        <p className="mt-1 text-[#94A3B8]">{item.responsibility}</p>
                      </div>
                      <div className="border-t border-slate-800/80 pt-3">
                        <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#14B8A6]">
                          Key Benefit
                        </span>
                        <p className="mt-1 text-[#F1F5F9]/90">{item.benefit}</p>
                      </div>
                    </div>
                  </Motion.div>
                );
              })}
            </Motion.div>
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 9: FINAL CALL TO ACTION                                      */}
        {/* ==================================================================== */}
        <section id="get-started" className="relative overflow-hidden py-24 sm:py-28">
          <div className="pointer-events-none absolute inset-0 lab-grid-bg opacity-45" />
          <Motion.div
            animate={{ scale: [1, 1.06, 1], opacity: [0.35, 0.55, 0.35] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#22D3EE]/12 blur-[110px]"
          />

          <Motion.div
            variants={sectionRevealVariants}
            initial="hidden"
            whileInView="visible"
            viewport={defaultViewport}
            className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8"
          >
            <div className="rounded-3xl border border-slate-800/90 bg-[#111C2E]/80 px-6 py-14 backdrop-blur-xl sm:px-12">
              <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#080F1C]/80 px-3.5 py-1 text-xs font-mono-tech text-[#22D3EE]">
                <Layers className="h-3.5 w-3.5" />
                READY FOR DEPLOYMENT
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl lg:text-5xl">
                Bring Intelligence to Every Laboratory.
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-[#94A3B8]">
                Unify equipment tracking, smart scheduling, AI-assisted fault diagnosis, and
                human-approved maintenance workflows in one enterprise platform.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#22D3EE] px-7 py-3.5 text-sm font-semibold text-[#080F1C] shadow-lg shadow-[#22D3EE]/25 transition-colors hover:bg-[#38BDF8]"
                  >
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Motion.div>
                <Motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/login"
                    className="inline-flex items-center rounded-xl border border-slate-700 bg-[#080F1C]/80 px-6 py-3.5 text-sm font-semibold text-[#F1F5F9] transition-colors hover:border-[#22D3EE]/60 hover:text-[#22D3EE]"
                  >
                    Login to Workspace
                  </Link>
                </Motion.div>
              </div>
            </div>
          </Motion.div>
        </section>
      </main>

      {/* ==================================================================== */}
      {/* SECTION 10: FOOTER                                                   */}
      {/* ==================================================================== */}
      <footer className="border-t border-slate-800/90 bg-[#060B15]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Branding */}
            <div className="md:col-span-4">
              <div className="flex items-center gap-2.5">
                <LabOpsLogoMark className="h-8 w-8" />
                <span className="font-display text-lg font-bold text-[#F1F5F9]">
                  LabOps <span className="text-[#22D3EE]">AI</span>
                </span>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#94A3B8]">
                Intelligent laboratory operations management platform designed for colleges,
                universities, and academic research facilities.
              </p>
            </div>

            {/* Product Navigation */}
            <div className="md:col-span-3">
              <h4 className="font-mono-tech text-xs uppercase tracking-wider text-[#F1F5F9]">
                Product Navigation
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-[#94A3B8]">
                {NAV_LINKS.map((item) => (
                  <li key={item.target}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(item.target)}
                      className="transition-colors hover:text-[#22D3EE]"
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('dashboard-preview')}
                    className="transition-colors hover:text-[#22D3EE]"
                  >
                    Command Preview
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('roles')}
                    className="transition-colors hover:text-[#22D3EE]"
                  >
                    User Roles
                  </button>
                </li>
              </ul>
            </div>

            {/* Platform Features */}
            <div className="md:col-span-3">
              <h4 className="font-mono-tech text-xs uppercase tracking-wider text-[#F1F5F9]">
                Platform Capabilities
              </h4>
              <ul className="mt-3 space-y-2 text-xs text-[#94A3B8]">
                <li>Intelligent Equipment Registry</li>
                <li>Conflict-Free Lab Scheduling</li>
                <li>RAG Fault Diagnostics</li>
                <li>Multi-Agent Maintenance Flow</li>
                <li>Human-in-the-Loop Approvals</li>
              </ul>
            </div>

            {/* Contact */}
            <div className="md:col-span-2">
              <h4 className="font-mono-tech text-xs uppercase tracking-wider text-[#F1F5F9]">
                Contact
              </h4>
              <div className="mt-3 space-y-2.5 text-xs text-[#94A3B8]">
                <a
                  href="mailto:contact@labops.ai"
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-[#22D3EE]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#22D3EE]" />
                  contact@labops.ai
                </a>
                <p>Academic Operations & Campus Deployments</p>
                <p className="font-mono-tech text-[11px] text-[#94A3B8]/80">
                  Mon–Fri • 09:00–18:00
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800/80 pt-6 text-xs text-[#94A3B8] sm:flex-row">
            <p>© {new Date().getFullYear()} LabOps AI. All rights reserved.</p>
            <p className="font-mono-tech text-[11px] text-[#94A3B8]/80">
              Frontend Preview Build • Sample Operational Data Displayed
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  Cpu,
  FlaskConical,
  Loader2,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldAlert,
  Tag,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getEquipmentByQR } from '../services/equipment.service';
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
  const { user, membership, college } = useAuth();

  const isTokenValid = QR_TOKEN_REGEX.test(qrToken);
  const dashboardPath = getDashboardPathByRole(membership?.role) || '/login';

  const [equipment, setEquipment] = useState(null);
  const [isLoading, setIsLoading] = useState(isTokenValid);
  const [errorState, setErrorState] = useState(null);

  const loadEquipment = useCallback(async () => {
    if (!QR_TOKEN_REGEX.test(qrToken)) {
      setIsLoading(false);
      setEquipment(null);
      setErrorState({
        type: 'invalid_token',
        title: 'Invalid QR Code Format',
        message:
          'This equipment QR token is malformed or incomplete. Please rescan the equipment label.',
      });
      return;
    }

    setIsLoading(true);
    setErrorState(null);

    try {
      const responseBody = await getEquipmentByQR(qrToken);
      setEquipment(responseBody?.data || null);
    } catch (err) {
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
      setIsLoading(false);
    }
  }, [qrToken]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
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
              className="rounded-2xl border border-slate-800 bg-[#111C2E]/90 p-8 text-center shadow-xl"
            >
              <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#22D3EE]" />
              <p className="mt-4 font-display text-base font-semibold text-[#F1F5F9]">
                Looking Up Equipment Record
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Verifying asset QR identification within your institution...
              </p>
            </div>
          ) : errorState ? (
            <Motion.div
              initial={{ opacity: 0, y: 12 }}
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
                {errorState.type === 'network' && (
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
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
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
                    <div className="flex items-center gap-2">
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
                        {labInfo.name}{' '}
                        <span className="font-mono-tech text-xs text-[#22D3EE]">
                          ({labInfo.code})
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 text-[#94A3B8]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
                        {[labInfo.department, labInfo.location].filter(Boolean).join(' • ') || '—'}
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
            </Motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

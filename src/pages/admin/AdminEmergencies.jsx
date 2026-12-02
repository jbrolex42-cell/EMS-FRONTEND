import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { timeAgo } from '../../utils/formatTime';
import { STATUS_COLORS } from '../../utils/constants';
import Loader from '../../components/Loader';

import {
  FiActivity,
  FiAlertCircle,
  FiCalendar,
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiChevronUp,
  FiChevronDown,
  FiClipboard,
  FiClock,
  FiDownload,
  FiEye,
  FiFilter,
  FiMapPin,
  FiRefreshCw,
  FiSearch,
  FiUser,
  FiX,
} from 'react-icons/fi';

const PAGE_SIZE = 20;
const AUTO_REFRESH_INTERVAL = 30000;
const SEARCH_DEBOUNCE = 350;

const STATUS_OPTIONS = [
  'pending',
  'dispatched',
  'enroute',
  'on_scene',
  'transporting',
  'completed',
  'cancelled',
];

const SEVERITY_OPTIONS = [
  'low',
  'medium',
  'high',
  'critical',
];

const EMPTY_FILTERS = {
  status: '',
  severity: '',
  county: '',
  search: '',
};

const SEVERITY_ORDER = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const SORTABLE_COLUMNS = [
  { key: 'createdAt', label: 'Reported' },
  { key: 'severity', label: 'Severity' },
  { key: 'status', label: 'Status' },
  { key: 'type', label: 'Emergency type' },
];

const formatLabel = (value) => {
  if (value === null || value === undefined || value === '') {
    return 'Unknown';
  }

  return String(value)
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getPatientName = (person) => {
  if (!person) return 'Unknown patient';

  const fullName = [
    person.firstName,
    person.lastName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  return fullName || person.name || 'Unknown patient';
};

const getEmergencyId = (emergency) => {
  return String(
    emergency?.emergencyId ||
    emergency?._id ||
    'N/A'
  );
};

const getSeverityClass = (severity) => {
  const classes = {
    critical:
      'bg-red-500/15 text-red-400 border-red-500/25',

    high:
      'bg-orange-500/15 text-orange-400 border-orange-500/25',

    medium:
      'bg-yellow-500/15 text-yellow-400 border-yellow-500/25',

    low:
      'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
  };

  return (
    classes[String(severity || '').toLowerCase()] ||
    'bg-slate-500/15 text-slate-400 border-slate-500/25'
  );
};

const getStatusStyle = (status) => {
  const color = STATUS_COLORS?.[status] || '#94a3b8';

  return {
    backgroundColor: `${color}18`,
    color,
    borderColor: `${color}40`,
  };
};

const safeTimeAgo = (date) => {
  if (!date) return 'Unknown';

  try {
    return timeAgo(date);
  } catch {
    return 'Unknown';
  }
};

const formatDate = (date) => {
  if (!date) return 'Unknown';

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? 'Unknown'
    : parsed.toLocaleString();
};

const csvCell = (value) => {
  const text = String(value ?? '');

  return `"${text.replace(/"/g, '""')}"`;
};

const downloadCurrentPageCsv = (rows) => {
  if (!rows.length) return;

  const headers = [
    'Emergency ID',
    'Patient',
    'Emergency type',
    'County',
    'Severity',
    'Status',
    'Assigned EMT',
    'Reported at',
  ];

  const lines = rows.map((emergency) => [
    getEmergencyId(emergency),
    getPatientName(emergency?.patient),
    formatLabel(emergency?.type),
    emergency?.patientLocation?.county || '',
    emergency?.severity || '',
    emergency?.status || '',
    emergency?.emt
      ? getPatientName(emergency.emt)
      : 'Unassigned',
    formatDate(emergency?.createdAt),
  ]);

  const csv = [headers, ...lines]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n');

  const blob = new Blob(
    ['\uFEFF', csv],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = `emergencies-page-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
};

const getSortValue = (emergency, key) => {
  switch (key) {
    case 'severity':
      return (
        SEVERITY_ORDER[
          String(emergency?.severity || '').toLowerCase()
        ] || 0
      );

    case 'createdAt': {
      const date = new Date(
        emergency?.createdAt || 0
      ).getTime();

      return Number.isNaN(date) ? 0 : date;
    }

    case 'status':
      return String(emergency?.status || '').toLowerCase();

    case 'type':
      return String(emergency?.type || '').toLowerCase();

    default:
      return '';
  }
};

function SummaryCard({
  icon: Icon,
  label,
  value,
  tone = 'blue',
  helper,
}) {
  const tones = {
    blue: 'bg-blue-500/10 text-blue-400',
    red: 'bg-red-500/10 text-red-400',
    orange: 'bg-orange-500/10 text-orange-400',
    green: 'bg-emerald-500/10 text-emerald-400',
  };

  return (
    <div className="ems-card flex items-center gap-4">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          tones[tone] || tones.blue
        }`}
      >
        <Icon size={21} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-ems-muted">
          {label}
        </p>

        <p className="mt-0.5 text-2xl font-bold tabular-nums text-ems-white">
          {Number(value || 0).toLocaleString()}
        </p>

        {helper && (
          <p className="mt-0.5 text-[10px] text-ems-muted">
            {helper}
          </p>
        )}
      </div>
    </div>
  );
}

function SeverityBadge({ severity }) {
  const value = String(
    severity || 'unknown'
  ).toLowerCase();

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getSeverityClass(value)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {formatLabel(value)}
    </span>
  );
}

function StatusBadge({ status }) {
  const value = status || 'unknown';

  return (
    <span
      className="inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold"
      style={getStatusStyle(value)}
    >
      {formatLabel(value)}
    </span>
  );
}

function SortButton({ column, sort, onSort }) {
  const active = sort.key === column.key;

  return (
    <button
      type="button"
      onClick={() => onSort(column.key)}
      className={`inline-flex items-center gap-1 transition-colors hover:text-ems-white ${
        active
          ? 'text-ems-primary'
          : 'text-ems-muted'
      }`}
      aria-label={`Sort by ${column.label}`}
      aria-pressed={active}
    >
      {column.label}

      {active ? (
        sort.direction === 'asc' ? (
          <FiChevronUp size={13} />
        ) : (
          <FiChevronDown size={13} />
        )
      ) : (
        <span className="text-[10px] opacity-60">
          ↕
        </span>
      )}
    </button>
  );
}

function DetailItem({
  icon: Icon,
  label,
  children,
  className = '',
}) {
  return (
    <div
      className={`min-w-0 rounded-xl bg-ems-dark p-4 ${className}`}
    >
      <div className="mb-2 flex items-center gap-2 text-ems-muted">
        <Icon size={14} />

        <span className="text-xs">
          {label}
        </span>
      </div>

      <div className="break-words text-sm text-ems-white">
        {children || 'Unknown'}
      </div>
    </div>
  );
}

function EmergencyDetailsModal({
  emergency,
  onClose,
}) {
  const dialogRef = useRef(null);
  const id = getEmergencyId(emergency);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener(
      'keydown',
      handleKeyDown
    );

    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;

      window.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
  }, [onClose]);

  const location =
    emergency.patientLocation || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="emergency-details-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-ems-border bg-ems-card shadow-2xl outline-none"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-ems-border bg-ems-card p-5">
          <div className="min-w-0">
            <p className="mb-1 text-xs text-ems-muted">
              Emergency record · {id}
            </p>

            <h3
              id="emergency-details-title"
              className="text-lg font-bold text-ems-white"
            >
              Emergency details
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close emergency details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ems-muted transition-colors hover:bg-ems-dark hover:text-white"
          >
            <FiX size={19} />
          </button>
        </header>

        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <SeverityBadge
              severity={emergency.severity}
            />

            <StatusBadge
              status={emergency.status}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DetailItem
              icon={FiClipboard}
              label="Emergency ID"
            >
              {id}
            </DetailItem>

            <DetailItem
              icon={FiActivity}
              label="Emergency type"
            >
              {formatLabel(emergency.type)}
            </DetailItem>

            <DetailItem
              icon={FiUser}
              label="Patient"
            >
              {getPatientName(emergency.patient)}
            </DetailItem>

            <DetailItem
              icon={FiMapPin}
              label="County"
            >
              {location.county}
            </DetailItem>

            <DetailItem
              icon={FiMapPin}
              label="Location"
            >
              {location.address ||
                location.description ||
                location.landmark ||
                'No address provided'}
            </DetailItem>

            <DetailItem
              icon={FiUser}
              label="Assigned EMT"
            >
              {emergency.emt
                ? getPatientName(emergency.emt)
                : 'Not assigned'}
            </DetailItem>

            <DetailItem
              icon={FiClock}
              label="Reported"
            >
              {safeTimeAgo(emergency.createdAt)}
            </DetailItem>

            <DetailItem
              icon={FiCalendar}
              label="Exact date and time"
            >
              {formatDate(emergency.createdAt)}
            </DetailItem>
          </div>

          {emergency.description && (
            <div className="rounded-xl border border-ems-border p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ems-muted">
                Description
              </p>

              <p className="whitespace-pre-wrap text-sm leading-6 text-ems-white">
                {emergency.description}
              </p>
            </div>
          )}

          {(location.latitude != null ||
            location.longitude != null) && (
            <div className="rounded-xl border border-ems-border p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ems-muted">
                Coordinates
              </p>

              <p className="font-mono text-xs text-ems-white">
                {location.latitude ?? '—'},{' '}
                {location.longitude ?? '—'}
              </p>
            </div>
          )}
        </div>

        <footer className="flex justify-end border-t border-ems-border p-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-ems-border bg-ems-dark px-5 py-2.5 text-sm text-ems-white transition-colors hover:bg-ems-border/20"
          >
            Close
          </button>
        </footer>
      </section>
    </div>
  );
}

export default function AdminEmergencies() {

  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] =
    useState(EMPTY_FILTERS);

  const [selectedEmergency, setSelectedEmergency] =
    useState(null);

  const [refreshKey, setRefreshKey] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [sort, setSort] = useState({
    key: 'createdAt',
    direction: 'desc',
  });

  const [copiedId, setCopiedId] = useState('');

  const requestId = useRef(0);

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  const hasActiveFilters = Object.values(filters).some(
    (value) => String(value).trim() !== ''
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedFilters(filters);
    }, SEARCH_DEBOUNCE);

    return () => window.clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    let active = true;

    const currentRequestId = ++requestId.current;

    const fetchEmergencies = async () => {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();

      params.set('page', String(page));
      params.set('limit', String(PAGE_SIZE));

      Object.entries(debouncedFilters).forEach(
        ([key, value]) => {
          const cleanValue = String(value || '').trim();

          if (cleanValue) {
            params.set(key, cleanValue);
          }
        }
      );

      try {
        const response = await api.get(
          `/admin/emergencies?${params.toString()}`
        );

        if (
          !active ||
          currentRequestId !== requestId.current
        ) {
          return;
        }

        const data = response?.data || {};

        setEmergencies(
          Array.isArray(data.emergencies)
            ? data.emergencies
            : []
        );

        setTotal(
          Math.max(0, Number(data.total) || 0)
        );
      } catch (err) {
        if (
          !active ||
          currentRequestId !== requestId.current
        ) {
          return;
        }

        console.error(
          'Failed to fetch emergencies:',
          err
        );

        setError(
          err?.response?.data?.message ||
          err?.message ||
          'Unable to load emergencies. Please try again.'
        );

        setEmergencies([]);
      } finally {
        if (
          active &&
          currentRequestId === requestId.current
        ) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchEmergencies();

    return () => {
      active = false;
    };
  }, [page, debouncedFilters, refreshKey]);

  useEffect(() => {
    if (!autoRefresh) return undefined;

    const timer = window.setInterval(() => {
      setRefreshKey((current) => current + 1);
    }, AUTO_REFRESH_INTERVAL);

    return () => window.clearInterval(timer);
  }, [autoRefresh]);

  const pageStats = useMemo(() => {
    return emergencies.reduce(
      (stats, emergency) => {
        const severity = String(
          emergency?.severity || ''
        ).toLowerCase();

        const status = String(
          emergency?.status || ''
        ).toLowerCase();

        if (severity === 'critical') {
          stats.critical += 1;
        }

        if (severity === 'high') {
          stats.high += 1;
        }

        if (status === 'pending') {
          stats.pending += 1;
        }

        if (
          [
            'dispatched',
            'enroute',
            'on_scene',
            'transporting',
          ].includes(status)
        ) {
          stats.active += 1;
        }

        return stats;
      },
      {
        critical: 0,
        high: 0,
        pending: 0,
        active: 0,
      }
    );
  }, [emergencies]);

  const sortedEmergencies = useMemo(() => {
    const direction =
      sort.direction === 'asc' ? 1 : -1;

    return [...emergencies].sort((a, b) => {
      const first = getSortValue(a, sort.key);
      const second = getSortValue(b, sort.key);

      if (
        typeof first === 'number' &&
        typeof second === 'number'
      ) {
        return (first - second) * direction;
      }

      return (
        String(first).localeCompare(String(second)) *
        direction
      );
    });
  }, [emergencies, sort]);

  const updateFilter = useCallback((key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ ...EMPTY_FILTERS });
    setDebouncedFilters({ ...EMPTY_FILTERS });
    setPage(1);
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setRefreshKey((current) => current + 1);
  }, []);

  const handleSort = useCallback((key) => {
    setSort((previous) => ({
      key,
      direction:
        previous.key === key &&
        previous.direction === 'desc'
          ? 'asc'
          : 'desc',
    }));
  }, []);

  const handleCopyId = useCallback(async (id) => {
    try {
      await navigator.clipboard.writeText(id);

      setCopiedId(id);

      window.setTimeout(() => {
        setCopiedId((current) =>
          current === id ? '' : current
        );
      }, 1600);
    } catch (err) {
      console.error(
        'Unable to copy emergency ID:',
        err
      );
    }
  }, []);

  const closeDetails = useCallback(() => {
    setSelectedEmergency(null);
  }, []);

  const goToPreviousPage = () => {
    setPage((current) => Math.max(1, current - 1));
  };

  const goToNextPage = () => {
    setPage((current) =>
      Math.min(totalPages, current + 1)
    );
  };

  const showingFrom =
    total === 0
      ? 0
      : (page - 1) * PAGE_SIZE + 1;

  const showingTo = Math.min(
    page * PAGE_SIZE,
    total
  );

  return (
    <AdminLayout title="Emergencies">
      <div className="space-y-6">

        {/* ==================================================
            PAGE HEADER
        ================================================== */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <FiActivity
                className="text-ems-primary"
                size={19}
              />

              <h2 className="text-xl font-bold text-ems-white">
                Emergency Management
              </h2>
            </div>

            <p className="text-sm text-ems-muted">
              Monitor, search, prioritize and review reported
              emergencies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">

            {/* AUTO REFRESH */}

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-ems-border px-3 py-2.5 text-xs text-ems-muted transition-colors hover:bg-ems-dark">
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(event) =>
                  setAutoRefresh(event.target.checked)
                }
                className="accent-ems-primary"
              />

              Auto-refresh

              <span className="text-[10px] opacity-70">
                (30s)
              </span>
            </label>

            {/* MANUAL REFRESH */}

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-ems-border px-4 py-2.5 text-sm font-medium text-ems-muted transition-colors hover:bg-ems-dark hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiRefreshCw
                size={15}
                className={
                  refreshing ? 'animate-spin' : ''
                }
              />

              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* ==================================================
            SUMMARY CARDS
        ================================================== */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <SummaryCard
            icon={FiClipboard}
            label="Total emergencies"
            value={total}
            tone="blue"
          />

          <SummaryCard
            icon={FiAlertCircle}
            label="Critical on this page"
            value={pageStats.critical}
            tone="red"
          />

          <SummaryCard
            icon={FiActivity}
            label="High severity on this page"
            value={pageStats.high}
            tone="orange"
          />

          <SummaryCard
            icon={FiClock}
            label="Active on this page"
            value={pageStats.active}
            tone="green"
            helper={`${pageStats.pending} pending`}
          />
        </div>

        {/* ==================================================
            SEARCH AND FILTERS
        ================================================== */}

        <section className="ems-card">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <FiFilter
                className="text-ems-primary"
                size={17}
              />

              <h3 className="font-semibold text-ems-white">
                Search and filters
              </h3>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-ems-muted">
                {hasActiveFilters
                  ? 'Filters applied'
                  : 'No filters applied'}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-xs text-ems-primary transition-colors hover:text-white"
                >
                  <FiX size={13} />
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">

            {/* SEARCH */}

            <div className="relative">
              <FiSearch
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
                size={16}
              />

              <input
                type="search"
                value={filters.search}
                onChange={(event) =>
                  updateFilter('search', event.target.value)
                }
                placeholder="Search ID or patient..."
                aria-label="Search emergencies"
                className="ems-input w-full pl-9 text-sm"
              />
            </div>

            {/* STATUS FILTER */}

            <select
              value={filters.status}
              onChange={(event) =>
                updateFilter('status', event.target.value)
              }
              aria-label="Filter by status"
              className="ems-input w-full text-sm"
            >
              <option value="">All statuses</option>

              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {formatLabel(status)}
                </option>
              ))}
            </select>

            {/* SEVERITY FILTER */}

            <select
              value={filters.severity}
              onChange={(event) =>
                updateFilter('severity', event.target.value)
              }
              aria-label="Filter by severity"
              className="ems-input w-full text-sm"
            >
              <option value="">All severities</option>

              {SEVERITY_OPTIONS.map((severity) => (
                <option key={severity} value={severity}>
                  {formatLabel(severity)}
                </option>
              ))}
            </select>

            {/* COUNTY FILTER */}

            <div className="relative">
              <FiMapPin
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
                size={15}
              />

              <input
                type="search"
                value={filters.county}
                onChange={(event) =>
                  updateFilter('county', event.target.value)
                }
                placeholder="Filter by county..."
                aria-label="Filter by county"
                className="ems-input w-full pl-9 text-sm"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ems-border pt-4">
            <p className="text-xs text-ems-muted">
              {hasActiveFilters
                ? 'Results are limited to matching filters.'
                : 'Showing all reported emergencies.'}
            </p>

            <p className="text-xs text-ems-muted">
              {PAGE_SIZE} records per page
            </p>
          </div>
        </section>

        {/* ==================================================
            ERROR MESSAGE
        ================================================== */}

        {error && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <FiAlertCircle
                className="mt-0.5 shrink-0 text-red-400"
                size={18}
              />

              <div>
                <p className="text-sm font-semibold text-red-400">
                  Unable to load emergencies
                </p>

                <p className="mt-1 text-xs text-red-300/80">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="rounded-lg border border-red-400/30 px-3 py-2 text-xs text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-50"
            >
              Try again
            </button>
          </div>
        )}

        {/* ==================================================
            EMERGENCIES TABLE
        ================================================== */}

        <section className="ems-card">

          {/* TABLE HEADER */}

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-semibold text-ems-white">
                All Emergencies
              </h3>

              <p className="mt-1 text-xs text-ems-muted">
                {total.toLocaleString()} record
                {total === 1 ? '' : 's'} found
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-ems-muted">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  downloadCurrentPageCsv(sortedEmergencies)
                }
                disabled={
                  loading || sortedEmergencies.length === 0
                }
                className="inline-flex items-center gap-2 rounded-lg border border-ems-border px-3 py-2 text-xs text-ems-muted transition-colors hover:bg-ems-dark hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                title="Export the records on this page"
              >
                <FiDownload size={14} />
                Export page CSV
              </button>
            </div>
          </div>

          {/* LOADING */}

          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20">
              <Loader />

              <p className="text-xs text-ems-muted">
                Loading emergency records...
              </p>
            </div>

          ) : sortedEmergencies.length === 0 ? (

            /* EMPTY STATE */

            <div className="py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ems-dark text-ems-muted">
                <FiClipboard size={25} />
              </div>

              <h4 className="mb-2 font-semibold text-ems-white">
                No emergencies found
              </h4>

              <p className="mx-auto max-w-sm text-sm text-ems-muted">
                {hasActiveFilters
                  ? 'No records match your current filters. Try changing or clearing your filters.'
                  : 'There are currently no emergency records available.'}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 text-sm text-ems-primary transition-colors hover:text-white"
                >
                  Clear filters
                </button>
              )}
            </div>

          ) : (

            /* EMERGENCIES TABLE */

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1080px] text-sm">

                <thead>
                  <tr className="border-b border-ems-border text-left text-[11px] uppercase tracking-wider text-ems-muted">

                    <th className="pb-3 pr-4 font-semibold">
                      Emergency ID
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      Patient
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      <SortButton
                        column={SORTABLE_COLUMNS[3]}
                        sort={sort}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      County
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      <SortButton
                        column={SORTABLE_COLUMNS[1]}
                        sort={sort}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      <SortButton
                        column={SORTABLE_COLUMNS[2]}
                        sort={sort}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      Assigned EMT
                    </th>

                    <th className="pb-3 pr-4 font-semibold">
                      <SortButton
                        column={SORTABLE_COLUMNS[0]}
                        sort={sort}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="pb-3 text-right font-semibold">
                      Action
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y divide-ems-border">

                  {sortedEmergencies.map((emergency) => {
                    const id = getEmergencyId(emergency);

                    return (
                      <tr
                        key={emergency?._id || id}
                        className="group transition-colors hover:bg-ems-dark/70"
                      >

                        {/* EMERGENCY ID */}

                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono text-xs text-ems-primary"
                              title={id}
                            >
                              {id.length > 14
                                ? `…${id.slice(-10)}`
                                : id}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleCopyId(id)}
                              aria-label={`Copy emergency ID ${id}`}
                              title={
                                copiedId === id
                                  ? 'Copied'
                                  : 'Copy ID'
                              }
                              className="rounded p-1 text-ems-muted opacity-0 transition-all hover:bg-ems-border/30 hover:text-white group-hover:opacity-100 focus:opacity-100"
                            >
                              {copiedId === id ? (
                                <FiCheck size={12} />
                              ) : (
                                <FiClipboard size={12} />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* PATIENT */}

                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ems-dark text-ems-muted">
                              <FiUser size={14} />
                            </div>

                            <div className="min-w-0">
                              <p className="max-w-[150px] truncate font-medium text-ems-white">
                                {getPatientName(
                                  emergency.patient
                                )}
                              </p>

                              <p className="text-[10px] text-ems-muted">
                                Patient
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* EMERGENCY TYPE */}

                        <td className="py-4 pr-4 text-ems-muted">
                          {formatLabel(emergency.type)}
                        </td>

                        {/* COUNTY */}

                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-1.5 text-ems-muted">
                            <FiMapPin size={12} />

                            {emergency.patientLocation?.county ||
                              'Unknown'}
                          </div>
                        </td>

                        {/* SEVERITY */}

                        <td className="py-4 pr-4">
                          <SeverityBadge
                            severity={emergency.severity}
                          />
                        </td>

                        {/* STATUS */}

                        <td className="py-4 pr-4">
                          <StatusBadge
                            status={emergency.status}
                          />
                        </td>

                        {/* ASSIGNED EMT */}

                        <td className="py-4 pr-4 text-xs text-ems-muted">
                          {emergency.emt
                            ? getPatientName(emergency.emt)
                            : 'Unassigned'}
                        </td>

                        {/* REPORTED DATE */}

                        <td className="py-4 pr-4">
                          <div
                            className="flex items-center gap-1.5 whitespace-nowrap text-xs text-ems-muted"
                            title={formatDate(
                              emergency.createdAt
                            )}
                          >
                            <FiClock size={12} />

                            {safeTimeAgo(
                              emergency.createdAt
                            )}
                          </div>
                        </td>

                        {/* ACTION */}

                        <td className="py-4 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedEmergency(emergency)
                            }
                            aria-label={`View emergency ${id}`}
                            title="View emergency details"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ems-border text-ems-muted transition-colors hover:border-ems-primary hover:bg-ems-primary/10 hover:text-white"
                          >
                            <FiEye size={16} />
                          </button>
                        </td>

                      </tr>
                    );
                  })}

                </tbody>
              </table>
            </div>
          )}

          {/* ==================================================
              PAGINATION
          ================================================== */}

          {!loading && total > 0 && (
            <div className="mt-5 flex flex-col gap-4 border-t border-ems-border pt-5 sm:flex-row sm:items-center sm:justify-between">

              <p className="text-xs text-ems-muted">
                Showing{' '}

                <span className="font-semibold text-ems-white">
                  {showingFrom}
                </span>

                {' '}–{' '}

                <span className="font-semibold text-ems-white">
                  {showingTo}
                </span>

                {' '}of{' '}

                <span className="font-semibold text-ems-white">
                  {total.toLocaleString()}
                </span>
              </p>

              <div className="flex items-center gap-2">

                {/* PREVIOUS */}

                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={goToPreviousPage}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ems-border px-3 py-2 text-xs text-ems-muted transition-colors hover:bg-ems-dark hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronLeft size={14} />
                  Previous
                </button>

                {/* PAGE NUMBER */}

                <span className="min-w-[64px] text-center text-xs tabular-nums text-ems-muted">
                  {page} / {totalPages}
                </span>

                {/* NEXT */}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={goToNextPage}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ems-border px-3 py-2 text-xs text-ems-muted transition-colors hover:bg-ems-dark hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <FiChevronRight size={14} />
                </button>

              </div>
            </div>
          )}

        </section>
      </div>

      {/* ======================================================
          EMERGENCY DETAILS MODAL
      ====================================================== */}

      {selectedEmergency && (
        <EmergencyDetailsModal
          emergency={selectedEmergency}
          onClose={closeDetails}
        />
      )}

    </AdminLayout>
  );
}
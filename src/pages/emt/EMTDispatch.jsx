import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import api from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import { timeAgo } from '../../utils/formatTime';
import { STATUS_COLORS } from '../../utils/constants';
import {
  FiMapPin,
  FiPhone,
  FiHeart,
  FiAlertTriangle,
  FiCheckCircle,
  FiNavigation,
  FiUser,
  FiClock,
  FiRefreshCw,
  FiSearch,
  FiFilter,
  FiActivity,
  FiCalendar,
  FiDroplet,
  FiExternalLink,
  FiX,
  FiChevronRight,
  FiShield,
} from 'react-icons/fi';
import Loader from '../../components/Loader';
import toast from 'react-hot-toast';

const STATUS_STEPS = [
  'dispatched',
  'enroute',
  'on_scene',
  'transporting',
  'at_hospital',
  'completed',
];

const SEVERITY_ORDER = {
  critical: 0,
  high: 1,
  moderate: 2,
  low: 3,
};

const severityStyles = {
  critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  high: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  moderate: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  low: 'bg-green-500/15 text-green-400 border-green-500/30',
};

const formatLabel = (value) => {
  if (!value) return 'Unknown';

  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const getPatientName = (patient) => {
  if (!patient) return 'Unknown patient';

  const name = `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
  return name || 'Unknown patient';
};

const getLocationText = (location) => {
  if (!location) return 'Location unavailable';

  return [
    location.address,
    location.estate,
    location.town,
    location.city,
    location.county,
  ]
    .filter(Boolean)
    .join(', ') || 'Location unavailable';
};

const getMapUrl = (location) => {
  if (!location) return null;

  const latitude = location.latitude ?? location.lat;
  const longitude = location.longitude ?? location.lng ?? location.long;

  if (latitude != null && longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${latitude},${longitude}`
    )}`;
  }

  const address = getLocationText(location);

  if (address === 'Location unavailable') return null;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    address
  )}`;
};

function SeverityBadge({ severity }) {
  const value = severity?.toLowerCase() || 'unknown';
  const styles = severityStyles[value] || 'bg-ems-dark text-ems-muted border-ems-border';

  return (
    <span className={`inline-flex items-center gap-1.5 border rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${styles}`}>
      {value === 'critical' && <FiAlertTriangle size={11} />}
      {formatLabel(value)}
    </span>
  );
}

function StatusBadge({ status }) {
  const color = STATUS_COLORS?.[status] || '#94a3b8';

  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize"
      style={{
        backgroundColor: `${color}20`,
        color,
      }}
    >
      {formatLabel(status)}
    </span>
  );
}

function InfoItem({ label, value, icon: Icon }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-ems-border/70 py-3 last:border-0">
      <span className="flex items-center gap-2 text-xs text-ems-muted">
        {Icon && <Icon size={13} />}
        {label}
      </span>
      <span className="max-w-[65%] text-right text-xs font-medium capitalize text-ems-white break-words">
        {value || 'N/A'}
      </span>
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = FiCheckCircle }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-ems-dark">
        <Icon size={26} className="text-ems-muted" />
      </div>
      <p className="text-sm font-semibold text-ems-white">{title}</p>
      <p className="mt-1 max-w-xs text-xs text-ems-muted">{description}</p>
    </div>
  );
}

export default function EMTDispatch() {
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [showAdvanceConfirm, setShowAdvanceConfirm] = useState(false);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [lastUpdated, setLastUpdated] = useState(null);

  // Keep the selected case ID available to refresh callbacks without stale state.
  const selectedIdRef = useRef(null);

  useEffect(() => {
    selectedIdRef.current = selected?._id || null;
  }, [selected]);

  const fetchCases = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);

    try {
      const res = await api.get('/emt/cases?limit=20');
      const activeCases = (res.data?.cases || []).filter(
        (item) => !['completed', 'cancelled'].includes(item.status)
      );

      setCases(activeCases);
      setLastUpdated(new Date());

      setSelected((currentSelected) => {
        const currentId = selectedIdRef.current || currentSelected?._id;
        const refreshedSelected = activeCases.find(
          (item) => item._id === currentId
        );

        const nextSelected = refreshedSelected || activeCases[0] || null;
        selectedIdRef.current = nextSelected?._id || null;

        return nextSelected;
      });
    } catch (error) {
      console.error('Failed to fetch EMT cases:', error);
      toast.error('Unable to load dispatch cases');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  // Refresh the dispatch list whenever a new case is assigned.
  useSocket('dispatch_assigned', () => {
    fetchCases();
  }, [fetchCases]);

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...cases]
      .filter((item) => {
        const patientName = getPatientName(item.patient).toLowerCase();
        const location = getLocationText(item.patientLocation).toLowerCase();
        const type = (item.type || '').toLowerCase();
        const matchesSearch =
          !query ||
          patientName.includes(query) ||
          location.includes(query) ||
          type.includes(query) ||
          String(item._id || '').toLowerCase().includes(query);

        const matchesSeverity =
          severityFilter === 'all' ||
          item.severity?.toLowerCase() === severityFilter;

        const matchesStatus =
          statusFilter === 'all' || item.status === statusFilter;

        return matchesSearch && matchesSeverity && matchesStatus;
      })
      .sort((a, b) => {
        const severityDifference =
          (SEVERITY_ORDER[a.severity?.toLowerCase()] ?? 99) -
          (SEVERITY_ORDER[b.severity?.toLowerCase()] ?? 99);

        if (severityDifference !== 0) return severityDifference;

        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [cases, search, severityFilter, statusFilter]);

  const stats = useMemo(() => ({
    total: cases.length,
    critical: cases.filter((item) => item.severity === 'critical').length,
    high: cases.filter((item) => item.severity === 'high').length,
    transporting: cases.filter((item) =>
      ['transporting', 'at_hospital'].includes(item.status)
    ).length,
  }), [cases]);

  const currentStatusIndex = selected
    ? STATUS_STEPS.indexOf(selected.status)
    : -1;

  const nextStatus =
    currentStatusIndex >= 0
      ? STATUS_STEPS[currentStatusIndex + 1] || null
      : null;

  const selectCase = (item) => {
    setSelected(item);
    selectedIdRef.current = item._id;
  };

  const advanceStatus = async () => {
    if (!selected || !nextStatus || updating) return;

    setUpdating(true);

    try {
      const res = await api.patch(`/emt/cases/${selected._id}/status`, {
        status: nextStatus,
      });

      const updatedEmergency = res.data?.emergency;

      if (updatedEmergency) {
        setSelected(updatedEmergency);
        selectedIdRef.current = updatedEmergency._id;

        setCases((previous) =>
          previous.map((item) =>
            item._id === updatedEmergency._id ? updatedEmergency : item
          )
        );
      }

      toast.success(`Status updated to ${formatLabel(nextStatus)}`);
      setShowAdvanceConfirm(false);

      // Refresh to keep the list in sync with the server.
      await fetchCases();
    } catch (error) {
      console.error('Failed to update case status:', error);
      toast.error(
        error.response?.data?.message || 'Failed to update case status'
      );
    } finally {
      setUpdating(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setSeverityFilter('all');
    setStatusFilter('all');
  };

  const hasFilters =
    search.trim() !== '' ||
    severityFilter !== 'all' ||
    statusFilter !== 'all';

  const mapUrl = getMapUrl(selected?.patientLocation);
  const patientPhone = selected?.patient?.phone;

  return (
    <DashboardLayout title="Dispatch">
      <div className="space-y-5">
        {/* Header and summary */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-ems-white">
                EMT Dispatch
              </h2>
              <span className="flex items-center gap-1.5 rounded-full bg-green-500/10 px-2 py-1 text-[10px] font-semibold text-green-400">
                <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
                Live dispatch
              </span>
            </div>
            <p className="mt-1 text-xs text-ems-muted">
              Monitor assigned emergencies and update their response progress.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="hidden text-[11px] text-ems-muted sm:block">
                Updated {timeAgo(lastUpdated)}
              </span>
            )}

            <button
              type="button"
              onClick={() => fetchCases(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 rounded-xl border border-ems-border bg-ems-card px-3 py-2.5 text-xs font-semibold text-ems-white transition hover:bg-ems-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiRefreshCw className={refreshing ? 'animate-spin' : ''} size={14} />
              Refresh
            </button>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            {
              label: 'Active cases',
              value: stats.total,
              icon: FiActivity,
              color: 'text-ems-white',
            },
            {
              label: 'Critical',
              value: stats.critical,
              icon: FiAlertTriangle,
              color: 'text-red-400',
            },
            {
              label: 'High priority',
              value: stats.high,
              icon: FiShield,
              color: 'text-orange-400',
            },
            {
              label: 'Transporting',
              value: stats.transporting,
              icon: FiNavigation,
              color: 'text-blue-400',
            },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="ems-card flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-ems-muted">{label}</p>
                <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ems-dark">
                <Icon size={19} className={color} />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {/* Case list */}
          <section className="ems-card h-fit">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-ems-white">Assigned cases</h3>
                <p className="mt-0.5 text-[11px] text-ems-muted">
                  {filteredCases.length} of {cases.length} cases
                </p>
              </div>
              <span className="rounded-lg bg-ems-dark px-2.5 py-1 text-xs font-semibold text-ems-white">
                {cases.length}
              </span>
            </div>

            {/* Search */}
            <div className="relative mb-3">
              <FiSearch
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search patient, location, type..."
                className="w-full rounded-xl border border-ems-border bg-ems-dark py-2.5 pl-9 pr-9 text-xs text-ems-white outline-none transition placeholder:text-ems-muted focus:border-emergency-red/50"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-ems-white"
                  aria-label="Clear search"
                >
                  <FiX size={14} />
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="mb-4 grid grid-cols-2 gap-2">
              <div className="relative">
                <FiFilter
                  size={12}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ems-muted"
                />
                <select
                  value={severityFilter}
                  onChange={(event) => setSeverityFilter(event.target.value)}
                  className="w-full appearance-none rounded-lg border border-ems-border bg-ems-dark py-2 pl-7 pr-2 text-[11px] text-ems-white outline-none focus:border-emergency-red/50"
                >
                  <option value="all">All severity</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="moderate">Moderate</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="w-full rounded-lg border border-ems-border bg-ems-dark px-2.5 py-2 text-[11px] text-ems-white outline-none focus:border-emergency-red/50"
              >
                <option value="all">All statuses</option>
                {STATUS_STEPS.filter((status) => status !== 'completed').map(
                  (status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  )
                )}
              </select>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader />
              </div>
            ) : cases.length === 0 ? (
              <EmptyState
                title="No active cases"
                description="New cases assigned to you will appear here."
              />
            ) : filteredCases.length === 0 ? (
              <div className="py-10 text-center">
                <FiSearch size={25} className="mx-auto mb-2 text-ems-muted" />
                <p className="text-sm font-medium text-ems-white">
                  No matching cases
                </p>
                <p className="mt-1 text-xs text-ems-muted">
                  Try changing your search or filters.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-3 text-xs font-semibold text-emergency-red hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="max-h-[720px] space-y-2 overflow-y-auto pr-1">
                {filteredCases.map((item) => {
                  const isSelected = selected?._id === item._id;

                  return (
                    <button
                      type="button"
                      key={item._id}
                      onClick={() => selectCase(item)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-emergency-red/50 bg-emergency-red/10'
                          : 'border-transparent bg-ems-dark hover:border-ems-border hover:bg-ems-black'
                      }`}
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold capitalize text-ems-white">
                            {formatLabel(item.type)} emergency
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-ems-muted">
                            {getPatientName(item.patient)}
                          </p>
                        </div>
                        <SeverityBadge severity={item.severity} />
                      </div>

                      <div className="mb-2 flex items-center gap-1.5 text-[11px] text-ems-muted">
                        <FiMapPin size={11} className="shrink-0" />
                        <span className="truncate">
                          {item.patientLocation?.county ||
                            item.patientLocation?.town ||
                            'Location unknown'}
                        </span>
                        <span>·</span>
                        <FiClock size={11} className="shrink-0" />
                        <span className="shrink-0">
                          {timeAgo(item.createdAt)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={item.status} />
                        <FiChevronRight
                          size={14}
                          className={isSelected ? 'text-emergency-red' : 'text-ems-muted'}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Case details */}
          <section className="min-w-0 space-y-4 lg:col-span-2">
            {!selected ? (
              <div className="ems-card">
                <EmptyState
                  title="Select a dispatch case"
                  description="Choose an assigned case from the list to view patient information and manage its response status."
                  icon={FiUser}
                />
              </div>
            ) : (
              <>
                {/* Selected case heading */}
                <div className="ems-card">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={selected.severity} />
                        <StatusBadge status={selected.status} />
                      </div>
                      <h3 className="text-lg font-bold capitalize text-ems-white">
                        {formatLabel(selected.type)} emergency
                      </h3>
                      <p className="mt-1 text-xs text-ems-muted">
                        Case ID: {selected._id}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {mapUrl && (
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-xl border border-ems-border bg-ems-dark px-3 py-2 text-xs font-semibold text-ems-white transition hover:bg-ems-black"
                        >
                          <FiMapPin size={14} />
                          Map
                          <FiExternalLink size={11} />
                        </a>
                      )}
                      {patientPhone && (
                        <a
                          href={`tel:${patientPhone}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-emergency-red px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                        >
                          <FiPhone size={14} />
                          Call
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress */}
                <div className="ems-card">
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-ems-white">
                        Response progress
                      </h3>
                      <p className="mt-1 text-[11px] text-ems-muted">
                        Update the case as your response progresses.
                      </p>
                    </div>
                    <FiActivity size={19} className="text-emergency-red" />
                  </div>

                  <div className="space-y-3">
                    {STATUS_STEPS.map((step, index) => {
                      const isComplete =
                        currentStatusIndex >= 0 && index < currentStatusIndex;
                      const isCurrent = index === currentStatusIndex;
                      const isUpcoming =
                        currentStatusIndex < 0 || index > currentStatusIndex;

                      return (
                        <div key={step} className="flex items-center gap-3">
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
                              isComplete
                                ? 'border-green-500 bg-green-500 text-white'
                                : isCurrent
                                  ? 'border-emergency-red bg-emergency-red/15 text-emergency-red'
                                  : 'border-ems-border bg-ems-dark text-ems-muted'
                            }`}
                          >
                            {isComplete ? <FiCheckCircle size={14} /> : index + 1}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-semibold ${
                                isCurrent
                                  ? 'text-emergency-red'
                                  : isComplete
                                    ? 'text-green-400'
                                    : 'text-ems-muted'
                              }`}
                            >
                              {formatLabel(step)}
                              {isCurrent && (
                                <span className="ml-2 text-[10px] font-normal">
                                  Current
                                </span>
                              )}
                            </p>
                          </div>

                          {isUpcoming && (
                            <span className="text-[10px] text-ems-muted">
                              Upcoming
                            </span>
                          )}
                          {isComplete && (
                            <span className="text-[10px] text-green-400">
                              Done
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {nextStatus ? (
                    <div className="mt-5 border-t border-ems-border pt-4">
                      <button
                        type="button"
                        onClick={() => setShowAdvanceConfirm(true)}
                        disabled={updating}
                        className="btn-emergency flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                      >
                        <FiNavigation size={15} />
                        Mark as {formatLabel(nextStatus)}
                      </button>
                      <p className="mt-2 text-[10px] text-ems-muted">
                        Only update the status when the corresponding response
                        milestone has actually been reached.
                      </p>
                    </div>
                  ) : selected.status === 'completed' ? (
                    <div className="mt-5 flex items-center gap-2 border-t border-ems-border pt-4 text-sm font-semibold text-green-400">
                      <FiCheckCircle size={17} />
                      This case has been completed.
                    </div>
                  ) : (
                    <div className="mt-5 rounded-lg bg-yellow-500/10 p-3 text-xs text-yellow-400">
                      The current case status is not recognised in the standard
                      progress sequence. Refresh the case or contact an
                      administrator.
                    </div>
                  )}
                </div>

                {/* Patient details */}
                <div className="ems-card">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-semibold text-ems-white">
                      Patient information
                    </h3>
                    <FiUser size={17} className="text-ems-muted" />
                  </div>

                  <div className="grid gap-x-8 sm:grid-cols-2">
                    <InfoItem
                      label="Full name"
                      value={getPatientName(selected.patient)}
                      icon={FiUser}
                    />
                    <InfoItem
                      label="Phone number"
                      value={selected.patient?.phone}
                      icon={FiPhone}
                    />
                    <InfoItem
                      label="Blood group"
                      value={selected.patient?.bloodGroup || 'Unknown'}
                      icon={FiDroplet}
                    />
                    <InfoItem
                      label="County"
                      value={selected.patientLocation?.county}
                      icon={FiMapPin}
                    />
                    <InfoItem
                      label="Emergency type"
                      value={formatLabel(selected.type)}
                      icon={FiAlertTriangle}
                    />
                    <InfoItem
                      label="Severity"
                      value={formatLabel(selected.severity)}
                      icon={FiActivity}
                    />
                    <InfoItem
                      label="SHA verified"
                      value={selected.shaVerified ? 'Yes' : 'No'}
                      icon={FiShield}
                    />
                    <InfoItem
                      label="Reported"
                      value={
                        selected.createdAt
                          ? timeAgo(selected.createdAt)
                          : 'Unknown'
                      }
                      icon={FiCalendar}
                    />
                  </div>

                  {selected.patientLocation && (
                    <div className="mt-4 rounded-xl bg-ems-dark p-3">
                      <div className="flex items-start gap-2">
                        <FiMapPin
                          size={15}
                          className="mt-0.5 shrink-0 text-emergency-red"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-ems-white">
                            Emergency location
                          </p>
                          <p className="mt-1 text-xs text-ems-muted">
                            {getLocationText(selected.patientLocation)}
                          </p>
                          {mapUrl && (
                            <a
                              href={mapUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emergency-red hover:underline"
                            >
                              Open directions <FiExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Medical alerts */}
                {(selected.patient?.allergies?.length > 0 ||
                  selected.patient?.medicalConditions?.length > 0) && (
                  <div className="ems-card border border-orange-500/20 bg-orange-500/5">
                    <div className="mb-3 flex items-center gap-2">
                      <FiHeart size={17} className="text-orange-400" />
                      <h3 className="font-semibold text-orange-400">
                        Medical alerts
                      </h3>
                    </div>

                    {selected.patient?.allergies?.length > 0 && (
                      <div className="mb-3">
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-orange-300">
                          Known allergies
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {selected.patient.allergies.map((allergy, index) => (
                            <span
                              key={`${allergy}-${index}`}
                              className="rounded-lg border border-orange-500/20 bg-orange-500/10 px-2.5 py-1.5 text-xs text-orange-200"
                            >
                              {allergy}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {selected.patient?.medicalConditions?.length > 0 && (
                      <div>
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-orange-300">
                          Medical conditions
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {selected.patient.medicalConditions.map(
                            (condition, index) => (
                              <span
                                key={`${condition}-${index}`}
                                className="rounded-lg border border-orange-500/20 bg-orange-500/10 px-2.5 py-1.5 text-xs text-orange-200"
                              >
                                {condition}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    <p className="mt-3 flex items-start gap-1.5 text-[10px] text-orange-300/80">
                      <FiAlertTriangle size={12} className="mt-0.5 shrink-0" />
                      Review these alerts and verify relevant details with the
                      patient where possible.
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Confirm status update */}
      {showAdvanceConfirm && selected && nextStatus && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && !updating) {
              setShowAdvanceConfirm(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-ems-border bg-ems-card p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emergency-red/10">
                <FiNavigation size={20} className="text-emergency-red" />
              </div>
              <button
                type="button"
                onClick={() => setShowAdvanceConfirm(false)}
                disabled={updating}
                className="rounded-lg p-2 text-ems-muted transition hover:bg-ems-dark hover:text-ems-white disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <FiX size={18} />
              </button>
            </div>

            <h3 className="text-base font-bold text-ems-white">
              Update case status?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ems-muted">
              You are about to move this case from{' '}
              <strong className="text-ems-white">
                {formatLabel(selected.status)}
              </strong>{' '}
              to{' '}
              <strong className="text-emergency-red">
                {formatLabel(nextStatus)}
              </strong>
              .
            </p>

            <div className="mt-4 rounded-xl bg-ems-dark p-3">
              <p className="text-xs font-semibold text-ems-white">
                {getPatientName(selected.patient)}
              </p>
              <p className="mt-1 text-[11px] text-ems-muted">
                {formatLabel(selected.type)} ·{' '}
                {formatLabel(selected.severity)}
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowAdvanceConfirm(false)}
                disabled={updating}
                className="rounded-xl border border-ems-border px-4 py-2.5 text-xs font-semibold text-ems-white transition hover:bg-ems-dark disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={advanceStatus}
                disabled={updating}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emergency-red px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updating ? <Loader size="sm" /> : <FiCheckCircle size={14} />}
                Confirm update
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
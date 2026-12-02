import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import DashboardLayout from '../layouts/DashboardLayout';
import StatsCard from '../components/StatsCard';
import Loader from '../components/Loader';
import EMTTracker from '../components/EMT/EMTTracker';

import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';

import api from '../services/api';
import { joinUserRoom, getSocket } from '../services/socketService';

import { timeAgo } from '../utils/formatTime';
import { STATUS_COLORS } from '../utils/constants';

import {
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiActivity,
  FiMapPin,
  FiPhone,
  FiArrowRight,
  FiRefreshCw,
  FiUser,
  FiSearch,
  FiX,
  FiAlertCircle,
  FiTruck,
  FiWifi,
  FiWifiOff,
  FiFilter,
  FiChevronRight,
  FiShield,
} from 'react-icons/fi';

/* =========================================================
   CONSTANTS
========================================================= */

const STATUS_CONFIG = {
  available: {
    label: 'Available',
    color: '#22C55E',
    classes: 'border-green-500/40 bg-green-500/10 text-green-400',
    description: 'Ready to receive emergency dispatches',
  },
  on_call: {
    label: 'On Call',
    color: '#F59E0B',
    classes: 'border-yellow-500/40 bg-yellow-500/10 text-yellow-400',
    description: 'Currently assigned to an emergency',
  },
  unavailable: {
    label: 'Unavailable',
    color: '#6B7280',
    classes: 'border-gray-500/40 bg-gray-500/10 text-gray-400',
    description: 'Not accepting new dispatches',
  },
};

const CASE_STATUS_LABELS = {
  pending: 'Pending',
  dispatched: 'Dispatched',
  enroute: 'En Route',
  on_scene: 'On Scene',
  transporting: 'Transporting',
  at_hospital: 'At Hospital',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const CASE_TYPE_ICONS = {
  cardiac: '💔',
  cardiac_arrest: '💔',
  stroke: '🧠',
  trauma: '🩹',
  road_accident: '🚑',
  obstetric: '🤱',
  pediatric: '👶',
  breathing: '🫁',
  choking: '⚠️',
  severe_bleeding: '🩸',
  drowning: '🌊',
  burns: '🔥',
  seizure: '⚡',
  poisoning: '☠️',
  fracture: '🦴',
  unconscious: '🚨',
};

const getCaseIcon = (type) =>
  CASE_TYPE_ICONS[type] || '🚑';

const getStatusColor = (status) =>
  STATUS_COLORS?.[status] || '#9CA3AF';

const formatLabel = (value = '') =>
  String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

/* =========================================================
   SHARED COMPONENTS
========================================================= */

function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-5">
      <div>
        <h3 className="text-ems-white font-semibold">
          {title}
        </h3>

        {subtitle && (
          <p className="text-ems-muted text-xs mt-1">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function EmptyState({
  icon: Icon = FiCheckCircle,
  title,
  description,
  action,
}) {
  return (
    <div className="text-center py-12 px-4">
      <div className="w-14 h-14 rounded-2xl bg-ems-dark border border-ems-border flex items-center justify-center mx-auto mb-4">
        <Icon size={24} className="text-ems-muted" />
      </div>

      <p className="text-ems-white text-sm font-medium">
        {title}
      </p>

      {description && (
        <p className="text-ems-muted text-xs mt-1">
          {description}
        </p>
      )}

      {action && (
        <div className="mt-4">
          {action}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   CASE CARD
========================================================= */

function CaseCard({ emergency }) {
  const severity = emergency.severity || 'medium';
  const statusColor = getStatusColor(emergency.status);

  const patientName = emergency.patient
    ? `${emergency.patient.firstName || ''} ${emergency.patient.lastName || ''}`.trim()
    : 'Patient';

  return (
    <Link
      to="/emt/dispatch"
      className="group flex items-center gap-3 sm:gap-4 p-3.5 bg-ems-dark rounded-xl border border-transparent hover:border-emergency-red/30 hover:bg-ems-black transition-all"
    >
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl bg-ems-black flex-shrink-0 ${
          severity === 'critical'
            ? 'ring-1 ring-red-500/60'
            : ''
        }`}
      >
        {getCaseIcon(emergency.type)}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span className="text-ems-white text-sm font-semibold capitalize">
            {formatLabel(emergency.type || 'Emergency')}
          </span>

          <span
            className="text-[10px] px-2 py-0.5 rounded-full font-semibold capitalize"
            style={{
              backgroundColor: `${statusColor}20`,
              color: statusColor,
            }}
          >
            {CASE_STATUS_LABELS[emergency.status] ||
              formatLabel(emergency.status || 'Unknown')}
          </span>

          {severity === 'critical' && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 font-bold">
              CRITICAL
            </span>
          )}
        </div>

        <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-xs text-ems-muted">
          <span className="flex items-center gap-1">
            <FiUser size={10} />
            {patientName}
          </span>

          <span className="flex items-center gap-1">
            <FiMapPin size={10} />
            {emergency.patientLocation?.county ||
              emergency.patientLocation?.address ||
              'Location unavailable'}
          </span>

          <span className="flex items-center gap-1">
            <FiClock size={10} />
            {emergency.createdAt
              ? timeAgo(emergency.createdAt)
              : 'Recently'}
          </span>
        </div>

        {emergency.emergencyId && (
          <p className="text-[10px] text-ems-muted mt-1">
            Ref: {emergency.emergencyId}
          </p>
        )}
      </div>

      <FiChevronRight
        size={17}
        className="text-ems-muted group-hover:text-emergency-red flex-shrink-0 transition-colors"
      />
    </Link>
  );
}

/* =========================================================
   HOSPITAL CARD
========================================================= */

function HospitalCard({ hospital }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 bg-ems-dark rounded-xl border border-transparent hover:border-ems-border transition-colors">
      <div className="flex-1 min-w-0">
        <p className="text-ems-white text-xs font-semibold truncate">
          {hospital.name}
        </p>

        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className="text-ems-muted text-[11px] flex items-center gap-1">
            <FiMapPin
              size={10}
              className="text-emergency-red"
            />
            {hospital.county || 'County unavailable'}
          </span>

          {hospital.level && (
            <span className="text-[10px] text-ems-muted bg-ems-black px-2 py-0.5 rounded-full">
              {formatLabel(hospital.level)}
            </span>
          )}

          {hospital.capabilities?.icu && (
            <span className="text-[10px] bg-blue-500/15 text-blue-400 px-2 py-0.5 rounded-full">
              ICU
            </span>
          )}

          {hospital.shaEmpanelled && (
            <span className="text-[10px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded-full">
              SHA
            </span>
          )}
        </div>
      </div>

      {hospital.phone && (
        <a
          href={`tel:${hospital.phone}`}
          onClick={(event) => event.stopPropagation()}
          className="flex items-center gap-1.5 text-emergency-red text-xs hover:underline flex-shrink-0"
        >
          <FiPhone size={12} />
          <span className="hidden sm:inline">
            Call
          </span>
        </a>
      )}
    </div>
  );
}

/* =========================================================
   MAIN EMT DASHBOARD
========================================================= */

export default function EMTDashboard() {
  const { user } = useAuth();

  /* -------------------------
     STATE
  ------------------------- */

  const [assignedCases, setAssignedCases] = useState([]);
  const [stats, setStats] = useState(null);

  const [hospitals, setHospitals] = useState([]);
  const [hospitalsLoading, setHospitalsLoading] = useState(true);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [status, setStatus] = useState(
    user?.status || 'available'
  );

  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const [caseSearch, setCaseSearch] = useState('');
  const [caseFilter, setCaseFilter] = useState('all');

  const [hospitalSearch, setHospitalSearch] = useState('');
  const [hospitalCounty, setHospitalCounty] = useState('');

  /* -------------------------
     SYNC EMT STATUS
  ------------------------- */

  useEffect(() => {
    setStatus(user?.status || 'available');
  }, [user?.status]);

  /* -------------------------
     FETCH DASHBOARD DATA
  ------------------------- */

  const fetchData = useCallback(async (manual = false) => {
    if (manual) {
      setRefreshing(true);
    }

    try {
      setError('');

      const [casesRes, statsRes] = await Promise.all([
        api.get('/emt/cases?limit=6'),
        api.get('/emt/stats'),
      ]);

      setAssignedCases(
        casesRes.data?.cases || []
      );

      setStats(statsRes.data || {});
      setLastUpdated(new Date());
    } catch (err) {
      console.error(
        'Failed to fetch EMT dashboard data:',
        err
      );

      setError(
        err.response?.data?.message ||
          'Unable to load dashboard information. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /* -------------------------
     DASHBOARD POLLING + SOCKET
  ------------------------- */

  useEffect(() => {
    fetchData();

    if (user?._id) {
      joinUserRoom(user._id);
    }

    const socket = getSocket();

    const onConnect = () => {
      setSocketConnected(true);

      if (user?._id) {
        joinUserRoom(user._id);
      }

      fetchData();
    };

    const onDisconnect = () => {
      setSocketConnected(false);
    };

    if (socket) {
      setSocketConnected(socket.connected);

      socket.on('connect', onConnect);
      socket.on('disconnect', onDisconnect);
    }

    const interval = setInterval(() => {
      fetchData();
    }, 15000);

    return () => {
      clearInterval(interval);

      if (socket) {
        socket.off('connect', onConnect);
        socket.off('disconnect', onDisconnect);
      }
    };
  }, [user?._id, fetchData]);

  /* -------------------------
     FETCH HOSPITALS FROM DATABASE
  ------------------------- */

  useEffect(() => {
    let cancelled = false;

    const fetchHospitals = async () => {
      setHospitalsLoading(true);

      try {
        const allHospitals = [];

        let page = 1;
        let totalPages = 1;

        do {
          const response = await api.get('/hospitals', {
            params: {
              page,
              limit: 100,
            },
          });

          const data = response.data;

          if (
            !data?.success ||
            !Array.isArray(data.hospitals)
          ) {
            throw new Error(
              'Invalid hospitals API response'
            );
          }

          allHospitals.push(...data.hospitals);

          totalPages = Math.max(
            1,
            Number(data.pages) || 1
          );

          page += 1;
        } while (page <= totalPages);

        if (!cancelled) {
          setHospitals(allHospitals);
        }
      } catch (err) {
        console.error(
          'Failed to load EMT receiving hospitals:',
          err.response?.data || err.message
        );

        if (!cancelled) {
          setHospitals([]);
        }
      } finally {
        if (!cancelled) {
          setHospitalsLoading(false);
        }
      }
    };

    fetchHospitals();

    return () => {
      cancelled = true;
    };
  }, []);

  /* -------------------------
     DISPATCH SOCKET EVENT
  ------------------------- */

  useSocket('dispatch_assigned', () => {
    fetchData();
  }, []);

  /* -------------------------
     UPDATE EMT AVAILABILITY
  ------------------------- */

  const handleStatusChange = async (newStatus) => {
    if (
      newStatus === status ||
      updatingStatus
    ) {
      return;
    }

    const previousStatus = status;

    setUpdatingStatus(true);
    setStatus(newStatus);

    try {
      await api.patch('/emt/status', {
        status: newStatus,
      });

      setStatus(newStatus);
    } catch (err) {
      console.error(
        'Failed to update EMT status:',
        err
      );

      setStatus(previousStatus);

      setError(
        err.response?.data?.message ||
          'Could not update your availability. Please try again.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  /* -------------------------
     FILTER CASES
  ------------------------- */

  const filteredCases = useMemo(() => {
    const query = caseSearch.trim().toLowerCase();

    return assignedCases.filter((emergency) => {
      const matchesSearch =
        !query ||
        [
          emergency.type,
          emergency.status,
          emergency.severity,
          emergency.emergencyId,
          emergency.patient?.firstName,
          emergency.patient?.lastName,
          emergency.patientLocation?.county,
          emergency.patientLocation?.address,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query)
          );

      const matchesFilter =
        caseFilter === 'all' ||
        (
          caseFilter === 'critical' &&
          emergency.severity === 'critical'
        ) ||
        (
          caseFilter === 'active' &&
          !['completed', 'cancelled'].includes(
            emergency.status
          )
        );

      return matchesSearch && matchesFilter;
    });
  }, [assignedCases, caseSearch, caseFilter]);

  /* -------------------------
     FILTER HOSPITALS
  ------------------------- */

  const nearbyHospitals = useMemo(() => {
    const search = hospitalSearch.trim().toLowerCase();
    const county = hospitalCounty.trim().toLowerCase();

    return hospitals
      .filter((hospital) => {
        const matchesEmergencyCapability =
          hospital.capabilities?.emergency === true;

        const matchesCounty =
          !county ||
          String(hospital.county || '')
            .toLowerCase()
            .includes(county);

        const matchesSearch =
          !search ||
          [
            hospital.name,
            hospital.county,
            hospital.address,
            hospital.phone,
          ]
            .filter(Boolean)
            .some((value) =>
              String(value).toLowerCase().includes(search)
            );

        return (
          matchesEmergencyCapability &&
          matchesCounty &&
          matchesSearch
        );
      })
      .slice(0, 8);
  }, [hospitals, hospitalSearch, hospitalCounty]);

  /* -------------------------
     DERIVED DATA
  ------------------------- */

  const currentStatus =
    STATUS_CONFIG[status] || STATUS_CONFIG.available;

  const activeCases = assignedCases.filter(
    (emergency) =>
      !['completed', 'cancelled'].includes(
        emergency.status
      )
  ).length;

  /* -------------------------
     CLEAR FILTERS
  ------------------------- */

  const handleClearCaseFilters = () => {
    setCaseSearch('');
    setCaseFilter('all');
  };

  const handleClearHospitalFilters = () => {
    setHospitalSearch('');
    setHospitalCounty('');
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <DashboardLayout title="EMT Dashboard">
      <div className="space-y-6">

        {/* HEADER */}

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />

              <span className="text-ems-muted text-[10px] uppercase tracking-[0.2em] font-semibold">
                Emergency Response Portal
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-display text-ems-white">
              ON DUTY,{' '}
              <span className="text-emergency-red">
                {user?.firstName?.toUpperCase() || 'EMT'}
              </span>
            </h2>

            <p className="text-ems-muted text-sm mt-1">
              EMT · Badge #{user?.badgeNumber || 'N/A'} ·{' '}
              {user?.station || 'Unassigned station'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-ems-muted">
              {socketConnected ? (
                <>
                  <FiWifi className="text-green-400" />
                  <span>Live connection</span>
                </>
              ) : (
                <>
                  <FiWifiOff className="text-yellow-500" />
                  <span>Reconnecting...</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-ems-border text-ems-muted hover:text-white hover:border-ems-muted transition-colors text-xs disabled:opacity-50"
            >
              <FiRefreshCw
                size={13}
                className={refreshing ? 'animate-spin' : ''}
              />

              {refreshing
                ? 'Refreshing...'
                : 'Refresh dashboard'}
            </button>
          </div>
        </div>

        {/* ERROR NOTIFICATION */}

        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-red-500/30 bg-red-500/10">
            <FiAlertCircle className="text-red-400 mt-0.5 flex-shrink-0" />

            <div className="flex-1">
              <p className="text-red-400 text-sm font-medium">
                Dashboard notification
              </p>

              <p className="text-red-300/80 text-xs mt-1">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setError('')}
              className="text-red-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <FiX size={16} />
            </button>
          </div>
        )}

        {/* AVAILABILITY */}

        <div className="ems-card">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{
                    backgroundColor: currentStatus.color,
                  }}
                />

                <h3 className="text-ems-white font-semibold">
                  Your availability
                </h3>
              </div>

              <p className="text-ems-muted text-xs">
                {currentStatus.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {Object.entries(STATUS_CONFIG).map(
                ([key, config]) => (
                  <button
                    key={key}
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusChange(key)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-50 ${
                      status === key
                        ? config.classes
                        : 'border-ems-border text-ems-muted hover:text-white hover:border-ems-muted'
                    }`}
                  >
                    {status === key && (
                      <span
                        className="inline-block w-1.5 h-1.5 rounded-full mr-2 animate-pulse"
                        style={{
                          backgroundColor: config.color,
                        }}
                      />
                    )}

                    {config.label}
                  </button>
                )
              )}
            </div>
          </div>

          {updatingStatus && (
            <p className="text-xs text-ems-muted mt-3">
              Updating your availability...
            </p>
          )}
        </div>

        {/* STATISTICS */}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <StatsCard
            title="Active Cases"
            value={stats?.activeCases ?? activeCases}
            subtitle="Assigned to you"
            icon={FiAlertTriangle}
            color="#FF3B30"
          />

          <StatsCard
            title="Completed Today"
            value={stats?.completedToday ?? '—'}
            subtitle="Resolved cases"
            icon={FiCheckCircle}
            color="#22C55E"
          />

          <StatsCard
            title="Avg Response"
            value={
              stats?.avgResponseTime != null
                ? `${stats.avgResponseTime} min`
                : '—'
            }
            subtitle="Time to scene"
            icon={FiClock}
            color="#3B82F6"
          />

          <StatsCard
            title="Total Handled"
            value={stats?.totalHandled ?? '—'}
            subtitle="All-time cases"
            icon={FiActivity}
            color="#8B5CF6"
          />
        </div>

        {/* MAIN CONTENT */}

        <div className="grid lg:grid-cols-3 gap-5">

          <div className="lg:col-span-2 space-y-5">

            {/* ASSIGNED CASES */}

            <div className="ems-card">
              <SectionHeader
                title="Assigned Cases"
                subtitle="Emergency cases assigned to your account"
                action={
                  <Link
                    to="/emt/dispatch"
                    className="flex items-center gap-1 text-xs text-emergency-red hover:underline"
                  >
                    View dispatch
                    <FiArrowRight size={12} />
                  </Link>
                }
              />

              <div className="flex flex-col sm:flex-row gap-2 mb-4">
                <div className="relative flex-1">
                  <FiSearch
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
                  />

                  <input
                    value={caseSearch}
                    onChange={(event) =>
                      setCaseSearch(event.target.value)
                    }
                    placeholder="Search cases, patients, counties..."
                    className="ems-input pl-9 text-xs w-full"
                  />

                  {caseSearch && (
                    <button
                      type="button"
                      onClick={() => setCaseSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-white"
                      aria-label="Clear case search"
                    >
                      <FiX size={13} />
                    </button>
                  )}
                </div>

                <div className="flex gap-1.5">
                  {[
                    { value: 'all', label: 'All' },
                    { value: 'active', label: 'Active' },
                    { value: 'critical', label: 'Critical' },
                  ].map((filter) => (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() =>
                        setCaseFilter(filter.value)
                      }
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        caseFilter === filter.value
                          ? 'bg-emergency-red border-emergency-red text-white'
                          : 'border-ems-border text-ems-muted hover:text-white'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="py-10 flex justify-center">
                  <Loader />
                </div>
              ) : assignedCases.length === 0 ? (
                <EmptyState
                  icon={FiCheckCircle}
                  title="No assigned cases"
                  description="You currently have no cases assigned to you."
                />
              ) : filteredCases.length === 0 ? (
                <EmptyState
                  icon={FiSearch}
                  title="No matching cases"
                  description="Try changing your search or filters."
                  action={
                    <button
                      type="button"
                      onClick={handleClearCaseFilters}
                      className="text-emergency-red text-xs hover:underline"
                    >
                      Clear filters
                    </button>
                  }
                />
              ) : (
                <div className="space-y-2">
                  {filteredCases.map((emergency) => (
                    <CaseCard
                      key={emergency._id}
                      emergency={emergency}
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-ems-border">
                <span className="text-ems-muted text-[11px]">
                  Showing {filteredCases.length} of{' '}
                  {assignedCases.length} cases
                </span>

                {lastUpdated && (
                  <span className="text-ems-muted text-[11px]">
                    Updated {timeAgo(lastUpdated)}
                  </span>
                )}
              </div>
            </div>

            {/* RECEIVING HOSPITALS */}

            <div className="ems-card">
              <SectionHeader
                title="Receiving Hospitals"
                subtitle="Emergency-capable facilities"
                action={
                  <Link
                    to="/hospitals"
                    className="text-emergency-red text-xs hover:underline flex items-center gap-1"
                  >
                    All hospitals
                    <FiArrowRight size={12} />
                  </Link>
                }
              />

              <div className="grid sm:grid-cols-2 gap-2 mb-4">
                <div className="relative">
                  <FiSearch
                    size={12}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
                  />

                  <input
                    value={hospitalSearch}
                    onChange={(event) =>
                      setHospitalSearch(event.target.value)
                    }
                    placeholder="Search hospital..."
                    className="ems-input text-xs pl-8 py-2 w-full"
                  />
                </div>

                <div className="relative">
                  <FiFilter
                    size={12}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
                  />

                  <input
                    value={hospitalCounty}
                    onChange={(event) =>
                      setHospitalCounty(event.target.value)
                    }
                    placeholder="Filter by county..."
                    className="ems-input text-xs pl-8 py-2 w-full"
                  />
                </div>
              </div>

              {hospitalsLoading ? (
                <div className="py-8 text-center">
                  <Loader />

                  <p className="mt-3 text-xs text-ems-muted">
                    Loading receiving hospitals from the database...
                  </p>
                </div>
              ) : nearbyHospitals.length === 0 ? (
                <EmptyState
                  icon={FiMapPin}
                  title="No hospitals found"
                  description="No emergency-capable hospitals match your search or county."
                  action={
                    <button
                      type="button"
                      onClick={handleClearHospitalFilters}
                      className="text-emergency-red text-xs hover:underline"
                    >
                      Clear hospital filters
                    </button>
                  }
                />
              ) : (
                <div className="space-y-2">
                  {nearbyHospitals.map((hospital) => (
                    <HospitalCard
                      key={hospital._id || hospital.name}
                      hospital={hospital}
                    />
                  ))}
                </div>
              )}

              <p className="text-ems-muted text-[10px] mt-3">
                Hospital information is provided from your local hospital directory.
              </p>
            </div>
          </div>

          {/* RIGHT SIDEBAR */}

          <div className="space-y-5">

            {/* QUICK ACTIONS */}

            <div className="ems-card">
              <SectionHeader title="Quick Actions" />

              <div className="space-y-1">
                {[
                  {
                    to: '/emt/dispatch',
                    icon: FiTruck,
                    label: 'Active Dispatch',
                    sub: 'View assigned emergencies',
                    color: 'text-red-400',
                  },
                  {
                    to: '/hospitals',
                    icon: FiMapPin,
                    label: 'Hospital Network',
                    sub: 'Find receiving facilities',
                    color: 'text-blue-400',
                  },
                  {
                    to: '/settings',
                    icon: FiUser,
                    label: 'My Profile',
                    sub: 'Manage your EMT details',
                    color: 'text-purple-400',
                  },
                ].map(
                  ({
                    to,
                    icon: Icon,
                    label,
                    sub,
                    color,
                  }) => (
                    <Link
                      key={to}
                      to={to}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-ems-dark transition-colors group"
                    >
                      <div className="w-9 h-9 rounded-xl bg-ems-dark flex items-center justify-center">
                        <Icon
                          size={17}
                          className={color}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-ems-white text-sm font-medium group-hover:text-emergency-red transition-colors">
                          {label}
                        </p>

                        <p className="text-ems-muted text-xs">
                          {sub}
                        </p>
                      </div>

                      <FiArrowRight
                        size={14}
                        className="text-ems-muted group-hover:text-emergency-red transition-colors"
                      />
                    </Link>
                  )
                )}
              </div>
            </div>

            {/* MY UNIT */}

            <div className="ems-card">
              <SectionHeader
                title="My Unit"
                action={
                  <Link
                    to="/settings"
                    className="text-emergency-red text-xs hover:underline"
                  >
                    Edit
                  </Link>
                }
              />

              <div className="space-y-0">
                {[
                  {
                    label: 'Badge number',
                    value: user?.badgeNumber || 'Not set',
                  },
                  {
                    label: 'Station',
                    value: user?.station || 'Not assigned',
                  },
                  {
                    label: 'Ambulance',
                    value: user?.ambulanceUnit || 'Not assigned',
                  },
                  {
                    label: 'Certification',
                    value: user?.certification || 'Not set',
                  },
                ].map(({ label, value }) => (
                  <div
                    key={label}
                    className="flex justify-between items-start gap-3 py-3 border-b border-ems-border last:border-0"
                  >
                    <span className="text-ems-muted text-xs">
                      {label}
                    </span>

                    <span className="text-ems-white text-xs font-medium text-right">
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-ems-dark">
                <FiShield
                  className="text-green-400"
                  size={16}
                />

                <div>
                  <p className="text-ems-white text-xs font-medium">
                    EMT account
                  </p>

                  <p className="text-ems-muted text-[10px]">
                    {user?.isVerified
                      ? 'Your account is verified'
                      : 'Verification status not confirmed'}
                  </p>
                </div>
              </div>
            </div>

            {/* GPS TRACKING */}

            <div className="ems-card">
              <SectionHeader
                title="GPS Tracking"
                subtitle="Ambulance location and tracking"
              />

              <EMTTracker
                ambulanceId={user?.ambulanceId}
              />
            </div>

            {/* DISPATCH HOTLINE */}

            <div className="p-5 bg-emergency-red/5 border border-emergency-red/20 rounded-2xl text-center">
              <div className="w-10 h-10 rounded-xl bg-emergency-red/10 flex items-center justify-center mx-auto mb-3">
                <FiPhone
                  size={18}
                  className="text-emergency-red"
                />
              </div>

              <p className="text-ems-white text-sm font-semibold">
                Dispatch Hotline
              </p>

              <p className="text-ems-muted text-xs mt-1 mb-3">
                Contact dispatch for urgent operational assistance.
              </p>

              <a
                href="tel:0757751980"
                className="inline-flex items-center justify-center gap-2 text-emergency-red font-bold text-lg hover:underline"
              >
                0757 751 980
                <FiArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>

        {/* FOOTER */}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 py-3 border-t border-ems-border">
          <div className="flex items-center gap-2 text-ems-muted text-[11px]">
            <FiActivity size={12} />
            <span>
              EMS Kenya · EMT Operations Dashboard
            </span>
          </div>

          <div className="flex items-center gap-2 text-ems-muted text-[11px]">
            <FiClock size={12} />

            <span>
              {lastUpdated
                ? `Last synchronized ${timeAgo(lastUpdated)}`
                : 'Waiting for synchronization'}
            </span>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
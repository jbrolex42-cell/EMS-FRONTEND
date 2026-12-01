import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import StatsCard from '../components/StatsCard';
import { useAuth } from '../context/AuthContext';
import { emergencyService } from '../services/emergencyService';
import {
  FiAlertTriangle,
  FiClock,
  FiHeart,
  FiActivity,
  FiArrowRight,
  FiCheckCircle,
  FiMapPin,
  FiPhone,
  FiRefreshCw,
  FiSearch,
  FiX,
  FiShield,
  FiCalendar,
  FiEdit3,
  FiUser,
  FiInfo,
  FiTrendingUp,
  FiFilter,
  FiCreditCard,
} from 'react-icons/fi';
import { timeAgo } from '../utils/formatTime';
import { STATUS_COLORS } from '../utils/constants';
import Loader from '../components/Loader';

const EMERGENCY_TYPES = {
  cardiac: '💔',
  trauma: '🩹',
  obstetric: '🤱',
  stroke: '🧠',
  accident: '🚗',
  breathing: '🫁',
  medical: '🏥',
  fire: '🔥',
  other: '🚑',
};

const SEVERITY_COLORS = {
  critical: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  moderate: 'bg-yellow-100 text-yellow-700',
  low: 'bg-green-100 text-green-700',
};

const STATUS_LABELS = {
  pending: 'Pending',
  dispatched: 'Dispatched',
  enroute: 'En route',
  on_scene: 'On scene',
  transporting: 'Transporting',
  at_hospital: 'At hospital',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const formatNumber = (value) =>
  Number(value || 0).toLocaleString('en-KE');

const formatDate = (value) => {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatLabel = (value) =>
  String(value || 'Unknown')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getEmergencyId = (emergency) =>
  emergency?.emergencyId || emergency?._id || '—';

const getEmergencyStatusColor = (status) =>
  STATUS_COLORS?.[status] || '#64748B';

const getSeverityClass = (severity) =>
  SEVERITY_COLORS[String(severity || '').toLowerCase()] ||
  'bg-slate-100 text-slate-600';

const getEmergencyIcon = (type) =>
  EMERGENCY_TYPES[String(type || '').toLowerCase()] || '🚑';

const getMembershipDaysRemaining = (expiryDate) => {
  if (!expiryDate) return null;

  const expiry = new Date(expiryDate);

  if (Number.isNaN(expiry.getTime())) return null;

  return Math.ceil(
    (expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
};

function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h3 className="font-bold text-slate-900">{title}</h3>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        )}
      </div>

      {action}
    </div>
  );
}

function EmptyState({ icon: Icon = FiCheckCircle, title, description }) {
  return (
    <div className="py-12 text-center">
      <Icon size={38} className="mx-auto mb-3 text-slate-400" />

      <p className="text-sm font-semibold text-slate-700">
        {title}
      </p>

      {description && (
        <p className="mt-1 text-xs text-slate-500">
          {description}
        </p>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const color = getEmergencyStatusColor(status);

  return (
    <span
      className="inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold capitalize"
      style={{
        backgroundColor: `${color}18`,
        color,
      }}
    >
      {STATUS_LABELS[status] || formatLabel(status)}
    </span>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <FiSearch
        size={14}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />

      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-red-400 focus:bg-white"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
        >
          <FiX size={14} />
        </button>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  const [recentEmergencies, setRecentEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const isAdmin =
    user?.role === 'admin' || user?.role === 'superadmin';

  const isEMT = user?.role === 'emt';

  const fetchEmergencies = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    try {
      setLoadError('');

      const { data } = await emergencyService.getMyEmergencies({
        limit: 5,
      });

      setRecentEmergencies(data?.emergencies || []);
      setLastUpdated(new Date());
    } catch (error) {
      console.error(
        'DASHBOARD EMERGENCIES ERROR:',
        error?.response?.data || error
      );

      setLoadError(
        error?.response?.data?.message ||
          'Unable to load your emergency history. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!user || isAdmin || isEMT) {
      setLoading(false);
      return;
    }

    let active = true;

    const load = async () => {
      try {
        setLoadError('');

        const { data } = await emergencyService.getMyEmergencies({
          limit: 5,
        });

        if (active) {
          setRecentEmergencies(data?.emergencies || []);
          setLastUpdated(new Date());
        }
      } catch (error) {
        console.error(
          'DASHBOARD EMERGENCIES ERROR:',
          error?.response?.data || error
        );

        if (active) {
          setRecentEmergencies([]);
          setLoadError(
            error?.response?.data?.message ||
              'Unable to load your emergency history.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [user, isAdmin, isEMT]);

  const membership = user?.membership;
  const membershipActive = membership?.status === 'active';

  const membershipDaysRemaining = useMemo(
    () => getMembershipDaysRemaining(membership?.expiryDate),
    [membership?.expiryDate]
  );

  const membershipExpiringSoon =
    membershipActive &&
    membershipDaysRemaining !== null &&
    membershipDaysRemaining >= 0 &&
    membershipDaysRemaining <= 30;

  const completedEmergencies = useMemo(
    () =>
      recentEmergencies.filter(
        (emergency) =>
          String(emergency?.status || '').toLowerCase() === 'completed'
      ).length,
    [recentEmergencies]
  );

  const activeEmergencies = useMemo(
    () =>
      recentEmergencies.filter((emergency) =>
        [
          'pending',
          'dispatched',
          'enroute',
          'on_scene',
          'transporting',
          'at_hospital',
        ].includes(String(emergency?.status || '').toLowerCase())
      ).length,
    [recentEmergencies]
  );

  const emergenciesWithResponseTime = useMemo(
    () =>
      recentEmergencies.filter(
        (emergency) =>
          emergency.responseTime !== null &&
          emergency.responseTime !== undefined &&
          Number.isFinite(Number(emergency.responseTime))
      ),
    [recentEmergencies]
  );

  const averageResponseTime = useMemo(() => {
    if (!emergenciesWithResponseTime.length) return '—';

    const average =
      emergenciesWithResponseTime.reduce(
        (total, emergency) =>
          total + Number(emergency.responseTime),
        0
      ) / emergenciesWithResponseTime.length;

    return `${Math.round(average)} min`;
  }, [emergenciesWithResponseTime]);

  const latestEmergency = recentEmergencies[0];

  const filteredEmergencies = useMemo(() => {
    const query = search.trim().toLowerCase();

    return recentEmergencies.filter((emergency) => {
      const matchesSearch =
        !query ||
        String(emergency?.type || '').toLowerCase().includes(query) ||
        String(getEmergencyId(emergency)).toLowerCase().includes(query) ||
        String(
          emergency?.patientLocation?.county || ''
        ).toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'all' ||
        String(emergency?.status || '').toLowerCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [recentEmergencies, search, statusFilter]);

  const medicalProfile = [
    {
      label: 'Blood Group',
      value: user?.bloodGroup || 'Not set',
      complete: Boolean(user?.bloodGroup),
    },
    {
      label: 'SHA Number',
      value: user?.shaNumber || 'Not linked',
      complete: Boolean(user?.shaNumber),
    },
    {
      label: 'ID Number',
      value: user?.idNumber || 'Not set',
      complete: Boolean(user?.idNumber),
    },
    {
      label: 'Allergies',
      value:
        user?.allergies?.length > 0
          ? user.allergies.join(', ')
          : 'None recorded',
      complete: Boolean(user?.allergies?.length),
    },
  ];

  const completedProfileFields = medicalProfile.filter(
    (field) => field.complete
  ).length;

  const profileCompletion = Math.round(
    (completedProfileFields / medicalProfile.length) * 100
  );

  const quickActions = [
    {
      to: '/emergency',
      icon: '🚨',
      label: 'Request Emergency',
      sub: 'Get immediate assistance',
      color: 'bg-red-100',
    },
    {
      to: '/membership',
      icon: '💳',
      label: membershipActive ? 'Manage Membership' : 'Get Covered',
      sub: membershipActive ? 'View your active plan' : 'Explore membership plans',
      color: 'bg-blue-100',
    },
    {
      to: '/hospitals',
      icon: '🏥',
      label: 'Nearest Hospitals',
      sub: 'Find medical facilities',
      color: 'bg-green-100',
    },
    {
      to: '/settings',
      icon: '⚙️',
      label: 'Medical Information',
      sub: 'Keep your profile updated',
      color: 'bg-purple-100',
    },
  ];

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  if (isEMT) {
    return <Navigate to="/emt" replace />;
  }

  if (!user) {
    return (
      <DashboardLayout title="My Dashboard">
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Dashboard">
      <div className="space-y-7">

        {/* ====================================================
            WELCOME HEADER
        ==================================================== */}

        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-slate-500">
              Personal dashboard
            </p>

            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Welcome back,{' '}
              <span className="text-red-600">
                {user?.firstName || 'Member'}
              </span>
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Manage your emergency services, membership and medical information.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchEmergencies(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </section>

        {/* ====================================================
            MEMBERSHIP NOTICE
        ==================================================== */}

        {membershipActive ? (
          <section
            className={`rounded-2xl border p-4 sm:p-5 ${
              membershipExpiringSoon
                ? 'border-orange-200 bg-orange-50'
                : 'border-green-200 bg-green-50'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  membershipExpiringSoon ? 'bg-orange-100' : 'bg-green-100'
                }`}
              >
                <FiShield
                  size={20}
                  className={
                    membershipExpiringSoon
                      ? 'text-orange-600'
                      : 'text-green-600'
                  }
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {membershipExpiringSoon
                      ? 'Your membership is expiring soon'
                      : 'Your membership is active'}
                  </h3>

                  <span className="rounded-full bg-green-200 px-2 py-0.5 text-[10px] font-bold text-green-800">
                    ACTIVE
                  </span>
                </div>

                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {membership?.type || 'Membership'} plan · Expires{' '}
                  {formatDate(membership?.expiryDate)}
                  {membershipDaysRemaining !== null &&
                    membershipDaysRemaining >= 0 &&
                    ` · ${membershipDaysRemaining} days remaining`}
                </p>

                {membershipExpiringSoon && (
                  <Link
                    to="/membership"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-orange-700 hover:underline"
                  >
                    Renew membership <FiArrowRight size={12} />
                  </Link>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100">
                <FiInfo size={20} className="text-orange-600" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  You do not have an active membership
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Explore available plans and find the right coverage for you.
                </p>
              </div>
            </div>

            <Link
              to="/membership"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-orange-700"
            >
              Explore plans <FiArrowRight size={14} />
            </Link>
          </section>
        )}

        {/* ====================================================
            EMERGENCY CTA
        ==================================================== */}

        <section className="relative overflow-hidden rounded-2xl border border-red-200 bg-red-50 p-5 shadow-sm sm:p-7">
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-red-100/70" />

          <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1.5">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-red-700">
                  Emergency dispatch · 24/7
                </span>
              </div>

              <h3 className="mb-2 text-xl font-bold text-slate-900 sm:text-2xl">
                Need Emergency Help?
              </h3>

              <p className="text-sm leading-7 text-slate-600">
                Request emergency assistance or contact our dispatch team directly.
              </p>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700">
                <a href="tel:0700395395" className="inline-flex items-center gap-1.5 font-semibold hover:text-red-600">
                  <FiPhone size={13} /> 0700 395 395
                </a>

                <a href="tel:1514" className="inline-flex items-center gap-1.5 font-semibold hover:text-red-600">
                  <FiPhone size={13} /> Toll Free: 1514
                </a>
              </div>

              <p className="mt-2 text-xs font-semibold text-slate-500">
                USSD: *888#
              </p>
            </div>

            <Link
              to="/emergency"
              className="inline-flex w-full shrink-0 items-center justify-center gap-3 rounded-xl bg-red-600 px-7 py-4 text-base font-bold text-white shadow-lg shadow-red-600/20 transition-all hover:-translate-y-0.5 hover:bg-red-700 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:w-auto"
            >
              <FiAlertTriangle size={20} />
              SOS Request
            </Link>
          </div>
        </section>

        {/* ====================================================
            DASHBOARD STATISTICS
        ==================================================== */}

        <section>
          <SectionHeading
            title="Your activity"
            subtitle="A summary of your emergency service history."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatsCard
              title="Total Emergencies"
              value={formatNumber(user?.totalEmergencies)}
              subtitle="All time"
              icon={FiAlertTriangle}
              color="#FF3B30"
            />

            <StatsCard
              title="Membership"
              value={membershipActive ? 'Active' : 'Inactive'}
              subtitle={membership?.type || 'No active plan'}
              icon={FiHeart}
              color={membershipActive ? '#16A34A' : '#6B7280'}
            />

            <StatsCard
              title="Last Emergency"
              value={
                latestEmergency?.createdAt
                  ? timeAgo(latestEmergency.createdAt)
                  : '—'
              }
              subtitle="Most recent report"
              icon={FiClock}
              color="#2563EB"
            />

            <StatsCard
              title="Avg Response"
              value={averageResponseTime}
              subtitle="Recorded response time"
              icon={FiActivity}
              color="#7C3AED"
            />
          </div>
        </section>

        {/* ====================================================
            ADDITIONAL ACTIVITY SUMMARY
        ==================================================== */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Active in recent records
              </p>
              <FiActivity className="text-orange-500" size={17} />
            </div>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatNumber(activeEmergencies)}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Awaiting completion
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Completed in recent records
              </p>
              <FiCheckCircle className="text-green-500" size={17} />
            </div>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatNumber(completedEmergencies)}
            </p>

            <p className="mt-1 text-[10px] text-slate-500">
              Successfully completed
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Medical profile
              </p>
              <FiUser className="text-blue-500" size={17} />
            </div>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {profileCompletion}%
            </p>

            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500 transition-all"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
          </div>
        </section>

        {/* ====================================================
            ERROR MESSAGE
        ==================================================== */}

        {loadError && (
          <section className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2">
              <FiAlertTriangle className="mt-0.5 shrink-0 text-red-600" size={17} />
              <div>
                <p className="text-sm font-bold text-red-800">
                  Could not load emergency history
                </p>
                <p className="mt-1 text-xs text-red-700">
                  {loadError}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fetchEmergencies(true)}
              disabled={refreshing}
              className="shrink-0 rounded-lg border border-red-300 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              Try again
            </button>
          </section>
        )}

        {/* ====================================================
            MAIN DASHBOARD GRID
        ==================================================== */}

        <div className="grid items-start gap-5 lg:grid-cols-3">

          {/* RECENT EMERGENCIES */}

          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
            <SectionHeading
              title="Recent Emergencies"
              subtitle={`${filteredEmergencies.length} matching records`}
              action={
                <Link
                  to="/tracking"
                  className="flex shrink-0 items-center gap-1 text-xs font-semibold text-red-600 transition-colors hover:text-red-700"
                >
                  Track active <FiArrowRight size={13} />
                </Link>
              }
            />

            {/* SEARCH AND FILTER */}

            <div className="mb-5 flex flex-col gap-2 sm:flex-row">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search type, county or emergency ID..."
              />

              <div className="relative sm:w-44">
                <FiFilter
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-700 outline-none focus:border-red-400"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="dispatched">Dispatched</option>
                  <option value="enroute">En route</option>
                  <option value="on_scene">On scene</option>
                  <option value="transporting">Transporting</option>
                  <option value="at_hospital">At hospital</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader />
              </div>
            ) : filteredEmergencies.length === 0 ? (
              <EmptyState
                icon={search || statusFilter !== 'all' ? FiSearch : FiCheckCircle}
                title={
                  search || statusFilter !== 'all'
                    ? 'No matching emergencies'
                    : 'No emergencies yet'
                }
                description={
                  search || statusFilter !== 'all'
                    ? 'Try changing your search or status filter.'
                    : 'We hope it stays that way. Stay safe!'
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredEmergencies.map((emergency) => {
                  const id = getEmergencyId(emergency);
                  const severity = String(
                    emergency?.severity || ''
                  ).toLowerCase();

                  return (
                    <div
                      key={emergency._id || id}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 transition-colors hover:border-red-100 hover:bg-red-50/40 sm:gap-4"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-xl shadow-sm">
                        {getEmergencyIcon(emergency.type)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold capitalize text-slate-900">
                            {formatLabel(emergency.type)}
                          </span>

                          <StatusBadge status={emergency.status} />

                          {severity && (
                            <span
                              className={`rounded-full px-2 py-1 text-[9px] font-bold capitalize ${getSeverityClass(severity)}`}
                            >
                              {formatLabel(severity)}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <FiMapPin size={11} />
                            {emergency.patientLocation?.county || 'Unknown county'}
                          </span>

                          <span className="flex items-center gap-1">
                            <FiClock size={11} />
                            {emergency.createdAt
                              ? timeAgo(emergency.createdAt)
                              : 'Date unavailable'}
                          </span>
                        </div>

                        <p className="mt-1 text-[10px] text-slate-400 sm:hidden">
                          ID: {id}
                        </p>
                      </div>

                      <div className="hidden shrink-0 text-right sm:block">
                        <p className="font-mono text-xs text-slate-500">
                          {id !== '—' ? id.slice(-8) : '—'}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {formatDate(emergency.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {lastUpdated && !loading && (
              <p className="mt-4 text-right text-[10px] text-slate-400">
                Updated {timeAgo(lastUpdated)}
              </p>
            )}
          </section>

          {/* RIGHT COLUMN */}

          <aside className="min-w-0 space-y-5">

            {/* QUICK ACTIONS */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                title="Quick Actions"
                subtitle="Useful shortcuts"
              />

              <div className="space-y-2">
                {quickActions.map(({ to, icon, label, sub, color }) => (
                  <Link
                    key={to}
                    to={to}
                    className="group flex items-center gap-3 rounded-xl border border-transparent p-3 transition-all hover:border-red-100 hover:bg-red-50/60"
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl transition-colors group-hover:bg-red-100 ${color}`}>
                      {icon}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800 transition-colors group-hover:text-red-600">
                        {label}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {sub}
                      </p>
                    </div>

                    <FiArrowRight
                      size={15}
                      className="shrink-0 text-slate-400 transition-all group-hover:translate-x-1 group-hover:text-red-600"
                    />
                  </Link>
                ))}
              </div>
            </section>

            {/* MEDICAL PROFILE */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <SectionHeading
                title="Medical Profile"
                subtitle="Information available to responders"
                action={
                  <Link
                    to="/settings"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                  >
                    <FiEdit3 size={12} /> Edit
                  </Link>
                }
              />

              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Profile completion
                  </span>
                  <span className="font-bold text-slate-800">
                    {profileCompletion}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-red-500 transition-all"
                    style={{ width: `${profileCompletion}%` }}
                  />
                </div>
              </div>

              <div>
                {medicalProfile.map(({ label, value, complete }) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-3 border-b border-slate-100 py-3 last:border-0"
                  >
                    <span className="shrink-0 text-xs text-slate-500">
                      {label}
                    </span>

                    <span className="flex max-w-[65%] items-start gap-1.5 break-words text-right text-xs font-semibold text-slate-800">
                      {value}
                      {complete && (
                        <FiCheckCircle
                          size={12}
                          className="mt-0.5 shrink-0 text-green-500"
                        />
                      )}
                    </span>
                  </div>
                ))}
              </div>

              {profileCompletion < 100 && (
                <Link
                  to="/settings"
                  className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100"
                >
                  Complete medical profile <FiArrowRight size={13} />
                </Link>
              )}
            </section>

            {/* MEMBERSHIP CARD */}

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">
                  Membership Details
                </h3>
                <FiCreditCard className="text-slate-400" size={17} />
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Current plan</p>

                <p className="mt-1 text-lg font-bold capitalize text-slate-900">
                  {membership?.type || 'No plan'}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Status
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      membershipActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {membershipActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Expiry date
                  </span>

                  <span className="text-xs font-semibold text-slate-800">
                    {formatDate(membership?.expiryDate)}
                  </span>
                </div>
              </div>

              <Link
                to="/membership"
                className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                Manage membership <FiArrowRight size={13} />
              </Link>
            </section>

            {/* EMERGENCY CONTACT */}

            <section className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
              <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-red-100">
                <FiPhone size={19} className="text-red-600" />
              </div>

              <p className="text-xs font-medium text-slate-600">
                Emergency assistance is available 24/7
              </p>

              <a
                href="tel:1514"
                className="mt-2 inline-flex items-center justify-center gap-2 text-lg font-bold text-red-600 transition-colors hover:text-red-700 hover:underline"
              >
                1514 — Toll Free
              </a>

              <p className="mt-1 text-[10px] text-slate-500">
                You can also call 0700 395 395
              </p>
            </section>
          </aside>
        </div>

        {/* ====================================================
            FOOTER
        ==================================================== */}

        <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 text-[10px] text-slate-400 sm:flex-row sm:items-center">
          <span>
            EMS Member Dashboard · Your safety matters
          </span>

          <span className="inline-flex items-center gap-1.5">
            <FiCalendar size={11} />
            {lastUpdated
              ? `Last updated ${lastUpdated.toLocaleTimeString('en-KE')}`
              : 'Waiting for dashboard data'}
          </span>
        </footer>
      </div>
    </DashboardLayout>
  );
}
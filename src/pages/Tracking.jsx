import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { emergencyService } from '../services/emergencyService';
import { useSocket } from '../hooks/useSocket';
import { joinEmergencyRoom } from '../services/socketService';
import { STATUS_COLORS, EMERGENCY_TYPES } from '../utils/constants';
import { timeAgo } from '../utils/formatTime';
import Loader from '../components/Loader';
import {
  FiActivity,
  FiAlertCircle,
  FiArrowRight,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiExternalLink,
  FiFilter,
  FiHash,
  FiHeart,
  FiMap,
  FiMapPin,
  FiNavigation,
  FiPhone,
  FiPlusSquare,
  FiRadio,
  FiRefreshCw,
  FiSearch,
  FiShield,
  FiTruck,
  FiUser,
  FiZap,
  FiX,
} from 'react-icons/fi';

const STATUS_STEPS = [
  'pending',
  'dispatched',
  'enroute',
  'on_scene',
  'transporting',
  'at_hospital',
  'completed',
];

const ACTIVE_STATUSES = STATUS_STEPS.filter(
  (status) => status !== 'completed'
);

const STATUS_LABELS = {
  pending: 'Request Received',
  dispatched: 'Responder Dispatched',
  enroute: 'En Route to You',
  on_scene: 'Responder On Scene',
  transporting: 'Transporting to Hospital',
  at_hospital: 'At Hospital',
  completed: 'Emergency Completed',
  cancelled: 'Emergency Cancelled',
};

const STATUS_DESCRIPTIONS = {
  pending: 'Your emergency request has been received and is awaiting dispatch.',
  dispatched: 'An emergency response unit has been assigned to your request.',
  enroute: 'Your assigned responder is travelling to your location.',
  on_scene: 'Your responder has arrived and is attending to you.',
  transporting: 'You are being transported to the destination hospital.',
  at_hospital: 'You have arrived at the destination hospital.',
  completed: 'Your emergency response has been successfully completed.',
  cancelled: 'This emergency request has been cancelled.',
};

const ACCENTS = {
  red: 'bg-red-100 text-red-700',
  green: 'bg-green-100 text-green-700',
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-700',
};

const DEFAULT_COLOR = '#ef4444';
const AUTO_REFRESH_INTERVAL = 30000;

const statusColor = (status) => STATUS_COLORS[status] || DEFAULT_COLOR;

const formatDate = (date) => {
  if (!date) return 'Not available';

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Not available';

  return parsed.toLocaleString('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatTime = (date) => {
  if (!date) return 'Not available';

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Not available';

  return parsed.toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getElapsedTime = (date) => {
  if (!date) return '—';

  const timestamp = new Date(date).getTime();
  if (!Number.isFinite(timestamp)) return '—';

  const total = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000)
  );

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;

  return `${seconds}s`;
};

const getInitials = (first, last) =>
  `${first?.[0] || ''}${last?.[0] || ''}`.toUpperCase() || 'EM';

const isFiniteNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== '' &&
  Number.isFinite(Number(value));

const findEmergencyType = (type) =>
  EMERGENCY_TYPES.find((item) => item.value === type);

const getMapUrl = (location) => {
  if (!location) return null;

  const { latitude, longitude, coordinates, address } = location;

  if (isFiniteNumber(latitude) && isFiniteNumber(longitude)) {
    return `https://www.google.com/maps?q=${latitude},${longitude}`;
  }

  if (
    Array.isArray(coordinates) &&
    coordinates.length >= 2 &&
    coordinates.every(isFiniteNumber)
  ) {
    return `https://www.google.com/maps?q=${coordinates[1]},${coordinates[0]}`;
  }

  if (address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address
    )}`;
  }

  return null;
};

const getEmergencyReference = (emergency) =>
  emergency?.emergencyId || emergency?._id || 'Unavailable';

const getEmergencyTypeLabel = (type) =>
  findEmergencyType(type)?.label || type || 'Emergency';

const getStatusLabel = (status) =>
  STATUS_LABELS[status] ||
  (status ? status.replace(/_/g, ' ') : 'Unknown');

const sortNewestFirst = (items) =>
  [...items].sort(
    (a, b) =>
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
  );

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  accent = 'red',
}) {
  return (
    <div className="ems-card min-w-0">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            ACCENTS[accent] || ACCENTS.red
          }`}
        >
          <Icon size={19} />
        </div>

        <span className="text-xs font-medium text-ems-muted">{label}</span>
      </div>

      <p className="truncate text-2xl font-bold text-ems-white">
        {value}
      </p>

      <p className="mt-1 text-xs text-ems-muted">{description}</p>
    </div>
  );
}

function SectionHeading({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <h3 className="font-semibold text-ems-white">{title}</h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-ems-muted">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

function PageTitle({ title, subtitle }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emergency-red" />
        <span className="text-xs font-bold uppercase tracking-widest text-emergency-red">
          Emergency Command Centre
        </span>
      </div>

      <h1 className="text-2xl font-bold text-ems-white sm:text-3xl">
        {title}
      </h1>

      <p className="mt-1 text-sm text-ems-muted">{subtitle}</p>
    </div>
  );
}

function RefreshButton({ onClick, refreshing }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
    >
      <FiRefreshCw
        size={14}
        className={refreshing ? 'animate-spin' : ''}
      />
      {refreshing ? 'Refreshing...' : 'Refresh'}
    </button>
  );
}

function DetailRow({ label, children, mono = false }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs text-ems-muted">{label}</p>
      <div
        className={`break-words text-sm text-ems-white ${
          mono ? 'font-mono' : ''
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function StatusPill({ status }) {
  const color = statusColor(status);

  return (
    <span
      className="inline-flex max-w-full items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
      style={{
        color,
        backgroundColor: `${color}1A`,
      }}
    >
      {getStatusLabel(status)}
    </span>
  );
}

function EmptyState({
  icon: Icon = FiActivity,
  title,
  description,
  action,
}) {
  return (
    <div className="py-12 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-ems-surface text-ems-muted">
        <Icon size={30} />
      </div>

      <h3 className="font-semibold text-ems-white">{title}</h3>

      <p className="mx-auto mt-2 max-w-md text-sm text-ems-muted">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function AdminEmergencyList({
  emergencies,
  refreshing,
  onRefresh,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  const activeCount = emergencies.filter((item) =>
    ACTIVE_STATUSES.includes(item.status)
  ).length;

  const completedCount = emergencies.filter(
    (item) => item.status === 'completed'
  ).length;

  const cancelledCount = emergencies.filter(
    (item) => item.status === 'cancelled'
  ).length;

  const filteredEmergencies = useMemo(() => {
    const query = search.trim().toLowerCase();

    let results = emergencies.filter((item) => {
      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter;

      const searchable = [
        item.emergencyId,
        item._id,
        item.type,
        item.status,
        item.patientLocation?.address,
        item.patientLocation?.county,
        item.patient?.firstName,
        item.patient?.lastName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return matchesStatus && (!query || searchable.includes(query));
    });

    results = [...results].sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();

      return sortOrder === 'oldest'
        ? dateA - dateB
        : dateB - dateA;
    });

    return results;
  }, [emergencies, search, statusFilter, sortOrder]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <PageTitle
          title="Emergency Tracking"
          subtitle="Monitor and open emergency response records."
        />

        <RefreshButton
          onClick={onRefresh}
          refreshing={refreshing}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={FiActivity}
          label="Total Loaded"
          value={emergencies.length}
          description="Records returned by the server"
          accent="blue"
        />

        <StatCard
          icon={FiTruck}
          label="Active"
          value={activeCount}
          description="Currently active emergencies"
          accent="amber"
        />

        <StatCard
          icon={FiCheckCircle}
          label="Completed"
          value={completedCount}
          description="Successfully completed"
          accent="green"
        />

        <StatCard
          icon={FiAlertCircle}
          label="Cancelled"
          value={cancelledCount}
          description="Cancelled emergency requests"
          accent="red"
        />
      </div>

      <div className="ems-card">
        <SectionHeading
          icon={FiRadio}
          title="Emergency Records"
          subtitle="Search, filter and select an emergency to view its details"
        />

        <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <FiSearch
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reference, type, location..."
              className="ems-input w-full pl-10"
              aria-label="Search emergency records"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-ems-white"
                aria-label="Clear search"
              >
                <FiX size={16} />
              </button>
            )}
          </div>

          <div className="relative">
            <FiFilter
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="ems-input w-full pl-9"
              aria-label="Filter by emergency status"
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ems-muted">
            Showing <strong className="text-ems-white">{filteredEmergencies.length}</strong> of{' '}
            <strong className="text-ems-white">{emergencies.length}</strong> records
          </p>

          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className="ems-input w-auto text-xs"
            aria-label="Sort emergency records"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        {filteredEmergencies.length === 0 ? (
          <EmptyState
            icon={search || statusFilter !== 'all' ? FiSearch : FiTruck}
            title={
              emergencies.length === 0
                ? 'No emergencies found'
                : 'No matching emergencies'
            }
            description={
              emergencies.length === 0
                ? 'No emergency records were returned by the server.'
                : 'Try changing your search term or status filter.'
            }
            action={
              (search || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                  }}
                  className="btn-ghost px-4 py-2 text-sm"
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <div className="space-y-3">
            {filteredEmergencies.map((item) => (
              <div
                key={item._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-ems-border bg-ems-dark p-4 transition-colors hover:border-emergency-red sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-all text-sm font-semibold text-ems-white">
                      {getEmergencyReference(item)}
                    </span>
                    <StatusPill status={item.status} />
                  </div>

                  <p className="mt-2 text-sm text-ems-muted">
                    {getEmergencyTypeLabel(item.type)}
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-xs text-ems-muted">
                    <FiMapPin size={12} />
                    {item.patientLocation?.address || 'Location unavailable'}
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-xs text-ems-muted">
                    <FiCalendar size={12} />
                    Reported: {formatDate(item.createdAt)}
                  </p>
                </div>

                <Link
                  to={`/tracking/${item._id}`}
                  className="btn-emergency inline-flex flex-shrink-0 items-center justify-center gap-2 px-4 py-3 text-sm"
                >
                  Track Emergency
                  <FiArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* RESPONSE JOURNEY                                                           */
/* -------------------------------------------------------------------------- */

function ResponseJourney({ emergency, currentStatus, progress }) {
  const currentIndex = STATUS_STEPS.indexOf(currentStatus);
  const isCompleted = currentStatus === 'completed';
  const isCancelled = currentStatus === 'cancelled';

  const timeline = emergency.timeline || [];

  return (
    <div className="ems-card">
      <SectionHeading
        icon={FiActivity}
        title="Response Journey"
        subtitle="Follow each stage of the emergency response"
      />

      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-ems-muted">Overall progress</span>
        <span className="text-sm font-bold text-ems-white">
          {progress}%
        </span>
      </div>

      <div
        className="mb-8 h-2 overflow-hidden rounded-full bg-ems-surface"
        role="progressbar"
        aria-label="Emergency response progress"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-emergency-red transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ol>
        {STATUS_STEPS.map((step, index) => {
          const entry = timeline
            .filter((item) => item.status === step)
            .sort(
              (a, b) =>
                new Date(b.timestamp || 0) -
                new Date(a.timestamp || 0)
            )[0];

          const done =
            isCompleted ||
            (currentIndex >= 0 && index < currentIndex);

          const active =
            !isCompleted &&
            !isCancelled &&
            index === currentIndex;

          const isLast = index === STATUS_STEPS.length - 1;

          return (
            <li key={step} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div
                  className={`z-10 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
                    done
                      ? 'bg-green-100 text-green-700'
                      : active
                        ? 'bg-emergency-red text-white shadow-lg'
                        : 'border border-ems-border bg-ems-dark text-ems-muted'
                  }`}
                >
                  {done ? (
                    <FiCheck size={17} />
                  ) : active ? (
                    <span className="h-3 w-3 animate-pulse rounded-full bg-white" />
                  ) : (
                    <span className="text-xs font-semibold">
                      {index + 1}
                    </span>
                  )}
                </div>

                {!isLast && (
                  <div
                    className={`h-12 w-0.5 ${
                      done ? 'bg-green-300' : 'bg-ems-border'
                    }`}
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 pb-8">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <p
                    className={`text-sm font-semibold ${
                      active
                        ? 'text-emergency-red'
                        : done
                          ? 'text-green-600'
                          : 'text-ems-white'
                    }`}
                  >
                    {STATUS_LABELS[step]}
                  </p>

                  {active && (
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emergency-red">
                      Current Stage
                    </span>
                  )}

                  {entry && (
                    <span className="text-xs text-ems-muted">
                      {timeAgo(entry.timestamp)}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs leading-relaxed text-ems-muted">
                  {STATUS_DESCRIPTIONS[step]}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {isCancelled && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-amber-800">
            <FiAlertCircle />
            <span className="text-sm font-semibold">
              Emergency Cancelled
            </span>
          </div>

          <p className="mt-2 text-xs text-amber-900">
            This request is no longer active. Contact the response team if
            you still need assistance.
          </p>
        </div>
      )}

      {isCompleted && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
          <div className="flex items-center gap-2 text-green-800">
            <FiCheckCircle />
            <span className="text-sm font-semibold">
              Response Completed
            </span>
          </div>

          <p className="mt-2 text-xs text-green-800">
            The emergency response journey has been marked as completed.
          </p>
        </div>
      )}
    </div>
  );
}

function LocationCard({ location }) {
  const mapUrl = getMapUrl(location);

  return (
    <div className="ems-card">
      <SectionHeading
        icon={FiMapPin}
        title="Patient Location"
        subtitle="Reported emergency location"
      />

      <div className="rounded-xl border border-ems-border bg-ems-dark p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <FiMapPin size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold text-ems-white">
              {location.address || 'Address not provided'}
            </p>

            {location.county && (
              <p className="mt-1 text-xs text-ems-muted">
                {location.county} County
              </p>
            )}

            {location.what3words && (
              <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-lg bg-ems-surface px-3 py-2">
                <FiNavigation
                  size={13}
                  className="flex-shrink-0 text-emergency-red"
                />
                <span className="break-all font-mono text-xs text-ems-white">
                  {location.what3words}
                </span>
              </div>
            )}

            {isFiniteNumber(location.latitude) &&
              isFiniteNumber(location.longitude) && (
                <p className="mt-2 text-xs text-ems-muted">
                  Coordinates: {location.latitude}, {location.longitude}
                </p>
              )}
          </div>
        </div>

        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-red-100 py-3 text-sm font-semibold text-red-800 transition-colors hover:bg-emergency-red hover:text-white"
          >
            <FiMap size={16} />
            Open Patient Location in Google Maps
            <FiExternalLink size={13} />
          </a>
        )}
      </div>
    </div>
  );
}

function HospitalCard({ hospital }) {
  return (
    <div className="ems-card">
      <SectionHeading
        icon={FiPlusSquare}
        title="Destination Hospital"
        subtitle="Medical facility assigned to this emergency"
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
          <FiHeart size={25} />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-ems-white">
            {hospital.name || 'Assigned Hospital'}
          </h4>

          <p className="mt-1 text-sm text-ems-muted">
            {hospital.address || 'Address not available'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hospital.phone && (
            <a
              href={`tel:${hospital.phone}`}
              className="btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm"
            >
              <FiPhone size={14} />
              Call
            </a>
          )}

          {hospital.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                hospital.address
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost inline-flex items-center gap-2 px-4 py-2 text-sm"
            >
              <FiNavigation size={14} />
              Directions
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function ActivityFeed({ timeline = [] }) {
  const sorted = useMemo(
    () =>
      [...timeline].sort(
        (a, b) =>
          new Date(b.timestamp || 0).getTime() -
          new Date(a.timestamp || 0).getTime()
      ),
    [timeline]
  );

  return (
    <div className="ems-card">
      <SectionHeading
        icon={FiClock}
        title="Emergency Activity"
        subtitle="Recorded emergency status changes"
      />

      {sorted.length === 0 ? (
        <EmptyState
          icon={FiClock}
          title="No activity recorded"
          description="Status updates will appear here as the response progresses."
        />
      ) : (
        <ul className="space-y-4">
          {sorted.map((item, index) => (
            <li
              key={`${item.status}-${item.timestamp || index}`}
              className="flex items-start gap-3"
            >
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-700">
                <FiCheckCircle size={16} />
              </div>

              <div className="min-w-0 flex-1 border-b border-ems-border pb-4 last:border-0">
                <p className="text-sm font-medium text-ems-white">
                  {getStatusLabel(item.status)}
                </p>

                {item.description && (
                  <p className="mt-1 text-xs text-ems-muted">
                    {item.description}
                  </p>
                )}

                <p className="mt-1 text-xs text-ems-muted">
                  {formatDate(item.timestamp)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ResponderCard({ emt, ambulance }) {
  if (!emt) {
    return (
      <div className="ems-card">
        <SectionHeading
          icon={FiUser}
          title="Assigned Responder"
          subtitle="Emergency response personnel"
        />

        <div className="py-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <FiTruck size={28} />
          </div>

          <h4 className="text-sm font-semibold text-ems-white">
            Locating Available Unit
          </h4>

          <p className="mt-2 text-xs leading-relaxed text-ems-muted">
            Dispatch is identifying an available emergency response team.
            Please remain reachable.
          </p>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
            Awaiting assignment
          </div>
        </div>
      </div>
    );
  }

  const fullName =
    `${emt.firstName || ''} ${emt.lastName || ''}`.trim() ||
    'Assigned Responder';

  return (
    <div className="ems-card">
      <SectionHeading
        icon={FiUser}
        title="Assigned Responder"
        subtitle="Emergency response personnel"
      />

      <div className="border-b border-ems-border pb-5 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emergency-red to-red-900 text-2xl font-bold text-white shadow-lg">
          {getInitials(emt.firstName, emt.lastName)}
        </div>

        <h4 className="mt-4 text-lg font-semibold text-ems-white">
          {fullName}
        </h4>

        <p className="mt-1 flex items-center justify-center gap-1 text-xs text-green-600">
          <FiShield size={13} />
          Assigned Emergency Responder
        </p>
      </div>

      <dl className="space-y-4 py-5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ems-muted">Qualification</dt>
          <dd className="text-right font-medium text-ems-white">
            {emt.certification || 'Not specified'}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-3">
          <dt className="text-ems-muted">Ambulance</dt>
          <dd className="text-right font-medium text-ems-white">
            {ambulance?.type || 'Not specified'}
          </dd>
        </div>

        {emt.phone && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ems-muted">Contact</dt>
            <dd className="text-right font-medium text-ems-white">
              {emt.phone}
            </dd>
          </div>
        )}

        {ambulance?.registrationNumber && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ems-muted">Vehicle Registration</dt>
            <dd className="text-right font-medium text-ems-white">
              {ambulance.registrationNumber}
            </dd>
          </div>
        )}
      </dl>

      {emt.phone && (
        <a
          href={`tel:${emt.phone}`}
          className="btn-emergency flex w-full items-center justify-center gap-2 py-3"
        >
          <FiPhone size={16} />
          Call Emergency Responder
        </a>
      )}
    </div>
  );
}

function HelpCard() {
  return (
    <div className="ems-card border-red-200 bg-red-50">
      <SectionHeading
        icon={FiZap}
        title="Emergency Assistance"
        subtitle="Get immediate help"
      />

      <p className="mb-5 text-xs leading-relaxed text-ems-muted">
        If you need immediate assistance, contact the emergency response
        team directly.
      </p>

      <div className="space-y-3">
        <a
          href="tel:1514"
          className="btn-emergency flex w-full items-center justify-center gap-2 py-3"
        >
          <FiPhone size={16} />
          1514 Toll Free
        </a>

        <a
          href="tel:0700395395"
          className="btn-ghost flex w-full items-center justify-center gap-2 py-3"
        >
          <FiPhone size={16} />
          0700 395 395
        </a>
      </div>

      <p className="mt-5 border-t border-red-200 pt-4 text-center text-[11px] text-ems-muted">
        Keep your emergency reference available when calling.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN PAGE                                                                  */
/* -------------------------------------------------------------------------- */

export default function Tracking() {
  const { id } = useParams();
  const { user } = useAuth();

  const isAdmin = ['admin', 'superadmin'].includes(user?.role);

  const [emergency, setEmergency] = useState(null);
  const [adminEmergencies, setAdminEmergencies] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [lastUpdated, setLastUpdated] = useState(null);
  const [elapsedTime, setElapsedTime] = useState('—');
  const [copied, setCopied] = useState(false);

  const requestId = useRef(0);
  const copyTimeout = useRef(null);

  const loadEmergency = useCallback(
    async ({ manual = false, silent = false } = {}) => {
      const currentRequest = ++requestId.current;

      if (manual) setRefreshing(true);
      else if (!silent) setLoading(true);

      if (!silent) setErrorMessage('');

      try {
        let list = [];
        let single = null;

        // Keep all existing service calls and parameters unchanged.
        if (isAdmin && !id) {
          const { data } =
            await emergencyService.getAllAdminEmergencies({
              limit: 50,
              page: 1,
            });

          list = data.emergencies || [];
        } else if (isAdmin && id) {
          const { data } =
            await emergencyService.getAdminEmergency(id);

          single = data.emergency || null;
        } else if (id) {
          const { data } = await emergencyService.getById(id);

          single = data.emergency || null;
        } else {
          const { data } = await emergencyService.getMyEmergencies({
            limit: 5,
          });

          const mine = data.emergencies || [];

          single =
            mine.find((item) =>
              ACTIVE_STATUSES.includes(item.status)
            ) ||
            mine[0] ||
            null;
        }

        if (currentRequest !== requestId.current) return;

        setAdminEmergencies(list);
        setEmergency(single);
        setLastUpdated(new Date());

        if (single?._id) {
          joinEmergencyRoom(single._id);
        }
      } catch (error) {
        console.error(
          'Failed to load emergency:',
          error.response?.data || error.message
        );

        if (currentRequest !== requestId.current) return;

        // Preserve previously loaded information during silent refreshes.
        if (!silent) {
          setAdminEmergencies([]);
          setEmergency(null);

          setErrorMessage(
            error.response?.data?.message ||
              'Unable to load emergency information. Please try again.'
          );
        }
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [id, isAdmin]
  );

  useEffect(() => {
    loadEmergency();

    return () => {
      requestId.current += 1;

      if (copyTimeout.current) {
        clearTimeout(copyTimeout.current);
      }
    };
  }, [loadEmergency]);

  useEffect(() => {
    if (loading) return undefined;

    const interval = setInterval(() => {
      loadEmergency({ silent: true });
    }, AUTO_REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [loadEmergency, loading]);

  const handleStatusUpdate = useCallback((data) => {
    if (!data?.status) return;

    setEmergency((previous) => {
      if (!previous) return previous;

      const sameEmergency =
        !data.emergencyId ||
        data.emergencyId === previous.emergencyId ||
        data.emergencyId === previous._id;

      if (!sameEmergency) return previous;

      const existingTimeline = previous.timeline || [];

      const alreadyRecorded = existingTimeline.some(
        (item) =>
          item.status === data.status &&
          data.timestamp &&
          new Date(item.timestamp).getTime() ===
            new Date(data.timestamp).getTime()
      );

      const updatedTimeline = alreadyRecorded
        ? existingTimeline
        : [
            ...existingTimeline,
            {
              status: data.status,
              timestamp: data.timestamp || new Date(),
            },
          ];

      return {
        ...previous,
        status: data.status,
        timeline: updatedTimeline,
      };
    });

    setLastUpdated(new Date());
  }, []);

  useSocket('status_update', handleStatusUpdate, []);

  useEffect(() => {
    if (!emergency?.createdAt) {
      setElapsedTime('—');
      return undefined;
    }

    const tick = () => {
      setElapsedTime(getElapsedTime(emergency.createdAt));
    };

    tick();

    const interval = setInterval(tick, 1000);

    return () => clearInterval(interval);
  }, [emergency?.createdAt]);

  const handleCopyReference = async () => {
    const reference = getEmergencyReference(emergency);

    if (!reference || reference === 'Unavailable') return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(reference);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = reference;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';

        document.body.appendChild(textArea);
        textArea.select();

        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);

        if (!successful) throw new Error('Copy failed');
      }

      setCopied(true);

      if (copyTimeout.current) {
        clearTimeout(copyTimeout.current);
      }

      copyTimeout.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error('Unable to copy emergency reference:', error);
    }
  };

  const currentStatus = emergency?.status || 'pending';
  const currentIndex = STATUS_STEPS.indexOf(currentStatus);

  const isCompleted = currentStatus === 'completed';
  const isCancelled = currentStatus === 'cancelled';
  const isActive = ACTIVE_STATUSES.includes(currentStatus);

  const typeInfo = findEmergencyType(emergency?.type);

  const progress = isCompleted
    ? 100
    : isCancelled || currentIndex < 0
      ? 0
      : Math.round(
          ((currentIndex + 1) / STATUS_STEPS.length) * 100
        );

  const reference = getEmergencyReference(emergency);
  const color = statusColor(currentStatus);

  if (loading) {
    return (
      <DashboardLayout title="Live Tracking">
        <div className="flex justify-center py-24">
          <Loader
            size="lg"
            text="Connecting to emergency services..."
          />
        </div>
      </DashboardLayout>
    );
  }

  if (errorMessage && !emergency && adminEmergencies.length === 0) {
    return (
      <DashboardLayout title="Live Tracking">
        <div className="mx-auto max-w-xl py-20">
          <div className="ems-card text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-700">
              <FiAlertCircle size={30} />
            </div>

            <h2 className="text-xl font-bold text-ems-white">
              Unable to load tracking information
            </h2>

            <p className="mt-3 text-sm text-ems-muted">
              {errorMessage}
            </p>

            <button
              type="button"
              onClick={() => loadEmergency({ manual: true })}
              disabled={refreshing}
              className="btn-emergency mt-6 inline-flex items-center gap-2 px-6 py-3 disabled:opacity-50"
            >
              <FiRefreshCw
                className={refreshing ? 'animate-spin' : ''}
              />
              Try Again
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (isAdmin && !id) {
    return (
      <DashboardLayout title="Live Tracking">
        <AdminEmergencyList
          emergencies={adminEmergencies}
          refreshing={refreshing}
          onRefresh={() => loadEmergency({ manual: true })}
        />
      </DashboardLayout>
    );
  }

  if (!emergency) {
    return (
      <DashboardLayout title="Live Tracking">
        <div className="mx-auto max-w-xl space-y-6 py-24 text-center">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-red-100">
            <FiTruck size={44} className="text-red-700" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-ems-white">
              No emergency to track
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-ems-muted">
              {isAdmin
                ? 'The requested emergency could not be found or loaded.'
                : 'You currently have no active or recent emergency requests. When you request assistance, your response information will appear here.'}
            </p>
          </div>

          {isAdmin ? (
            <Link
              to="/tracking"
              className="btn-ghost inline-flex items-center gap-3 px-8 py-4"
            >
              <FiArrowRight className="rotate-180" />
              Back to Emergencies
            </Link>
          ) : (
            <Link
              to="/emergency"
              className="btn-emergency inline-flex items-center gap-3 px-8 py-4"
            >
              Request Emergency
              <FiArrowRight />
            </Link>
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Live Tracking">
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        {/* Page header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <PageTitle
            title="Live Emergency Tracking"
            subtitle={
              isAdmin
                ? 'Monitor emergency response information.'
                : 'Monitor your emergency response in real time.'
            }
          />

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link
                to="/tracking"
                className="btn-ghost flex items-center gap-2 px-4 py-2 text-sm"
              >
                <FiArrowRight className="rotate-180" size={14} />
                All Emergencies
              </Link>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-ems-border bg-ems-dark px-3 py-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  refreshing ? 'animate-pulse bg-amber-500' : 'bg-green-500'
                }`}
              />

              <span className="text-xs text-ems-muted">
                {refreshing ? 'Synchronizing...' : 'Monitoring'}
              </span>
            </div>

            <RefreshButton
              onClick={() => loadEmergency({ manual: true })}
              refreshing={refreshing}
            />
          </div>
        </div>

        {/* Non-blocking refresh warning */}
        {errorMessage && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <FiAlertCircle className="mt-0.5 flex-shrink-0 text-amber-700" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-amber-900">
                Refresh unsuccessful
              </p>

              <p className="mt-1 text-xs text-amber-800">
                Showing the last available information. {errorMessage}
              </p>
            </div>

            <button
              type="button"
              onClick={() => loadEmergency({ manual: true })}
              className="text-xs font-semibold text-amber-900 underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Status banner */}
        <div className="ems-card border-red-200 bg-gradient-to-br from-red-50 via-white to-white">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-red-100">
                {isCompleted ? (
                  <FiCheckCircle size={27} className="text-green-600" />
                ) : isCancelled ? (
                  <FiAlertCircle size={27} className="text-amber-600" />
                ) : (
                  <FiActivity
                    size={27}
                    className="animate-pulse text-red-700"
                  />
                )}
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />

                  <span
                    className="text-xs font-bold uppercase tracking-widest"
                    style={{ color }}
                  >
                    {getStatusLabel(currentStatus)}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-ems-white sm:text-2xl">
                  {typeInfo?.label || emergency.type || 'Emergency'}
                </h2>

                <p className="mt-2 max-w-xl text-sm text-ems-muted">
                  {STATUS_DESCRIPTIONS[currentStatus] ||
                    'Your emergency response status is being updated.'}
                </p>
              </div>
            </div>

            <div className="min-w-0 lg:text-right">
              <p className="mb-2 text-xs text-ems-muted">
                Emergency Reference
              </p>

              <button
                type="button"
                onClick={handleCopyReference}
                className="inline-flex max-w-full items-center gap-2 break-all font-mono text-lg font-semibold text-ems-white transition-colors hover:text-red-700"
                title="Copy emergency reference"
              >
                <span className="break-all">{reference}</span>

                {copied ? (
                  <FiCheck
                    size={15}
                    className="flex-shrink-0 text-green-600"
                  />
                ) : (
                  <FiCopy size={15} className="flex-shrink-0" />
                )}
              </button>

              <p className="mt-2 text-xs text-ems-muted">
                {copied
                  ? 'Reference copied to clipboard'
                  : 'Click to copy reference'}
              </p>
            </div>
          </div>
        </div>

        {/* Overview statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={FiClock}
            label="Elapsed Time"
            value={elapsedTime}
            description="Since emergency was reported"
            accent="red"
          />

          <StatCard
            icon={FiActivity}
            label="Response Progress"
            value={`${progress}%`}
            description="Emergency response journey"
            accent="green"
          />

          <StatCard
            icon={FiCalendar}
            label="Reported"
            value={
              emergency.createdAt
                ? formatDate(emergency.createdAt).split(',')[0]
                : '—'
            }
            description={formatDate(emergency.createdAt)}
            accent="blue"
          />

          <StatCard
            icon={FiShield}
            label="Response Status"
            value={
              isActive
                ? 'Active'
                : isCompleted
                  ? 'Resolved'
                  : 'Closed'
            }
            description="Current emergency classification"
            accent={isActive ? 'amber' : 'green'}
          />
        </div>

        {/* Main content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <ResponseJourney
              emergency={emergency}
              currentStatus={currentStatus}
              progress={progress}
            />

            {emergency.patientLocation && (
              <LocationCard location={emergency.patientLocation} />
            )}

            {emergency.hospital && (
              <HospitalCard hospital={emergency.hospital} />
            )}

            <ActivityFeed timeline={emergency.timeline || []} />
          </div>

          <div className="space-y-6">
            <ResponderCard
              emt={emergency.emt}
              ambulance={emergency.ambulance}
            />

            <div className="ems-card">
              <SectionHeading
                icon={FiHash}
                title="Emergency Details"
                subtitle="Request information"
              />

              <div className="space-y-4">
                <DetailRow label="Reference Number" mono>
                  {reference}
                </DetailRow>

                <DetailRow label="Emergency Type">
                  {typeInfo?.label || emergency.type || 'Not specified'}
                </DetailRow>

                <DetailRow label="Date Reported">
                  {formatDate(emergency.createdAt)}
                </DetailRow>

                <DetailRow label="Last Updated">
                  {lastUpdated
                    ? formatTime(lastUpdated)
                    : 'Not available'}
                </DetailRow>

                <DetailRow label="Current Status">
                  <StatusPill status={currentStatus} />
                </DetailRow>

                {emergency.patientLocation?.county && (
                  <DetailRow label="County">
                    {emergency.patientLocation.county}
                  </DetailRow>
                )}
              </div>
            </div>

            <HelpCard />
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-ems-border bg-ems-dark p-4 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-ems-muted">
            <FiShield className="text-green-600" size={15} />
            Emergency tracking information
          </div>

          <div className="flex items-center gap-2 text-xs text-ems-muted">
            <FiClock size={14} />
            Last synchronized:{' '}
            {lastUpdated ? formatTime(lastUpdated) : 'Not available'}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
import { useCallback, useEffect, useRef, useState } from 'react';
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
  FiHash,
  FiHeart,
  FiMap,
  FiMapPin,
  FiNavigation,
  FiPhone,
  FiPlusSquare,
  FiRadio,
  FiRefreshCw,
  FiShield,
  FiTruck,
  FiUser,
  FiZap,
} from 'react-icons/fi';

/* ------------------------------------------------------------------ */
/* CONSTANTS                                                           */
/* ------------------------------------------------------------------ */

const STATUS_STEPS = [
  'pending',
  'dispatched',
  'enroute',
  'on_scene',
  'transporting',
  'at_hospital',
  'completed',
];

const ACTIVE_STATUSES = STATUS_STEPS.filter((s) => s !== 'completed');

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

/* ------------------------------------------------------------------ */
/* HELPERS                                                             */
/* ------------------------------------------------------------------ */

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

const getElapsedTime = (date) => {
  const timestamp = new Date(date).getTime();
  if (!date || !Number.isFinite(timestamp)) return '—';

  const total = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

const getInitials = (first, last) =>
  `${first?.[0] || ''}${last?.[0] || ''}`.toUpperCase() || 'EM';

const isFiniteNumber = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v));

const getMapUrl = (location) => {
  if (!location) return null;
  const { latitude, longitude, coordinates, address } = location;

  if (isFiniteNumber(latitude) && isFiniteNumber(longitude)) {
    return `https://www.google.com/maps?q=${latitude},${longitude}`;
  }
  if (Array.isArray(coordinates) && coordinates.length >= 2 && coordinates.every(isFiniteNumber)) {
    return `https://www.google.com/maps?q=${coordinates[1]},${coordinates[0]}`;
  }
  if (address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }
  return null;
};

const findEmergencyType = (type) => EMERGENCY_TYPES.find((t) => t.value === type);

/* ------------------------------------------------------------------ */
/* SMALL COMPONENTS                                                    */
/* ------------------------------------------------------------------ */

function StatCard({ icon: Icon, label, value, description, accent = 'red' }) {
  return (
    <div className="ems-card min-w-0">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${ACCENTS[accent]}`}>
          <Icon size={19} />
        </div>
        <span className="text-xs font-medium text-ems-muted">{label}</span>
      </div>
      <p className="truncate text-2xl font-bold text-ems-white">{value}</p>
      <p className="mt-1 text-xs text-ems-muted">{description}</p>
    </div>
  );
}

function SectionHeading({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-700">
        <Icon size={17} />
      </div>
      <div>
        <h3 className="font-semibold text-ems-white">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-ems-muted">{subtitle}</p>}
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
      <h1 className="text-2xl font-bold text-ems-white sm:text-3xl">{title}</h1>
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
      className="btn-ghost flex items-center justify-center gap-2 px-4 py-2 text-sm disabled:opacity-50"
    >
      <FiRefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
      Refresh
    </button>
  );
}

function DetailRow({ label, children, mono = false }) {
  return (
    <div>
      <p className="mb-1 text-xs text-ems-muted">{label}</p>
      <div className={`break-all text-sm text-ems-white ${mono ? 'font-mono' : ''}`}>{children}</div>
    </div>
  );
}

function StatusPill({ status }) {
  const color = statusColor(status);
  return (
    <span
      className="inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide"
      style={{ color, backgroundColor: `${color}1A` }}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* ADMIN LIST                                                          */
/* ------------------------------------------------------------------ */

function AdminEmergencyList({ emergencies, refreshing, onRefresh }) {
  const activeCount = emergencies.filter((e) => ACTIVE_STATUSES.includes(e.status)).length;
  const completedCount = emergencies.filter((e) => e.status === 'completed').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <PageTitle
          title="Emergency Tracking"
          subtitle="Select an emergency to view its tracking information."
        />
        <RefreshButton onClick={onRefresh} refreshing={refreshing} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={FiActivity} label="Total Loaded" value={emergencies.length} description="Records returned by the server" accent="blue" />
        <StatCard icon={FiTruck} label="Active" value={activeCount} description="Currently active emergencies" accent="amber" />
        <StatCard icon={FiCheckCircle} label="Completed" value={completedCount} description="Completed emergencies" accent="green" />
      </div>

      <div className="ems-card">
        <SectionHeading icon={FiRadio} title="Emergency Records" subtitle="Select a record to open its tracking details" />

        {emergencies.length === 0 ? (
          <div className="py-12 text-center">
            <FiTruck size={36} className="mx-auto mb-4 text-ems-muted" />
            <h3 className="font-semibold text-ems-white">No emergencies found</h3>
            <p className="mt-2 text-sm text-ems-muted">No emergency records were returned by the server.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {emergencies.map((item) => (
              <div
                key={item._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-ems-border bg-ems-dark p-4 transition-colors hover:border-emergency-red sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ems-white">{item.emergencyId || item._id}</span>
                    <StatusPill status={item.status} />
                  </div>
                  <p className="mt-2 text-sm text-ems-muted">
                    {findEmergencyType(item.type)?.label || item.type || 'Emergency'}
                  </p>
                  <p className="mt-1 text-xs text-ems-muted">
                    {item.patientLocation?.address || 'Location unavailable'}
                  </p>
                  <p className="mt-1 text-xs text-ems-muted">Reported: {formatDate(item.createdAt)}</p>
                </div>

                <Link
                  to={`/tracking/${item._id}`}
                  className="btn-emergency inline-flex flex-shrink-0 items-center justify-center gap-2 px-4 py-3 text-sm"
                >
                  Track Emergency <FiArrowRight size={15} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TRACKING SECTIONS                                                   */
/* ------------------------------------------------------------------ */

function ResponseJourney({ emergency, currentStatus, progress }) {
  const currentIdx = STATUS_STEPS.indexOf(currentStatus);
  const isCompleted = currentStatus === 'completed';
  const isCancelled = currentStatus === 'cancelled';

  return (
    <div className="ems-card">
      <SectionHeading icon={FiActivity} title="Response Journey" subtitle="Track each stage of the emergency response" />

      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-ems-muted">Overall progress</span>
        <span className="text-sm font-bold text-emergency-dark">{progress}%</span>
      </div>
      <div
        className="mb-8 h-2 overflow-hidden rounded-full bg-ems-surface"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-emergency-red transition-all duration-700" style={{ width: `${progress}%` }} />
      </div>

      <ol>
        {STATUS_STEPS.map((step, index) => {
          const entry = emergency.timeline?.find((t) => t.status === step);
          const done = isCompleted || (currentIdx >= 0 && index < currentIdx);
          const active = !isCompleted && !isCancelled && index === currentIdx;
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
                    <span className="text-xs font-semibold">{index + 1}</span>
                  )}
                </div>
                {!isLast && <div className={`h-12 w-0.5 ${done ? 'bg-green-300' : 'bg-ems-border'}`} />}
              </div>

              <div className="flex-1 pb-8">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <p
                    className={`text-sm font-semibold ${
                      active ? 'text-emergency-dark' : done ? 'text-green-700' : 'text-ems-white'
                    }`}
                  >
                    {STATUS_LABELS[step]}
                  </p>
                  {active && (
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emergency-dark">Current Stage</span>
                  )}
                  {done && entry && <span className="text-xs text-ems-muted">{timeAgo(entry.timestamp)}</span>}
                </div>
                <p className={`mt-1 text-xs ${done || active ? 'text-ems-muted' : 'text-ems-text-light'}`}>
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
            <span className="text-sm font-semibold">Emergency Cancelled</span>
          </div>
          <p className="mt-2 text-xs text-amber-900">This request is no longer active.</p>
        </div>
      )}
    </div>
  );
}

function LocationCard({ location }) {
  const mapUrl = getMapUrl(location);

  return (
    <div className="ems-card">
      <SectionHeading icon={FiMapPin} title="Patient Location" subtitle="Reported emergency location" />

      <div className="rounded-xl border border-ems-border bg-ems-dark p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <FiMapPin size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ems-white">{location.address || 'Address not provided'}</p>
            {location.county && <p className="mt-1 text-xs text-ems-muted">{location.county} County</p>}
            {location.what3words && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2">
                <FiNavigation size={13} className="text-emergency-dark" />
                <span className="font-mono text-xs text-ems-white">{location.what3words}</span>
              </div>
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
            <FiMap size={16} /> Open Patient Location in Google Maps <FiExternalLink size={13} />
          </a>
        )}
      </div>
    </div>
  );
}

function HospitalCard({ hospital }) {
  return (
    <div className="ems-card">
      <SectionHeading icon={FiPlusSquare} title="Destination Hospital" subtitle="Medical facility assigned to this emergency" />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
          <FiHeart size={25} />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-ems-white">{hospital.name}</h4>
          <p className="mt-1 text-sm text-ems-muted">{hospital.address || 'Address not available'}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hospital.phone && (
            <a href={`tel:${hospital.phone}`} className="btn-ghost flex items-center gap-2 px-4 py-2 text-sm">
              <FiPhone size={14} /> Call
            </a>
          )}
          {hospital.address && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hospital.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost flex items-center gap-2 px-4 py-2 text-sm"
            >
              <FiNavigation size={14} /> Directions
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function ActivityFeed({ timeline = [] }) {
  const sorted = [...timeline].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  return (
    <div className="ems-card">
      <SectionHeading icon={FiClock} title="Emergency Activity" subtitle="Recorded emergency status changes" />

      {sorted.length === 0 ? (
        <div className="py-8 text-center">
          <FiClock size={25} className="mx-auto mb-3 text-ems-muted" />
          <p className="text-sm text-ems-muted">No additional activity recorded yet.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {sorted.map((item, index) => (
            <li key={`${item.status}-${item.timestamp}-${index}`} className="flex items-start gap-3">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-700">
                <FiCheckCircle size={16} />
              </div>
              <div className="flex-1 border-b border-ems-border pb-4 last:border-0">
                <p className="text-sm font-medium text-ems-white">{STATUS_LABELS[item.status] || item.status}</p>
                <p className="mt-1 text-xs text-ems-muted">{formatDate(item.timestamp)}</p>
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
        <SectionHeading icon={FiUser} title="Assigned Responder" subtitle="Emergency response personnel" />
        <div className="py-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <FiTruck size={28} />
          </div>
          <h4 className="text-sm font-semibold text-ems-white">Locating Available Unit</h4>
          <p className="mt-2 text-xs leading-relaxed text-ems-muted">
            Dispatch is identifying the nearest available emergency response team. Please remain reachable.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-amber-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
            Awaiting assignment
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ems-card">
      <SectionHeading icon={FiUser} title="Assigned Responder" subtitle="Emergency response personnel" />

      <div className="border-b border-ems-border pb-5 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emergency-red to-red-900 text-2xl font-bold text-white shadow-lg">
          {getInitials(emt.firstName, emt.lastName)}
        </div>
        <h4 className="mt-4 text-lg font-semibold text-ems-white">
          {emt.firstName} {emt.lastName}
        </h4>
        <p className="mt-1 flex items-center justify-center gap-1 text-xs text-green-700">
          <FiShield size={13} /> Assigned Emergency Responder
        </p>
      </div>

      <dl className="space-y-4 py-5 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ems-muted">Qualification</dt>
          <dd className="text-right font-medium text-ems-white">KMPDC-Certified EMT</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-ems-muted">Ambulance</dt>
          <dd className="font-medium text-ems-white">{ambulance?.type || 'Not specified'}</dd>
        </div>
        {emt.phone && (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ems-muted">Contact</dt>
            <dd className="font-medium text-ems-white">{emt.phone}</dd>
          </div>
        )}
      </dl>

      {emt.phone && (
        <a href={`tel:${emt.phone}`} className="btn-emergency flex w-full items-center justify-center gap-2 py-3">
          <FiPhone size={16} /> Call Emergency Responder
        </a>
      )}
    </div>
  );
}

function HelpCard() {
  return (
    <div className="ems-card border-red-200 bg-red-50">
      <SectionHeading icon={FiZap} title="Emergency Assistance" subtitle="Get immediate help" />

      <p className="mb-5 text-xs leading-relaxed text-ems-muted">
        If you need immediate assistance, contact the emergency response team directly.
      </p>

      <div className="space-y-3">
        <a href="tel:1514" className="btn-emergency flex w-full items-center justify-center gap-2 py-3">
          <FiPhone size={16} /> 1514 Toll Free
        </a>
        <a href="tel:0700395395" className="btn-ghost flex w-full items-center justify-center gap-2 py-3">
          <FiPhone size={16} /> 0700 395 395
        </a>
      </div>

      <p className="mt-5 border-t border-red-200 pt-4 text-center text-[11px] text-ems-muted">
        Keep your emergency reference available when calling.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* MAIN PAGE                                                           */
/* ------------------------------------------------------------------ */

export default function Tracking() {
  const { id } = useParams();
  const { user } = useAuth();
  const isAdmin = ['admin', 'superadmin'].includes(user?.role);

  const [emergency, setEmergency] = useState(null);
  const [adminEmergencies, setAdminEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [elapsedTime, setElapsedTime] = useState('—');
  const [copied, setCopied] = useState(false);

  // Ignore responses from requests that were superseded by a newer one.
  const requestId = useRef(0);

  /* ---------- data loading (service calls unchanged) ---------- */

  const loadEmergency = useCallback(
    async ({ manual = false } = {}) => {
      const current = ++requestId.current;
      if (manual) setRefreshing(true);
      else setLoading(true);

      try {
        let list = [];
        let single = null;

        if (isAdmin && !id) {
          const { data } = await emergencyService.getAllAdminEmergencies({ limit: 50, page: 1 });
          list = data.emergencies || [];
        } else if (isAdmin && id) {
          const { data } = await emergencyService.getAdminEmergency(id);
          single = data.emergency || null;
        } else if (id) {
          const { data } = await emergencyService.getById(id);
          single = data.emergency || null;
        } else {
          const { data } = await emergencyService.getMyEmergencies({ limit: 5 });
          const mine = data.emergencies || [];
          single = mine.find((item) => ACTIVE_STATUSES.includes(item.status)) || mine[0] || null;
        }

        if (current !== requestId.current) return;

        setAdminEmergencies(list);
        setEmergency(single);
        if (single?._id) joinEmergencyRoom(single._id);
        setLastUpdated(new Date());
      } catch (error) {
        console.error('Failed to load emergency:', error.response?.data || error.message);
        if (current !== requestId.current) return;
        setAdminEmergencies([]);
        setEmergency(null);
      } finally {
        if (current === requestId.current) {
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
      requestId.current += 1; // cancel pending responses on unmount / param change
    };
  }, [loadEmergency]);

  /* ---------- real-time updates ---------- */

  useSocket(
    'status_update',
    (data) => {
      if (!data?.status) return;

      setEmergency((previous) => {
        if (!previous) return previous;

        const sameEmergency =
          !data.emergencyId ||
          data.emergencyId === previous.emergencyId ||
          data.emergencyId === previous._id;
        if (!sameEmergency) return previous;

        return {
          ...previous,
          status: data.status,
          timeline: [
            ...(previous.timeline || []).filter((item) => item.status !== data.status),
            { status: data.status, timestamp: new Date() },
          ],
        };
      });
      setLastUpdated(new Date());
    },
    []
  );

  /* ---------- elapsed time ---------- */

  useEffect(() => {
    if (!emergency?.createdAt) return undefined;

    const tick = () => setElapsedTime(getElapsedTime(emergency.createdAt));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [emergency?.createdAt]);

  /* ---------- actions ---------- */

  const handleCopyReference = async () => {
    const reference = emergency?.emergencyId || emergency?._id;
    if (!reference) return;

    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error('Unable to copy emergency reference.');
    }
  };

  /* ---------- derived values ---------- */

  const currentStatus = emergency?.status || 'pending';
  const currentIdx = STATUS_STEPS.indexOf(currentStatus);
  const isCompleted = currentStatus === 'completed';
  const isCancelled = currentStatus === 'cancelled';
  const isActive = ACTIVE_STATUSES.includes(currentStatus);
  const typeInfo = findEmergencyType(emergency?.type);

  const progress = isCompleted
    ? 100
    : isCancelled || currentIdx < 0
      ? 0
      : Math.round(((currentIdx + 1) / STATUS_STEPS.length) * 100);

  /* ---------- states ---------- */

  if (loading) {
    return (
      <DashboardLayout title="Live Tracking">
        <div className="flex justify-center py-24">
          <Loader size="lg" text="Connecting to emergency services..." />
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
            <FiTruck size={44} className="text-emergency-dark" />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-ems-white">No emergency to track</h2>
            <p className="mt-3 text-sm leading-relaxed text-ems-muted">
              {isAdmin
                ? 'The requested emergency could not be found or loaded.'
                : 'You currently have no active or recent emergency requests. When you request assistance, your response information will appear here.'}
            </p>
          </div>

          {isAdmin ? (
            <Link to="/tracking" className="btn-ghost inline-flex items-center gap-3 px-8 py-4">
              Back to Emergencies <FiArrowRight />
            </Link>
          ) : (
            <Link to="/emergency" className="btn-emergency inline-flex items-center gap-3 px-8 py-4">
              Request Emergency <FiArrowRight />
            </Link>
          )}
        </div>
      </DashboardLayout>
    );
  }

  /* ---------- single emergency view ---------- */

  const color = statusColor(currentStatus);
  const reference = emergency.emergencyId || emergency._id;

  return (
    <DashboardLayout title="Live Tracking">
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        {/* top bar */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <PageTitle
            title="Live Emergency Tracking"
            subtitle={isAdmin ? 'Monitor emergency response information.' : 'Monitor your emergency response in real time.'}
          />

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link to="/tracking" className="btn-ghost flex items-center gap-2 px-4 py-2 text-sm">
                <FiArrowRight className="rotate-180" size={14} /> All Emergencies
              </Link>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-ems-border bg-ems-dark px-3 py-2">
              <FiRadio className="text-green-600" size={15} />
              <span className="text-xs text-ems-muted">Status monitoring</span>
            </div>
            <RefreshButton onClick={() => loadEmergency({ manual: true })} refreshing={refreshing} />
          </div>
        </div>

        {/* status banner */}
        <div className="ems-card border-red-200 bg-gradient-to-br from-red-50 via-white to-white">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-red-100">
                {isCompleted ? (
                  <FiCheckCircle size={27} className="text-green-600" />
                ) : isCancelled ? (
                  <FiAlertCircle size={27} className="text-amber-600" />
                ) : (
                  <FiActivity size={27} className="animate-pulse text-emergency-dark" />
                )}
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-xs font-bold uppercase tracking-widest" style={{ color }}>
                    {STATUS_LABELS[currentStatus] || currentStatus}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-ems-white sm:text-2xl">{typeInfo?.label || emergency.type}</h2>
                <p className="mt-2 max-w-xl text-sm text-ems-muted">
                  {STATUS_DESCRIPTIONS[currentStatus] || 'Your emergency response status is being updated.'}
                </p>
              </div>
            </div>

            <div className="lg:text-right">
              <p className="mb-2 text-xs text-ems-muted">Emergency Reference</p>
              <button
                type="button"
                onClick={handleCopyReference}
                className="inline-flex items-center gap-2 font-mono text-lg font-semibold text-ems-white transition-colors hover:text-emergency-dark"
                title="Copy emergency reference"
              >
                {reference}
                {copied ? <FiCheck size={15} className="text-green-600" /> : <FiCopy size={15} />}
              </button>
              <p className="mt-2 text-xs text-ems-muted">{copied ? 'Reference copied' : 'Click to copy reference'}</p>
            </div>
          </div>
        </div>

        {/* stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={FiClock} label="Elapsed Time" value={elapsedTime} description="Since emergency was reported" accent="red" />
          <StatCard icon={FiActivity} label="Response Progress" value={`${progress}%`} description="Emergency response journey" accent="green" />
          <StatCard
            icon={FiCalendar}
            label="Reported"
            value={formatDate(emergency.createdAt).split(',')[0]}
            description={formatDate(emergency.createdAt)}
            accent="blue"
          />
          <StatCard
            icon={FiShield}
            label="Response Status"
            value={isActive ? 'Active' : isCompleted ? 'Resolved' : 'Closed'}
            description="Current emergency classification"
            accent={isActive ? 'amber' : 'green'}
          />
        </div>

        {/* main content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <ResponseJourney emergency={emergency} currentStatus={currentStatus} progress={progress} />
            {emergency.patientLocation && <LocationCard location={emergency.patientLocation} />}
            {emergency.hospital && <HospitalCard hospital={emergency.hospital} />}
            <ActivityFeed timeline={emergency.timeline} />
          </div>

          <div className="space-y-6">
            <ResponderCard emt={emergency.emt} ambulance={emergency.ambulance} />

            <div className="ems-card">
              <SectionHeading icon={FiHash} title="Emergency Details" subtitle="Request information" />
              <div className="space-y-4">
                <DetailRow label="Reference Number" mono>{reference}</DetailRow>
                <DetailRow label="Emergency Type">{typeInfo?.label || emergency.type}</DetailRow>
                <DetailRow label="Date Reported">{formatDate(emergency.createdAt)}</DetailRow>
                <DetailRow label="Last Updated">{lastUpdated.toLocaleTimeString('en-KE')}</DetailRow>
                <DetailRow label="Current Status">
                  <StatusPill status={currentStatus} />
                </DetailRow>
              </div>
            </div>

            <HelpCard />
          </div>
        </div>

        {/* footer */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-ems-border bg-ems-dark p-4 sm:flex-row">
          <div className="flex items-center gap-2 text-xs text-ems-muted">
            <FiShield className="text-green-600" size={15} /> Emergency tracking information
          </div>
          <div className="flex items-center gap-2 text-xs text-ems-muted">
            <FiClock size={14} /> Last synchronized: {lastUpdated.toLocaleTimeString('en-KE')}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
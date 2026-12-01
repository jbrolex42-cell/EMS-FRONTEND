import {
  FiMapPin,
  FiClock,
  FiActivity,
  FiTruck,
  FiUser,
  FiNavigation,
  FiWind,
  FiHeart,
  FiCheckCircle,
  FiAlertTriangle,
  FiTool,
  FiWifi,
  FiWifiOff,
  FiChevronRight,
} from 'react-icons/fi';

const TYPE_CONFIG = {
  ALS: {
    label: 'Advanced Life Support',
    shortLabel: 'ALS',
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
  BLS: {
    label: 'Basic Life Support',
    shortLabel: 'BLS',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/30',
  },
  motorcycle: {
    label: 'Motorcycle First Responder',
    shortLabel: 'Motorcycle',
    bg: 'bg-orange-500/10',
    text: 'text-orange-400',
    border: 'border-orange-500/30',
  },
  air: {
    label: 'Air Evacuation',
    shortLabel: 'Air',
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
  },
  medical_taxi: {
    label: 'Medical Transport',
    shortLabel: 'Medical Taxi',
    bg: 'bg-green-500/10',
    text: 'text-green-400',
    border: 'border-green-500/30',
  },
};

const STATUS_CONFIG = {
  available: {
    label: 'Available',
    dot: 'bg-green-400',
    text: 'text-green-400',
    bg: 'bg-green-500/10',
    icon: FiCheckCircle,
  },
  dispatched: {
    label: 'Dispatched',
    dot: 'bg-blue-400',
    text: 'text-blue-400',
    bg: 'bg-blue-500/10',
    icon: FiNavigation,
  },
  enroute: {
    label: 'En Route',
    dot: 'bg-yellow-400',
    text: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    icon: FiNavigation,
  },
  on_scene: {
    label: 'On Scene',
    dot: 'bg-purple-400',
    text: 'text-purple-400',
    bg: 'bg-purple-500/10',
    icon: FiMapPin,
  },
  transporting: {
    label: 'Transporting',
    dot: 'bg-cyan-400',
    text: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    icon: FiTruck,
  },
  at_hospital: {
    label: 'At Hospital',
    dot: 'bg-teal-400',
    text: 'text-teal-400',
    bg: 'bg-teal-500/10',
    icon: FiActivity,
  },
  completed: {
    label: 'Completed',
    dot: 'bg-green-400',
    text: 'text-green-400',
    bg: 'bg-green-500/10',
    icon: FiCheckCircle,
  },
  maintenance: {
    label: 'Maintenance',
    dot: 'bg-gray-400',
    text: 'text-gray-400',
    bg: 'bg-gray-500/10',
    icon: FiTool,
  },
  offline: {
    label: 'Offline',
    dot: 'bg-red-400',
    text: 'text-red-400',
    bg: 'bg-red-500/10',
    icon: FiWifiOff,
  },
};

const getName = (person) => {
  if (!person) return '';

  if (typeof person === 'string') return person;

  const firstName = person.firstName || '';
  const lastName = person.lastName || '';

  return `${firstName} ${lastName}`.trim() ||
    person.name ||
    person.fullName ||
    '';
};

const formatStatus = (status) => {
  if (!status) return 'Unknown';

  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatTime = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

const formatResponseTime = (value) => {
  const minutes = Number(value);

  if (!Number.isFinite(minutes) || minutes < 0) {
    return 'N/A';
  }

  if (minutes < 1) {
    return '<1 min';
  }

  return `${minutes % 1 === 0 ? minutes : minutes.toFixed(1)} min`;
};

function EquipmentBadge({ icon: Icon, label, active = true, warning = false }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        text-xs px-2 py-1 rounded-lg border
        ${
          warning
            ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
            : active
              ? 'bg-ems-dark text-ems-muted border-ems-border'
              : 'bg-gray-500/5 text-ems-muted/60 border-ems-border'
        }
      `}
      title={label}
    >
      {Icon && <Icon size={11} />}
      {label}
    </span>
  );
}

export default function AmbulanceCard({
  ambulance,
  onClick,
  selected = false,
  showEquipment = true,
  showLocation = true,
  compact = false,
  className = '',
}) {
  if (!ambulance || typeof ambulance !== 'object') {
    return null;
  }

  const type = ambulance.type || 'BLS';
  const status = ambulance.status || 'offline';

  const colors = TYPE_CONFIG[type] || {
    label: formatStatus(type),
    shortLabel: formatStatus(type),
    bg: 'bg-gray-500/10',
    text: 'text-gray-400',
    border: 'border-gray-500/30',
  };

  const statusConfig = STATUS_CONFIG[status] || {
    label: formatStatus(status),
    dot: 'bg-gray-400',
    text: 'text-gray-400',
    bg: 'bg-gray-500/10',
    icon: FiAlertTriangle,
  };

  const StatusIcon = statusConfig.icon;

  const equipment = ambulance.equipment || {};
  const emtName = getName(ambulance.emt);
  const driverName = getName(ambulance.driver);

  const oxygenLevel = Number(equipment.oxygenLevel);
  const hasOxygen = Number.isFinite(oxygenLevel) && oxygenLevel > 0;
  const lowOxygen = hasOxygen && oxygenLevel < 30;

  const lastLocationUpdate = formatTime(
    ambulance.lastLocationUpdate ||
    ambulance.locationUpdatedAt ||
    ambulance.updatedAt
  );

  const hasCoordinates = Boolean(
    ambulance.coordinates ||
    ambulance.location?.coordinates ||
    ambulance.location?.coordinates?.length
  );

  const equipmentCount = [
    equipment.defibrillator,
    equipment.ventilator,
    equipment.bloodProducts,
    equipment.oxygenLevel > 0,
  ].filter(Boolean).length;

  const handleClick = () => {
    onClick?.(ambulance);
  };

  const cardContent = (
    <>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <span
              className={`
                w-2 h-2 rounded-full shrink-0
                ${statusConfig.dot}
                ${status === 'available' ? 'animate-pulse' : ''}
              `}
            />

            <h3 className="text-ems-white font-semibold text-sm truncate">
              {ambulance.registrationNumber || 'Unregistered Ambulance'}
            </h3>
          </div>

          <span
            className={`
              inline-flex items-center
              status-badge
              ${colors.bg}
              ${colors.text}
              border
              ${colors.border}
            `}
            title={colors.label}
          >
            {colors.shortLabel}
          </span>
        </div>

        <div
          className={`
            flex items-center gap-1.5
            text-xs font-medium
            px-2 py-1 rounded-lg
            shrink-0
            ${statusConfig.bg}
            ${statusConfig.text}
          `}
        >
          <StatusIcon size={12} />
          <span>{statusConfig.label}</span>
        </div>
      </div>

      {/* Ambulance details */}
      <div className="space-y-2.5 text-sm">
        {showLocation && (
          <div className="flex items-center gap-2 text-ems-muted">
            <FiMapPin size={14} className="shrink-0" />
            <span className="truncate">
              {ambulance.county || ambulance.location?.county || 'Location unavailable'}
            </span>
          </div>
        )}

        {emtName && (
          <div className="flex items-center gap-2 text-ems-muted">
            <FiActivity size={14} className="shrink-0" />
            <span className="truncate">
              EMT: {emtName}
            </span>
          </div>
        )}

        {driverName && driverName !== emtName && (
          <div className="flex items-center gap-2 text-ems-muted">
            <FiUser size={14} className="shrink-0" />
            <span className="truncate">
              Driver: {driverName}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-ems-muted">
          <FiClock size={14} className="shrink-0" />
          <span>
            Avg. {formatResponseTime(ambulance.averageResponseTime)} response
          </span>
        </div>

        {!compact && lastLocationUpdate && (
          <div className="flex items-center gap-2 text-ems-muted">
            <FiNavigation size={14} className="shrink-0" />
            <span className="truncate text-xs">
              Updated: {lastLocationUpdate}
            </span>
          </div>
        )}
      </div>

      {/* Equipment */}
      {showEquipment && (
        <div className="mt-4 pt-3 border-t border-ems-border">
          <div className="flex items-center justify-between mb-2">
            <span className="text-ems-muted text-xs font-medium">
              Medical Equipment
            </span>

            <span className="text-ems-muted text-xs">
              {equipmentCount}/4 available
            </span>
          </div>

          <div className="flex gap-2 flex-wrap">
            <EquipmentBadge
              icon={FiHeart}
              label="AED"
              active={Boolean(equipment.defibrillator)}
            />

            <EquipmentBadge
              icon={FiActivity}
              label="Ventilator"
              active={Boolean(equipment.ventilator)}
            />

            <EquipmentBadge
              icon={FiWind}
              label="Oxygen"
              active={hasOxygen}
              warning={lowOxygen}
            />

            <EquipmentBadge
              icon={FiCheckCircle}
              label="Blood"
              active={Boolean(equipment.bloodProducts)}
            />
          </div>

          {hasOxygen && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-ems-muted">Oxygen level</span>

                <span
                  className={
                    lowOxygen
                      ? 'text-yellow-400 font-semibold'
                      : 'text-ems-white font-medium'
                  }
                >
                  {oxygenLevel}%
                </span>
              </div>

              <div
                className="h-1.5 rounded-full bg-ems-dark overflow-hidden"
                role="progressbar"
                aria-label="Oxygen level"
                aria-valuenow={Math.min(100, oxygenLevel)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`
                    h-full rounded-full transition-all duration-300
                    ${lowOxygen ? 'bg-yellow-400' : 'bg-green-400'}
                  `}
                  style={{
                    width: `${Math.min(100, Math.max(0, oxygenLevel))}%`,
                  }}
                />
              </div>

              {lowOxygen && (
                <p className="flex items-center gap-1.5 text-yellow-400 text-xs mt-2">
                  <FiAlertTriangle size={12} />
                  Low oxygen supply
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-ems-border">
        <div className="flex items-center gap-1.5 text-xs text-ems-muted">
          {hasCoordinates ? (
            <>
              <FiWifi size={12} className="text-green-400" />
              Location available
            </>
          ) : (
            <>
              <FiWifiOff size={12} />
              Location unavailable
            </>
          )}
        </div>

        {onClick && (
          <span className="flex items-center gap-1 text-xs text-emergency-red font-medium">
            View details
            <FiChevronRight size={14} />
          </span>
        )}
      </div>
    </>
  );

  const cardClassName = `
    ems-card
    border
    ${selected ? 'border-emergency-red ring-1 ring-emergency-red/20' : 'border-ems-border'}
    ${onClick ? 'cursor-pointer hover:border-emergency-red/40 hover:-translate-y-0.5' : 'hover:border-emergency-red/30'}
    transition-all duration-200
    ${className}
  `;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={selected}
        aria-label={`View ambulance ${ambulance.registrationNumber || ''}`}
        className={`${cardClassName} w-full text-left`}
      >
        {cardContent}
      </button>
    );
  }

  return (
    <div
      className={cardClassName}
      aria-label={`Ambulance ${ambulance.registrationNumber || ''}`}
    >
      {cardContent}
    </div>
  );
}
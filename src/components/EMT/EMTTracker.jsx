import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import useGPSTracking from '../../hooks/useGPSTracking';
import {
  FiMapPin,
  FiWifi,
  FiWifiOff,
  FiAlertCircle,
  FiRefreshCw,
  FiCheckCircle,
  FiClock,
  FiActivity,
  FiNavigation,
  FiTruck,
  FiCrosshair,
  FiLoader,
  FiShield,
} from 'react-icons/fi';
import api from '../../services/api';

const SHIFT_STATUSES = [
  { value: 'available', label: 'Available' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'enroute', label: 'En Route' },
  { value: 'on_scene', label: 'On Scene' },
  { value: 'transporting', label: 'Transporting' },
  { value: 'maintenance', label: 'Maintenance' },
];

const getUserId = (value) => {
  if (!value) return '';
  return typeof value === 'object' ? value._id || value.id || '' : value;
};

const formatTime = (date) => {
  if (!date) return 'Waiting for GPS';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return 'Unknown';

  return parsed.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

const formatDuration = (milliseconds) => {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${seconds}s`;
};

const formatAccuracy = (accuracy) => {
  if (typeof accuracy !== 'number' || !Number.isFinite(accuracy)) {
    return 'Unavailable';
  }

  return `±${Math.round(accuracy)}m`;
};

export default function EMTTracker({ user }) {
  const [ambulances, setAmbulances] = useState([]);
  const [selectedAmbulance, setSelectedAmbulance] = useState('');
  const [shiftStatus, setShiftStatus] = useState('available');

  const [loadingAmb, setLoadingAmb] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [statusError, setStatusError] = useState('');

  const [trackingStartedAt, setTrackingStartedAt] = useState(null);
  const [trackingDuration, setTrackingDuration] = useState(0);

  const statusRequestRef = useRef(false);
  const mountedRef = useRef(true);
  const previousTrackingRef = useRef(false);

  const {
    isTracking,
    startTracking,
    stopTracking,
    error,
    lastPing,
    coords,
  } = useGPSTracking(selectedAmbulance);

  const selectedAmb = useMemo(
    () => ambulances.find((ambulance) => ambulance._id === selectedAmbulance),
    [ambulances, selectedAmbulance]
  );

  const fetchMyAmbulances = useCallback(async (showRefresh = false) => {
    if (!user?._id) {
      setAmbulances([]);
      setLoadingAmb(false);
      return;
    }

    if (showRefresh) {
      setRefreshing(true);
    } else {
      setLoadingAmb(true);
    }

    setFetchError('');

    try {
      const res = await api.get('/admin/fleet');

      const fleet = Array.isArray(res.data?.ambulances)
        ? res.data.ambulances
        : [];

      const userId = String(user._id);

      const mine = fleet.filter((ambulance) => {
        const emtId = getUserId(ambulance.emt);
        const driverId = getUserId(ambulance.driver);

        return (
          String(emtId) === userId ||
          String(driverId) === userId
        );
      });

      if (!mountedRef.current) return;

      setAmbulances(mine);

      setSelectedAmbulance((current) => {
        const stillAssigned = mine.some(
          (ambulance) => ambulance._id === current
        );

        if (stillAssigned) return current;

        return mine.length === 1 ? mine[0]._id : '';
      });
    } catch (err) {
      console.error('Failed to fetch assigned ambulances:', err);

      if (mountedRef.current) {
        setFetchError(
          err.response?.data?.message ||
          'Unable to load your assigned ambulances. Please try again.'
        );
      }
    } finally {
      if (mountedRef.current) {
        setLoadingAmb(false);
        setRefreshing(false);
      }
    }
  }, [user?._id]);

  useEffect(() => {
    mountedRef.current = true;

    fetchMyAmbulances();

    return () => {
      mountedRef.current = false;
    };
  }, [fetchMyAmbulances]);

  // Track how long the current GPS session has been active.
  useEffect(() => {
    if (isTracking && !previousTrackingRef.current) {
      setTrackingStartedAt(Date.now());
      setTrackingDuration(0);
    }

    if (!isTracking && previousTrackingRef.current) {
      setTrackingStartedAt(null);
      setTrackingDuration(0);
    }

    previousTrackingRef.current = isTracking;
  }, [isTracking]);

  useEffect(() => {
    if (!isTracking || !trackingStartedAt) return;

    const interval = window.setInterval(() => {
      setTrackingDuration(Date.now() - trackingStartedAt);
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isTracking, trackingStartedAt]);

  const handleToggleTracking = useCallback(() => {
    if (isTracking) {
      const confirmed = window.confirm(
        'Are you sure you want to stop GPS tracking? Your ambulance location will no longer be updated.'
      );

      if (!confirmed) return;

      stopTracking();
      return;
    }

    if (!selectedAmbulance) {
      setStatusError('Please select an ambulance before starting tracking.');
      return;
    }

    if (!selectedAmb) {
      setStatusError('Your selected ambulance is no longer available.');
      return;
    }

    setStatusError('');
    startTracking(shiftStatus);
  }, [
    isTracking,
    selectedAmbulance,
    selectedAmb,
    shiftStatus,
    startTracking,
    stopTracking,
  ]);

  const handleStatusChange = async (newStatus) => {
    if (!selectedAmbulance || statusRequestRef.current) return;

    const previousStatus = shiftStatus;

    setShiftStatus(newStatus);
    setStatusError('');

    // The status is also passed to the existing GPS tracking hook.
    // The location endpoint is updated when coordinates are available.
    if (!coords) return;

    statusRequestRef.current = true;
    setStatusUpdating(true);

    try {
      await api.put(`/admin/fleet/${selectedAmbulance}/location`, {
        coordinates: coords,
        status: newStatus,
      });
    } catch (err) {
      console.error('Failed to update ambulance status:', err);

      if (mountedRef.current) {
        setShiftStatus(previousStatus);
        setStatusError(
          err.response?.data?.message ||
          'Could not update ambulance status. Please try again.'
        );
      }
    } finally {
      statusRequestRef.current = false;

      if (mountedRef.current) {
        setStatusUpdating(false);
      }
    }
  };

  const handleAmbulanceChange = (event) => {
    if (isTracking) return;

    setSelectedAmbulance(event.target.value);
    setStatusError('');
  };

  const handleCopyCoordinates = async () => {
    if (!coords) return;

    try {
      await navigator.clipboard.writeText(
        `${coords[1]}, ${coords[0]}`
      );
    } catch (err) {
      console.error('Unable to copy coordinates:', err);
      setStatusError('Unable to copy coordinates.');
    }
  };

  const trackingError = error || fetchError;

  return (
    <div className="ems-card border border-ems-border space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emergency-red/10 flex items-center justify-center shrink-0">
            <FiMapPin size={17} className="text-emergency-red" />
          </div>

          <div className="min-w-0">
            <h3 className="text-ems-white font-semibold">
              GPS Tracking
            </h3>
            <p className="text-ems-muted text-xs">
              Ambulance location monitoring
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isTracking && (
            <button
              type="button"
              onClick={() => fetchMyAmbulances(true)}
              disabled={refreshing || loadingAmb}
              title="Refresh assigned ambulances"
              aria-label="Refresh assigned ambulances"
              className="p-2 rounded-lg border border-ems-border text-ems-muted hover:text-ems-white hover:bg-ems-dark transition-colors disabled:opacity-50"
            >
              <FiRefreshCw
                size={15}
                className={refreshing ? 'animate-spin' : ''}
              />
            </button>
          )}

          {isTracking && (
            <span className="flex items-center gap-1.5 text-green-400 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Tracking status */}
      <div className="flex items-center justify-between gap-3 rounded-xl bg-ems-dark border border-ems-border p-3">
        <div className="flex items-center gap-2">
          {isTracking ? (
            <FiWifi className="text-green-400" size={16} />
          ) : (
            <FiWifiOff className="text-ems-muted" size={16} />
          )}

          <div>
            <p className="text-ems-white text-sm font-medium">
              {isTracking ? 'Tracking active' : 'Tracking inactive'}
            </p>
            <p className="text-ems-muted text-xs">
              {isTracking
                ? 'Your location is being shared'
                : 'Your location is not being shared'}
            </p>
          </div>
        </div>

        <span
          className={`text-xs font-semibold px-2 py-1 rounded-lg ${
            isTracking
              ? 'bg-green-400/10 text-green-400'
              : 'bg-gray-500/10 text-ems-muted'
          }`}
        >
          {isTracking ? 'ACTIVE' : 'OFFLINE'}
        </span>
      </div>

      {/* Ambulance selector */}
      {!isTracking && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="emt-ambulance"
              className="block text-ems-muted text-xs mb-1.5"
            >
              Your Assigned Ambulance
            </label>

            {loadingAmb ? (
              <div className="flex items-center gap-2 text-ems-muted text-sm py-3">
                <FiLoader className="animate-spin" />
                Loading assigned ambulances...
              </div>
            ) : ambulances.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ems-border p-4 text-center">
                <FiTruck
                  size={24}
                  className="mx-auto mb-2 text-ems-muted"
                />
                <p className="text-ems-white text-sm font-medium">
                  No ambulance assigned
                </p>
                <p className="text-ems-muted text-xs mt-1">
                  Contact your administrator to assign an ambulance to your account.
                </p>
              </div>
            ) : (
              <select
                id="emt-ambulance"
                className="ems-input w-full"
                value={selectedAmbulance}
                onChange={handleAmbulanceChange}
              >
                <option value="">Select ambulance...</option>

                {ambulances.map((ambulance) => (
                  <option
                    key={ambulance._id}
                    value={ambulance._id}
                  >
                    {ambulance.registrationNumber || 'Unnamed ambulance'}
                    {' — '}
                    {ambulance.type || 'Standard'}
                    {ambulance.county ? ` (${ambulance.county})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="emt-shift-status"
              className="block text-ems-muted text-xs mb-1.5"
            >
              Shift Status
            </label>

            <select
              id="emt-shift-status"
              className="ems-input w-full"
              value={shiftStatus}
              onChange={(event) => setShiftStatus(event.target.value)}
            >
              {SHIFT_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Active ambulance information */}
      {isTracking && selectedAmb && (
        <div className="rounded-xl bg-ems-dark border border-ems-border p-4 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-ems-border">
            <FiTruck className="text-emergency-red" size={16} />
            <span className="text-ems-white text-sm font-semibold">
              Active Ambulance
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-ems-muted">Registration</span>
            <span className="text-ems-white font-mono">
              {selectedAmb.registrationNumber || 'N/A'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-ems-muted">Ambulance type</span>
            <span className="text-ems-white">
              {selectedAmb.type || 'Standard'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-ems-muted">Current status</span>
            <span className="text-green-400 font-medium capitalize">
              {shiftStatus.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-ems-muted flex items-center gap-1.5">
              <FiClock size={13} />
              Tracking duration
            </span>
            <span className="text-ems-white font-mono text-xs">
              {formatDuration(trackingDuration)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-ems-muted">Last GPS update</span>
            <span className="text-ems-white text-xs">
              {formatTime(lastPing)}
            </span>
          </div>

          {coords && (
            <>
              <div className="pt-2 border-t border-ems-border space-y-2">
                <div className="flex items-center gap-2">
                  <FiCrosshair
                    size={14}
                    className="text-green-400"
                  />
                  <span className="text-ems-white text-xs font-semibold">
                    Current GPS Coordinates
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-ems-muted text-xs">
                    Latitude
                  </span>
                  <span className="text-ems-white text-xs font-mono">
                    {Number(coords[1]).toFixed(6)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-ems-muted text-xs">
                    Longitude
                  </span>
                  <span className="text-ems-white text-xs font-mono">
                    {Number(coords[0]).toFixed(6)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCoordinates}
                  className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Copy coordinates
                </button>
              </div>
            </>
          )}

          <div className="pt-2 border-t border-ems-border">
            <label
              htmlFor="emt-active-status"
              className="block text-ems-muted text-xs mb-1.5"
            >
              Update Ambulance Status
            </label>

            <div className="relative">
              <select
                id="emt-active-status"
                className="ems-input w-full text-sm"
                value={shiftStatus}
                disabled={statusUpdating}
                onChange={(event) =>
                  handleStatusChange(event.target.value)
                }
              >
                {SHIFT_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>

              {statusUpdating && (
                <FiLoader
                  className="absolute right-9 top-1/2 -translate-y-1/2 animate-spin text-ems-muted"
                  size={14}
                />
              )}
            </div>

            <p className="text-ems-muted text-xs mt-1.5">
              {statusUpdating
                ? 'Updating ambulance status...'
                : 'Your status is updated using your existing fleet location endpoint.'}
            </p>
          </div>
        </div>
      )}

      {/* GPS information */}
      {isTracking && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-ems-border p-3">
            <div className="flex items-center gap-1.5 text-ems-muted text-xs mb-1">
              <FiNavigation size={13} />
              GPS signal
            </div>
            <p className="text-ems-white text-sm font-semibold">
              {coords ? 'Location acquired' : 'Acquiring...'}
            </p>
          </div>

          <div className="rounded-xl border border-ems-border p-3">
            <div className="flex items-center gap-1.5 text-ems-muted text-xs mb-1">
              <FiActivity size={13} />
              GPS accuracy
            </div>
            <p className="text-ems-white text-sm font-semibold">
              {formatAccuracy(coords?.accuracy)}
            </p>
          </div>
        </div>
      )}

      {/* Errors */}
      {(trackingError || statusError) && (
        <div
          role="alert"
          className="flex items-start gap-2 bg-emergency-red/10 border border-emergency-red/30 text-emergency-red text-xs rounded-xl px-3 py-3"
        >
          <FiAlertCircle size={15} className="shrink-0 mt-0.5" />

          <div className="flex-1">
            {trackingError && <p>{trackingError}</p>}
            {statusError && <p>{statusError}</p>}
          </div>
        </div>
      )}

      {/* Tracking button */}
      <button
        type="button"
        onClick={handleToggleTracking}
        disabled={
          !isTracking &&
          (!selectedAmbulance || loadingAmb || !selectedAmb)
        }
        className={`w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
          isTracking
            ? 'bg-emergency-red/20 border border-emergency-red text-emergency-red hover:bg-emergency-red/30'
            : 'btn-emergency'
        } disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        {isTracking ? (
          <>
            <FiWifiOff size={16} />
            Stop GPS Tracking
          </>
        ) : (
          <>
            <FiWifi size={16} />
            Start GPS Tracking
          </>
        )}
      </button>

      {/* Footer */}
      <div className="flex items-start gap-2 text-ems-muted text-xs">
        <FiShield size={14} className="shrink-0 mt-0.5" />

        <p>
          {isTracking
            ? 'Keep GPS and location permissions enabled while on duty. Tracking stops when you stop the session.'
            : 'When active, your GPS location is sent every 15 seconds by your tracking hook.'}
        </p>
      </div>

      {!isTracking && (
        <div className="flex items-center justify-center gap-1.5 text-ems-muted text-xs">
          <FiCheckCircle size={12} />
          Location sharing is currently disabled
        </div>
      )}
    </div>
  );
}
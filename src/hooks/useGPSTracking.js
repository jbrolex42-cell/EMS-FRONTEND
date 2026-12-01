import { useEffect, useRef, useState, useCallback } from "react";
import api from "../services/api";

const DEFAULT_PING_INTERVAL = 15000;
const DEFAULT_GPS_TIMEOUT = 15000;
const DEFAULT_MAXIMUM_AGE = 5000;
const DEFAULT_HIGH_ACCURACY = true;
const MAX_RETRY_DELAY = 60000;

const INITIAL_POSITION_OPTIONS = {
  enableHighAccuracy: DEFAULT_HIGH_ACCURACY,
  timeout: DEFAULT_GPS_TIMEOUT,
  maximumAge: DEFAULT_MAXIMUM_AGE,
};

const getErrorMessage = (error) => {
  if (!error) return "An unknown GPS error occurred";

  switch (error.code) {
    case 1:
      return "GPS permission denied. Please allow location access.";
    case 2:
      return "Your current location is unavailable.";
    case 3:
      return "GPS request timed out. Please try again.";
    default:
      return error.message || "Unable to retrieve GPS location.";
  }
};

const getApiErrorMessage = (error) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Unable to update ambulance location"
  );
};

const isValidCoordinates = (coordinates) => {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return false;
  }

  const [longitude, latitude] = coordinates;

  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
  );
};

const normalizeStatus = (status) => {
  return typeof status === "string" && status.trim()
    ? status.trim().toLowerCase()
    : "available";
};

const getPositionData = (position) => {
  const { coords: positionCoords, timestamp } = position;

  return {
    coordinates: [
      positionCoords.longitude,
      positionCoords.latitude,
    ],
    accuracy: Number.isFinite(positionCoords.accuracy)
      ? positionCoords.accuracy
      : null,
    altitude: Number.isFinite(positionCoords.altitude)
      ? positionCoords.altitude
      : null,
    altitudeAccuracy: Number.isFinite(positionCoords.altitudeAccuracy)
      ? positionCoords.altitudeAccuracy
      : null,
    heading: Number.isFinite(positionCoords.heading)
      ? positionCoords.heading
      : null,
    speed: Number.isFinite(positionCoords.speed)
      ? positionCoords.speed
      : null,
    timestamp: timestamp ? new Date(timestamp) : new Date(),
  };
};

export default function useGPSTracking(
  ambulanceId,
  options = {}
) {
  const {
    pingInterval = DEFAULT_PING_INTERVAL,
    gpsTimeout = DEFAULT_GPS_TIMEOUT,
    maximumAge = DEFAULT_MAXIMUM_AGE,
    enableHighAccuracy = DEFAULT_HIGH_ACCURACY,
    autoRetry = true,
    maxAccuracy = Infinity,
    onLocationUpdate,
    onError,
    onPing,
  } = options;

  const [isTracking, setIsTracking] = useState(false);
  const [coords, setCoords] = useState(null);
  const [error, setError] = useState(null);
  const [lastPing, setLastPing] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [accuracy, setAccuracy] = useState(null);
  const [positionDetails, setPositionDetails] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const watchIdRef = useRef(null);
  const intervalRef = useRef(null);
  const retryTimeoutRef = useRef(null);
  const latestCoordsRef = useRef(null);
  const latestPositionRef = useRef(null);
  const statusRef = useRef("available");
  const trackingRef = useRef(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);
  const retryCountRef = useRef(0);
  const ambulanceIdRef = useRef(ambulanceId);
  const sendLocationRef = useRef(null);

  // Keep the current ambulance ID available to asynchronous callbacks.
  useEffect(() => {
    ambulanceIdRef.current = ambulanceId;
  }, [ambulanceId]);

  // Track whether the component using this hook is mounted.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Monitor browser connectivity.
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const updateError = useCallback((message) => {
    if (!mountedRef.current) return;

    setError(message);

    if (message) {
      onError?.(message);
    }
  }, [onError]);

  const clearTrackingTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (retryTimeoutRef.current !== null) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
  }, []);

  const clearGPSWatcher = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== "undefined" &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  /**
   * Send the latest location to the existing backend endpoint.
   *
   * The API endpoint and payload structure are unchanged.
   */
  const sendLocation = useCallback(
    async (
      coordinates,
      status = "available",
      { force = false } = {}
    ) => {
      const currentAmbulanceId = ambulanceIdRef.current;

      if (!currentAmbulanceId || !isValidCoordinates(coordinates)) {
        return false;
      }

      if (!force && sendingRef.current) {
        return false;
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        updateError("You are offline. Location will be retried when connected.");
        return false;
      }

      const requestId = ++requestIdRef.current;

      sendingRef.current = true;

      if (mountedRef.current) {
        setIsSending(true);
      }

      try {
        await api.put(
          `/admin/fleet/${currentAmbulanceId}/location`,
          {
            coordinates,
            status: normalizeStatus(status),
          }
        );

        // Ignore responses belonging to an old ambulance or request.
        if (
          requestId !== requestIdRef.current ||
          currentAmbulanceId !== ambulanceIdRef.current
        ) {
          return false;
        }

        retryCountRef.current = 0;

        if (mountedRef.current) {
          setLastPing(new Date());
          setRetryCount(0);
          setError(null);
        }

        onPing?.({
          ambulanceId: currentAmbulanceId,
          coordinates,
          status: normalizeStatus(status),
          timestamp: new Date(),
        });

        return true;
      } catch (err) {
        if (
          requestId !== requestIdRef.current ||
          currentAmbulanceId !== ambulanceIdRef.current
        ) {
          return false;
        }

        const message = getApiErrorMessage(err);

        console.error("GPS update failed:", err);
        updateError(message);

        return false;
      } finally {
        if (requestId === requestIdRef.current) {
          sendingRef.current = false;

          if (mountedRef.current) {
            setIsSending(false);
          }
        }
      }
    },
    [onPing, updateError]
  );

  // Keep the latest send function available to interval callbacks.
  useEffect(() => {
    sendLocationRef.current = sendLocation;
  }, [sendLocation]);

  /**
   * Save the latest GPS position locally.
   */
  const updatePosition = useCallback(
    (position, status = statusRef.current) => {
      const details = getPositionData(position);

      if (!isValidCoordinates(details.coordinates)) {
        updateError("The GPS returned invalid coordinates.");
        return;
      }

      if (
        Number.isFinite(details.accuracy) &&
        details.accuracy > maxAccuracy
      ) {
        updateError(
          `GPS accuracy is too low (${Math.round(details.accuracy)}m). Waiting for a better signal.`
        );
        return;
      }

      latestCoordsRef.current = details.coordinates;
      latestPositionRef.current = details;

      if (mountedRef.current) {
        setCoords(details.coordinates);
        setAccuracy(details.accuracy);
        setPositionDetails(details);
        setError(null);
      }

      onLocationUpdate?.({
        ...details,
        status: normalizeStatus(status),
      });

      return details;
    },
    [maxAccuracy, onLocationUpdate, updateError]
  );

  /**
   * Schedule a retry after a failed API update.
   */
  const scheduleRetry = useCallback(() => {
    if (!autoRetry || !trackingRef.current) return;

    if (retryTimeoutRef.current !== null) {
      clearTimeout(retryTimeoutRef.current);
    }

    retryCountRef.current += 1;

    const delay = Math.min(
      2000 * Math.pow(2, retryCountRef.current - 1),
      MAX_RETRY_DELAY
    );

    if (mountedRef.current) {
      setRetryCount(retryCountRef.current);
    }

    retryTimeoutRef.current = setTimeout(async () => {
      retryTimeoutRef.current = null;

      if (
        !trackingRef.current ||
        !latestCoordsRef.current ||
        !sendLocationRef.current
      ) {
        return;
      }

      const success = await sendLocationRef.current(
        latestCoordsRef.current,
        statusRef.current
      );

      if (!success && trackingRef.current) {
        scheduleRetry();
      }
    }, delay);
  }, [autoRetry]);

  /**
   * Send a location update with automatic retry.
   */
  const sendCurrentLocation = useCallback(
    async (status = statusRef.current, force = false) => {
      if (!latestCoordsRef.current) {
        updateError("No GPS location is available yet.");
        return false;
      }

      const success = await sendLocation(
        latestCoordsRef.current,
        status,
        { force }
      );

      if (!success && trackingRef.current) {
        scheduleRetry();
      } else if (success && retryTimeoutRef.current !== null) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }

      return success;
    },
    [scheduleRetry, sendLocation, updateError]
  );

  /**
   * Start GPS tracking.
   */
  const startTracking = useCallback(
    (status = "available") => {
      if (trackingRef.current) return;

      if (!ambulanceId) {
        updateError("Ambulance ID is required.");
        return false;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.geolocation
      ) {
        updateError("GPS is not supported in this browser.");
        return false;
      }

      statusRef.current = normalizeStatus(status);
      trackingRef.current = true;

      setError(null);
      setIsTracking(true);

      clearTrackingTimers();
      clearGPSWatcher();

      try {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (position) => {
            if (!trackingRef.current) return;

            const details = updatePosition(
              position,
              statusRef.current
            );

            if (!details) return;

            // Send the first usable position immediately.
            if (!lastPing) {
              sendCurrentLocation(statusRef.current);
            }
          },
          (gpsError) => {
            if (!trackingRef.current) return;

            const message = getErrorMessage(gpsError);

            updateError(message);

            // Permission denied cannot be fixed by retrying automatically.
            if (gpsError.code === 1) {
              trackingRef.current = false;
              clearGPSWatcher();
              clearTrackingTimers();

              if (mountedRef.current) {
                setIsTracking(false);
              }
            }
          },
          {
            enableHighAccuracy,
            timeout: gpsTimeout,
            maximumAge,
          }
        );

        // Also request a fresh initial location.
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (!trackingRef.current) return;

            const details = updatePosition(
              position,
              statusRef.current
            );

            if (details) {
              sendCurrentLocation(statusRef.current);
            }
          },
          (gpsError) => {
            if (!trackingRef.current) return;

            updateError(getErrorMessage(gpsError));
          },
          {
            enableHighAccuracy,
            timeout: gpsTimeout,
            maximumAge,
          }
        );

        intervalRef.current = setInterval(() => {
          if (
            trackingRef.current &&
            latestCoordsRef.current
          ) {
            sendCurrentLocation(statusRef.current);
          }
        }, Math.max(1000, pingInterval));

        return true;
      } catch (err) {
        trackingRef.current = false;
        clearGPSWatcher();
        clearTrackingTimers();

        setIsTracking(false);
        updateError(getErrorMessage(err));

        return false;
      }
    },
    [
      ambulanceId,
      clearGPSWatcher,
      clearTrackingTimers,
      enableHighAccuracy,
      gpsTimeout,
      lastPing,
      maximumAge,
      pingInterval,
      sendCurrentLocation,
      updateError,
      updatePosition,
    ]
  );

  /**
   * Change the ambulance's reported status while tracking.
   */
  const updateStatus = useCallback(
    async (status) => {
      statusRef.current = normalizeStatus(status);

      if (!trackingRef.current) {
        return true;
      }

      return sendCurrentLocation(statusRef.current, true);
    },
    [sendCurrentLocation]
  );

  /**
   * Manually send a supplied location.
   */
  const updateLocation = useCallback(
    async (coordinates, status = statusRef.current) => {
      if (!isValidCoordinates(coordinates)) {
        updateError("Invalid coordinates supplied.");
        return false;
      }

      latestCoordsRef.current = coordinates;

      if (mountedRef.current) {
        setCoords(coordinates);
      }

      return sendLocation(coordinates, status, { force: true });
    },
    [sendLocation, updateError]
  );

  /**
   * Stop GPS tracking and mark the ambulance offline.
   */
  const stopTracking = useCallback(
    async ({ markOffline = true } = {}) => {
      const currentAmbulanceId = ambulanceIdRef.current;
      const latestCoordinates = latestCoordsRef.current;

      // Prevent future GPS callbacks and invalidate in-flight requests.
      trackingRef.current = false;
      requestIdRef.current += 1;

      clearGPSWatcher();
      clearTrackingTimers();

      sendingRef.current = false;

      if (mountedRef.current) {
        setIsTracking(false);
        setIsSending(false);
      }

      if (
        markOffline &&
        currentAmbulanceId &&
        latestCoordinates
      ) {
        try {
          await api.put(
            `/admin/fleet/${currentAmbulanceId}/location`,
            {
              coordinates: latestCoordinates,
              status: "offline",
            }
          );

          if (mountedRef.current) {
            setLastPing(new Date());
          }
        } catch (err) {
          console.error("Failed to set ambulance offline:", err);
          updateError(
            "Tracking stopped, but the ambulance status could not be updated."
          );
        }
      }

      latestCoordsRef.current = null;
      latestPositionRef.current = null;

      if (mountedRef.current) {
        setCoords(null);
        setAccuracy(null);
        setPositionDetails(null);
      }

      retryCountRef.current = 0;

      if (mountedRef.current) {
        setRetryCount(0);
      }
    },
    [
      clearGPSWatcher,
      clearTrackingTimers,
      updateError,
    ]
  );

  /**
   * Stop tracking when the ambulance changes or the hook unmounts.
   */
  useEffect(() => {
    return () => {
      trackingRef.current = false;
      requestIdRef.current += 1;

      clearGPSWatcher();
      clearTrackingTimers();
    };
  }, [
    ambulanceId,
    clearGPSWatcher,
    clearTrackingTimers,
  ]);

  // Reset old ambulance data when switching to another ambulance.
  useEffect(() => {
    if (!ambulanceId) {
      trackingRef.current = false;
      clearGPSWatcher();
      clearTrackingTimers();

      setIsTracking(false);
      setCoords(null);
      setAccuracy(null);
      setPositionDetails(null);
      setLastPing(null);
      setError(null);

      latestCoordsRef.current = null;
      latestPositionRef.current = null;

      return;
    }

    return () => {
      trackingRef.current = false;
      requestIdRef.current += 1;

      clearGPSWatcher();
      clearTrackingTimers();
    };
  }, [
    ambulanceId,
    clearGPSWatcher,
    clearTrackingTimers,
  ]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const getCurrentPosition = useCallback(
    () =>
      new Promise((resolve, reject) => {
        if (
          typeof navigator === "undefined" ||
          !navigator.geolocation
        ) {
          reject(new Error("GPS is not supported in this browser."));
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            const details = getPositionData(position);

            latestCoordsRef.current = details.coordinates;
            latestPositionRef.current = details;

            if (mountedRef.current) {
              setCoords(details.coordinates);
              setAccuracy(details.accuracy);
              setPositionDetails(details);
            }

            resolve(details);
          },
          (gpsError) => {
            const message = getErrorMessage(gpsError);
            updateError(message);
            reject(new Error(message));
          },
          {
            enableHighAccuracy,
            timeout: gpsTimeout,
            maximumAge,
          }
        );
      }),
    [enableHighAccuracy, gpsTimeout, maximumAge, updateError]
  );

  return {
    // Original properties
    isTracking,
    coords,
    error,
    lastPing,
    startTracking,
    stopTracking,

    // Additional tracking information
    isSending,
    isOnline,
    accuracy,
    positionDetails,
    retryCount,

    // Additional actions
    sendLocation,
    sendCurrentLocation,
    updateLocation,
    updateStatus,
    getCurrentPosition,
    clearError,
  };
}
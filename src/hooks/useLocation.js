import { useState, useEffect, useRef, useCallback } from "react";

const DEFAULT_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 5000,
  watch: false,
  autoFetch: true,
  maximumAccuracy: Infinity,
};

const getGeolocationError = (error) => {
  if (!error) {
    return "An unknown location error occurred.";
  }

  switch (error.code) {
    case 1:
      return "Location permission denied. Please allow location access in your browser settings.";

    case 2:
      return "Your current location is unavailable. Check your GPS or network connection.";

    case 3:
      return "Location request timed out. Please try again.";

    default:
      return error.message || "Unable to retrieve your location.";
  }
};

const isValidCoordinates = (latitude, longitude) => {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
};

const formatPosition = (position) => {
  const coords = position.coords;

  return {
    lat: coords.latitude,
    lng: coords.longitude,
    accuracy: Number.isFinite(coords.accuracy)
      ? coords.accuracy
      : null,
    altitude: Number.isFinite(coords.altitude)
      ? coords.altitude
      : null,
    altitudeAccuracy: Number.isFinite(coords.altitudeAccuracy)
      ? coords.altitudeAccuracy
      : null,
    heading: Number.isFinite(coords.heading)
      ? coords.heading
      : null,
    speed: Number.isFinite(coords.speed)
      ? coords.speed
      : null,
    timestamp: new Date(position.timestamp || Date.now()),
  };
};

export const useLocation = (customOptions = {}) => {
  const options = {
    ...DEFAULT_OPTIONS,
    ...customOptions,
  };

  const {
    enableHighAccuracy,
    timeout,
    maximumAge,
    watch,
    autoFetch,
    maximumAccuracy,
  } = options;

  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [watching, setWatching] = useState(false);
  const [permission, setPermission] = useState("unknown");
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const mountedRef = useRef(false);
  const watchIdRef = useRef(null);
  const requestIdRef = useRef(0);
  const loadingRef = useRef(false);
  const watchEnabledRef = useRef(false);
  const latestOptionsRef = useRef(options);

  latestOptionsRef.current = options;

  /**
   * Safely update state only while the component is mounted.
   */
  const updateState = useCallback((callback) => {
    if (mountedRef.current) {
      callback();
    }
  }, []);

  /**
   * Handle and expose location errors.
   */
  const handleError = useCallback(
    (geoError) => {
      const message = getGeolocationError(geoError);

      updateState(() => {
        setError(message);
        setLoading(false);
      });

      loadingRef.current = false;

      return message;
    },
    [updateState]
  );

  /**
   * Save a valid GPS position.
   */
  const savePosition = useCallback(
    (position) => {
      const formattedLocation = formatPosition(position);

      if (
        !isValidCoordinates(
          formattedLocation.lat,
          formattedLocation.lng
        )
      ) {
        handleError({
          message: "The GPS returned invalid coordinates.",
        });

        return null;
      }

      if (
        Number.isFinite(maximumAccuracy) &&
        formattedLocation.accuracy !== null &&
        formattedLocation.accuracy > maximumAccuracy
      ) {
        updateState(() => {
          setError(
            `GPS accuracy is too low (${Math.round(
              formattedLocation.accuracy
            )}m). Waiting for a better signal.`
          );
          setLoading(false);
        });

        loadingRef.current = false;

        return null;
      }

      updateState(() => {
        setLocation(formattedLocation);
        setError(null);
        setLoading(false);
      });

      loadingRef.current = false;

      return formattedLocation;
    },
    [handleError, maximumAccuracy, updateState]
  );

  /**
   * Get the user's current location once.
   *
   * Returns a Promise containing the location or null on failure.
   */
  const getLocation = useCallback(
    ({ force = false } = {}) => {
      if (
        typeof navigator === "undefined" ||
        !navigator.geolocation
      ) {
        const message = "Geolocation is not supported by this browser.";

        updateState(() => {
          setError(message);
          setLoading(false);
        });

        return Promise.resolve(null);
      }

      // Avoid overlapping requests.
      if (loadingRef.current && !force) {
        return Promise.resolve(null);
      }

      const requestId = ++requestIdRef.current;

      loadingRef.current = true;

      updateState(() => {
        setLoading(true);
        setError(null);
      });

      return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (requestId !== requestIdRef.current) {
              resolve(null);
              return;
            }

            resolve(savePosition(position));
          },
          (geoError) => {
            if (requestId !== requestIdRef.current) {
              resolve(null);
              return;
            }

            handleError(geoError);
            resolve(null);
          },
          {
            enableHighAccuracy,
            timeout,
            maximumAge: force ? 0 : maximumAge,
          }
        );
      });
    },
    [
      enableHighAccuracy,
      timeout,
      maximumAge,
      handleError,
      savePosition,
      updateState,
    ]
  );

  /**
   * Start continuous GPS updates.
   */
  const startWatching = useCallback(() => {
    if (
      typeof navigator === "undefined" ||
      !navigator.geolocation
    ) {
      handleError({
        message: "Geolocation is not supported by this browser.",
      });

      return false;
    }

    if (watchIdRef.current !== null) {
      return true;
    }

    watchEnabledRef.current = true;

    updateState(() => {
      setWatching(true);
      setError(null);
    });

    try {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          if (!watchEnabledRef.current) return;

          savePosition(position);
        },
        (geoError) => {
          if (!watchEnabledRef.current) return;

          handleError(geoError);

          // Permission denial requires user intervention.
          if (geoError.code === 1) {
            stopWatching();
          }
        },
        {
          enableHighAccuracy,
          timeout,
          maximumAge,
        }
      );

      return true;
    } catch (err) {
      handleError(err);
      stopWatching();

      return false;
    }
  }, [
    enableHighAccuracy,
    timeout,
    maximumAge,
    handleError,
    savePosition,
    updateState,
  ]);

  /**
   * Stop continuous GPS updates.
   */
  const stopWatching = useCallback(() => {
    watchEnabledRef.current = false;

    if (
      watchIdRef.current !== null &&
      typeof navigator !== "undefined" &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    updateState(() => {
      setWatching(false);
    });
  }, [updateState]);

  /**
   * Check the browser's location permission when supported.
   */
  const checkPermission = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.permissions?.query
    ) {
      updateState(() => setPermission("unknown"));
      return "unknown";
    }

    try {
      const result = await navigator.permissions.query({
        name: "geolocation",
      });

      updateState(() => {
        setPermission(result.state);
      });

      return result.state;
    } catch {
      updateState(() => setPermission("unknown"));
      return "unknown";
    }
  }, [updateState]);

  /**
   * Clear the currently stored location.
   */
  const clearLocation = useCallback(() => {
    updateState(() => {
      setLocation(null);
    });
  }, [updateState]);

  /**
   * Clear the current error.
   */
  const clearError = useCallback(() => {
    updateState(() => {
      setError(null);
    });
  }, [updateState]);

  /**
   * Get a Google Maps URL for the current location.
   */
  const getMapsUrl = useCallback(() => {
    if (!location) return null;

    return `https://www.google.com/maps?q=${location.lat},${location.lng}`;
  }, [location]);

  /**
   * Monitor browser connectivity.
   */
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

  /**
   * Mark the hook as mounted and initialize location services.
   */
  useEffect(() => {
    mountedRef.current = true;

    checkPermission();

    if (autoFetch) {
      getLocation();
    }

    if (watch) {
      startWatching();
    }

    return () => {
      mountedRef.current = false;

      requestIdRef.current += 1;
      loadingRef.current = false;

      watchEnabledRef.current = false;

      if (
        watchIdRef.current !== null &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [
    autoFetch,
    watch,
    getLocation,
    startWatching,
    checkPermission,
  ]);

  return {
    // Original properties
    location,
    error,
    loading,
    getLocation,

    // Additional state
    watching,
    permission,
    isOnline,

    // Additional actions
    startWatching,
    stopWatching,
    checkPermission,
    clearLocation,
    clearError,
    getMapsUrl,
  };
};

export default useLocation;
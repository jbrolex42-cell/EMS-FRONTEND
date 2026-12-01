import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from 'react';

import { emergencyService } from '../services/emergencyService';

const EmergencyContext = createContext(null);

const ACTIVE_STATUSES = [
  'pending',
  'requested',
  'dispatched',
  'assigned',
  'accepted',
  'enroute',
  'on_scene',
  'on-scene',
  'transporting',
  'at_hospital',
  'at-hospital',
];

const normalizeStatus = (status) =>
  typeof status === 'string'
    ? status.trim().toLowerCase()
    : '';

const getEmergencyId = (emergency) =>
  emergency?._id || emergency?.id || null;

const getErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
};

// ============================================================
// PROVIDER
// ============================================================

export const EmergencyProvider = ({ children }) => {
  // Main emergency state
  const [activeEmergency, setActiveEmergency] = useState(null);

  const [emergencies, setEmergencies] = useState([]);

  // Independent loading states
  const [loading, setLoading] = useState(false);

  const [creating, setCreating] = useState(false);

  const [fetchingEmergency, setFetchingEmergency] = useState(false);

  const [fetchingEmergencies, setFetchingEmergencies] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  // Error states
  const [error, setError] = useState(null);

  const [createError, setCreateError] = useState(null);

  const [fetchError, setFetchError] = useState(null);

  // List metadata
  const [pagination, setPagination] = useState(null);

  // Prevent stale asynchronous responses from replacing newer data.
  const activeRequestRef = useRef(0);

  const listRequestRef = useRef(0);

  const mountedRef = useRef(false);

  // ==========================================================
  // LIFECYCLE
  // ==========================================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      activeRequestRef.current += 1;
      listRequestRef.current += 1;
    };
  }, []);

  // ==========================================================
  // STATE HELPERS
  // ==========================================================

  const updateActiveEmergency = useCallback((emergency) => {
    if (!mountedRef.current) return;

    setActiveEmergency(emergency || null);
  }, []);

  const clearErrors = useCallback(() => {
    setError(null);
    setCreateError(null);
    setFetchError(null);
  }, []);

  const clearActive = useCallback(() => {
    activeRequestRef.current += 1;

    setActiveEmergency(null);
    setFetchError(null);
    setError(null);
    setFetchingEmergency(false);
    setRefreshing(false);
  }, []);

  const resetEmergencyState = useCallback(() => {
    activeRequestRef.current += 1;
    listRequestRef.current += 1;

    setActiveEmergency(null);
    setEmergencies([]);

    setLoading(false);
    setCreating(false);
    setFetchingEmergency(false);
    setFetchingEmergencies(false);
    setRefreshing(false);

    setError(null);
    setCreateError(null);
    setFetchError(null);

    setPagination(null);
  }, []);

  // ==========================================================
  // CREATE EMERGENCY
  // ==========================================================

  const createEmergency = useCallback(async (emergencyData) => {
    if (
      !emergencyData ||
      typeof emergencyData !== 'object' ||
      Array.isArray(emergencyData)
    ) {
      throw new Error('Valid emergency information is required.');
    }

    setCreating(true);
    setLoading(true);

    setCreateError(null);
    setError(null);

    try {
      const { data: response } =
        await emergencyService.create(emergencyData);

      if (!response?.emergency) {
        throw new Error(
          'The server did not return the created emergency.'
        );
      }

      if (mountedRef.current) {
        // Invalidate any older active-emergency request.
        activeRequestRef.current += 1;

        setActiveEmergency(response.emergency);

        setEmergencies((previous) => {
          const newId = getEmergencyId(response.emergency);

          if (!newId) {
            return [response.emergency, ...previous];
          }

          const exists = previous.some(
            (item) => getEmergencyId(item) === newId
          );

          return exists
            ? previous.map((item) =>
                getEmergencyId(item) === newId
                  ? response.emergency
                  : item
              )
            : [response.emergency, ...previous];
        });
      }

      return response;
    } catch (err) {
      const message = getErrorMessage(
        err,
        'Unable to create emergency. Please try again.'
      );

      if (mountedRef.current) {
        setCreateError(message);
        setError(message);
      }

      throw err;
    } finally {
      if (mountedRef.current) {
        setCreating(false);
        setLoading(false);
      }
    }
  }, []);

  // ==========================================================
  // FETCH SINGLE EMERGENCY
  // ==========================================================

  const fetchEmergency = useCallback(async (id) => {
    if (!id) {
      throw new Error('Emergency ID is required.');
    }

    const requestId = ++activeRequestRef.current;

    setFetchingEmergency(true);
    setFetchError(null);
    setError(null);

    try {
      const { data: response } =
        await emergencyService.getById(id);

      if (!response?.emergency) {
        throw new Error(
          'The requested emergency could not be found.'
        );
      }

      // Ignore outdated responses.
      if (
        !mountedRef.current ||
        requestId !== activeRequestRef.current
      ) {
        return response.emergency;
      }

      setActiveEmergency(response.emergency);

      setEmergencies((previous) => {
        const emergencyId = getEmergencyId(response.emergency);

        if (!emergencyId) return previous;

        const exists = previous.some(
          (item) => getEmergencyId(item) === emergencyId
        );

        return exists
          ? previous.map((item) =>
              getEmergencyId(item) === emergencyId
                ? response.emergency
                : item
            )
          : previous;
      });

      return response.emergency;
    } catch (err) {
      const message = getErrorMessage(
        err,
        'Unable to load emergency details.'
      );

      if (
        mountedRef.current &&
        requestId === activeRequestRef.current
      ) {
        setFetchError(message);
        setError(message);
      }

      throw err;
    } finally {
      if (
        mountedRef.current &&
        requestId === activeRequestRef.current
      ) {
        setFetchingEmergency(false);
      }
    }
  }, []);

  // ==========================================================
  // FETCH MY EMERGENCIES
  // ==========================================================

  const fetchMyEmergencies = useCallback(async (params = {}) => {
    const requestId = ++listRequestRef.current;

    setFetchingEmergencies(true);
    setLoading(true);
    setError(null);

    try {
      const { data: response } =
        await emergencyService.getMyEmergencies(params);

      const records = Array.isArray(response?.emergencies)
        ? response.emergencies
        : [];

      if (
        !mountedRef.current ||
        requestId !== listRequestRef.current
      ) {
        return response;
      }

      setEmergencies(records);

      // Preserve pagination metadata if supplied by the API.
      setPagination(
        response?.pagination ||
        response?.meta ||
        null
      );

      return response;
    } catch (err) {
      const message = getErrorMessage(
        err,
        'Unable to load your emergencies.'
      );

      if (
        mountedRef.current &&
        requestId === listRequestRef.current
      ) {
        setError(message);
      }

      throw err;
    } finally {
      if (
        mountedRef.current &&
        requestId === listRequestRef.current
      ) {
        setFetchingEmergencies(false);
        setLoading(false);
      }
    }
  }, []);

  // ==========================================================
  // REFRESH HELPERS
  // ==========================================================

  const refreshEmergency = useCallback(async () => {
    const id = getEmergencyId(activeEmergency);

    if (!id) {
      return null;
    }

    setRefreshing(true);

    try {
      return await fetchEmergency(id);
    } finally {
      if (mountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [activeEmergency, fetchEmergency]);

  const refreshEmergencies = useCallback(
    async (params = {}) => {
      return fetchMyEmergencies(params);
    },
    [fetchMyEmergencies]
  );

  // ==========================================================
  // LOCAL EMERGENCY UPDATES
  // ==========================================================

  const updateEmergency = useCallback((id, updates) => {
    if (!id || !updates) return;

    const nextUpdates =
      typeof updates === 'function'
        ? updates
        : () => updates;

    setEmergencies((previous) =>
      previous.map((emergency) => {
        if (getEmergencyId(emergency) !== id) {
          return emergency;
        }

        return {
          ...emergency,
          ...nextUpdates(emergency),
        };
      })
    );

    setActiveEmergency((previous) => {
      if (getEmergencyId(previous) !== id) {
        return previous;
      }

      return {
        ...previous,
        ...nextUpdates(previous),
      };
    });
  }, []);

  const removeEmergency = useCallback((id) => {
    if (!id) return;

    setEmergencies((previous) =>
      previous.filter(
        (emergency) => getEmergencyId(emergency) !== id
      )
    );

    setActiveEmergency((previous) =>
      getEmergencyId(previous) === id ? null : previous
    );
  }, []);

  const setActiveById = useCallback((id) => {
    if (!id) {
      setActiveEmergency(null);
      return;
    }

    const match = emergencies.find(
      (emergency) => getEmergencyId(emergency) === id
    );

    if (match) {
      setActiveEmergency(match);
    }
  }, [emergencies]);

  // ==========================================================
  // STATUS HELPERS
  // ==========================================================

  const activeStatus = normalizeStatus(
    activeEmergency?.status
  );

  const isEmergencyActive = ACTIVE_STATUSES.includes(activeStatus);

  const isEmergencyResolved = [
    'resolved',
    'completed',
    'closed',
  ].includes(activeStatus);

  const isEmergencyCancelled = [
    'cancelled',
    'canceled',
  ].includes(activeStatus);

  // ==========================================================
  // DERIVED VALUES
  // ==========================================================

  const activeEmergencies = useMemo(() => {
    return emergencies.filter((emergency) =>
      ACTIVE_STATUSES.includes(
        normalizeStatus(emergency?.status)
      )
    );
  }, [emergencies]);

  const completedEmergencies = useMemo(() => {
    return emergencies.filter((emergency) =>
      ['resolved', 'completed', 'closed'].includes(
        normalizeStatus(emergency?.status)
      )
    );
  }, [emergencies]);

  const emergencyCount = emergencies.length;

  const activeEmergencyCount = activeEmergencies.length;

  // ==========================================================
  // CONTEXT VALUE
  // ==========================================================

  const contextValue = useMemo(() => ({
    // Main state
    activeEmergency,
    emergencies,
    activeEmergencies,
    completedEmergencies,

    // Loading
    loading,
    creating,
    fetchingEmergency,
    fetchingEmergencies,
    refreshing,

    // Errors
    error,
    createError,
    fetchError,

    // Pagination
    pagination,

    // Counts
    emergencyCount,
    activeEmergencyCount,

    // Status
    activeStatus,
    isEmergencyActive,
    isEmergencyResolved,
    isEmergencyCancelled,

    // Main operations
    createEmergency,
    fetchEmergency,
    fetchMyEmergencies,

    // Refresh operations
    refreshEmergency,
    refreshEmergencies,

    // State updates
    setActiveEmergency: updateActiveEmergency,
    updateEmergency,
    setActiveById,
    removeEmergency,

    // Cleanup
    clearActive,
    clearErrors,
    resetEmergencyState,
  }), [
    activeEmergency,
    emergencies,
    activeEmergencies,
    completedEmergencies,
    loading,
    creating,
    fetchingEmergency,
    fetchingEmergencies,
    refreshing,
    error,
    createError,
    fetchError,
    pagination,
    emergencyCount,
    activeEmergencyCount,
    activeStatus,
    isEmergencyActive,
    isEmergencyResolved,
    isEmergencyCancelled,
    createEmergency,
    fetchEmergency,
    fetchMyEmergencies,
    refreshEmergency,
    refreshEmergencies,
    updateActiveEmergency,
    updateEmergency,
    setActiveById,
    removeEmergency,
    clearActive,
    clearErrors,
    resetEmergencyState,
  ]);

  return (
    <EmergencyContext.Provider value={contextValue}>
      {children}
    </EmergencyContext.Provider>
  );
};

// ============================================================
// CUSTOM HOOK
// ============================================================

export const useEmergency = () => {
  const context = useContext(EmergencyContext);

  if (!context) {
    throw new Error(
      'useEmergency must be used within an EmergencyProvider.'
    );
  }

  return context;
};

export default EmergencyContext;

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';

import { authService } from '../services/authService';

import {
  initSocket,
  disconnectSocket,
  joinUserRoom,
} from '../services/socketService';

// ============================================================
// CONFIGURATION
// ============================================================

const TOKEN_KEY = 'ems_token';
const REFRESH_TOKEN_KEY = 'ems_refresh';

const AuthContext = createContext(null);

export const ROLE_HOME = Object.freeze({
  patient: '/dashboard',
  emt: '/emt',
  admin: '/admin',
  superadmin: '/admin',
  hospital: '/dashboard',
});

const normalizeRole = (role) => {
  if (typeof role !== 'string') return '';

  return role.trim().toLowerCase();
};

// ============================================================
// STORAGE HELPERS
// ============================================================

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Unable to access authentication storage:', error);
    return null;
  }
}

function saveSession(data) {
  if (!data?.token) {
    throw new Error('Authentication response did not contain an access token.');
  }

  try {
    localStorage.setItem(TOKEN_KEY, data.token);

    if (data.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch (error) {
    throw new Error(
      'Unable to save your session. Check your browser storage settings.'
    );
  }
}

function removeStoredSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Unable to clear authentication storage:', error);
  }
}

// ============================================================
// SOCKET HELPERS
// ============================================================

function connectUserSocket(user) {
  const userId = user?._id || user?.id;

  if (!userId) return false;

  try {
    initSocket();
    joinUserRoom(userId);

    return true;
  } catch (error) {
    // Socket failures should not invalidate a valid login.
    console.error('Unable to initialize user socket:', error);

    return false;
  }
}

function safelyDisconnectSocket() {
  try {
    disconnectSocket();
  } catch (error) {
    console.error('Unable to disconnect socket:', error);
  }
}

// ============================================================
// PROVIDER
// ============================================================

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [authError, setAuthError] = useState(null);

  // Prevent stale asynchronous requests from changing auth state.
  const requestIdRef = useRef(0);

  // Prevent state updates after unmount.
  const mountedRef = useRef(false);

  // ==========================================================
  // SAFE STATE HELPERS
  // ==========================================================

  const updateAuthState = useCallback((callback) => {
    if (mountedRef.current) {
      callback();
    }
  }, []);

  const clearAuth = useCallback(() => {
    // Invalidate pending getMe requests.
    requestIdRef.current += 1;

    removeStoredSession();

    safelyDisconnectSocket();

    updateAuthState(() => {
      setUser(null);
      setAuthError(null);
      setRefreshing(false);
      setLoading(false);
    });
  }, [updateAuthState]);

  const establishSession = useCallback((data) => {
    if (!data?.user) {
      throw new Error('Authentication response did not contain user information.');
    }

    // Save credentials before updating authenticated state.
    saveSession(data);

    // Invalidate any previous session restoration request.
    requestIdRef.current += 1;

    setUser(data.user);
    setAuthError(null);
    setRefreshing(false);
    setLoading(false);

    connectUserSocket(data.user);

    return data;
  }, []);

  // ==========================================================
  // FETCH CURRENT USER
  // ==========================================================

  const fetchMe = useCallback(async ({ silent = false } = {}) => {
    const token = getStoredToken();

    if (!token) {
      clearAuth();
      return null;
    }

    const requestId = ++requestIdRef.current;

    if (!silent) {
      updateAuthState(() => setLoading(true));
    } else {
      updateAuthState(() => setRefreshing(true));
    }

    try {
      const { data } = await authService.getMe();

      // Ignore stale requests.
      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return null;
      }

      if (!data?.user) {
        throw new Error('Unable to retrieve your account information.');
      }

      setUser(data.user);
      setAuthError(null);

      connectUserSocket(data.user);

      return data.user;
    } catch (error) {
      // Ignore errors from requests belonging to an older session.
      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return null;
      }

      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Your session has expired. Please sign in again.';

      setAuthError(message);

      // Preserve the original behavior: failed session
      // restoration clears invalid or unavailable sessions.
      removeStoredSession();
      safelyDisconnectSocket();

      setUser(null);

      return null;
    } finally {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [clearAuth, updateAuthState]);

  // ==========================================================
  // INITIAL SESSION RESTORATION
  // ==========================================================

  useEffect(() => {
    mountedRef.current = true;

    const initializeAuth = async () => {
      const token = getStoredToken();

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      await fetchMe();
    };

    initializeAuth();

    return () => {
      mountedRef.current = false;

      // Invalidate requests still running during unmount.
      requestIdRef.current += 1;
    };
  }, [fetchMe]);

  // ==========================================================
  // CROSS-TAB SESSION SYNCHRONIZATION
  // ==========================================================

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (
        event.key !== TOKEN_KEY &&
        event.key !== REFRESH_TOKEN_KEY
      ) {
        return;
      }

      // Another tab removed the access token.
      if (event.key === TOKEN_KEY && !event.newValue) {
        requestIdRef.current += 1;

        safelyDisconnectSocket();

        setUser(null);
        setAuthError(null);
        setRefreshing(false);
        setLoading(false);

        return;
      }

      // Another tab established or replaced a session.
      if (event.key === TOKEN_KEY && event.newValue) {
        fetchMe({ silent: true });
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [fetchMe]);

  // ==========================================================
  // LOGIN
  // ==========================================================

  const login = useCallback(async (credentials) => {
    if (!credentials) {
      throw new Error('Login credentials are required.');
    }

    setAuthError(null);

    try {
      const { data } = await authService.login(credentials);

      return establishSession(data);
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to sign in. Please try again.';

      setAuthError(message);

      throw error;
    }
  }, [establishSession]);

  // ==========================================================
  // REGISTER
  // ==========================================================

  const register = useCallback(async (userData) => {
    if (!userData) {
      throw new Error('Registration information is required.');
    }

    setAuthError(null);

    try {
      const { data } = await authService.register(userData);

      return establishSession(data);
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Unable to create your account. Please try again.';

      setAuthError(message);

      throw error;
    }
  }, [establishSession]);

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (error) {
      // Local logout should still work if the server is unavailable.
      console.warn('Server logout request failed:', error);
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  // ==========================================================
  // REFRESH USER
  // ==========================================================

  const refreshUser = useCallback(async () => {
    return fetchMe({ silent: true });
  }, [fetchMe]);

  // ==========================================================
  // UPDATE USER
  // ==========================================================

  const updateUser = useCallback((updates) => {
    setUser((previousUser) => {
      if (!previousUser) return previousUser;

      const nextUpdates =
        typeof updates === 'function'
          ? updates(previousUser)
          : updates;

      if (
        !nextUpdates ||
        typeof nextUpdates !== 'object' ||
        Array.isArray(nextUpdates)
      ) {
        return previousUser;
      }

      return {
        ...previousUser,
        ...nextUpdates,
      };
    });
  }, []);

  // ==========================================================
  // ROLE HELPERS
  // ==========================================================

  const hasRole = useCallback((role) => {
    if (!user) return false;

    return normalizeRole(user.role) === normalizeRole(role);
  }, [user]);

  const hasAnyRole = useCallback((roles = []) => {
    if (!user || !Array.isArray(roles)) return false;

    const currentRole = normalizeRole(user.role);

    return roles.some(
      (role) => normalizeRole(role) === currentRole
    );
  }, [user]);

  const isAdmin = useMemo(
    () => hasAnyRole(['admin', 'superadmin']),
    [hasAnyRole]
  );

  const isSuperAdmin = useMemo(
    () => hasRole('superadmin'),
    [hasRole]
  );

  const isEMT = useMemo(
    () => hasRole('emt'),
    [hasRole]
  );

  const isPatient = useMemo(
    () => hasRole('patient'),
    [hasRole]
  );

  const isHospital = useMemo(
    () => hasRole('hospital'),
    [hasRole]
  );

  // ==========================================================
  // AUTHENTICATION STATE
  // ==========================================================

  const isAuthenticated = Boolean(user);

  const role = normalizeRole(user?.role);

  const homeRoute = ROLE_HOME[role] || '/dashboard';

  // ==========================================================
  // CONTEXT VALUE
  // ==========================================================

  const contextValue = useMemo(() => ({
    // User
    user,
    role,

    // Authentication
    loading,
    refreshing,
    authError,
    isAuthenticated,

    // Convenience role flags
    isAdmin,
    isSuperAdmin,
    isEMT,
    isPatient,
    isHospital,

    // Navigation
    homeRoute,
    ROLE_HOME,

    // Authentication methods
    login,
    register,
    logout,

    // User management
    updateUser,
    refreshUser,

    // Session management
    clearAuth,

    // Role utilities
    hasRole,
    hasAnyRole,
  }), [
    user,
    role,
    loading,
    refreshing,
    authError,
    isAuthenticated,
    isAdmin,
    isSuperAdmin,
    isEMT,
    isPatient,
    isHospital,
    homeRoute,
    login,
    register,
    logout,
    updateUser,
    refreshUser,
    clearAuth,
    hasRole,
    hasAnyRole,
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// ============================================================
// AUTH HOOK
// ============================================================

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider.'
    );
  }

  return context;
};

export default AuthContext;
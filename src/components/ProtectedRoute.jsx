import { Navigate, useLocation } from 'react-router-dom';
import { useMemo } from 'react';

import { useAuth } from '../context/AuthContext';
import Loader from './Loader';

const ROLE_HOME = {
  admin: '/admin',
  superadmin: '/admin',
  emt: '/emt',
  patient: '/dashboard',
};

const DEFAULT_HOME = '/dashboard';

function normalizeRoles(roles) {
  if (!roles) return [];

  if (typeof roles === 'string') {
    return [roles.toLowerCase()];
  }

  if (Array.isArray(roles)) {
    return roles
      .filter((role) => typeof role === 'string')
      .map((role) => role.toLowerCase());
  }

  return [];
}

function normalizePermissions(permissions) {
  if (!permissions) return [];

  if (typeof permissions === 'string') {
    return [permissions];
  }

  if (Array.isArray(permissions)) {
    return permissions.filter(
      (permission) => typeof permission === 'string'
    );
  }

  return [];
}

function getRoleHome(role) {
  return ROLE_HOME[role] || DEFAULT_HOME;
}

function FullPageLoading({ loadingComponent }) {
  if (loadingComponent) {
    return loadingComponent;
  }

  return (
    <div
      className="
        flex min-h-screen items-center
        justify-center bg-ems-black
      "
      role="status"
      aria-live="polite"
      aria-label="Checking authentication"
    >
      <div className="flex flex-col items-center gap-4">
        <Loader size="lg" />

        <p className="text-sm text-ems-muted">
          Verifying your access...
        </p>
      </div>
    </div>
  );
}

function AccessDenied({ message }) {
  return (
    <div className="
      flex min-h-[60vh] items-center
      justify-center px-4
    ">
      <div className="
        w-full max-w-md rounded-2xl
        border border-ems-border
        bg-ems-dark p-8 text-center
        shadow-xl
      ">
        <div className="
          mx-auto mb-5 flex h-14 w-14
          items-center justify-center
          rounded-2xl bg-red-500/10
          text-2xl text-emergency-red
        ">
          <span aria-hidden="true">!</span>
        </div>

        <h2 className="
          text-xl font-bold text-ems-white
        ">
          Access Restricted
        </h2>

        <p className="
          mt-3 text-sm leading-relaxed
          text-ems-muted
        ">
          {message ||
            'You do not have permission to access this page.'}
        </p>
      </div>
    </div>
  );
}

/**
 * ProtectedRoute
 *
 * Props:
 * - children: Component or page to protect.
 * - roles: Allowed role or array of roles.
 * - permissions: Optional required permissions.
 * - requireAllPermissions: Require every listed permission.
 * - redirectTo: Where unauthenticated users should be redirected.
 * - unauthorizedRedirectTo: Where authenticated but unauthorized users go.
 * - loadingComponent: Optional custom loading UI.
 * - unauthorizedComponent: Optional custom access-denied UI.
 * - allowMissingRole: Allow authenticated users without a role.
 * - fallbackRoleHome: Default redirect for unauthorized users.
 * - preserveRedirect: Preserve the requested page in login state.
 * - loginState: Additional state passed to the login page.
 */
export default function ProtectedRoute({
  children,
  roles,
  permissions,
  requireAllPermissions = false,
  redirectTo = '/login',
  unauthorizedRedirectTo,
  loadingComponent,
  unauthorizedComponent,
  allowMissingRole = false,
  fallbackRoleHome,
  preserveRedirect = true,
  loginState = {},
}) {
  const { user, loading, isAuthenticated } = useAuth();

  const location = useLocation();

  const allowedRoles = useMemo(
    () => normalizeRoles(roles),
    [roles]
  );

  const requiredPermissions = useMemo(
    () => normalizePermissions(permissions),
    [permissions]
  );

  // Wait for authentication initialization.
  if (loading) {
    return (
      <FullPageLoading
        loadingComponent={loadingComponent}
      />
    );
  }

  // Check authentication.
  const authenticated = Boolean(
    isAuthenticated ?? user
  );

  if (!authenticated || !user) {
    const state = {
      ...loginState,
    };

    if (preserveRedirect) {
      state.from = location;
    }

    return (
      <Navigate
        to={redirectTo}
        state={state}
        replace
      />
    );
  }

  const currentRole =
    typeof user.role === 'string'
      ? user.role.toLowerCase()
      : '';

  // Check whether the user has a recognized role.
  if (!currentRole && !allowMissingRole) {
    return (
      <Navigate
        to={unauthorizedRedirectTo || DEFAULT_HOME}
        replace
      />
    );
  }

  // Check role access.
  const roleAllowed =
    allowedRoles.length === 0 ||
    allowedRoles.includes(currentRole);

  if (!roleAllowed) {
    const destination =
      unauthorizedRedirectTo ||
      fallbackRoleHome ||
      getRoleHome(currentRole);

    return (
      <Navigate
        to={destination}
        replace
      />
    );
  }

  // Read permissions from the authenticated user.
  const userPermissions = Array.isArray(user.permissions)
    ? user.permissions
    : [];

  // Support both string permissions and permission objects.
  const normalizedUserPermissions = userPermissions
    .map((permission) => {
      if (typeof permission === 'string') {
        return permission;
      }

      if (
        permission &&
        typeof permission === 'object' &&
        typeof permission.name === 'string'
      ) {
        return permission.name;
      }

      return null;
    })
    .filter(Boolean);

  const hasPermission = (permission) =>
    normalizedUserPermissions.includes(permission);

  // Check permission access.
  if (requiredPermissions.length > 0) {
    const permissionAllowed = requireAllPermissions
      ? requiredPermissions.every(hasPermission)
      : requiredPermissions.some(hasPermission);

    if (!permissionAllowed) {
      if (unauthorizedComponent) {
        return unauthorizedComponent;
      }

      if (unauthorizedRedirectTo) {
        return (
          <Navigate
            to={unauthorizedRedirectTo}
            replace
          />
        );
      }

      return (
        <AccessDenied
          message="Your account does not have the required permissions to access this page."
        />
      );
    }
  }

  return children;
}
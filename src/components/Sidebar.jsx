import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';

import {
  NavLink,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

import {
  FiGrid,
  FiAlertTriangle,
  FiMapPin,
  FiUsers,
  FiTruck,
  FiHeart,
  FiSettings,
  FiLogOut,
  FiActivity,
  FiBarChart2,
  FiShield,
  FiCreditCard,
  FiX,
  FiChevronsRight,
  FiRadio,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiCheckCircle,
  FiCalendar,
  FiHospital,
  FiUser,
} from 'react-icons/fi';

import toast from 'react-hot-toast';

// ============================================================
// ROLE CONFIGURATION
// ============================================================

const ROLE_LABELS = {
  patient: 'Patient',
  emt: 'Emergency Medical Technician',
  admin: 'Administrator',
  superadmin: 'Super Administrator',
  hospital: 'Hospital',
};

const ROLE_COLORS = {
  patient: 'text-blue-400 bg-blue-500/10',
  emt: 'text-cyan-400 bg-cyan-500/10',
  admin: 'text-purple-400 bg-purple-500/10',
  superadmin: 'text-red-400 bg-red-500/10',
  hospital: 'text-green-400 bg-green-500/10',
};

// ============================================================
// NAVIGATION CONFIGURATION
// ============================================================

const PATIENT_LINKS = [
  {
    to: '/dashboard',
    icon: FiGrid,
    label: 'Overview',
    end: true,
  },
  {
    to: '/emergency',
    icon: FiAlertTriangle,
    label: 'Request Emergency',
    end: true,
    highlight: true,
  },
  {
    to: '/tracking',
    icon: FiMapPin,
    label: 'Track Response',
  },
  {
    to: '/membership',
    icon: FiHeart,
    label: 'My Membership',
  },
  {
    to: '/hospitals',
    icon: FiActivity,
    label: 'Hospitals',
  },
  {
    to: '/settings',
    icon: FiSettings,
    label: 'Settings',
  },
];

const ADMIN_LINKS = [
  {
    to: '/admin',
    icon: FiBarChart2,
    label: 'Dashboard',
    end: true,
  },
  {
    to: '/admin/emergencies',
    icon: FiAlertTriangle,
    label: 'Emergencies',
    badgeKey: 'emergencies',
  },
  {
    to: '/tracking',
    icon: FiMapPin,
    label: 'Live Tracking',
  },
  {
    to: '/admin/users',
    icon: FiUsers,
    label: 'Users',
  },
  {
    to: '/admin/fleet',
    icon: FiTruck,
    label: 'Fleet',
  },
  {
    to: '/admin/hospitals',
    icon: FiActivity,
    label: 'Hospitals',
  },
  {
    to: '/admin/memberships',
    icon: FiCreditCard,
    label: 'Memberships',
  },
  {
    to: '/admin/updates',
    icon: FiRadio,
    label: 'EMS Updates',
  },
  {
    to: '/settings',
    icon: FiSettings,
    label: 'Settings',
  },
];

const EMT_LINKS = [
  {
    to: '/emt',
    icon: FiGrid,
    label: 'My Dashboard',
    end: true,
  },
  {
    to: '/emt/dispatch',
    icon: FiAlertTriangle,
    label: 'Dispatch Queue',
    badgeKey: 'assignments',
  },
  {
    to: '/hospitals',
    icon: FiHospital,
    label: 'Hospitals',
  },
  {
    to: '/settings',
    icon: FiSettings,
    label: 'Settings',
  },
];

const HOSPITAL_LINKS = [
  {
    to: '/hospital',
    icon: FiGrid,
    label: 'Dashboard',
    end: true,
  },
  {
    to: '/hospital/emergencies',
    icon: FiAlertTriangle,
    label: 'Emergency Requests',
  },
  {
    to: '/hospital/settings',
    icon: FiSettings,
    label: 'Settings',
  },
];

const ROLE_LINKS = {
  patient: PATIENT_LINKS,
  admin: ADMIN_LINKS,
  superadmin: ADMIN_LINKS,
  emt: EMT_LINKS,
  hospital: HOSPITAL_LINKS,
};

// ============================================================
// HELPERS
// ============================================================

function getInitials(user) {
  const first = user?.firstName?.trim()?.[0] || '';
  const last = user?.lastName?.trim()?.[0] || '';

  return `${first}${last}`.toUpperCase() || 'U';
}

function getFullName(user) {
  const name = [
    user?.firstName,
    user?.lastName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  return name || user?.email || 'EMS User';
}

function getUserRole(user) {
  return typeof user?.role === 'string'
    ? user.role.toLowerCase()
    : 'patient';
}

function getMembershipExpiry(expiryDate) {
  if (!expiryDate) return null;

  const date = new Date(expiryDate);

  if (Number.isNaN(date.getTime())) return null;

  return date;
}

function getMembershipState(membership) {
  if (!membership || membership.status !== 'active') {
    return null;
  }

  const expiry = getMembershipExpiry(membership.expiryDate);

  if (expiry && expiry.getTime() < Date.now()) {
    return {
      label: 'Expired',
      active: false,
      expiry,
    };
  }

  return {
    label: 'Active',
    active: true,
    expiry,
  };
}

// ============================================================
// BRAND
// ============================================================

function SidebarBrand({ onClose, collapsed = false }) {
  return (
    <div className="
      flex shrink-0 items-center
      justify-between gap-3
      border-b border-ems-border
      px-4 py-5
    ">
      <div className="flex min-w-0 items-center gap-3">
        <div className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-xl bg-emergency-red
          shadow-lg shadow-red-500/10
        ">
          <span className="
            font-display text-base
            font-bold text-white
          ">
            EMS
          </span>
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <p className="
              truncate text-sm font-bold
              leading-tight text-ems-white
            ">
              EMS Kenya
            </p>

            <p className="
              mt-1 truncate text-[10px]
              font-medium uppercase
              tracking-wider text-ems-muted
            ">
              Emergency System
            </p>
          </div>
        )}
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-lg text-ems-muted
            transition-colors
            hover:bg-ems-card hover:text-white
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-emergency-red
            md:hidden
          "
          aria-label="Close sidebar"
        >
          <FiX size={18} />
        </button>
      )}
    </div>
  );
}

// ============================================================
// NAVIGATION ITEM
// ============================================================

function SidebarNavItem({
  item,
  collapsed,
  onClose,
  badges,
}) {
  const Icon = item.icon;

  const badgeValue = item.badgeKey
    ? badges?.[item.badgeKey]
    : null;

  const hasBadge =
    badgeValue !== undefined &&
    badgeValue !== null &&
    Number(badgeValue) > 0;

  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClose}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) => `
        group relative flex items-center
        gap-3 rounded-xl px-3 py-2.5
        text-sm transition-all duration-200
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-emergency-red
        focus-visible:ring-offset-1
        focus-visible:ring-offset-ems-dark
        ${
          isActive
            ? 'border border-emergency-red/20 bg-emergency-red/15 font-semibold text-emergency-red'
            : item.highlight
              ? 'border border-emergency-red/20 bg-emergency-red/5 font-semibold text-emergency-red hover:bg-emergency-red/15'
              : 'border border-transparent text-ems-muted hover:bg-ems-card hover:text-ems-white'
        }
        ${collapsed ? 'justify-center px-2' : ''}
      `}
    >
      {({ isActive }) => (
        <>
          <Icon
            size={17}
            className={`
              shrink-0 transition-transform
              group-hover:scale-110
              ${isActive ? 'text-emergency-red' : ''}
            `}
          />

          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate">
                {item.label}
              </span>

              {hasBadge && (
                <span className="
                  min-w-[19px] rounded-full
                  bg-emergency-red px-1.5 py-0.5
                  text-center text-[10px]
                  font-bold text-white
                ">
                  {Number(badgeValue) > 99 ? '99+' : badgeValue}
                </span>
              )}

              {item.highlight && (
                <FiChevronsRight
                  size={15}
                  className="
                    shrink-0 transition-transform
                    group-hover:translate-x-1
                  "
                />
              )}
            </>
          )}

          {collapsed && hasBadge && (
            <span className="
              absolute right-1 top-1
              h-2 w-2 rounded-full
              bg-emergency-red
            " />
          )}
        </>
      )}
    </NavLink>
  );
}

// ============================================================
// MEMBERSHIP STATUS
// ============================================================

function MembershipCard({ membership, collapsed }) {
  const state = getMembershipState(membership);

  if (!state) return null;

  if (collapsed) {
    return (
      <div
        className="
          mx-3 mb-3 flex justify-center
          rounded-xl border border-green-500/20
          bg-green-500/5 p-3
        "
        title={`${membership.type || 'Membership'} plan: ${state.label}`}
      >
        <FiShield
          size={18}
          className={
            state.active
              ? 'text-green-400'
              : 'text-yellow-400'
          }
        />
      </div>
    );
  }

  return (
    <div className="
      mx-3 mb-3 rounded-xl
      border border-green-500/20
      bg-green-500/5 p-3
    ">
      <div className="flex items-center gap-2">
        <FiShield
          size={14}
          className={
            state.active
              ? 'shrink-0 text-green-400'
              : 'shrink-0 text-yellow-400'
          }
        />

        <p className={`
          truncate text-xs font-semibold
          ${
            state.active
              ? 'text-green-400'
              : 'text-yellow-400'
          }
        `}>
          {(membership.type || 'Membership').replaceAll('_', ' ')} Plan
        </p>
      </div>

      <div className="mt-2 flex items-center gap-2">
        {state.active ? (
          <FiCheckCircle
            size={12}
            className="shrink-0 text-green-400"
          />
        ) : (
          <FiClock
            size={12}
            className="shrink-0 text-yellow-400"
          />
        )}

        <p className="text-[11px] text-ems-muted">
          {state.label}
        </p>
      </div>

      {state.expiry && (
        <p className="
          mt-1 flex items-center gap-1.5
          text-[10px] text-ems-muted
        ">
          <FiCalendar size={11} />
          Expires {state.expiry.toLocaleDateString('en-KE')}
        </p>
      )}
    </div>
  );
}

// ============================================================
// USER PROFILE FOOTER
// ============================================================

function UserFooter({
  user,
  role,
  collapsed,
  onLogout,
  loggingOut,
}) {
  return (
    <div className="
      shrink-0 border-t border-ems-border p-3
    ">
      <div className={`
        mb-3 flex items-center gap-3
        ${collapsed ? 'justify-center' : 'px-2'}
      `}>
        <div className="
          flex h-9 w-9 shrink-0
          items-center justify-center
          rounded-xl bg-emergency-red
          text-xs font-bold text-white
        ">
          {getInitials(user)}
        </div>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="
              truncate text-xs font-semibold
              text-ems-white
            ">
              {getFullName(user)}
            </p>

            <p className="
              mt-0.5 truncate text-[10px]
              text-ems-muted
            ">
              {ROLE_LABELS[role] || 'EMS User'}
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onLogout}
        disabled={loggingOut}
        title={collapsed ? 'Sign Out' : undefined}
        className={`
          flex w-full items-center
          gap-2 rounded-xl px-3 py-2.5
          text-xs font-semibold
          text-ems-muted transition-colors
          hover:bg-red-500/5 hover:text-red-400
          disabled:cursor-not-allowed
          disabled:opacity-50
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-red-500
          ${collapsed ? 'justify-center' : ''}
        `}
      >
        {loggingOut ? (
          <span className="
            h-3.5 w-3.5 shrink-0
            animate-spin rounded-full
            border-2 border-ems-muted
            border-t-red-400
          " />
        ) : (
          <FiLogOut size={15} className="shrink-0" />
        )}

        {!collapsed && (
          <span>
            {loggingOut ? 'Signing out...' : 'Sign Out'}
          </span>
        )}
      </button>
    </div>
  );
}

// ============================================================
// SIDEBAR CONTENT
// ============================================================

function SidebarContent({
  onClose,
  collapsed = false,
  onToggleCollapse,
  badges,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);

  const role = getUserRole(user);

  const links = ROLE_LINKS[role] || PATIENT_LINKS;

  const membership = useMemo(
    () => getMembershipState(user?.membership),
    [user?.membership]
  );

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();

      toast.success('Signed out successfully');

      onClose?.();

      navigate('/', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);

      toast.error(
        error?.response?.data?.message ||
        'Unable to sign out. Please try again.'
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SidebarBrand
        onClose={onClose}
        collapsed={collapsed}
      />

      {/* Emergency shortcut */}
      {role === 'patient' && (
        <div className={`
          shrink-0 pt-4
          ${collapsed ? 'px-3' : 'px-3'}
        `}>
          <NavLink
            to="/emergency"
            onClick={onClose}
            title={collapsed ? 'Request Emergency' : undefined}
            className={`
              group flex items-center
              gap-2.5 rounded-xl
              border border-emergency-red/30
              bg-emergency-red/10
              py-3 text-sm font-semibold
              text-emergency-red
              transition-all
              hover:border-emergency-red
              hover:bg-emergency-red
              hover:text-white
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-red-500
              ${collapsed ? 'justify-center px-2' : 'px-4'}
            `}
          >
            <FiAlertTriangle size={17} className="shrink-0" />

            {!collapsed && (
              <>
                <span className="min-w-0 flex-1">
                  Request Emergency
                </span>

                <FiChevronsRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </>
            )}
          </NavLink>
        </div>
      )}

      {/* Navigation */}
      <nav
        aria-label="Sidebar navigation"
        className="
          min-h-0 flex-1 space-y-1
          overflow-y-auto overscroll-contain
          px-3 py-4
        "
      >
        {!collapsed && (
          <p className="
            mb-3 px-3 text-[10px]
            font-bold uppercase
            tracking-[0.15em]
            text-ems-muted/60
          ">
            Main Menu
          </p>
        )}

        {links.map((item) => (
          <SidebarNavItem
            key={item.to}
            item={item}
            collapsed={collapsed}
            onClose={onClose}
            badges={badges}
          />
        ))}
      </nav>

      {/* Membership */}
      {role === 'patient' && membership && (
        <MembershipCard
          membership={user?.membership}
          collapsed={collapsed}
        />
      )}

      {/* Footer */}
      <UserFooter
        user={user}
        role={role}
        collapsed={collapsed}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      {/* Desktop collapse toggle */}
      {onToggleCollapse && (
        <div className="
          hidden shrink-0 border-t
          border-ems-border p-2 md:block
        ">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="
              flex w-full items-center
              justify-center gap-2
              rounded-lg py-2
              text-xs font-medium
              text-ems-muted
              transition-colors
              hover:bg-ems-card hover:text-white
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-red-500
            "
            aria-label={
              collapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            }
            title={
              collapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            }
          >
            {collapsed ? (
              <FiChevronRight size={17} />
            ) : (
              <>
                <FiChevronLeft size={17} />
                Collapse sidebar
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MAIN SIDEBAR
// ============================================================

export default function Sidebar({
  mobileOpen = false,
  onClose,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  badges = {},
  width = 256,
}) {
  const drawerRef = useRef(null);

  const location = useLocation();

  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const collapsed =
    controlledCollapsed ?? internalCollapsed;

  const setCollapsed = (value) => {
    const nextValue =
      typeof value === 'function'
        ? value(collapsed)
        : value;

    setInternalCollapsed(nextValue);
    onCollapsedChange?.(nextValue);
  };

  // Close the mobile drawer when the route changes.
  useEffect(() => {
    onClose?.();
  }, [location.pathname, onClose]);

  // Escape closes the mobile drawer.
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onClose]);

  // Lock background scrolling while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  // Close the drawer when clicking outside it.
  useEffect(() => {
    if (!mobileOpen) return;

    const handleOutsideClick = (event) => {
      if (
        drawerRef.current &&
        !drawerRef.current.contains(event.target)
      ) {
        onClose?.();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [mobileOpen, onClose]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="
          hidden min-h-screen
          shrink-0 flex-col
          border-r border-ems-border
          bg-ems-dark transition-[width]
          duration-200 md:flex
        "
        style={{
          width: collapsed ? 76 : width,
        }}
        aria-label="Desktop sidebar"
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() =>
            setCollapsed((previous) => !previous)
          }
          badges={badges}
        />
      </aside>

      {/* Mobile backdrop */}
      <div
        className={`
          fixed inset-0 z-40
          bg-black/70 backdrop-blur-sm
          transition-opacity duration-300
          md:hidden
          ${
            mobileOpen
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
          }
        `}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Mobile drawer */}
      <aside
        ref={drawerRef}
        className={`
          fixed left-0 top-0 z-50
          flex h-[100dvh] w-72
          max-w-[85vw] flex-col
          border-r border-ems-border
          bg-ems-dark shadow-2xl
          transition-transform duration-300
          ease-in-out md:hidden
          ${
            mobileOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }
        `}
        aria-label="Mobile navigation"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <SidebarContent
          onClose={onClose}
          badges={badges}
        />
      </aside>
    </>
  );
}
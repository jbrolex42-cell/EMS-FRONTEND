import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  NavLink,
} from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import {
  FiMenu,
  FiX,
  FiPhone,
  FiUser,
  FiLogOut,
  FiSettings,
  FiChevronDown,
  FiLayout,
  FiShield,
  FiActivity,
  FiHeart,
  FiAlertCircle,
} from 'react-icons/fi';

import { FaWhatsapp } from 'react-icons/fa';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/membership', label: 'Membership' },
  { to: '/hospitals', label: 'Hospitals' },
];

const ROLE_DASHBOARDS = {
  admin: {
    label: 'Admin Panel',
    to: '/admin',
    Icon: FiShield,
  },
  superadmin: {
    label: 'Admin Panel',
    to: '/admin',
    Icon: FiShield,
  },
  emt: {
    label: 'EMT Panel',
    to: '/emt',
    Icon: FiActivity,
  },
};

const CONTACT = {
  phone: '0757 751 980',
  phoneHref: 'tel:+254757751980',
  ussd: '*888#',
  whatsapp: 'https://wa.me/254757751980',
};

function getInitials(user) {
  const firstName = user?.firstName?.trim() || '';
  const lastName = user?.lastName?.trim() || '';

  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`;

  return initials.toUpperCase() || 'U';
}

function getDisplayName(user) {
  const name = [
    user?.firstName,
    user?.lastName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim();

  return name || user?.email || 'My Account';
}

function isPathActive(pathname, path, end = false) {
  if (end || path === '/') {
    return pathname === path;
  }

  return pathname === path || pathname.startsWith(`${path}/`);
}

function NavLinkItem({ link, onClick }) {
  return (
    <NavLink
      to={link.to}
      end={link.end}
      onClick={onClick}
      className={({ isActive }) => `
        relative flex items-center
        py-2 text-sm font-semibold
        transition-colors duration-200
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-red-500
        focus-visible:ring-offset-4
        ${
          isActive
            ? 'text-red-600'
            : 'text-slate-600 hover:text-red-600'
        }
      `}
    >
      {({ isActive }) => (
        <>
          {link.label}

          {isActive && (
            <span className="
              absolute -bottom-1 left-0
              h-0.5 w-full rounded-full
              bg-red-600
            " />
          )}
        </>
      )}
    </NavLink>
  );
}

function EmergencyContactBar() {
  return (
    <div className="
      w-full bg-red-600 px-3 py-2
      text-white sm:px-4
    ">
      <div className="
        mx-auto flex max-w-7xl
        flex-wrap items-center
        justify-center gap-x-3 gap-y-1
        text-center text-[11px]
        font-medium sm:text-xs
      ">
        <div className="flex items-center gap-2">
          <FiPhone size={14} />

          <span>Emergency Contact:</span>

          <a
            href={CONTACT.phoneHref}
            className="
              font-bold text-white
              underline-offset-2
              hover:text-red-100 hover:underline
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-white
            "
          >
            {CONTACT.phone}
          </a>
        </div>

        <span
          aria-hidden="true"
          className="hidden text-red-200 sm:inline"
        >
          |
        </span>

        <div className="flex items-center gap-2">
          <span>USSD:</span>

          <strong className="font-bold">
            {CONTACT.ussd}
          </strong>
        </div>

        <a
          href={CONTACT.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="
            inline-flex items-center gap-1
            font-semibold text-white
            transition-colors
            hover:text-red-100
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-white
          "
          aria-label="Contact EMS Kenya on WhatsApp"
        >
          <FaWhatsapp size={14} />
          WhatsApp
        </a>
      </div>
    </div>
  );
}

function BrandLogo({ onClick }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="EMS Kenya home"
      className="
        group flex min-w-0 shrink-0
        items-center gap-3 rounded-lg
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-red-500
        focus-visible:ring-offset-4
      "
    >
      <div className="
        flex h-10 w-10 shrink-0
        items-center justify-center
        rounded-xl bg-red-600
        shadow-sm transition-transform
        duration-200 group-hover:scale-105
      ">
        <span className="
          font-display text-lg
          font-bold text-white
        ">
          EMS
        </span>
      </div>

      <div className="min-w-0">
        <div className="
          truncate text-sm font-bold
          leading-tight text-slate-900
        ">
          Emergency Medical
        </div>

        <div className="
          mt-0.5 truncate text-xs
          font-medium text-slate-500
        ">
          Kenya Emergency System
        </div>
      </div>
    </Link>
  );
}

function UserAvatar({ user, size = 'md' }) {
  const dimensions = {
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
  };

  return (
    <div className={`
      flex shrink-0 items-center justify-center
      rounded-xl bg-red-600 font-bold text-white
      ${dimensions[size] || dimensions.md}
    `}>
      {getInitials(user)}
    </div>
  );
}

function AccountDropdown({
  user,
  open,
  setOpen,
  onLogout,
  loggingOut,
  onNavigate,
}) {
  const dropdownRef = useRef(null);

  const dashboard = ROLE_DASHBOARDS[user?.role];

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open, setOpen]);

  const dropdownLinks = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      Icon: FiLayout,
    },
    ...(dashboard ? [dashboard] : []),
    {
      to: '/settings',
      label: 'Settings',
      Icon: FiSettings,
    },
  ];

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="account-dropdown"
        className="
          flex items-center gap-2
          rounded-xl border border-slate-200
          bg-white px-3 py-2
          transition-all duration-200
          hover:border-red-300 hover:bg-slate-50
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-red-500
        "
      >
        <UserAvatar user={user} size="sm" />

        <span className="
          max-w-28 truncate text-sm
          font-semibold text-slate-800
        ">
          {user?.firstName || 'Account'}
        </span>

        <FiChevronDown
          size={15}
          className={`
            text-slate-500 transition-transform
            ${open ? 'rotate-180' : ''}
          `}
        />
      </button>

      {open && (
        <div
          id="account-dropdown"
          role="menu"
          aria-label="Account menu"
          className="
            absolute right-0 top-full z-[60]
            mt-3 w-64 overflow-hidden
            rounded-2xl border border-slate-200
            bg-white shadow-xl
            animate-in fade-in slide-in-from-top-2
            duration-150
          "
        >
          {/* User information */}
          <div className="
            border-b border-slate-100
            bg-slate-50 px-4 py-4
          ">
            <div className="flex items-center gap-3">
              <UserAvatar user={user} size="lg" />

              <div className="min-w-0">
                <p className="
                  truncate text-sm font-bold
                  text-slate-900
                ">
                  {getDisplayName(user)}
                </p>

                <p className="
                  mt-0.5 truncate text-xs
                  text-slate-500
                ">
                  {user?.email || 'EMS Kenya account'}
                </p>

                {user?.role && (
                  <span className="
                    mt-2 inline-flex rounded-full
                    bg-red-100 px-2 py-0.5
                    text-[10px] font-bold uppercase
                    tracking-wide text-red-700
                  ">
                    {user.role}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Account navigation */}
          <div className="p-2">
            {dropdownLinks.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                }}
                className="
                  flex items-center gap-3
                  rounded-xl px-3 py-3
                  text-sm font-medium
                  text-slate-600
                  transition-colors
                  hover:bg-red-50 hover:text-red-600
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-red-500
                "
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
          </div>

          <div className="mx-3 border-t border-slate-100" />

          {/* Logout */}
          <div className="p-2">
            <button
              type="button"
              role="menuitem"
              onClick={onLogout}
              disabled={loggingOut}
              className="
                flex w-full items-center gap-3
                rounded-xl px-3 py-3
                text-left text-sm font-semibold
                text-red-600 transition-colors
                hover:bg-red-50
                disabled:cursor-not-allowed
                disabled:opacity-60
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-red-500
              "
            >
              <FiLogOut size={17} />

              {loggingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GuestActions({ onNavigate }) {
  return (
    <div className="flex items-center gap-4">
      <Link
        to="/login"
        onClick={onNavigate}
        className="
          text-sm font-semibold
          text-slate-600 transition-colors
          hover:text-red-600
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-red-500
        "
      >
        Sign In
      </Link>

      <Link
        to="/register"
        onClick={onNavigate}
        className="
          inline-flex min-h-10
          items-center justify-center
          gap-2 rounded-xl bg-red-600
          px-5 py-2.5 text-sm font-bold
          text-white shadow-sm
          transition-all duration-200
          hover:-translate-y-0.5
          hover:bg-red-700 hover:shadow-md
          active:scale-95
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-red-500
          focus-visible:ring-offset-2
        "
      >
        Get Started
        <FiHeart size={15} />
      </Link>
    </div>
  );
}

function MobileMenu({
  open,
  isAuthenticated,
  user,
  onClose,
  onLogout,
  loggingOut,
}) {
  if (!open) return null;

  const dashboard = ROLE_DASHBOARDS[user?.role];

  return (
    <div className="
      max-h-[calc(100vh-100px)]
      overflow-y-auto border-t
      border-slate-200 bg-white
      px-4 py-5 shadow-lg md:hidden
    ">
      {/* Main links */}
      <nav aria-label="Mobile navigation" className="space-y-1">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            onClick={onClose}
            className={({ isActive }) => `
              block rounded-xl px-4 py-3
              text-sm font-semibold
              transition-colors
              ${
                isActive
                  ? 'bg-red-50 text-red-600'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-red-600'
              }
            `}
          >
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="
        mt-4 space-y-2 border-t
        border-slate-200 pt-4
      ">
        {isAuthenticated ? (
          <>
            {/* User profile */}
            <div className="
              mb-3 flex items-center gap-3
              rounded-xl bg-slate-50 p-3
            ">
              <UserAvatar user={user} size="md" />

              <div className="min-w-0">
                <p className="
                  truncate text-sm font-bold
                  text-slate-900
                ">
                  {getDisplayName(user)}
                </p>

                <p className="
                  truncate text-xs text-slate-500
                ">
                  {user?.email || 'EMS Kenya account'}
                </p>
              </div>
            </div>

            <Link
              to="/dashboard"
              onClick={onClose}
              className="
                flex items-center gap-3
                rounded-xl px-4 py-3
                text-sm font-semibold
                text-slate-700 hover:bg-slate-50
              "
            >
              <FiLayout size={17} />
              Dashboard
            </Link>

            {dashboard && (
              <Link
                to={dashboard.to}
                onClick={onClose}
                className="
                  flex items-center gap-3
                  rounded-xl px-4 py-3
                  text-sm font-semibold
                  text-slate-700 hover:bg-slate-50
                "
              >
                <dashboard.Icon size={17} />
                {dashboard.label}
              </Link>
            )}

            <Link
              to="/settings"
              onClick={onClose}
              className="
                flex items-center gap-3
                rounded-xl px-4 py-3
                text-sm font-semibold
                text-slate-700 hover:bg-slate-50
              "
            >
              <FiSettings size={17} />
              Settings
            </Link>

            <button
              type="button"
              onClick={onLogout}
              disabled={loggingOut}
              className="
                flex w-full items-center gap-3
                rounded-xl px-4 py-3
                text-left text-sm font-semibold
                text-red-600 hover:bg-red-50
                disabled:opacity-60
              "
            >
              <FiLogOut size={17} />
              {loggingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              onClick={onClose}
              className="
                block rounded-xl border
                border-slate-200 px-4 py-3
                text-center text-sm font-semibold
                text-slate-700 hover:bg-slate-50
              "
            >
              Sign In
            </Link>

            <Link
              to="/register"
              onClick={onClose}
              className="
                block rounded-xl bg-red-600
                px-4 py-3 text-center
                text-sm font-bold text-white
                hover:bg-red-700
              "
            >
              Get Started
            </Link>
          </>
        )}
      </div>

      {/* Mobile emergency contact */}
      <div className="
        mt-5 rounded-2xl border
        border-red-100 bg-red-50 p-4
      ">
        <div className="
          mb-2 flex items-center gap-2
          text-xs font-bold uppercase
          tracking-wider text-red-700
        ">
          <FiAlertCircle size={15} />
          Emergency Assistance
        </div>

        <a
          href={CONTACT.phoneHref}
          className="
            flex items-center gap-2
            text-sm font-bold text-red-700
          "
        >
          <FiPhone size={15} />
          {CONTACT.phone}
        </a>

        <a
          href={CONTACT.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="
            mt-3 flex items-center gap-2
            text-sm font-semibold text-green-700
          "
        >
          <FaWhatsapp size={16} />
          Contact on WhatsApp
        </a>
      </div>
    </div>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { user, logout, isAuthenticated } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const closeMenus = useCallback(() => {
    setOpen(false);
    setDropdownOpen(false);
  }, []);

  // Close menus after route changes.
  useEffect(() => {
    closeMenus();
  }, [location.pathname, closeMenus]);

  // Close mobile navigation with Escape.
  useEffect(() => {
    if (!open) return;

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  // Prevent background scrolling while mobile menu is open.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Logout safely.
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await logout();

      closeMenus();
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="
      fixed inset-x-0 top-0 z-50
      w-full border-b border-slate-200
      bg-white/95 shadow-sm
      backdrop-blur-xl
    ">
      <EmergencyContactBar />

      <div className="
        mx-auto w-full max-w-7xl
        px-4 sm:px-6 lg:px-8
      ">
        <div className="
          flex h-16 items-center
          justify-between gap-4
        ">
          {/* Brand */}
          <BrandLogo onClick={closeMenus} />

          {/* Desktop navigation */}
          <nav
            aria-label="Main navigation"
            className="
              hidden items-center gap-7
              md:flex lg:gap-8
            "
          >
            {NAV_LINKS.map((link) => (
              <NavLinkItem
                key={link.to}
                link={link}
                onClick={closeMenus}
              />
            ))}
          </nav>

          {/* Desktop authentication */}
          <div className="
            hidden shrink-0 items-center
            gap-3 md:flex
          ">
            {isAuthenticated ? (
              <AccountDropdown
                user={user}
                open={dropdownOpen}
                setOpen={setDropdownOpen}
                onLogout={handleLogout}
                loggingOut={loggingOut}
                onNavigate={closeMenus}
              />
            ) : (
              <GuestActions onNavigate={closeMenus} />
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => {
              setOpen((previous) => !previous);
              setDropdownOpen(false);
            }}
            className="
              flex h-10 w-10 shrink-0
              items-center justify-center
              rounded-xl border border-slate-200
              bg-white text-slate-700
              transition-colors
              hover:border-red-200 hover:bg-red-50
              hover:text-red-600
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-red-500
              md:hidden
            "
            aria-label={
              open ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={open}
            aria-controls="mobile-navigation"
          >
            {open ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <div id="mobile-navigation">
        <MobileMenu
          open={open}
          isAuthenticated={isAuthenticated}
          user={user}
          onClose={closeMenus}
          onLogout={handleLogout}
          loggingOut={loggingOut}
        />
      </div>
    </header>
  );
}
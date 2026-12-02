import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";

import {
  Link,
  useLocation,
} from "react-router-dom";

import Sidebar from "../components/Sidebar";
import NotificationPanel from "../components/NotificationPanel";

import { useNotifications } from "../hooks/useNotifications";
import { useAuth } from "../context/AuthContext";

import {
  FiBell,
  FiMenu,
  FiAlertTriangle,
  FiX,
  FiMaximize2,
  FiMinimize2,
  FiHome,
  FiChevronRight,
  FiRefreshCw,
  FiWifi,
  FiWifiOff,
} from "react-icons/fi";

const getInitials = (user) => {
  const first = user?.firstName?.trim()?.[0] || "";
  const last = user?.lastName?.trim()?.[0] || "";

  return `${first}${last}`.toUpperCase() || "U";
};

const formatRole = (role) => {
  if (!role) return "User";

  return String(role)
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

const getPageName = (pathname) => {
  if (!pathname || pathname === "/") return "Dashboard";

  const segments = pathname
    .split("/")
    .filter(Boolean);

  const lastSegment = segments[segments.length - 1];

  return lastSegment
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
};

export default function DashboardLayout({
  children,
  title = "",
  breadcrumbs,
  headerActions,
  showBreadcrumbs = true,
  showEmergencyButton = true,
  showNotifications = true,
  showUserInfo = true,
  showConnectionStatus = true,
  allowFullscreen = true,
  contentClassName = "",
  mainClassName = "",
  headerClassName = "",
  className = "",
  fullWidth = false,
  onRefresh,
}) {
  const { user, loading: authLoading } = useAuth();

  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  const notificationRef = useRef(null);
  const menuButtonRef = useRef(null);
  const mainRef = useRef(null);

  const {
    notifications,
    unreadCount,
    loading: notificationsLoading,
    panelOpen,
    togglePanel,
    setPanelOpen,
    markRead,
    clearAll,
    refresh,
  } = useNotifications();

  const isPatient = user?.role === "patient";

  const displayName = useMemo(() => {
    const name = [
      user?.firstName,
      user?.lastName,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    return name || user?.name || "User";
  }, [user]);

  const pageTitle = title || getPageName(location.pathname);

  const notificationLabel = useMemo(() => {
    if (!unreadCount) return "Notifications";

    return `Notifications, ${unreadCount} unread`;
  }, [unreadCount]);

  const breadcrumbItems = useMemo(() => {
    if (breadcrumbs) {
      return breadcrumbs;
    }

    const segments = location.pathname
      .split("/")
      .filter(Boolean);

    return segments.map((segment, index) => ({
      label: segment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase()),
      to: `/${segments.slice(0, index + 1).join("/")}`,
    }));
  }, [breadcrumbs, location.pathname]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      refresh?.();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refresh]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!panelOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setPanelOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setPanelOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [panelOpen, setPanelOpen]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error(
        "[DashboardLayout] Fullscreen error:",
        error
      );
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    try {
      await Promise.all([
        refresh?.(),
        onRefresh?.(),
      ]);
    } catch (error) {
      console.error(
        "[DashboardLayout] Refresh failed:",
        error
      );
    }
  }, [refresh, onRefresh]);

  const closeSidebar = useCallback(() => {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  const closeNotifications = useCallback(() => {
    setPanelOpen(false);
  }, [setPanelOpen]);

  return (
    <div
      className={`
        flex
        min-h-screen
        w-full
        overflow-x-hidden
        bg-slate-50
        text-slate-800
        ${className}
      `}
    >

      {!isFullscreen && (
        <Sidebar
          mobileOpen={sidebarOpen}
          onClose={closeSidebar}
        />
      )}

      <div
        className={`
          flex
          min-h-screen
          min-w-0
          flex-1
          flex-col
          overflow-hidden
          bg-slate-50
          ${isFullscreen ? "w-full" : ""}
        `}
      >

        <header
          className={`
            sticky
            top-0
            z-30
            flex
            min-h-14
            w-full
            flex-shrink-0
            items-center
            justify-between
            gap-3
            border-b
            border-slate-200
            bg-white/95
            px-4
            py-2
            backdrop-blur-md
            md:min-h-16
            md:px-6
            ${headerClassName}
          `}
        >

          <div className="flex min-w-0 flex-1 items-center gap-3">
            {!isFullscreen && (
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="
                  flex
                  h-10
                  w-10
                  flex-shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  text-slate-600
                  transition-colors
                  hover:border-red-200
                  hover:bg-red-50
                  hover:text-red-600
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-red-500
                  md:hidden
                "
                aria-label="Open navigation menu"
                aria-expanded={sidebarOpen}
              >
                <FiMenu size={19} />
              </button>
            )}

            <div className="min-w-0 flex-1">
              <h1 className="
                truncate
                text-base
                font-bold
                text-slate-900
                md:text-lg
              ">
                {pageTitle}
              </h1>

              {showBreadcrumbs && breadcrumbItems.length > 0 && (
                <nav
                  aria-label="Breadcrumb"
                  className="
                    mt-1
                    hidden
                    items-center
                    gap-1
                    overflow-hidden
                    text-xs
                    text-slate-500
                    sm:flex
                  "
                >
                  <Link
                    to="/"
                    className="flex-shrink-0 hover:text-red-600"
                    aria-label="Home"
                  >
                    <FiHome size={12} />
                  </Link>

                  {breadcrumbItems.map((item, index) => {
                    const isLast =
                      index === breadcrumbItems.length - 1;

                    return (
                      <div
                        key={`${item.to || item.label}-${index}`}
                        className="flex min-w-0 items-center gap-1"
                      >
                        <FiChevronRight
                          size={12}
                          className="flex-shrink-0"
                        />

                        {item.to && !isLast ? (
                          <Link
                            to={item.to}
                            className="
                              truncate
                              transition-colors
                              hover:text-red-600
                            "
                          >
                            {item.label}
                          </Link>
                        ) : (
                          <span
                            className={`
                              truncate
                              ${isLast ? "font-medium text-slate-700" : ""}
                            `}
                            aria-current={isLast ? "page" : undefined}
                          >
                            {item.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </nav>
              )}
            </div>
          </div>

          <div className="
            flex
            flex-shrink-0
            items-center
            gap-2
            md:gap-3
          ">

            {showConnectionStatus && (
              <div
                className={`
                  hidden
                  items-center
                  gap-1.5
                  rounded-lg
                  px-2
                  py-1.5
                  text-xs
                  font-medium
                  sm:flex
                  ${
                    isOnline
                      ? "bg-green-50 text-green-700"
                      : "bg-red-50 text-red-600"
                  }
                `}
                title={
                  isOnline
                    ? "Internet connection available"
                    : "You are offline"
                }
                role="status"
                aria-live="polite"
              >
                {isOnline ? (
                  <FiWifi size={13} />
                ) : (
                  <FiWifiOff size={13} />
                )}

                <span>
                  {isOnline ? "Online" : "Offline"}
                </span>
              </div>
            )}

            {onRefresh && (
              <button
                type="button"
                onClick={handleRefresh}
                className="
                  flex
                  h-10
                  w-10
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  text-slate-600
                  transition-colors
                  hover:bg-slate-50
                  hover:text-slate-900
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-red-500
                "
                title="Refresh dashboard"
                aria-label="Refresh dashboard"
              >
                <FiRefreshCw size={16} />
              </button>
            )}

            {showEmergencyButton && isPatient && (
              <Link
                to="/emergency"
                className="
                  flex
                  items-center
                  gap-1.5
                  rounded-xl
                  bg-red-600
                  px-3
                  py-2
                  text-xs
                  font-bold
                  text-white
                  shadow-sm
                  transition-all
                  hover:bg-red-700
                  active:scale-95
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-offset-2
                  focus-visible:outline-red-500
                  md:hidden
                "
              >
                <FiAlertTriangle size={14} />
                SOS
              </Link>
            )}

            {showNotifications && (
              <div
                ref={notificationRef}
                className="relative"
              >
                <button
                  type="button"
                  onClick={togglePanel}
                  className={`
                    relative
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-xl
                    border
                    transition-colors
                    focus-visible:outline
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-red-500
                    ${
                      panelOpen
                        ? "border-red-200 bg-red-50 text-red-600"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                    }
                  `}
                  aria-label={notificationLabel}
                  aria-expanded={panelOpen}
                  aria-haspopup="dialog"
                >
                  <FiBell size={18} />

                  {unreadCount > 0 && (
                    <span
                      className="
                        absolute
                        -right-1
                        -top-1
                        flex
                        h-4
                        min-w-4
                        items-center
                        justify-center
                        rounded-full
                        border-2
                        border-white
                        bg-red-600
                        px-1
                        text-[9px]
                        font-bold
                        leading-none
                        text-white
                      "
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {panelOpen && (
                  <NotificationPanel
                    notifications={notifications}
                    loading={notificationsLoading}
                    unreadCount={unreadCount}
                    userRole={user?.role}
                    onClose={closeNotifications}
                    onMarkRead={markRead}
                    onClearAll={clearAll}
                    onRefresh={refresh}
                  />
                )}
              </div>
            )}

            {allowFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="
                  hidden
                  h-10
                  w-10
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  text-slate-600
                  transition-colors
                  hover:bg-slate-50
                  hover:text-slate-900
                  focus-visible:outline
                  focus-visible:outline-2
                  focus-visible:outline-red-500
                  lg:flex
                "
                aria-label={
                  isFullscreen
                    ? "Exit fullscreen"
                    : "Enter fullscreen"
                }
                title={
                  isFullscreen
                    ? "Exit fullscreen"
                    : "Fullscreen"
                }
              >
                {isFullscreen ? (
                  <FiMinimize2 size={16} />
                ) : (
                  <FiMaximize2 size={16} />
                )}
              </button>
            )}

            {showUserInfo && (
              <div className="
                hidden
                items-center
                gap-2
                border-l
                border-slate-200
                pl-3
                sm:flex
              ">
                <div className="
                  flex
                  h-9
                  w-9
                  flex-shrink-0
                  items-center
                  justify-center
                  rounded-full
                  bg-red-50
                  text-xs
                  font-bold
                  text-red-600
                ">
                  {getInitials(user)}
                </div>

                <div className="max-w-36 text-right">
                  <p className="
                    truncate
                    text-sm
                    font-semibold
                    leading-tight
                    text-slate-900
                  ">
                    {authLoading ? "Loading..." : displayName}
                  </p>

                  <p className="
                    mt-0.5
                    truncate
                    text-xs
                    capitalize
                    text-slate-500
                  ">
                    {formatRole(user?.role)}
                  </p>
                </div>
              </div>
            )}

            {showUserInfo && (
              <div
                className="
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-full
                  bg-red-50
                  text-xs
                  font-bold
                  text-red-600
                  sm:hidden
                "
                title={displayName}
                aria-label={`Signed in as ${displayName}`}
              >
                {getInitials(user)}
              </div>
            )}
          </div>
        </header>

        {sidebarOpen && (
          <button
            type="button"
            onClick={closeSidebar}
            className="
              fixed
              inset-0
              z-40
              cursor-default
              bg-black/40
              md:hidden
            "
            aria-label="Close navigation menu"
          >
            <span className="sr-only">Close menu</span>
          </button>
        )}

        <main
          ref={mainRef}
          id="dashboard-content"
          tabIndex={-1}
          className={`
            min-h-0
            min-w-0
            flex-1
            overflow-x-hidden
            overflow-y-auto
            bg-slate-50
            p-4
            text-slate-800
            focus:outline-none
            md:p-6
            ${fullWidth ? "w-full" : ""}
            ${contentClassName}
            ${mainClassName}
          `}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';

import {
  FiBell,
  FiX,
  FiCheck,
  FiCheckCircle,
  FiTrash2,
  FiRefreshCw,
  FiAlertTriangle,
  FiUser,
  FiTruck,
  FiActivity,
  FiAlertCircle,
  FiInfo,
  FiCreditCard,
  FiSearch,
  FiFilter,
  FiChevronDown,
  FiExternalLink,
} from 'react-icons/fi';

import { timeAgo } from '../utils/formatTime';

const TYPE_META = {
  new_emergency: {
    icon: FiAlertTriangle,
    color: '#FF3B30',
    bg: 'bg-red-500/10',
    label: 'Emergency',
  },

  emergency_dispatched: {
    icon: FiTruck,
    color: '#3B82F6',
    bg: 'bg-blue-500/10',
    label: 'Dispatch',
  },

  ambulance_arrived: {
    icon: FiCheckCircle,
    color: '#22C55E',
    bg: 'bg-green-500/10',
    label: 'Arrived',
  },

  emergency_resolved: {
    icon: FiCheckCircle,
    color: '#10B981',
    bg: 'bg-green-500/10',
    label: 'Resolved',
  },

  emergency_update: {
    icon: FiActivity,
    color: '#F59E0B',
    bg: 'bg-yellow-500/10',
    label: 'Update',
  },

  emergency_cancelled: {
    icon: FiX,
    color: '#EF4444',
    bg: 'bg-red-500/10',
    label: 'Cancelled',
  },

  new_assignment: {
    icon: FiAlertCircle,
    color: '#F97316',
    bg: 'bg-orange-500/10',
    label: 'Assignment',
  },

  new_user: {
    icon: FiUser,
    color: '#8B5CF6',
    bg: 'bg-purple-500/10',
    label: 'New User',
  },

  emt_status: {
    icon: FiActivity,
    color: '#06B6D4',
    bg: 'bg-cyan-500/10',
    label: 'EMT',
  },

  membership: {
    icon: FiCreditCard,
    color: '#22C55E',
    bg: 'bg-green-500/10',
    label: 'Membership',
  },

  system_alert: {
    icon: FiAlertTriangle,
    color: '#F59E0B',
    bg: 'bg-yellow-500/10',
    label: 'System',
  },

  default: {
    icon: FiInfo,
    color: '#6B7280',
    bg: 'bg-gray-500/10',
    label: 'Information',
  },
};

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'read', label: 'Read' },
];

function getMeta(type) {
  return TYPE_META[type] || TYPE_META.default;
}

function getNotificationId(notification) {
  return notification?._id || notification?.id;
}

function getNotificationTitle(notification) {
  return notification?.title || 'Notification';
}

function getNotificationMessage(notification) {
  return notification?.message || 'You have a new notification.';
}

function getSafeTime(createdAt) {
  if (!createdAt) return 'Recently';

  try {
    return timeAgo(createdAt) || 'Recently';
  } catch {
    return 'Recently';
  }
}

function getLink(notification, userRole) {
  const isAdmin = ['admin', 'superadmin'].includes(userRole);

  switch (notification?.type) {
    case 'new_emergency':
    case 'emergency_dispatched':
    case 'ambulance_arrived':
    case 'emergency_update':
    case 'emergency_resolved':
    case 'emergency_cancelled':
      return isAdmin ? '/admin/emergencies' : '/tracking';

    case 'new_assignment':
      return '/emt';

    case 'new_user':
      return '/admin/users';

    case 'emt_status':
      return '/admin/emt';

    case 'membership':
      return isAdmin ? '/admin/memberships' : '/membership';

    default:
      return null;
  }
}

function NotificationIcon({ type }) {
  const meta = getMeta(type);
  const Icon = meta.icon;

  return (
    <div className={`
      mt-0.5 flex h-9 w-9 shrink-0
      items-center justify-center
      rounded-xl ${meta.bg}
    `}>
      <Icon size={16} style={{ color: meta.color }} />
    </div>
  );
}

function NotificationItem({
  notification,
  userRole,
  onMarkRead,
  onClose,
}) {
  const id = getNotificationId(notification);
  const read = Boolean(notification?.read);
  const link = getLink(notification, userRole);
  const meta = getMeta(notification?.type);

  const [marking, setMarking] = useState(false);

  const handleMarkRead = async (event) => {
    event?.preventDefault();
    event?.stopPropagation();

    if (read || marking || !id) return;

    setMarking(true);

    try {
      await onMarkRead?.(id);
    } finally {
      setMarking(false);
    }
  };

  const content = (
    <div className={`
      group flex items-start gap-3
      px-4 py-3 transition-colors
      ${
        read
          ? 'hover:bg-ems-black/40'
          : 'bg-ems-card/50 hover:bg-ems-card'
      }
    `}>
      <NotificationIcon type={notification?.type} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`
              break-words text-sm font-semibold
              leading-tight
              ${
                read
                  ? 'text-ems-muted'
                  : 'text-ems-white'
              }
            `}>
              {getNotificationTitle(notification)}
            </p>
          </div>

          {!read && (
            <span
              className="
                mt-1.5 h-2 w-2 shrink-0
                rounded-full bg-emergency-red
              "
              aria-label="Unread"
              title="Unread"
            />
          )}
        </div>

        <p className="
          mt-1 line-clamp-2 break-words
          text-xs leading-relaxed
          text-ems-muted
        ">
          {getNotificationMessage(notification)}
        </p>

        <div className="
          mt-2 flex flex-wrap
          items-center gap-x-2 gap-y-1
        ">
          <span className="
            text-[10px] font-medium
            text-ems-muted/60
          ">
            {getSafeTime(notification?.createdAt)}
          </span>

          <span className="text-ems-muted/40">·</span>

          <span
            className="text-[10px] font-semibold"
            style={{ color: meta.color }}
          >
            {meta.label}
          </span>
        </div>
      </div>

      {!read && (
        <button
          type="button"
          onClick={handleMarkRead}
          disabled={marking || !id}
          title="Mark as read"
          aria-label="Mark notification as read"
          className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-lg text-ems-muted
            opacity-100 transition-colors
            hover:bg-green-500/10
            hover:text-green-400
            disabled:cursor-wait
            disabled:opacity-40
            sm:opacity-0
            sm:group-hover:opacity-100
            sm:focus:opacity-100
          "
        >
          {marking ? (
            <FiRefreshCw size={13} className="animate-spin" />
          ) : (
            <FiCheck size={15} />
          )}
        </button>
      )}

      {link && (
        <FiExternalLink
          size={13}
          className="
            mt-1 shrink-0
            text-ems-muted/40
            transition-colors
            group-hover:text-ems-muted
          "
          aria-hidden="true"
        />
      )}
    </div>
  );

  if (link) {
    return (
      <Link
        to={link}
        onClick={async () => {
          if (!read && id) {
            try {
              await onMarkRead?.(id);
            } catch (error) {
              console.error('Could not mark notification as read:', error);
            }
          }

          onClose?.();
        }}
        className="
          block w-full text-left
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-inset
          focus-visible:ring-red-500
        "
        aria-label={`${getNotificationTitle(notification)}. ${read ? 'Read' : 'Unread'}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className="
        w-full text-left
        focus-within:ring-2
        focus-within:ring-inset
        focus-within:ring-red-500
      "
    >
      {content}
    </div>
  );
}

function EmptyState({ search, filter }) {
  const isFiltered = Boolean(search) || filter !== 'all';

  return (
    <div className="
      flex flex-col items-center
      justify-center gap-3 px-5 py-14
      text-center
    ">
      <div className="
        flex h-14 w-14 items-center
        justify-center rounded-2xl
        border border-ems-border
        bg-ems-card
      ">
        {isFiltered ? (
          <FiSearch size={22} className="text-ems-muted" />
        ) : (
          <FiBell size={22} className="text-ems-muted" />
        )}
      </div>

      <div>
        <p className="
          text-sm font-semibold text-ems-white
        ">
          {isFiltered ? 'No matching notifications' : 'All clear'}
        </p>

        <p className="
          mt-1 text-xs leading-relaxed
          text-ems-muted
        ">
          {isFiltered
            ? 'Try changing your search or filter.'
            : 'You have no notifications right now.'}
        </p>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="
      flex flex-col items-center
      justify-center gap-3 py-12
    ">
      <div className="
        h-7 w-7 animate-spin rounded-full
        border-2 border-ems-border
        border-t-emergency-red
      " />

      <p className="text-xs text-ems-muted">
        Loading notifications...
      </p>
    </div>
  );
}

export default function NotificationPanel({
  notifications = [],
  loading = false,
  unreadCount = 0,
  onClose,
  onMarkRead,
  onClearAll,
  onRefresh,
  onMarkAllRead,
  userRole,
}) {
  const ref = useRef(null);
  const searchRef = useRef(null);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const safeNotifications = Array.isArray(notifications)
    ? notifications
    : [];

  const safeUnreadCount = Math.max(
    0,
    Number(unreadCount) || 0
  );

  // Close when clicking outside.
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        ref.current &&
        !ref.current.contains(event.target)
      ) {
        onClose?.();
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        if (confirmClear) {
          setConfirmClear(false);
          return;
        }

        onClose?.();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose, confirmClear]);

  // Search and filter notifications.
  const filteredNotifications = useMemo(() => {
    const query = search.trim().toLowerCase();

    return safeNotifications.filter((notification) => {
      const isRead = Boolean(notification?.read);

      const matchesFilter =
        filter === 'all' ||
        (filter === 'read' && isRead) ||
        (filter === 'unread' && !isRead);

      const searchableText = [
        notification?.title,
        notification?.message,
        notification?.type,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [safeNotifications, search, filter]);

  const handleRefresh = useCallback(async () => {
    if (!onRefresh || refreshing) return;

    setRefreshing(true);

    try {
      await onRefresh();
    } catch (error) {
      console.error('Could not refresh notifications:', error);
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh, refreshing]);

  const handleClearAll = async () => {
    if (!onClearAll || clearing) return;

    setClearing(true);

    try {
      await onClearAll();
      setConfirmClear(false);
      setSearch('');
      setFilter('all');
    } catch (error) {
      console.error('Could not clear notifications:', error);
    } finally {
      setClearing(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (!onMarkAllRead || markingAll || safeUnreadCount === 0) {
      return;
    }

    setMarkingAll(true);

    try {
      await onMarkAllRead();
    } catch (error) {
      console.error('Could not mark all notifications as read:', error);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Notifications"
      aria-modal="false"
      className="
        absolute right-0 top-12 z-50
        flex w-[380px] max-w-[calc(100vw-1rem)]
        flex-col overflow-hidden
        rounded-2xl border border-ems-border
        bg-ems-dark shadow-2xl
      "
      style={{ maxHeight: 'min(600px, calc(100dvh - 7rem))' }}
    >
      {/* Header */}
      <div className="
        flex shrink-0 items-center
        justify-between gap-3
        border-b border-ems-border
        px-4 py-3
      ">
        <div className="flex min-w-0 items-center gap-2">
          <div className="
            flex h-8 w-8 shrink-0
            items-center justify-center
            rounded-xl bg-red-500/10
          ">
            <FiBell
              size={16}
              className="text-emergency-red"
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="
                text-sm font-bold text-ems-white
              ">
                Notifications
              </h3>

              {safeUnreadCount > 0 && (
                <span className="
                  min-w-[19px] rounded-full
                  bg-emergency-red px-1.5 py-0.5
                  text-center text-[10px]
                  font-bold text-white
                ">
                  {safeUnreadCount > 99 ? '99+' : safeUnreadCount}
                </span>
              )}
            </div>

            <p className="
              text-[10px] text-ems-muted
            ">
              {safeNotifications.length} total
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing || loading}
            title="Refresh notifications"
            aria-label="Refresh notifications"
            className="
              flex h-8 w-8 items-center
              justify-center rounded-lg
              text-ems-muted transition-colors
              hover:bg-ems-card hover:text-white
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
          </button>

          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={
              markingAll ||
              safeUnreadCount === 0 ||
              !onMarkAllRead
            }
            title="Mark all as read"
            aria-label="Mark all notifications as read"
            className="
              flex h-8 w-8 items-center
              justify-center rounded-lg
              text-ems-muted transition-colors
              hover:bg-green-500/10
              hover:text-green-400
              disabled:cursor-not-allowed
              disabled:opacity-40
            "
          >
            {markingAll ? (
              <FiRefreshCw size={14} className="animate-spin" />
            ) : (
              <FiCheckCircle size={15} />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close notifications"
            aria-label="Close notifications"
            className="
              flex h-8 w-8 items-center
              justify-center rounded-lg
              text-ems-muted transition-colors
              hover:bg-ems-card hover:text-white
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-red-500
            "
          >
            <FiX size={16} />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="
        shrink-0 border-b border-ems-border
        px-4 py-3
      ">
        <div className="relative">
          <FiSearch
            size={15}
            className="
              pointer-events-none absolute
              left-3 top-1/2 -translate-y-1/2
              text-ems-muted
            "
          />

          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notifications..."
            aria-label="Search notifications"
            className="
              w-full rounded-xl
              border border-ems-border
              bg-ems-card py-2.5 pl-9 pr-3
              text-xs text-ems-white
              placeholder:text-ems-muted
              outline-none transition-colors
              focus:border-emergency-red
              focus:ring-1 focus:ring-emergency-red
            "
          />

          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="
                absolute right-2 top-1/2
                flex h-6 w-6 -translate-y-1/2
                items-center justify-center
                rounded-md text-ems-muted
                hover:bg-ems-dark hover:text-white
              "
            >
              <FiX size={13} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="
          mt-3 flex items-center
          justify-between gap-2
        ">
          <div className="flex items-center gap-1.5">
            <FiFilter
              size={12}
              className="text-ems-muted"
            />

            {FILTER_OPTIONS.map((option) => {
              const active = filter === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  aria-pressed={active}
                  className={`
                    rounded-lg px-3 py-1.5
                    text-[11px] font-semibold
                    transition-colors
                    ${
                      active
                        ? 'bg-red-500/10 text-emergency-red'
                        : 'text-ems-muted hover:bg-ems-card hover:text-white'
                    }
                  `}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <span className="
            shrink-0 text-[10px]
            text-ems-muted/60
          ">
            {filteredNotifications.length} shown
          </span>
        </div>
      </div>

      {/* Clear confirmation */}
      {confirmClear && (
        <div className="
          shrink-0 border-b border-red-500/20
          bg-red-500/5 px-4 py-3
        ">
          <div className="flex items-start gap-2">
            <FiAlertTriangle
              size={16}
              className="mt-0.5 shrink-0 text-red-400"
            />

            <div className="min-w-0 flex-1">
              <p className="
                text-xs font-semibold text-ems-white
              ">
                Clear all notifications?
              </p>

              <p className="
                mt-1 text-[11px]
                text-ems-muted
              ">
                This action cannot be undone.
              </p>

              <div className="
                mt-3 flex items-center gap-2
              ">
                <button
                  type="button"
                  onClick={handleClearAll}
                  disabled={clearing}
                  className="
                    rounded-lg bg-red-600
                    px-3 py-1.5 text-[11px]
                    font-bold text-white
                    transition-colors
                    hover:bg-red-700
                    disabled:opacity-50
                  "
                >
                  {clearing ? 'Clearing...' : 'Yes, clear all'}
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  disabled={clearing}
                  className="
                    rounded-lg px-3 py-1.5
                    text-[11px] font-semibold
                    text-ems-muted
                    hover:bg-ems-card hover:text-white
                  "
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification list */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        aria-live="polite"
        aria-busy={loading}
      >
        {loading ? (
          <LoadingState />
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            search={search}
            filter={filter}
          />
        ) : (
          <div className="divide-y divide-ems-border">
            {filteredNotifications.map((notification, index) => {
              const id = getNotificationId(notification);

              return (
                <NotificationItem
                  key={id || `notification-${index}`}
                  notification={notification}
                  userRole={userRole}
                  onMarkRead={onMarkRead}
                  onClose={onClose}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      {safeNotifications.length > 0 && (
        <div className="
          flex shrink-0 items-center
          justify-between gap-3
          border-t border-ems-border
          px-4 py-3
        ">
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={clearing}
            className="
              flex items-center gap-1.5
              text-[11px] font-medium
              text-ems-muted transition-colors
              hover:text-red-400
              disabled:opacity-50
            "
          >
            <FiTrash2 size={12} />
            Clear all
          </button>

          <span className="
            text-[10px] text-ems-muted/60
          ">
            {safeUnreadCount} unread
          </span>
        </div>
      )}
    </div>
  );
}
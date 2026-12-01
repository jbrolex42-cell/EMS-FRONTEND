import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";

import api from "../services/api";
import { useSocket } from "./useSocket";

const DEFAULT_LIMIT = 30;
const MAX_NOTIFICATIONS = 50;

const SOCKET_EVENTS = [
  "emergency_dispatched",
  "ambulance_arrived",
  "emergency_resolved",
  "emergency_update",
  "new_assignment",
  "emergency_cancelled",
  "new_emergency",
  "new_user_registered",
  "emt_status_changed",
  "membership_purchase",
  "system_alert",
];

const EVENT_CONFIG = {
  emergency_dispatched: {
    type: "emergency_dispatched",
    title: "🚑 Ambulance Dispatched",
    message: (data) =>
      `Unit ${data.ambulanceUnit || ""} is on the way (ETA ~${data.eta ?? "?"} min)`,
    priority: "high",
  },

  ambulance_arrived: {
    type: "ambulance_arrived",
    title: "✅ Ambulance Arrived",
    message: () =>
      "The responding unit has arrived at your location.",
    priority: "high",
  },

  emergency_resolved: {
    type: "emergency_resolved",
    title: "🏁 Emergency Resolved",
    message: (data) =>
      `Emergency #${getShortId(data.emergencyId)} has been closed.`,
    priority: "normal",
  },

  emergency_update: {
    type: "emergency_update",
    title: "📋 Emergency Update",
    message: (data) =>
      data.message || "Your emergency status has been updated.",
    priority: "normal",
  },

  new_assignment: {
    type: "new_assignment",
    title: "📍 New Assignment",
    message: (data) =>
      `${data.type || "Emergency"} in ${data.county || "your area"} — severity: ${data.severity || "unknown"}`,
    priority: "high",
  },

  emergency_cancelled: {
    type: "emergency_cancelled",
    title: "🚫 Assignment Cancelled",
    message: (data) =>
      `Emergency #${getShortId(data.emergencyId)} has been cancelled.`,
    priority: "normal",
  },

  new_emergency: {
    type: "new_emergency",
    title: (data) =>
      `🚨 New ${data.severity?.toUpperCase() || ""} Emergency`.trim(),
    message: (data) =>
      `${data.type || "Emergency"} reported in ${data.county || "unknown county"} via ${data.source || "app"}`,
    priority: "high",
  },

  new_user_registered: {
    type: "new_user",
    title: "👤 New User Registered",
    message: (data) =>
      `${data.firstName || "A user"} ${data.lastName || ""} joined EMS Kenya`.trim(),
    priority: "normal",
  },

  emt_status_changed: {
    type: "emt_status",
    title: "🟢 EMT Status Update",
    message: (data) =>
      `EMT ${data.name || ""} is now ${data.status || "unknown"}`,
    priority: "normal",
  },

  membership_purchase: {
    type: "membership",
    title: "💳 New Membership",
    message: (data) =>
      `${data.userName || "A user"} purchased ${data.plan || "a plan"}`,
    priority: "normal",
  },

  system_alert: {
    type: "system_alert",
    title: "⚠️ System Alert",
    message: (data) =>
      data.message || "A system event occurred.",
    priority: "high",
  },
};

function getShortId(id) {
  if (!id) return "";
  return String(id).slice(-8);
}

function getNotificationId(notification) {
  return notification?._id ?? notification?.id ?? null;
}

function getEventTitle(config, data) {
  return typeof config.title === "function"
    ? config.title(data)
    : config.title;
}

function createSocketNotification(event, payload = {}) {
  const config = EVENT_CONFIG[event];

  if (!config) return null;

  const data =
    payload && typeof payload === "object" ? payload : {};

  const now = new Date();

  // Use a server notification ID when supplied.
  const serverId =
    data._id ||
    data.id ||
    data.notificationId;

  // Socket-only events without a server ID receive a unique local ID.
  const localId = [
    "socket",
    event,
    serverId || now.getTime(),
    Math.random().toString(36).slice(2, 8),
  ].join("-");

  return {
    _id: serverId || localId,
    type: config.type,
    title: getEventTitle(config, data),
    message:
      typeof config.message === "function"
        ? config.message(data)
        : config.message,
    createdAt: data.createdAt || now.toISOString(),
    read: false,
    priority: config.priority,
    source: "socket",
    data,
  };
}

function normalizeNotificationList(data) {
  const list = Array.isArray(data?.notifications)
    ? data.notifications
    : [];

  return list;
}

function getUnreadCount(notifications, fallback = 0) {
  if (!Array.isArray(notifications)) {
    return fallback;
  }

  return notifications.filter(
    (notification) => !notification.read
  ).length;
}

function isSameNotification(first, second) {
  const firstId = getNotificationId(first);
  const secondId = getNotificationId(second);

  if (firstId != null && secondId != null) {
    return String(firstId) === String(secondId);
  }

  return (
    first?.type === second?.type &&
    first?.message === second?.message &&
    first?.createdAt === second?.createdAt
  );
}

function mergeNotifications(existing, incoming, limit = MAX_NOTIFICATIONS) {
  const merged = [...incoming, ...existing];
  const unique = [];

  for (const notification of merged) {
    if (
      !unique.some((item) =>
        isSameNotification(item, notification)
      )
    ) {
      unique.push(notification);
    }

    if (unique.length >= limit) break;
  }

  return unique;
}

export function useNotifications(options = {}) {
  const {
    limit = DEFAULT_LIMIT,
    maxNotifications = MAX_NOTIFICATIONS,
    autoFetch = true,
    autoMarkAllReadOnOpen = false,
    enableSound = false,
    enableBrowserNotifications = false,
    onNotification,
  } = options;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [actionLoading, setActionLoading] = useState({
    markAll: false,
    clearAll: false,
  });

  const mountedRef = useRef(false);
  const fetchRequestRef = useRef(0);
  const notificationsRef = useRef([]);
  const unreadCountRef = useRef(0);
  const seenEventsRef = useRef(new Map());
  const pendingReadRef = useRef(new Set());
  const pendingDeleteRef = useRef(false);
  const callbacksRef = useRef({
    onNotification,
  });

  callbacksRef.current.onNotification = onNotification;

  // Keep refs synchronized with the latest state.
  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  useEffect(() => {
    unreadCountRef.current = unreadCount;
  }, [unreadCount]);

  /**
   * Update notification state safely.
   */
  const updateNotifications = useCallback((updater) => {
    if (!mountedRef.current) return;

    setNotifications((previous) => {
      const next =
        typeof updater === "function"
          ? updater(previous)
          : updater;

      notificationsRef.current = next;

      return next;
    });
  }, []);

  const updateUnreadCount = useCallback((updater) => {
    if (!mountedRef.current) return;

    setUnreadCount((previous) => {
      const next =
        typeof updater === "function"
          ? updater(previous)
          : updater;

      unreadCountRef.current = Math.max(0, next);

      return unreadCountRef.current;
    });
  }, []);

  /**
   * Optional notification sound.
   */
  const playNotificationSound = useCallback(() => {
    if (!enableSound || typeof Audio === "undefined") return;

    try {
      const audio = new Audio(
        "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA="
      );

      audio.volume = 0.4;
      audio.play().catch(() => {});
    } catch {
      // Audio may be blocked by browser settings.
    }
  }, [enableSound]);

  /**
   * Optional native browser notification.
   */
  const showBrowserNotification = useCallback(
    async (notification) => {
      if (
        !enableBrowserNotifications ||
        typeof window === "undefined" ||
        !("Notification" in window)
      ) {
        return;
      }

      try {
        if (Notification.permission === "default") {
          await Notification.requestPermission();
        }

        if (Notification.permission === "granted") {
          new Notification(notification.title || "EMS Kenya", {
            body: notification.message || "You have a new notification.",
            tag: String(getNotificationId(notification)),
            icon: "/favicon.ico",
          });
        }
      } catch (err) {
        console.warn(
          "[Notifications] Browser notification unavailable:",
          err
        );
      }
    },
    [enableBrowserNotifications]
  );

  /**
   * Add a notification from a socket event.
   */
  const addNotification = useCallback(
    (notification) => {
      if (!notification || !mountedRef.current) return;

      const notificationId = getNotificationId(notification);

      // Prevent duplicate server IDs.
      if (
        notificationId != null &&
        notificationsRef.current.some(
          (item) =>
            String(getNotificationId(item)) ===
            String(notificationId)
        )
      ) {
        return;
      }

      updateNotifications((previous) =>
        mergeNotifications(
          previous,
          [notification],
          maxNotifications
        )
      );

      if (!notification.read) {
        updateUnreadCount((previous) => previous + 1);
      }

      playNotificationSound();
      showBrowserNotification(notification);

      callbacksRef.current.onNotification?.(notification);
    },
    [
      maxNotifications,
      updateNotifications,
      updateUnreadCount,
      playNotificationSound,
      showBrowserNotification,
    ]
  );

  /**
   * Process socket events through one shared handler.
   */
  const handleSocketEvent = useCallback(
    (event, data) => {
      const notification = createSocketNotification(
        event,
        data
      );

      if (!notification) return;

      // Protect against rapid duplicate delivery.
      const fingerprint = [
        event,
        data?.notificationId || data?._id || data?.id || "",
        data?.emergencyId || "",
        data?.createdAt || "",
        data?.message || "",
      ].join("|");

      const now = Date.now();
      const lastSeen = seenEventsRef.current.get(fingerprint);

      if (lastSeen && now - lastSeen < 3000) {
        return;
      }

      seenEventsRef.current.set(fingerprint, now);

      // Keep the deduplication cache bounded.
      for (const [key, timestamp] of seenEventsRef.current) {
        if (now - timestamp > 60000) {
          seenEventsRef.current.delete(key);
        }
      }

      addNotification(notification);
    },
    [addNotification]
  );

  /**
   * Fetch notifications from the backend.
   *
   * Endpoint preserved: GET /notifications?limit=30
   */
  const fetchNotifications = useCallback(
    async ({ silent = false } = {}) => {
      const requestId = ++fetchRequestRef.current;

      if (mountedRef.current) {
        setError(null);

        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
      }

      try {
        const { data } = await api.get(
          `/notifications?limit=${encodeURIComponent(limit)}`
        );

        if (
          !mountedRef.current ||
          requestId !== fetchRequestRef.current
        ) {
          return data;
        }

        const fetched = normalizeNotificationList(data);

        // Preserve socket notifications received while fetching.
        const socketNotifications =
          notificationsRef.current.filter(
            (item) => item.source === "socket"
          );

        const merged = mergeNotifications(
          socketNotifications,
          fetched,
          maxNotifications
        );

        updateNotifications(merged);

        const serverUnreadCount = Number(data?.unreadCount);

        const unread = Number.isFinite(serverUnreadCount)
          ? Math.max(
              serverUnreadCount,
              getUnreadCount(
                socketNotifications.filter(
                  (socketItem) =>
                    !fetched.some((item) =>
                      isSameNotification(item, socketItem)
                    )
                )
              )
            )
          : getUnreadCount(merged);

        updateUnreadCount(unread);

        setLastUpdated(new Date());

        return data;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === fetchRequestRef.current
        ) {
          console.error(
            "[Notifications] Fetch error:",
            err
          );

          setError(
            err?.response?.data?.message ||
            err?.message ||
            "Unable to load notifications."
          );
        }

        return null;
      } finally {
        if (
          mountedRef.current &&
          requestId === fetchRequestRef.current
        ) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [
      limit,
      maxNotifications,
      updateNotifications,
      updateUnreadCount,
    ]
  );

  /**
   * Mark one notification as read.
   *
   * Endpoint preserved: PATCH /notifications/:id/read
   */
  const markRead = useCallback(
    async (id) => {
      if (id == null) return false;

      const notification = notificationsRef.current.find(
        (item) =>
          String(getNotificationId(item)) === String(id)
      );

      if (!notification || notification.read) {
        return true;
      }

      const previousNotifications =
        notificationsRef.current;

      const previousUnread = unreadCountRef.current;

      pendingReadRef.current.add(String(id));

      updateNotifications((previous) =>
        previous.map((item) =>
          String(getNotificationId(item)) === String(id)
            ? { ...item, read: true }
            : item
        )
      );

      updateUnreadCount((previous) =>
        Math.max(0, previous - 1)
      );

      try {
        await api.patch(`/notifications/${id}/read`);
        return true;
      } catch (err) {
        console.error(
          "[Notifications] Mark read failed:",
          err
        );

        updateNotifications(previousNotifications);
        updateUnreadCount(previousUnread);

        setError(
          err?.response?.data?.message ||
          "Unable to mark notification as read."
        );

        return false;
      } finally {
        pendingReadRef.current.delete(String(id));
      }
    },
    [updateNotifications, updateUnreadCount]
  );

  /**
   * Mark all notifications as read.
   *
   * Endpoint preserved: PATCH /notifications/read-all
   */
  const markAllRead = useCallback(async () => {
    if (actionLoading.markAll) return false;

    const previousNotifications =
      notificationsRef.current;

    const previousUnread = unreadCountRef.current;

    setActionLoading((previous) => ({
      ...previous,
      markAll: true,
    }));

    updateNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        read: true,
      }))
    );

    updateUnreadCount(0);

    try {
      await api.patch("/notifications/read-all");
      return true;
    } catch (err) {
      console.error(
        "[Notifications] Mark all read failed:",
        err
      );

      updateNotifications(previousNotifications);
      updateUnreadCount(previousUnread);

      setError(
        err?.response?.data?.message ||
        "Unable to mark all notifications as read."
      );

      return false;
    } finally {
      if (mountedRef.current) {
        setActionLoading((previous) => ({
          ...previous,
          markAll: false,
        }));
      }
    }
  }, [
    actionLoading.markAll,
    updateNotifications,
    updateUnreadCount,
  ]);

  /**
   * Clear all notifications.
   *
   * Endpoint preserved: DELETE /notifications/clear
   */
  const clearAll = useCallback(async () => {
    if (actionLoading.clearAll) return false;

    const previousNotifications =
      notificationsRef.current;

    const previousUnread = unreadCountRef.current;

    pendingDeleteRef.current = true;

    setActionLoading((previous) => ({
      ...previous,
      clearAll: true,
    }));

    updateNotifications([]);
    updateUnreadCount(0);

    try {
      await api.delete("/notifications/clear");
      return true;
    } catch (err) {
      console.error(
        "[Notifications] Clear all failed:",
        err
      );

      updateNotifications(previousNotifications);
      updateUnreadCount(previousUnread);

      setError(
        err?.response?.data?.message ||
        "Unable to clear notifications."
      );

      return false;
    } finally {
      pendingDeleteRef.current = false;

      if (mountedRef.current) {
        setActionLoading((previous) => ({
          ...previous,
          clearAll: false,
        }));
      }
    }
  }, [
    actionLoading.clearAll,
    updateNotifications,
    updateUnreadCount,
  ]);

  /**
   * Toggle notification panel.
   */
  const togglePanel = useCallback(() => {
    setPanelOpen((previous) => {
      const next = !previous;

      if (next && autoMarkAllReadOnOpen) {
        markAllRead();
      }

      return next;
    });
  }, [autoMarkAllReadOnOpen, markAllRead]);

  /**
   * Set panel visibility explicitly.
   */
  const handleSetPanelOpen = useCallback(
    (value) => {
      setPanelOpen((previous) => {
        const next =
          typeof value === "function"
            ? value(previous)
            : value;

        if (next && autoMarkAllReadOnOpen) {
          markAllRead();
        }

        return next;
      });
    },
    [autoMarkAllReadOnOpen, markAllRead]
  );

  /**
   * Remove one notification locally.
   * This does not call a backend endpoint.
   */
  const removeNotification = useCallback(
    (id) => {
      const notification = notificationsRef.current.find(
        (item) =>
          String(getNotificationId(item)) === String(id)
      );

      if (!notification) return;

      updateNotifications((previous) =>
        previous.filter(
          (item) =>
            String(getNotificationId(item)) !== String(id)
        )
      );

      if (!notification.read) {
        updateUnreadCount((previous) =>
          Math.max(0, previous - 1)
        );
      }
    },
    [updateNotifications, updateUnreadCount]
  );

  /**
   * Clear socket-only notifications locally.
   */
  const clearSocketNotifications = useCallback(() => {
    updateNotifications((previous) =>
      previous.filter((item) => item.source !== "socket")
    );

    const remainingUnread = notificationsRef.current.filter(
      (item) => item.source !== "socket" && !item.read
    ).length;

    updateUnreadCount(remainingUnread);
  }, [updateNotifications, updateUnreadCount]);

  /**
   * Filter notifications by read state.
   */
  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !item.read),
    [notifications]
  );

  const readNotifications = useMemo(
    () => notifications.filter((item) => item.read),
    [notifications]
  );

  const hasNotifications = notifications.length > 0;
  const hasUnread = unreadCount > 0;

  /**
   * Mount lifecycle and initial fetch.
   */
  useEffect(() => {
    mountedRef.current = true;

    if (autoFetch) {
      fetchNotifications();
    }

    return () => {
      mountedRef.current = false;
      fetchRequestRef.current += 1;
    };
  }, [autoFetch, fetchNotifications]);

  /**
   * Subscribe to existing backend socket event names.
   */
  useSocket(
    "emergency_dispatched",
    (data) => handleSocketEvent("emergency_dispatched", data),
    [handleSocketEvent]
  );

  useSocket(
    "ambulance_arrived",
    (data) => handleSocketEvent("ambulance_arrived", data),
    [handleSocketEvent]
  );

  useSocket(
    "emergency_resolved",
    (data) => handleSocketEvent("emergency_resolved", data),
    [handleSocketEvent]
  );

  useSocket(
    "emergency_update",
    (data) => handleSocketEvent("emergency_update", data),
    [handleSocketEvent]
  );

  useSocket(
    "new_assignment",
    (data) => handleSocketEvent("new_assignment", data),
    [handleSocketEvent]
  );

  useSocket(
    "emergency_cancelled",
    (data) => handleSocketEvent("emergency_cancelled", data),
    [handleSocketEvent]
  );

  useSocket(
    "new_emergency",
    (data) => handleSocketEvent("new_emergency", data),
    [handleSocketEvent]
  );

  useSocket(
    "new_user_registered",
    (data) => handleSocketEvent("new_user_registered", data),
    [handleSocketEvent]
  );

  useSocket(
    "emt_status_changed",
    (data) => handleSocketEvent("emt_status_changed", data),
    [handleSocketEvent]
  );

  useSocket(
    "membership_purchase",
    (data) => handleSocketEvent("membership_purchase", data),
    [handleSocketEvent]
  );

  useSocket(
    "system_alert",
    (data) => handleSocketEvent("system_alert", data),
    [handleSocketEvent]
  );

  return {
    // Original API
    notifications,
    unreadCount,
    loading,
    panelOpen,
    togglePanel,
    setPanelOpen: handleSetPanelOpen,
    markRead,
    markAllRead,
    clearAll,
    refresh: fetchNotifications,

    // Additional state
    refreshing,
    error,
    lastUpdated,
    actionLoading,
    unreadNotifications,
    readNotifications,
    hasNotifications,
    hasUnread,

    // Additional actions
    addNotification,
    removeNotification,
    clearSocketNotifications,
    clearError: () => setError(null),
  };
}

export default useNotifications;
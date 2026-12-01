import {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";

import { getSocket } from "../services/socketService";

/**
 * Safely normalize event names.
 */
const normalizeEvents = (events) => {
  if (!events) return [];

  const list = Array.isArray(events) ? events : [events];

  return [
    ...new Set(
      list
        .filter(
          (event) =>
            typeof event === "string" && event.trim().length > 0
        )
        .map((event) => event.trim())
    ),
  ];
};

/**
 * Get a safe socket connection state.
 */
const getConnectionState = (socket) => {
  if (!socket) return "unavailable";

  if (socket.connected) return "connected";

  if (socket.active) return "connecting";

  return "disconnected";
};

export const useSocket = (
  event,
  callback,
  deps = [],
  options = {}
) => {
  const {
    enabled = true,
    once = false,
    filter,
    onError,
    onConnect,
    onDisconnect,
    debug = false,
  } = options;

  const callbackRef = useRef(callback);
  const filterRef = useRef(filter);
  const onErrorRef = useRef(onError);
  const onConnectRef = useRef(onConnect);
  const onDisconnectRef = useRef(onDisconnect);

  const socketRef = useRef(null);
  const handlersRef = useRef(new Map());
  const mountedRef = useRef(false);
  const subscribedRef = useRef(false);

  const [connected, setConnected] = useState(false);
  const [connectionState, setConnectionState] = useState(
    "unavailable"
  );
  const [lastEvent, setLastEvent] = useState(null);
  const [eventCount, setEventCount] = useState(0);
  const [lastError, setLastError] = useState(null);

  const events = useMemo(
    () => normalizeEvents(event),
    [Array.isArray(event) ? event.join("|") : event]
  );

  // Keep callbacks up to date without resubscribing.
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    onConnectRef.current = onConnect;
  }, [onConnect]);

  useEffect(() => {
    onDisconnectRef.current = onDisconnect;
  }, [onDisconnect]);

  /**
   * Update connection state.
   */
  const updateConnectionState = useCallback((socket) => {
    if (!mountedRef.current) return;

    const state = getConnectionState(socket);

    setConnectionState(state);
    setConnected(state === "connected");
  }, []);

  /**
   * Remove all listeners registered by this hook.
   */
  const unsubscribe = useCallback(() => {
    const socket = socketRef.current;

    if (socket) {
      handlersRef.current.forEach((handler, eventName) => {
        socket.off(eventName, handler);
      });

      socket.off("connect", handleConnectRef.current);
      socket.off("disconnect", handleDisconnectRef.current);
      socket.off("connect_error", handleConnectErrorRef.current);
    }

    handlersRef.current.clear();
    subscribedRef.current = false;
  }, []);

  /**
   * Socket lifecycle handlers.
   */
  const handleConnectRef = useRef(null);
  const handleDisconnectRef = useRef(null);
  const handleConnectErrorRef = useRef(null);

  handleConnectRef.current = () => {
    updateConnectionState(socketRef.current);

    if (debug) {
      console.info("[useSocket] Connected");
    }

    onConnectRef.current?.();
  };

  handleDisconnectRef.current = (reason) => {
    updateConnectionState(socketRef.current);

    if (debug) {
      console.warn("[useSocket] Disconnected:", reason);
    }

    onDisconnectRef.current?.(reason);
  };

  handleConnectErrorRef.current = (error) => {
    if (!mountedRef.current) return;

    setLastError(error?.message || "Socket connection error");

    if (debug) {
      console.error("[useSocket] Connection error:", error);
    }

    onErrorRef.current?.(error);
    updateConnectionState(socketRef.current);
  };

  /**
   * Register event listeners.
   */
  const subscribe = useCallback(() => {
    if (!enabled || !events.length || !mountedRef.current) {
      return false;
    }

    const socket = getSocket();

    if (!socket) {
      if (debug) {
        console.warn(
          "[useSocket] Socket is not initialized:",
          events
        );
      }

      socketRef.current = null;

      if (mountedRef.current) {
        setConnectionState("unavailable");
        setConnected(false);
      }

      return false;
    }

    // Avoid registering duplicate listeners on the same socket.
    if (
      subscribedRef.current &&
      socketRef.current === socket
    ) {
      return true;
    }

    // Remove old subscriptions before switching sockets.
    unsubscribe();

    socketRef.current = socket;

    updateConnectionState(socket);

    const handleConnect = (...args) => {
      handleConnectRef.current?.(...args);
    };

    const handleDisconnect = (...args) => {
      handleDisconnectRef.current?.(...args);
    };

    const handleConnectError = (...args) => {
      handleConnectErrorRef.current?.(...args);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    // Keep lifecycle handlers in the same cleanup map.
    handlersRef.current.set("connect", handleConnect);
    handlersRef.current.set("disconnect", handleDisconnect);
    handlersRef.current.set("connect_error", handleConnectError);

    events.forEach((eventName) => {
      const handler = (...args) => {
        if (!mountedRef.current) return;

        try {
          const shouldRun = filterRef.current
            ? filterRef.current(...args)
            : true;

          if (!shouldRun) return;

          if (debug) {
            console.info(
              `[useSocket] Event received: ${eventName}`,
              ...args
            );
          }

          setLastEvent({
            event: eventName,
            data: args,
            timestamp: new Date(),
          });

          setEventCount((previous) => previous + 1);

          callbackRef.current?.(...args);

          if (once) {
            socket.off(eventName, handler);
            handlersRef.current.delete(eventName);
          }
        } catch (error) {
          console.error(
            `[useSocket] Handler failed for "${eventName}":`,
            error
          );

          setLastError(
            error?.message || "Socket event handler failed"
          );

          onErrorRef.current?.(error);
        }
      };

      socket.on(eventName, handler);
      handlersRef.current.set(eventName, handler);
    });

    subscribedRef.current = true;

    return true;
  }, [
    enabled,
    events,
    once,
    debug,
    unsubscribe,
    updateConnectionState,
  ]);

  /**
   * Mount and subscription lifecycle.
   */
  useEffect(() => {
    mountedRef.current = true;

    subscribe();

    return () => {
      unsubscribe();
      mountedRef.current = false;
      socketRef.current = null;
    };
  }, [subscribe, unsubscribe, ...deps]);

  /**
   * Manually clear the last event.
   */
  const clearLastEvent = useCallback(() => {
    setLastEvent(null);
  }, []);

  /**
   * Reset the event counter.
   */
  const resetEventCount = useCallback(() => {
    setEventCount(0);
  }, []);

  /**
   * Clear the latest socket error.
   */
  const clearError = useCallback(() => {
    setLastError(null);
  }, []);

  /**
   * Manually check the current connection.
   */
  const checkConnection = useCallback(() => {
    const socket = getSocket();

    if (!socket) {
      setConnectionState("unavailable");
      setConnected(false);
      return false;
    }

    socketRef.current = socket;

    updateConnectionState(socket);

    return Boolean(socket.connected);
  }, [updateConnectionState]);

  return {
    // Connection information
    connected,
    connectionState,

    // Event information
    lastEvent,
    eventCount,
    lastError,

    // Subscription controls
    subscribe,
    unsubscribe,
    checkConnection,

    // Utility actions
    clearLastEvent,
    resetEventCount,
    clearError,
  };
};

export default useSocket;
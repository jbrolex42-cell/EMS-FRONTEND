import { io } from 'socket.io-client';
import { SOCKET_URL } from '../utils/constants';

const SOCKET_CONFIG = {
  transports: ['websocket'],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
  forceNew: false
};

let socket = null;

// Track registered listeners for easy cleanup.
const listeners = new Map();

// Track joined rooms.
const joinedRooms = new Map();

export const initSocket = () => {
  if (socket) {
    if (!socket.connected && !socket.active) {
      socket.connect();
    }

    return socket;
  }

  socket = io(SOCKET_URL, SOCKET_CONFIG);

  // Connection established.
  socket.on('connect', () => {
    console.info('🔌 Socket connected:', socket.id);
  });

  // Connection disconnected.
  socket.on('disconnect', (reason) => {
    console.warn('🔌 Socket disconnected:', reason);
  });

  // Connection errors.
  socket.on('connect_error', (error) => {
    console.error('🔴 Socket connection error:', error.message);
  });

  // Reconnection attempt.
  socket.io.on('reconnect_attempt', (attempt) => {
    console.info(`🔄 Socket reconnection attempt: ${attempt}`);
  });

  // Successfully reconnected.
  socket.io.on('reconnect', (attempt) => {
    console.info(`🟢 Socket reconnected after ${attempt} attempt(s)`);
  });

  // Reconnection failure.
  socket.io.on('reconnect_failed', () => {
    console.error('🔴 Socket reconnection failed.');
  });

  return socket;
};

export const getSocket = () => socket;

export const isSocketConnected = () => Boolean(socket?.connected);

export const getSocketId = () => socket?.id || null;

export const connectSocket = () => {
  const instance = initSocket();

  if (!instance.connected) {
    instance.connect();
  }

  return instance;
};

export const disconnectSocket = () => {
  if (!socket) return;

  socket.removeAllListeners();
  socket.io.removeAllListeners();
  socket.disconnect();

  listeners.clear();
  joinedRooms.clear();

  socket = null;

  console.info('🔌 Socket connection closed.');
};

export const reconnectSocket = () => {
  if (!socket) {
    return initSocket();
  }

  if (!socket.connected) {
    socket.connect();
  }

  return socket;
};

export const joinEmergencyRoom = (emergencyId) => {
  if (!socket || !emergencyId) return false;

  socket.emit('join_emergency', emergencyId);
  joinedRooms.set(`emergency:${emergencyId}`, {
    event: 'join_emergency',
    payload: emergencyId
  });

  return true;
};

export const joinEMTRoom = (emtId) => {
  if (!socket || !emtId) return false;

  socket.emit('join_emt', emtId);
  joinedRooms.set(`emt:${emtId}`, {
    event: 'join_emt',
    payload: emtId
  });

  return true;
};

export const joinAdminRoom = () => {
  if (!socket) return false;

  socket.emit('join_admin');

  joinedRooms.set('admin', {
    event: 'join_admin',
    payload: null
  });

  return true;
};

export const joinUserRoom = (userId) => {
  if (!socket || !userId) return false;

  socket.emit('join_user', userId);

  joinedRooms.set(`user:${userId}`, {
    event: 'join_user',
    payload: userId
  });

  return true;
};

export const rejoinRooms = () => {
  if (!socket?.connected) return false;

  joinedRooms.forEach(({ event, payload }) => {
    if (payload === null) {
      socket.emit(event);
    } else {
      socket.emit(event, payload);
    }
  });

  return true;
};

export const clearJoinedRooms = () => {
  joinedRooms.clear();
};

export const getJoinedRooms = () => {
  return Array.from(joinedRooms.keys());
};

export const forgetJoinedRooms = () => {
  clearJoinedRooms();
};

export const subscribe = (event, callback) => {
  if (!socket) {
    console.warn('Socket not initialized. Call initSocket() first.');
    return () => {};
  }

  if (!event || typeof callback !== 'function') {
    console.error('Invalid socket event or callback.');
    return () => {};
  }

  socket.on(event, callback);

  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }

  listeners.get(event).add(callback);

  // Return cleanup function.
  return () => {
    unsubscribe(event, callback);
  };
};

export const unsubscribe = (event, callback) => {
  if (!socket || !event || !callback) return;

  socket.off(event, callback);

  const eventListeners = listeners.get(event);

  if (eventListeners) {
    eventListeners.delete(callback);

    if (eventListeners.size === 0) {
      listeners.delete(event);
    }
  }
};

export const unsubscribeAll = (event) => {
  if (!socket || !event) return;

  const eventListeners = listeners.get(event);

  if (eventListeners) {
    eventListeners.forEach((callback) => {
      socket.off(event, callback);
    });

    listeners.delete(event);
  }
};

export const removeAllSocketListeners = () => {
  if (!socket) return;

  listeners.forEach((callbacks, event) => {
    callbacks.forEach((callback) => {
      socket.off(event, callback);
    });
  });

  listeners.clear();
};

export const onEmergencyUpdate = (callback) =>
  subscribe('status_update', callback);

export const onNewEmergency = (callback) =>
  subscribe('new_emergency', callback);

export const onEmergencyAssigned = (callback) =>
  subscribe('emergency_assigned', callback);

export const onEmergencyCancelled = (callback) =>
  subscribe('emergency_cancelled', callback);

export const onEmergencyCompleted = (callback) =>
  subscribe('emergency_completed', callback);

export const onAmbulanceMoved = (callback) =>
  subscribe('ambulance_moved', callback);

export const onAmbulanceArrived = (callback) =>
  subscribe('ambulance_arrived', callback);

export const onAmbulanceAssigned = (callback) =>
  subscribe('ambulance_assigned', callback);

export const onEMTUpdate = (callback) =>
  subscribe('emt_update', callback);

export const onAdminNotification = (callback) =>
  subscribe('admin_notification', callback);

export const onDashboardUpdate = (callback) =>
  subscribe('dashboard_update', callback);

export const onUserNotification = (callback) =>
  subscribe('user_notification', callback);

export const onNewMessage = (callback) =>
  subscribe('new_message', callback);

export const emitSocketEvent = (event, data) => {
  if (!socket?.connected || !event) return false;

  socket.emit(event, data);

  return true;
};

export const emitWithAck = (event, data, timeout = 10000) => {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) {
      reject(new Error('Socket is not connected.'));
      return;
    }

    socket.timeout(timeout).emit(event, data, (error, response) => {
      if (error) {
        reject(new Error('Socket acknowledgement timed out.'));
        return;
      }

      resolve(response);
    });
  });
};

export const onceSocketEvent = (event, callback) => {
  if (!socket || !event || typeof callback !== 'function') {
    return () => {};
  }

  socket.once(event, callback);

  return () => {
    socket.off(event, callback);
  };
};

export const waitForConnection = (timeout = 15000) => {
  return new Promise((resolve, reject) => {
    if (socket?.connected) {
      resolve(socket);
      return;
    }

    const instance = initSocket();

    let timer;

    const cleanup = () => {
      clearTimeout(timer);
      instance.off('connect', handleConnect);
      instance.off('connect_error', handleError);
    };

    const handleConnect = () => {
      cleanup();
      resolve(instance);
    };

    const handleError = (error) => {
      cleanup();
      reject(error);
    };

    instance.once('connect', handleConnect);
    instance.once('connect_error', handleError);

    timer = setTimeout(() => {
      cleanup();
      reject(new Error('Socket connection timed out.'));
    }, timeout);
  });
};

const socketService = {
  initSocket,
  getSocket,
  isSocketConnected,
  getSocketId,
  connectSocket,
  disconnectSocket,
  reconnectSocket,

  joinEmergencyRoom,
  joinEMTRoom,
  joinAdminRoom,
  joinUserRoom,
  rejoinRooms,
  clearJoinedRooms,
  getJoinedRooms,
  forgetJoinedRooms,

  subscribe,
  unsubscribe,
  unsubscribeAll,
  removeAllSocketListeners,

  onEmergencyUpdate,
  onNewEmergency,
  onEmergencyAssigned,
  onEmergencyCancelled,
  onEmergencyCompleted,

  onAmbulanceMoved,
  onAmbulanceArrived,
  onAmbulanceAssigned,
  onEMTUpdate,

  onAdminNotification,
  onDashboardUpdate,

  onUserNotification,
  onNewMessage,

  emitSocketEvent,
  emitWithAck,
  onceSocketEvent,
  waitForConnection
};

export default socketService;
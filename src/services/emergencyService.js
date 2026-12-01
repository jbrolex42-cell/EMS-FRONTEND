import api from './api';

const BASE_URL = '/emergency';
const ADMIN_URL = '/admin/emergencies';

const validateId = (id, resource = 'Emergency') => {
  if (!id || typeof id !== 'string' && typeof id !== 'number') {
    throw new Error(`${resource} ID is required.`);
  }

  return encodeURIComponent(String(id));
};

const normalizeParams = (params = {}) => {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );
};

const handleError = (error) => {
  const message =
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    'Something went wrong. Please try again.';

  error.message = message;
  throw error;
};

const request = async (callback) => {
  try {
    return await callback();
  } catch (error) {
    handleError(error);
  }
};

export const emergencyService = {

  create: (data) =>
    request(() => api.post(BASE_URL, data)),

  getById: (id) =>
    request(() => api.get(`${BASE_URL}/${validateId(id)}`)),

  getMyEmergencies: (params = {}) =>
    request(() =>
      api.get(`${BASE_URL}/my`, {
        params: normalizeParams(params)
      })
    ),

  updateStatus: (id, data) =>
    request(() =>
      api.put(`${BASE_URL}/${validateId(id)}/status`, data)
    ),

  rate: (id, data) =>
    request(() =>
      api.post(`${BASE_URL}/${validateId(id)}/rate`, data)
    ),

  getMyEmergenciesByStatus: (status, params = {}) =>
    request(() =>
      api.get(`${BASE_URL}/my`, {
        params: normalizeParams({ ...params, status })
      })
    ),

  cancel: (id, reason = '') =>
    request(() =>
      api.put(`${BASE_URL}/${validateId(id)}/status`, {
        status: 'cancelled',
        reason
      })
    ),

  refresh: (id) =>
    request(() => api.get(`${BASE_URL}/${validateId(id)}`)),

  getAllAdminEmergencies: (params = {}) =>
    request(() =>
      api.get(ADMIN_URL, {
        params: normalizeParams(params)
      })
    ),

  getAdminEmergency: (id) =>
    request(() =>
      api.get(`${ADMIN_URL}/${validateId(id)}`)
    ),

  getAdminEmergenciesByStatus: (status, params = {}) =>
    request(() =>
      api.get(ADMIN_URL, {
        params: normalizeParams({ ...params, status })
      })
    ),

  searchAdminEmergencies: (search, params = {}) =>
    request(() =>
      api.get(ADMIN_URL, {
        params: normalizeParams({ ...params, search })
      })
    ),

  updateLocation: (id, location) =>
    request(() =>
      api.put(`${BASE_URL}/${validateId(id)}/status`, {
        location
      })
    ),

  getCurrentLocation: () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          resolve({
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy
          });
        },
        (error) => {
          reject(new Error(error.message || 'Unable to get your location.'));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    }),

  calculateDistance: (lat1, lon1, lat2, lon2) => {
    const toRadians = (degrees) => (degrees * Math.PI) / 180;

    const earthRadius = 6371;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Number((earthRadius * c).toFixed(2));
  },

  isCompleted: (emergency) =>
    emergency?.status?.toLowerCase() === 'completed',

  isActive: (emergency) =>
    ['pending', 'assigned', 'accepted', 'dispatched', 'in_progress']
      .includes(emergency?.status?.toLowerCase()),

  isCancelled: (emergency) =>
    emergency?.status?.toLowerCase() === 'cancelled',

  canRate: (emergency) =>
    emergencyService.isCompleted(emergency) &&
    !emergency?.rating,

  getStatusLabel: (status) => {
    if (!status) return 'Unknown';

    return String(status)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (character) => character.toUpperCase());
  },

  getPriorityLabel: (priority) => {
    const priorities = {
      critical: 'Critical',
      high: 'High',
      medium: 'Medium',
      low: 'Low'
    };

    return priorities[String(priority).toLowerCase()] || 'Unknown';
  },

  hasValidLocation: (emergency) => {
    const location = emergency?.location;

    const latitude = Number(location?.latitude ?? location?.lat);
    const longitude = Number(location?.longitude ?? location?.lng ?? location?.lon);

    return (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  },

  getCoordinates: (emergency) => {
    if (!emergencyService.hasValidLocation(emergency)) {
      return null;
    }

    const location = emergency.location;

    return {
      latitude: Number(location.latitude ?? location.lat),
      longitude: Number(
        location.longitude ?? location.lng ?? location.lon
      )
    };
  },

  getErrorMessage: (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    'An unexpected error occurred.'
};

export default emergencyService;
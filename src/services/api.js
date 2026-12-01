
import axios from 'axios';
import { API_URL } from '../utils/constants';

const TOKEN_KEY = 'ems_token';
const REFRESH_KEY = 'ems_refresh';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Separate Axios instance for refreshing tokens.
// This prevents refresh requests from triggering the same interceptor.
const refreshApi = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((request) => {
    if (error) {
      request.reject(error);
    } else {
      request.resolve(token);
    }
  });

  failedQueue = [];
};

const logout = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);

  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

// Attach the access token to every request.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired access tokens.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    // Do not attempt to refresh if the failed request was itself
    // an authentication or token refresh request.
    if (
      originalRequest.url?.includes('/auth/refresh-token') ||
      originalRequest.url?.includes('/auth/login')
    ) {
      return Promise.reject(error);
    }

    // If another request is already refreshing the token,
    // wait for it to finish.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${token}`;

          return api(originalRequest);
        })
        .catch((refreshError) => Promise.reject(refreshError));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = localStorage.getItem(REFRESH_KEY);

      if (!refreshToken) {
        throw new Error('Refresh token not found');
      }

      const { data } = await refreshApi.post(
        '/auth/refresh-token',
        { refreshToken }
      );

      if (!data?.token) {
        throw new Error('Invalid refresh response');
      }

      // Save the new access token.
      localStorage.setItem(TOKEN_KEY, data.token);

      // Update the default authorization header.
      api.defaults.headers.common.Authorization = `Bearer ${data.token}`;

      // Release requests waiting for the refresh.
      processQueue(null, data.token);

      // Retry the original request.
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${data.token}`;

      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      logout();

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
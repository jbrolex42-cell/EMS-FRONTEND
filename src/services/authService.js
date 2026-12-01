import api from './api';

export const authService = {
  // Register a new user
  register: (data) => api.post('/auth/register', data),

  // Authenticate user
  login: (data) => api.post('/auth/login', data),

  // Logout current user
  logout: () => api.post('/auth/logout'),

  // Get authenticated user details
  getMe: () => api.get('/auth/me'),

  // Request password reset email
  forgotPassword: (email) =>
    api.post('/auth/forgot-password', { email }),

  // Reset password using reset token
  resetPassword: (token, password) =>
    api.post(`/auth/reset-password/${encodeURIComponent(token)}`, {
      password
    }),

  refreshToken: (token) =>
    api.post('/auth/refresh-token', {
      refreshToken: token
    })
};

export default authService;
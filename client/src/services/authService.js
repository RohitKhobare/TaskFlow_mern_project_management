import api from './api.js';

export const authService = {
  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data.data.user;
  },

  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data.data.user;
  },

  async register(payload) {
    const response = await api.post('/auth/register', payload);
    return response.data.data.user;
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  async updateProfile(payload) {
    const response = await api.put('/auth/profile', payload);
    return response.data.data.user;
  },

  async changePassword(payload) {
    const response = await api.put('/auth/change-password', payload);
    return response.data;
  },
};

export default authService;

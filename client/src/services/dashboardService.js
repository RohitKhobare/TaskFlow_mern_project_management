import api from './api.js';

export const dashboardService = {
  async getStats() {
    const response = await api.get('/dashboard/stats');
    return response.data.data;
  },

  async getActivity() {
    const response = await api.get('/dashboard/activity');
    return response.data.data;
  },
};

export default dashboardService;

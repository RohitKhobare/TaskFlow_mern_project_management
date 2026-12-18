import api from './api.js';

function compact(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
}

export const projectService = {
  async list(params = {}) {
    const response = await api.get('/projects', { params: compact(params) });
    return { projects: response.data.data, pagination: response.data.pagination };
  },

  async getById(id) {
    const response = await api.get(`/projects/${id}`);
    return response.data.data;
  },

  async create(payload) {
    const response = await api.post('/projects', payload);
    return response.data.data;
  },

  async update(id, payload) {
    const response = await api.put(`/projects/${id}`, payload);
    return response.data.data;
  },

  async remove(id) {
    const response = await api.delete(`/projects/${id}`);
    return response.data;
  },
};

export default projectService;

import api from './api.js';

function compact(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
}

export const taskService = {
  async list(params = {}) {
    const response = await api.get('/tasks', { params: compact(params) });
    return { tasks: response.data.data, pagination: response.data.pagination };
  },

  /** Fetch every task in a project, page by page (max 1,000 tasks). */
  async listAllForProject(projectId, sort = 'due_date_asc') {
    const allTasks = [];
    let page = 1;
    let hasNextPage = true;

    while (hasNextPage && page <= 20) {
      const result = await this.list({ project: projectId, sort, page, limit: 50 });
      allTasks.push(...result.tasks);
      hasNextPage = Boolean(result.pagination?.hasNextPage);
      page += 1;
    }

    return allTasks;
  },

  async getById(id) {
    const response = await api.get(`/tasks/${id}`);
    return response.data.data;
  },

  async create(payload) {
    const response = await api.post('/tasks', payload);
    return response.data.data;
  },

  async update(id, payload) {
    const response = await api.put(`/tasks/${id}`, payload);
    return response.data.data;
  },

  async remove(id) {
    const response = await api.delete(`/tasks/${id}`);
    return response.data;
  },
};

export default taskService;

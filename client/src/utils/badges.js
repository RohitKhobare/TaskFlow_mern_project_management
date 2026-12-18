const TASK_STATUS_CLASSES = {
  'To Do': 'badge-todo',
  'In Progress': 'badge-in-progress',
  Review: 'badge-review',
  Completed: 'badge-completed',
};

const PRIORITY_CLASSES = {
  Low: 'badge-low',
  Medium: 'badge-medium',
  High: 'badge-high',
  Critical: 'badge-critical',
};

const PROJECT_STATUS_CLASSES = {
  Planning: 'badge-planning',
  'In Progress': 'badge-in-progress',
  Completed: 'badge-completed',
  'On Hold': 'badge-on-hold',
};

export const TASK_STATUSES = ['To Do', 'In Progress', 'Review', 'Completed'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const PROJECT_STATUSES = ['Planning', 'In Progress', 'Completed', 'On Hold'];

export const taskStatusClass = (status) => TASK_STATUS_CLASSES[status] || 'badge-neutral';
export const priorityClass = (priority) => PRIORITY_CLASSES[priority] || 'badge-neutral';
export const projectStatusClass = (status) => PROJECT_STATUS_CLASSES[status] || 'badge-neutral';

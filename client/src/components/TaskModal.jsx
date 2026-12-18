import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus } from 'lucide-react';
import Modal from './Modal.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import useAuth from '../hooks/useAuth.js';
import taskService from '../services/taskService.js';
import { getErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { dateInputFromNow, toApiDate, toDateInput } from '../utils/formatDate.js';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../utils/badges.js';

function validateTask(values) {
  const errors = {};
  const title = values.title.trim();

  if (title.length < 2) errors.title = 'Task title must be at least 2 characters.';
  else if (title.length > 150) errors.title = 'Task title cannot be longer than 150 characters.';

  if (values.description.trim().length > 2000) {
    errors.description = 'Description cannot be longer than 2000 characters.';
  }

  if (!values.project) errors.project = 'Choose a project for this task.';
  if (!values.startDate) errors.startDate = 'Start date is required.';
  if (!values.dueDate) errors.dueDate = 'Due date is required.';
  if (values.startDate && values.dueDate && values.dueDate < values.startDate) {
    errors.dueDate = 'Due date must be on or after the start date.';
  }

  return errors;
}

export default function TaskModal({ open, onClose, task, initialProjectId = '', projects = [], onSaved }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [values, setValues] = useState({
    title: '',
    description: '',
    project: '',
    assignedTo: 'me',
    priority: 'Medium',
    status: 'To Do',
    startDate: dateInputFromNow(0),
    dueDate: dateInputFromNow(7),
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(task?._id);
  const hasProjects = projects.length > 0;

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setApiError('');

    if (task) {
      setValues({
        title: task.title || '',
        description: task.description || '',
        project: task.project?._id || task.project || '',
        assignedTo: task.assignedTo ? 'me' : '',
        priority: task.priority || 'Medium',
        status: task.status || 'To Do',
        startDate: toDateInput(task.startDate) || dateInputFromNow(0),
        dueDate: toDateInput(task.dueDate) || dateInputFromNow(7),
      });
    } else {
      setValues({
        title: '',
        description: '',
        project: initialProjectId || projects[0]?._id || '',
        assignedTo: 'me',
        priority: 'Medium',
        status: 'To Do',
        startDate: dateInputFromNow(0),
        dueDate: dateInputFromNow(7),
      });
    }
  }, [open, task, initialProjectId, projects]);

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateTask(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setApiError('');

    try {
      const payload = {
        title: values.title.trim(),
        description: values.description.trim(),
        project: values.project,
        assignedTo: values.assignedTo === 'me' ? user?._id : null,
        priority: values.priority,
        status: values.status,
        startDate: toApiDate(values.startDate),
        dueDate: toApiDate(values.dueDate, { endOfDay: true }),
      };

      const saved = isEdit
        ? await taskService.update(task._id, payload)
        : await taskService.create(payload);

      toast.success(isEdit ? 'Task updated successfully.' : 'Task created successfully.');
      onSaved(saved);
      onClose();
    } catch (error) {
      setApiError(getErrorMessage(error, 'Could not save the task. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit task' : 'Create a new task'}
      subtitle={
        isEdit
          ? 'Update the details, owner or status of this task.'
          : 'Turn the next piece of work into a clear, trackable task.'
      }
      closeDisabled={saving}
      footer={
        hasProjects ? (
          <>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="task-form" className="btn btn-primary" disabled={saving}>
              {saving && <LoadingSpinner size="sm" label="Saving task" />}
              {isEdit ? 'Save changes' : 'Create task'}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      {!hasProjects ? (
        <div className="empty-state empty-state-compact">
          <span className="empty-state-icon" aria-hidden="true">
            <FolderPlus size={22} />
          </span>
          <h3>Create a project first</h3>
          <p>Every task belongs to a project. Add a project, then come back to create its tasks.</p>
          <Link to="/projects?new=1" className="btn btn-primary" onClick={onClose}>
            Create a project
          </Link>
        </div>
      ) : (
        <form id="task-form" className="form-stack" onSubmit={handleSubmit} noValidate>
          {apiError && (
            <div className="form-alert" role="alert">
              {apiError}
            </div>
          )}

          <div className="field">
            <label htmlFor="task-title">Task title</label>
            <input
              id="task-title"
              type="text"
              value={values.title}
              onChange={handleChange('title')}
              placeholder="e.g. Design the homepage hero"
              maxLength={150}
              autoFocus
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>

          <div className="field">
            <div className="label-row">
              <label htmlFor="task-description">Description</label>
              <span className="char-count">{values.description.length}/2000</span>
            </div>
            <textarea
              id="task-description"
              rows={3}
              value={values.description}
              onChange={handleChange('description')}
              placeholder="Add context, acceptance criteria or useful notes."
              maxLength={2000}
            />
            {errors.description && <p className="field-error">{errors.description}</p>}
          </div>

          <div className="field">
            <label htmlFor="task-project">Project</label>
            <select
              id="task-project"
              value={values.project}
              onChange={handleChange('project')}
              aria-invalid={Boolean(errors.project)}
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
            {errors.project && <p className="field-error">{errors.project}</p>}
          </div>

          <div className="form-row form-row-3">
            <div className="field">
              <label htmlFor="task-status">Status</label>
              <select id="task-status" value={values.status} onChange={handleChange('status')}>
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-priority">Priority</label>
              <select id="task-priority" value={values.priority} onChange={handleChange('priority')}>
                {TASK_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="task-assignee">Assigned to</label>
              <select id="task-assignee" value={values.assignedTo} onChange={handleChange('assignedTo')}>
                <option value="me">Me</option>
                <option value="">Unassigned</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="task-start-date">Start date</label>
              <input
                id="task-start-date"
                type="date"
                value={values.startDate}
                onChange={handleChange('startDate')}
                aria-invalid={Boolean(errors.startDate)}
              />
              {errors.startDate && <p className="field-error">{errors.startDate}</p>}
            </div>

            <div className="field">
              <label htmlFor="task-due-date">Due date</label>
              <input
                id="task-due-date"
                type="date"
                value={values.dueDate}
                onChange={handleChange('dueDate')}
                aria-invalid={Boolean(errors.dueDate)}
              />
              {errors.dueDate && <p className="field-error">{errors.dueDate}</p>}
            </div>
          </div>
          <p className="field-hint">
            TaskFlow is a single-owner workspace. A task can be assigned to you or left unassigned.
          </p>
        </form>
      )}
    </Modal>
  );
}

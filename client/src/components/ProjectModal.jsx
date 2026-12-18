import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import projectService from '../services/projectService.js';
import { getErrorMessage } from '../services/api.js';
import { useToast } from '../hooks/useToast.js';
import { dateInputFromNow, toApiDate, toDateInput, formatDate } from '../utils/formatDate.js';
import { PROJECT_STATUSES } from '../utils/badges.js';

function blankProject() {
  return {
    name: '',
    description: '',
    status: 'Planning',
    startDate: dateInputFromNow(0),
    dueDate: dateInputFromNow(14),
  };
}

function validateProject(values) {
  const errors = {};
  const name = values.name.trim();

  if (name.length < 2) errors.name = 'Project name must be at least 2 characters.';
  else if (name.length > 100) errors.name = 'Project name cannot be longer than 100 characters.';

  if (values.description.trim().length > 2000) {
    errors.description = 'Description cannot be longer than 2000 characters.';
  }

  if (!PROJECT_STATUSES.includes(values.status)) errors.status = 'Choose a valid status.';
  if (!values.startDate) errors.startDate = 'Start date is required.';
  if (!values.dueDate) errors.dueDate = 'Deadline is required.';
  if (values.startDate && values.dueDate && values.dueDate < values.startDate) {
    errors.dueDate = 'Deadline must be on or after the start date.';
  }

  return errors;
}

export default function ProjectModal({ open, onClose, project, onSaved }) {
  const { toast } = useToast();
  const [values, setValues] = useState(blankProject);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(project?._id);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setApiError('');

    if (project) {
      setValues({
        name: project.name || '',
        description: project.description || '',
        status: project.status || 'Planning',
        startDate: toDateInput(project.startDate) || dateInputFromNow(0),
        dueDate: toDateInput(project.dueDate) || dateInputFromNow(14),
      });
    } else {
      setValues(blankProject());
    }
  }, [open, project]);

  const handleChange = (field) => (event) => {
    const { value } = event.target;
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = validateProject(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setApiError('');

    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        status: values.status,
        startDate: toApiDate(values.startDate),
        dueDate: toApiDate(values.dueDate, { endOfDay: true }),
      };

      const saved = isEdit
        ? await projectService.update(project._id, payload)
        : await projectService.create(payload);

      toast.success(isEdit ? 'Project updated successfully.' : 'Project created successfully.');
      onSaved(saved);
      onClose();
    } catch (error) {
      setApiError(getErrorMessage(error, 'Could not save the project. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit project' : 'Create a new project'}
      subtitle={
        isEdit
          ? 'Update the plan, status or deadline for this project.'
          : 'Give your work a clear name and a realistic deadline.'
      }
      closeDisabled={saving}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="project-form" className="btn btn-primary" disabled={saving}>
            {saving && <LoadingSpinner size="sm" label="Saving project" />}
            {isEdit ? 'Save changes' : 'Create project'}
          </button>
        </>
      }
    >
      <form id="project-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {apiError && (
          <div className="form-alert" role="alert">
            {apiError}
          </div>
        )}

        <div className="field">
          <label htmlFor="project-name">Project name</label>
          <input
            id="project-name"
            type="text"
            value={values.name}
            onChange={handleChange('name')}
            placeholder="e.g. Website redesign"
            maxLength={100}
            autoFocus
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'project-name-error' : undefined}
          />
          {errors.name && (
            <p className="field-error" id="project-name-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="field">
          <div className="label-row">
            <label htmlFor="project-description">Description</label>
            <span className="char-count">{values.description.length}/2000</span>
          </div>
          <textarea
            id="project-description"
            rows={4}
            value={values.description}
            onChange={handleChange('description')}
            placeholder="What is this project about? What does success look like?"
            maxLength={2000}
            aria-invalid={Boolean(errors.description)}
          />
          {errors.description && <p className="field-error">{errors.description}</p>}
        </div>

        <div className="field">
          <label htmlFor="project-status">Status</label>
          <select id="project-status" value={values.status} onChange={handleChange('status')}>
            {PROJECT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          {errors.status && <p className="field-error">{errors.status}</p>}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor="project-start-date">Start date</label>
            <input
              id="project-start-date"
              type="date"
              value={values.startDate}
              onChange={handleChange('startDate')}
              aria-invalid={Boolean(errors.startDate)}
            />
            {errors.startDate && <p className="field-error">{errors.startDate}</p>}
          </div>

          <div className="field">
            <label htmlFor="project-due-date">Deadline</label>
            <input
              id="project-due-date"
              type="date"
              value={values.dueDate}
              onChange={handleChange('dueDate')}
              aria-invalid={Boolean(errors.dueDate)}
            />
            {errors.dueDate && <p className="field-error">{errors.dueDate}</p>}
            {!errors.dueDate && values.dueDate && (
              <p className="field-hint">Due {formatDate(toApiDate(values.dueDate), { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}

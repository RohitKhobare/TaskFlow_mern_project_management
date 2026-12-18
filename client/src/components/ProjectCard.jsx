import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, FolderKanban, ListTodo, Pencil, Trash2 } from 'lucide-react';
import { daysFromToday, formatShortDate } from '../utils/formatDate.js';
import { projectStatusClass } from '../utils/badges.js';

export default function ProjectCard({ project, onEdit, onDelete }) {
  const daysLeft = daysFromToday(project.dueDate);
  const isOverdue = project.status !== 'Completed' && daysLeft !== null && daysLeft < 0;
  const progress = Math.min(Math.max(project.progress || 0, 0), 100);

  let dueLabel = `Due ${formatShortDate(project.dueDate)}`;
  if (project.status === 'Completed') dueLabel = `Finished · ${formatShortDate(project.dueDate)}`;
  else if (isOverdue) dueLabel = `${Math.abs(daysLeft)}d overdue`;
  else if (daysLeft === 0) dueLabel = 'Due today';
  else if (daysLeft === 1) dueLabel = 'Due tomorrow';

  return (
    <article className="card project-card">
      <div className="project-card-top">
        <span className="project-icon" aria-hidden="true">
          <FolderKanban size={19} />
        </span>
        <span className={`badge ${projectStatusClass(project.status)}`}>{project.status}</span>
      </div>

      <div className="project-card-body">
        <h3>
          <Link to={`/projects/${project._id}`}>{project.name}</Link>
        </h3>
        <p className="project-description">
          {project.description || 'No description added for this project yet.'}
        </p>
      </div>

      <div className="project-progress">
        <div className="progress-label">
          <span>Progress</span>
          <strong>{progress}%</strong>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress}
          aria-label={`${project.name} progress`}
        >
          <span className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="project-meta">
        <span>
          <ListTodo size={15} />
          {project.completedTasks}/{project.taskCount} tasks
        </span>
        <span className={isOverdue ? 'meta-overdue' : ''}>
          <CalendarDays size={15} />
          {dueLabel}
        </span>
      </div>

      <div className="project-card-footer">
        <Link to={`/projects/${project._id}`} className="project-open-link">
          <CheckCircle2 size={15} />
          Open project
        </Link>
        <div className="card-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(project)}
            aria-label={`Edit ${project.name}`}
            title="Edit project"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            onClick={() => onDelete(project)}
            aria-label={`Delete ${project.name}`}
            title="Delete project"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

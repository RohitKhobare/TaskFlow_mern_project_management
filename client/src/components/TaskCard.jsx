import { Link } from 'react-router-dom';
import { CalendarClock, Flag, FolderKanban, Pencil, Trash2, UserRound } from 'lucide-react';
import { getDueMeta } from '../utils/formatDate.js';
import { priorityClass, taskStatusClass, TASK_STATUSES } from '../utils/badges.js';

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  updating = false,
  showProject = true,
}) {
  const due = getDueMeta(task);
  const project = task.project;

  return (
    <article className={`card task-card ${task.status === 'Completed' ? 'is-completed' : ''}`}>
      <div className="task-card-main">
        <div className="task-badges">
          {onStatusChange ? (
            <div className="status-select-wrap">
              <select
                className={`status-select ${taskStatusClass(task.status)}`}
                value={task.status}
                onChange={(event) => onStatusChange(task, event.target.value)}
                disabled={updating}
                aria-label={`Change status for ${task.title}`}
              >
                {TASK_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className={`badge ${taskStatusClass(task.status)}`}>{task.status}</span>
          )}

          <span className={`badge ${priorityClass(task.priority)}`}>
            <Flag size={11} />
            {task.priority}
          </span>
        </div>

        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-description">{task.description}</p>}

        <div className="task-meta">
          {showProject && project?._id && (
            <Link to={`/projects/${project._id}`} className="meta-chip meta-link">
              <FolderKanban size={14} />
              {project.name}
            </Link>
          )}
          {showProject && project && !project._id && (
            <span className="meta-chip">
              <FolderKanban size={14} />
              {project.name}
            </span>
          )}
          <span className={`meta-chip due-chip due-${due.tone}`}>
            <CalendarClock size={14} />
            {due.label}
          </span>
          <span className="meta-chip">
            <UserRound size={14} />
            {task.assignedTo ? task.assignedTo.name || 'Workspace owner' : 'Unassigned'}
          </span>
        </div>
      </div>

      <div className="task-card-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          title="Edit task"
        >
          <Pencil size={16} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          onClick={() => onDelete(task)}
          aria-label={`Delete ${task.title}`}
          title="Delete task"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

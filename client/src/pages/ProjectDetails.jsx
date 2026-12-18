import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  FolderX,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import ProjectModal from '../components/ProjectModal.jsx';
import TaskModal from '../components/TaskModal.jsx';
import TaskCard from '../components/TaskCard.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { useToast } from '../hooks/useToast.js';
import projectService from '../services/projectService.js';
import taskService from '../services/taskService.js';
import { getErrorMessage } from '../services/api.js';
import { daysFromToday, formatDate, formatShortDate } from '../utils/formatDate.js';
import { projectStatusClass } from '../utils/badges.js';

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingProject, setDeletingProject] = useState(false);
  const [deletingProjectBusy, setDeletingProjectBusy] = useState(false);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deletingTaskBusy, setDeletingTaskBusy] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const loadProject = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError('');

      try {
        const [projectData, taskList] = await Promise.all([
          projectService.getById(id),
          taskService.listAllForProject(id),
        ]);
        setProject(projectData);
        setTasks(taskList);
        setNotFound(false);
      } catch (requestError) {
        const status = requestError.response?.status;
        if (status === 404 || status === 400) {
          setNotFound(true);
        } else {
          setError(getErrorMessage(requestError, 'Could not load this project. Please try again.'));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const openCreateTask = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const closeTaskModal = () => {
    setTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleStatusChange = async (task, status) => {
    setUpdatingTaskId(task._id);
    try {
      await taskService.update(task._id, { status });
      toast.success(`"${task.title}" moved to ${status}.`);
      await loadProject({ silent: true });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not update the task status.'));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const confirmDeleteTask = async () => {
    if (!deletingTask) return;
    setDeletingTaskBusy(true);
    try {
      await taskService.remove(deletingTask._id);
      toast.success('Task deleted.');
      setDeletingTask(null);
      await loadProject({ silent: true });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not delete the task. Please try again.'));
    } finally {
      setDeletingTaskBusy(false);
    }
  };

  const confirmDeleteProject = async () => {
    setDeletingProjectBusy(true);
    try {
      await projectService.remove(project._id);
      toast.success(`"${project.name}" and its tasks were deleted.`);
      navigate('/projects', { replace: true });
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not delete the project. Please try again.'));
      setDeletingProjectBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="page-loading page-loading-inline">
        <LoadingSpinner label="Loading project" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="card">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description="This project may have been deleted, or it belongs to another account."
          action={
            <Link to="/projects" className="btn btn-primary">
              <ArrowLeft size={16} />
              Back to projects
            </Link>
          }
        />
      </div>
    );
  }

  if (!project) {
    return <ErrorState title="Project unavailable" message={error} onRetry={() => loadProject()} />;
  }

  const progress = Math.min(Math.max(project.progress || 0, 0), 100);
  const daysLeft = daysFromToday(project.dueDate);
  const isOverdue = project.status !== 'Completed' && daysLeft !== null && daysLeft < 0;

  let deadlineHint = '';
  if (project.status === 'Completed') deadlineHint = 'Project completed';
  else if (isOverdue) deadlineHint = `${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? '' : 's'} overdue`;
  else if (daysLeft === 0) deadlineHint = 'Due today';
  else if (daysLeft === 1) deadlineHint = 'Due tomorrow';
  else if (daysLeft !== null) deadlineHint = `${daysLeft} days remaining`;

  return (
    <div className="page-stack">
      <div className="detail-topbar">
        <Link to="/projects" className="back-link">
          <ArrowLeft size={16} />
          All projects
        </Link>
        <div className="heading-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setProjectModalOpen(true)}>
            <Pencil size={16} />
            Edit project
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => setDeletingProject(true)}
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadProject({ silent: true })} />}

      <section className="card project-hero">
        <div className="project-hero-head">
          <div>
            <div className="project-hero-title">
              <h2>{project.name}</h2>
              <span className={`badge ${projectStatusClass(project.status)}`}>{project.status}</span>
            </div>
            <p className="project-hero-description">
              {project.description || 'No description has been added for this project yet.'}
            </p>
          </div>
        </div>

        <div className="project-hero-stats">
          <div className="hero-stat hero-stat-progress">
            <div className="hero-stat-head">
              <span className="hero-stat-label">
                <CheckCircle2 size={16} />
                Progress
              </span>
              <strong>{progress}%</strong>
            </div>
            <div
              className="progress-track progress-track-lg"
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={progress}
              aria-label={`${project.name} progress`}
            >
              <span className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <p>
              {project.completedTasks} of {project.taskCount} task
              {project.taskCount === 1 ? '' : 's'} completed
            </p>
          </div>

          <div className="hero-stat">
            <span className="hero-stat-label">
              <CalendarDays size={16} />
              Deadline
            </span>
            <strong>{formatDate(project.dueDate)}</strong>
            <p className={isOverdue ? 'meta-overdue' : ''}>{deadlineHint}</p>
          </div>

          <div className="hero-stat">
            <span className="hero-stat-label">
              <CalendarRange size={16} />
              Started
            </span>
            <strong>{formatDate(project.startDate)}</strong>
            <p>Last updated {formatShortDate(project.updatedAt)}</p>
          </div>

          <div className="hero-stat">
            <span className="hero-stat-label">
              <ListTodo size={16} />
              Tasks
            </span>
            <strong>{project.taskCount}</strong>
            <p>
              {project.taskCount - project.completedTasks} still open
            </p>
          </div>
        </div>
      </section>

      <section className="section-block" aria-label="Project tasks">
        <div className="section-heading">
          <div>
            <h3>Tasks</h3>
            <p>
              {tasks.length === 0
                ? 'Break this project into tasks to start tracking progress.'
                : `${tasks.length} task${tasks.length === 1 ? '' : 's'} in this project, sorted by due date.`}
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreateTask}>
            <Plus size={16} />
            Add task
          </button>
        </div>

        {tasks.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={ListTodo}
              title="No tasks in this project yet"
              description="Add the first task so you can start moving this project forward."
              action={
                <button type="button" className="btn btn-primary" onClick={openCreateTask}>
                  <Plus size={16} />
                  Add the first task
                </button>
              }
            />
          </div>
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                showProject={false}
                onEdit={openEditTask}
                onDelete={setDeletingTask}
                onStatusChange={handleStatusChange}
                updating={updatingTaskId === task._id}
              />
            ))}
          </div>
        )}
      </section>

      <ProjectModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        project={project}
        onSaved={() => loadProject({ silent: true })}
      />

      <TaskModal
        open={taskModalOpen}
        onClose={closeTaskModal}
        task={editingTask}
        initialProjectId={project._id}
        projects={[project]}
        onSaved={() => loadProject({ silent: true })}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete task?"
        confirmLabel="Delete task"
        loading={deletingTaskBusy}
        onClose={() => !deletingTaskBusy && setDeletingTask(null)}
        onConfirm={confirmDeleteTask}
        message={
          <p>
            Delete <strong>{deletingTask?.title}</strong>? This action cannot be undone.
          </p>
        }
      />

      <ConfirmDialog
        open={deletingProject}
        title="Delete project?"
        confirmLabel="Delete project"
        loading={deletingProjectBusy}
        onClose={() => !deletingProjectBusy && setDeletingProject(false)}
        onConfirm={confirmDeleteProject}
        message={
          <>
            <p>
              You are about to delete <strong>{project.name}</strong>.
            </p>
            <p className="confirm-detail">
              This will also delete <strong>{project.taskCount} task{project.taskCount === 1 ? '' : 's'}</strong>{' '}
              inside the project. This action cannot be undone.
            </p>
          </>
        }
      />
    </div>
  );
}

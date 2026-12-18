import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  CalendarClock,
  Flag,
  FolderKanban,
  ListTodo,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import TaskCard from '../components/TaskCard.jsx';
import TaskModal from '../components/TaskModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { TaskListSkeleton } from '../components/Skeleton.jsx';
import useDebouncedValue from '../hooks/useDebouncedValue.js';
import { useToast } from '../hooks/useToast.js';
import taskService from '../services/taskService.js';
import projectService from '../services/projectService.js';
import { getErrorMessage } from '../services/api.js';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/badges.js';

const PAGE_LIMIT = 8;

const DEFAULT_FILTERS = {
  status: '',
  priority: '',
  project: '',
  deadline: '',
  sort: 'newest',
};

export default function Tasks() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [projects, setProjects] = useState([]);
  const [projectsError, setProjectsError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const requestIdRef = useRef(0);

  const fetchTasks = useCallback(
    async (silent = false) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;

      if (!silent) setLoading(true);
      setError('');

      try {
        const result = await taskService.list({
          search: debouncedSearch,
          ...filters,
          page,
          limit: PAGE_LIMIT,
        });

        if (requestId !== requestIdRef.current) return;

        setTasks(result.tasks);
        setPagination(result.pagination);

        if (page > 1 && result.pagination.totalPages > 0 && page > result.pagination.totalPages) {
          setPage(result.pagination.totalPages);
        }
      } catch (requestError) {
        if (requestId !== requestIdRef.current) return;
        setError(getErrorMessage(requestError, 'Could not load tasks. Please try again.'));
      } finally {
        if (!silent && requestId === requestIdRef.current) setLoading(false);
      }
    },
    [debouncedSearch, filters, page]
  );

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Load the user's projects for the project filter and the task form.
  useEffect(() => {
    let active = true;

    projectService
      .list({ limit: 50, sort: 'name_asc' })
      .then((result) => {
        if (active) setProjects(result.projects);
      })
      .catch((requestError) => {
        if (active) {
          setProjectsError(
            getErrorMessage(requestError, 'Could not load projects for the filters.')
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingTask(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const hasFilters = Boolean(
    debouncedSearch ||
      filters.status ||
      filters.priority ||
      filters.project ||
      filters.deadline
  );

  const updateFilter = (field) => (event) => {
    const { value } = event.target;
    setFilters((current) => ({ ...current, [field]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingTask(null);
  };

  const handleStatusChange = async (task, status) => {
    setUpdatingTaskId(task._id);
    try {
      await taskService.update(task._id, { status });
      toast.success(`"${task.title}" moved to ${status}.`);
      await fetchTasks(true);
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not update the task status.'));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deletingTask) return;
    setDeleting(true);

    try {
      await taskService.remove(deletingTask._id);
      toast.success('Task deleted.');
      setDeletingTask(null);

      if (tasks.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await fetchTasks(true);
      }
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not delete the task. Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Tasks</p>
          <h2>Turn plans into done.</h2>
          <p className="page-subtitle">
            Capture every piece of work, set priorities and keep deadlines in sight.
          </p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={17} />
            New task
          </button>
        </div>
      </div>

      <div className="card toolbar">
        <div className="search-box">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search tasks by title…"
            aria-label="Search tasks by title"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
          />
          {searchInput && (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setSearchInput('');
                setPage(1);
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="toolbar-filters toolbar-filters-wide">
          <div className="select-wrap">
            <SlidersHorizontal size={15} aria-hidden="true" />
            <select aria-label="Filter tasks by status" value={filters.status} onChange={updateFilter('status')}>
              <option value="">All statuses</option>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="select-wrap">
            <Flag size={15} aria-hidden="true" />
            <select
              aria-label="Filter tasks by priority"
              value={filters.priority}
              onChange={updateFilter('priority')}
            >
              <option value="">All priorities</option>
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>

          <div className="select-wrap">
            <FolderKanban size={15} aria-hidden="true" />
            <select
              aria-label="Filter tasks by project"
              value={filters.project}
              onChange={updateFilter('project')}
            >
              <option value="">All projects</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div className="select-wrap">
            <CalendarClock size={15} aria-hidden="true" />
            <select
              aria-label="Filter tasks by deadline"
              value={filters.deadline}
              onChange={updateFilter('deadline')}
            >
              <option value="">Any deadline</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due today</option>
              <option value="week">Due this week</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </div>

          <div className="select-wrap">
            <ArrowUpDown size={15} aria-hidden="true" />
            <select aria-label="Sort tasks" value={filters.sort} onChange={updateFilter('sort')}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="due_date_asc">Due date (soonest)</option>
              <option value="due_date_desc">Due date (latest)</option>
              <option value="priority">Priority (highest)</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {projectsError && (
        <div className="inline-alert" role="alert">
          <span>{projectsError}</span>
        </div>
      )}

      {!loading && !error && pagination && (
        <div className="list-summary">
          <span>
            <strong>{pagination.total}</strong> task{pagination.total === 1 ? '' : 's'} found
            {debouncedSearch ? ` for “${debouncedSearch}”` : ''}
          </span>
          {filters.sort !== 'newest' && (
            <span className="list-summary-sort">
              Sorted by {filters.sort.replaceAll('_', ' ')}
            </span>
          )}
        </div>
      )}

      {error && <ErrorState title="Tasks unavailable" message={error} onRetry={() => fetchTasks()} />}

      {loading ? (
        <TaskListSkeleton count={5} />
      ) : !error && tasks.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ListTodo}
            title={hasFilters ? 'No tasks match these filters' : 'A clear list starts with one task'}
            description={
              hasFilters
                ? 'Try a different search, status, priority or deadline to find what you need.'
                : 'Create a task, choose its project and priority, and give it a realistic due date.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                  <Plus size={16} />
                  Create your first task
                </button>
              )
            }
          />
        </div>
      ) : !error ? (
        <>
          <div className="task-list">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                onEdit={openEditModal}
                onDelete={setDeletingTask}
                onStatusChange={handleStatusChange}
                updating={updatingTaskId === task._id}
              />
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      ) : null}

      <TaskModal
        open={modalOpen}
        onClose={closeModal}
        task={editingTask}
        projects={projects}
        onSaved={() => fetchTasks(true)}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete task?"
        confirmLabel="Delete task"
        loading={deleting}
        onClose={() => !deleting && setDeletingTask(null)}
        onConfirm={confirmDelete}
        message={
          <p>
            Delete <strong>{deletingTask?.title}</strong>? This action cannot be undone.
          </p>
        }
      />
    </div>
  );
}

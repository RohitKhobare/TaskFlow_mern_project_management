import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, FolderKanban, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import ProjectCard from '../components/ProjectCard.jsx';
import ProjectModal from '../components/ProjectModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { ProjectGridSkeleton } from '../components/Skeleton.jsx';
import useDebouncedValue from '../hooks/useDebouncedValue.js';
import { useToast } from '../hooks/useToast.js';
import projectService from '../services/projectService.js';
import { getErrorMessage } from '../services/api.js';
import { PROJECT_STATUSES } from '../utils/badges.js';

const PAGE_LIMIT = 9;

export default function Projects() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestIdRef = useRef(0);

  const fetchProjects = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError('');

    try {
      const result = await projectService.list({
        search: debouncedSearch,
        status,
        sort,
        page,
        limit: PAGE_LIMIT,
      });

      if (requestId !== requestIdRef.current) return;

      setProjects(result.projects);
      setPagination(result.pagination);

      if (page > 1 && result.pagination.totalPages > 0 && page > result.pagination.totalPages) {
        setPage(result.pagination.totalPages);
      }
    } catch (requestError) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(requestError, 'Could not load projects. Please try again.'));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [debouncedSearch, status, sort, page]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Open the modal when the user arrives from a "New project" shortcut.
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingProject(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const hasFilters = Boolean(debouncedSearch || status);

  const handleSearchChange = (event) => {
    setSearchInput(event.target.value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearchInput('');
    setStatus('');
    setSort('newest');
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingProject(null);
  };

  const confirmDelete = async () => {
    if (!deletingProject) return;
    setDeleting(true);

    try {
      await projectService.remove(deletingProject._id);
      toast.success(`"${deletingProject.name}" and its tasks were deleted.`);
      setDeletingProject(null);

      if (projects.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        fetchProjects();
      }
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, 'Could not delete the project. Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Projects</p>
          <h2>Plan it. Track it. Deliver it.</h2>
          <p className="page-subtitle">
            Organise your work into clear projects, set deadlines and watch progress build.
          </p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={17} />
            New project
          </button>
        </div>
      </div>

      <div className="card toolbar">
        <div className="search-box">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search projects by name…"
            aria-label="Search projects by name"
            value={searchInput}
            onChange={handleSearchChange}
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

        <div className="toolbar-filters">
          <div className="select-wrap">
            <SlidersHorizontal size={15} aria-hidden="true" />
            <select
              aria-label="Filter projects by status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {PROJECT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="select-wrap">
            <ArrowUpDown size={15} aria-hidden="true" />
            <select
              aria-label="Sort projects"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="deadline">Deadline (soonest)</option>
            </select>
          </div>

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && <ErrorState title="Projects unavailable" message={error} onRetry={fetchProjects} />}

      {loading ? (
        <ProjectGridSkeleton count={6} />
      ) : !error && projects.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FolderKanban}
            title={hasFilters ? 'No projects match your filters' : 'Your first project starts here'}
            description={
              hasFilters
                ? 'Try a different search term or clear the filters to see all projects.'
                : 'Create a project, add tasks and start turning your plan into progress.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                  <Plus size={16} />
                  Create your first project
                </button>
              )
            }
          />
        </div>
      ) : !error ? (
        <>
          <div className="project-grid">
            {projects.map((project) => (
              <ProjectCard
                key={project._id}
                project={project}
                onEdit={openEditModal}
                onDelete={setDeletingProject}
              />
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      ) : null}

      <ProjectModal
        open={modalOpen}
        onClose={closeModal}
        project={editingProject}
        onSaved={fetchProjects}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        title="Delete project?"
        confirmLabel="Delete project"
        loading={deleting}
        onClose={() => !deleting && setDeletingProject(null)}
        onConfirm={confirmDelete}
        message={
          <>
            <p>
              You are about to delete <strong>{deletingProject?.name}</strong>.
            </p>
            <p className="confirm-detail">
              This will also delete{' '}
              <strong>
                {deletingProject?.taskCount || 0} task{deletingProject?.taskCount === 1 ? '' : 's'}
              </strong>{' '}
              inside the project. This action cannot be undone.
            </p>
          </>
        }
      />
    </div>
  );
}

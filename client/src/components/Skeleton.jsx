export function Skeleton({ className = '' }) {
  return <span className={`skeleton ${className}`} aria-hidden="true" />;
}

export function ProjectGridSkeleton({ count = 6 }) {
  return (
    <div className="project-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="card project-card skeleton-card" key={index}>
          <div className="skeleton-row">
            <Skeleton className="skeleton-icon" />
            <Skeleton className="skeleton-pill" />
          </div>
          <Skeleton className="skeleton-line skeleton-w-70 skeleton-tall" />
          <Skeleton className="skeleton-line skeleton-w-100" />
          <Skeleton className="skeleton-line skeleton-w-85" />
          <div className="skeleton-spacer" />
          <Skeleton className="skeleton-line skeleton-w-100 skeleton-bar" />
          <div className="skeleton-row">
            <Skeleton className="skeleton-line skeleton-w-35" />
            <Skeleton className="skeleton-line skeleton-w-25" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TaskListSkeleton({ count = 5 }) {
  return (
    <div className="task-list" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div className="card task-card skeleton-card" key={index}>
          <div className="skeleton-row">
            <Skeleton className="skeleton-pill" />
            <Skeleton className="skeleton-pill" />
          </div>
          <Skeleton className="skeleton-line skeleton-w-55 skeleton-tall" />
          <Skeleton className="skeleton-line skeleton-w-90" />
          <div className="skeleton-row">
            <Skeleton className="skeleton-line skeleton-w-20" />
            <Skeleton className="skeleton-line skeleton-w-20" />
            <Skeleton className="skeleton-line skeleton-w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="dashboard-skeleton" aria-label="Loading dashboard" role="status">
      <div className="stats-grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="card stat-card" key={index}>
            <Skeleton className="skeleton-icon" />
            <Skeleton className="skeleton-line skeleton-w-60" />
            <Skeleton className="skeleton-line skeleton-w-35 skeleton-tall" />
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="card chart-card dashboard-col-2">
          <Skeleton className="skeleton-line skeleton-w-30 skeleton-tall" />
          <Skeleton className="skeleton-chart" />
        </div>
        <div className="card chart-card">
          <Skeleton className="skeleton-line skeleton-w-45 skeleton-tall" />
          <Skeleton className="skeleton-donut" />
        </div>
        <div className="card chart-card dashboard-col-2">
          <Skeleton className="skeleton-line skeleton-w-35 skeleton-tall" />
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="skeleton-line skeleton-w-100 skeleton-bar" key={index} />
          ))}
        </div>
        <div className="card chart-card">
          <Skeleton className="skeleton-line skeleton-w-45 skeleton-tall" />
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="skeleton-line skeleton-w-100" key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default Skeleton;

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  CircleDashed,
  Clock3,
  FolderKanban,
  FolderPlus,
  ListTodo,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { DashboardSkeleton } from '../components/Skeleton.jsx';
import useAuth from '../hooks/useAuth.js';
import dashboardService from '../services/dashboardService.js';
import { getErrorMessage } from '../services/api.js';
import {
  formatRelativeTime,
  formatShortDate,
  getGreeting,
  parseDate,
} from '../utils/formatDate.js';
import {
  priorityClass,
  projectStatusClass,
  taskStatusClass,
} from '../utils/badges.js';

const STATUS_COLORS = {
  'To Do': '#94a3b8',
  'In Progress': '#4f6ef7',
  Review: '#f59e0b',
  Completed: '#16b787',
};

const PRIORITY_COLORS = {
  Low: '#94a3b8',
  Medium: '#38bdf8',
  High: '#f59e0b',
  Critical: '#ef5b5b',
};

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #e7ebf3',
  boxShadow: '0 12px 28px rgba(24, 32, 50, 0.12)',
  fontSize: 12,
  fontFamily: 'inherit',
};

function ChartEmpty({ title, description }) {
  return (
    <EmptyState
      compact
      icon={BarChart3}
      title={title}
      description={description}
    />
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activityTab, setActivityTab] = useState('recent');
  const [projectTab, setProjectTab] = useState('progress');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, activityData] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getActivity(),
      ]);
      setStats(statsData);
      setActivity(activityData);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load your dashboard. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const firstName = user?.name?.split(' ')[0] || 'there';

  const weeklyCreated = useMemo(
    () => (stats?.weeklyProductivity || []).reduce((sum, day) => sum + day.created, 0),
    [stats]
  );

  if (loading && !stats) {
    return (
      <div className="page-stack">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Loading your workspace</p>
            <h2>Getting things ready…</h2>
          </div>
        </div>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="page-stack">
        <ErrorState title="Dashboard unavailable" message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  if (!stats || !activity) return null;

  const { overview, tasksByStatus, tasksByPriority, projectProgress, weeklyProductivity } = stats;
  const statusChartData = tasksByStatus.filter((item) => item.value > 0);
  const priorityChartData = tasksByPriority;
  const hasPriorities = overview.totalTasks > 0;
  const shownProjects = projectTab === 'progress' ? projectProgress.slice(0, 5) : activity.recentProjects;
  const activeTaskList =
    activityTab === 'recent' ? activity.recentTasks : activity.recentlyCompleted;

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            {getGreeting()}, {firstName}
          </p>
          <h2>Here&apos;s what&apos;s happening with your work.</h2>
          <p className="page-subtitle">
            {overview.totalProjects === 0
              ? 'Create your first project to turn your plan into progress.'
              : `You have ${overview.totalTasks} task${overview.totalTasks === 1 ? '' : 's'} across ${overview.totalProjects} project${overview.totalProjects === 1 ? '' : 's'}.`}
          </p>
        </div>
        <div className="heading-actions">
          <Link to="/projects?new=1" className="btn btn-secondary">
            <FolderPlus size={16} />
            New project
          </Link>
          <Link to="/tasks?new=1" className="btn btn-primary">
            <Plus size={16} />
            New task
          </Link>
        </div>
      </div>

      {error && (
        <div className="inline-alert" role="alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
          <button type="button" className="text-link" onClick={loadDashboard}>
            Retry
          </button>
        </div>
      )}

      <section className="stats-grid" aria-label="Workspace statistics">
        <StatCard
          title="Total projects"
          value={overview.totalProjects}
          icon={FolderKanban}
          tone="blue"
          hint={`${overview.activeProjects} in progress`}
        />
        <StatCard
          title="Total tasks"
          value={overview.totalTasks}
          icon={ListTodo}
          tone="purple"
          hint={`${weeklyCreated} added this week`}
        />
        <StatCard
          title="In progress"
          value={overview.inProgressTasks}
          icon={Clock3}
          tone="amber"
          hint="Being worked on now"
        />
        <StatCard
          title="Completed"
          value={overview.completedTasks}
          icon={CheckCircle2}
          tone="green"
          hint={`${overview.completionRate}% completion rate`}
        />
        <StatCard
          title="Pending"
          value={overview.pendingTasks}
          icon={CircleDashed}
          tone="slate"
          hint={`${overview.todoTasks} to do · ${overview.reviewTasks} in review`}
        />
        <StatCard
          title="Overdue"
          value={overview.overdueTasks}
          icon={AlertTriangle}
          tone="red"
          hint={overview.overdueTasks > 0 ? 'Needs attention' : 'Everything is on track'}
        />
      </section>

      <section className="dashboard-grid" aria-label="Dashboard analytics">
        <div className="card chart-card dashboard-col-2">
          <div className="card-head">
            <div>
              <h3>Weekly productivity</h3>
              <p>Tasks created and completed over the last seven days</p>
            </div>
            <span className="soft-chip">
              <TrendingUp size={14} />
              {weeklyProductivity.reduce((sum, day) => sum + day.completed, 0)} completed
            </span>
          </div>

          {overview.totalTasks === 0 ? (
            <ChartEmpty
              title="No productivity data yet"
              description="Create and complete tasks to see your weekly momentum."
            />
          ) : (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={weeklyProductivity} barGap={6} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e8ecf5" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#77829a', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#77829a', fontSize: 12 }}
                  />
                  <Tooltip cursor={{ fill: 'rgba(79, 110, 247, 0.05)' }} contentStyle={TOOLTIP_STYLE} />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 12, color: '#5b667d', paddingTop: 8 }}
                  />
                  <Bar dataKey="created" name="Created" fill="#c7d2fe" radius={[6, 6, 0, 0]} maxBarSize={20} />
                  <Bar dataKey="completed" name="Completed" fill="#4f6ef7" radius={[6, 6, 0, 0]} maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card chart-card">
          <div className="card-head">
            <div>
              <h3>Task status</h3>
              <p>Where your tasks stand right now</p>
            </div>
          </div>

          {overview.totalTasks === 0 ? (
            <ChartEmpty
              title="No tasks to show"
              description="Add a task to see how your work is distributed."
            />
          ) : (
            <>
              <div className="donut-wrap">
                <ResponsiveContainer width="100%" height={214}>
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={86}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusChartData.map((entry) => (
                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center" aria-hidden="true">
                  <strong>{overview.totalTasks}</strong>
                  <span>Total tasks</span>
                </div>
              </div>
              <ul className="chart-legend">
                {tasksByStatus.map((item) => (
                  <li key={item.name}>
                    <span className="legend-dot" style={{ background: STATUS_COLORS[item.name] }} />
                    <span>{item.name}</span>
                    <strong>{item.value}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="card chart-card dashboard-col-2">
          <div className="card-head">
            <div>
              <h3>Projects at a glance</h3>
              <p>
                {projectTab === 'progress'
                  ? 'Completion based on tasks in each project'
                  : 'Projects you worked on most recently'}
              </p>
            </div>
            <div className="tabs" role="tablist" aria-label="Project view">
              <button
                type="button"
                role="tab"
                aria-selected={projectTab === 'progress'}
                className={`tab ${projectTab === 'progress' ? 'is-active' : ''}`}
                onClick={() => setProjectTab('progress')}
              >
                Progress
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={projectTab === 'recent'}
                className={`tab ${projectTab === 'recent' ? 'is-active' : ''}`}
                onClick={() => setProjectTab('recent')}
              >
                Recently updated
              </button>
            </div>
          </div>

          {shownProjects.length === 0 ? (
            <EmptyState
              compact
              icon={FolderKanban}
              title="No projects yet"
              description="Create your first project to start tracking progress and deadlines."
              action={
                <Link to="/projects?new=1" className="btn btn-primary btn-sm">
                  <FolderPlus size={15} />
                  Create project
                </Link>
              }
            />
          ) : (
            <div className="progress-list">
              {shownProjects.map((project) => {
                const progress = Math.min(Math.max(project.progress || 0, 0), 100);
                return (
                  <Link to={`/projects/${project._id}`} className="progress-row" key={project._id}>
                    <div className="progress-row-head">
                      <div className="progress-row-title">
                        <strong>{project.name}</strong>
                        <span className={`badge ${projectStatusClass(project.status)}`}>{project.status}</span>
                      </div>
                      <span className="progress-percent">{progress}%</span>
                    </div>
                    <div className="progress-track">
                      <span className="progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="progress-row-meta">
                      <span>
                        {project.completedTasks} of {project.taskCount} task
                        {project.taskCount === 1 ? '' : 's'} complete
                      </span>
                      <span className={project.isOverdue ? 'meta-overdue' : ''}>
                        {project.isOverdue ? 'Overdue · ' : 'Due '}
                        {formatShortDate(project.dueDate)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="card chart-card">
          <div className="card-head">
            <div>
              <h3>Upcoming deadlines</h3>
              <p>Pending tasks that are due next</p>
            </div>
          </div>

          {activity.upcomingDeadlines.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarCheck}
              title="Nothing due soon"
              description="You have no pending tasks with an upcoming due date."
            />
          ) : (
            <ul className="deadline-list">
              {activity.upcomingDeadlines.map((task) => {
                const date = parseDate(task.dueDate);
                return (
                  <li key={task._id}>
                    <Link to="/tasks" className="deadline-item">
                      <span className="date-box" aria-hidden="true">
                        <strong>{date ? date.toLocaleDateString('en-US', { day: 'numeric' }) : '—'}</strong>
                        <span>{date ? date.toLocaleDateString('en-US', { month: 'short' }) : ''}</span>
                      </span>
                      <span className="deadline-copy">
                        <strong>{task.title}</strong>
                        <span>{task.project?.name || 'No project'}</span>
                      </span>
                      <span className={`badge ${priorityClass(task.priority)}`}>{task.priority}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="card chart-card">
          <div className="card-head">
            <div>
              <h3>Priority mix</h3>
              <p>How urgent your tasks are</p>
            </div>
          </div>

          {!hasPriorities ? (
            <ChartEmpty
              title="No priorities yet"
              description="Add tasks to see your priority distribution."
            />
          ) : (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={214}>
                <BarChart
                  data={priorityChartData}
                  layout="vertical"
                  margin={{ top: 0, right: 18, left: -8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="#e8ecf5" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#77829a', fontSize: 12 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={66}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#4b5568', fontSize: 12 }}
                  />
                  <Tooltip cursor={{ fill: 'rgba(79, 110, 247, 0.05)' }} contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" name="Tasks" radius={[0, 7, 7, 0]} maxBarSize={18}>
                    {priorityChartData.map((item) => (
                      <Cell key={item.name} fill={PRIORITY_COLORS[item.name]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card chart-card dashboard-col-2">
          <div className="card-head">
            <div>
              <h3>Task activity</h3>
              <p>Your latest task updates and wins</p>
            </div>
            <div className="tabs" role="tablist" aria-label="Task activity view">
              <button
                type="button"
                role="tab"
                aria-selected={activityTab === 'recent'}
                className={`tab ${activityTab === 'recent' ? 'is-active' : ''}`}
                onClick={() => setActivityTab('recent')}
              >
                Recently updated
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activityTab === 'completed'}
                className={`tab ${activityTab === 'completed' ? 'is-active' : ''}`}
                onClick={() => setActivityTab('completed')}
              >
                Recently completed
              </button>
            </div>
          </div>

          {activeTaskList.length === 0 ? (
            <EmptyState
              compact
              icon={Activity}
              title={activityTab === 'recent' ? 'No task activity yet' : 'Nothing completed yet'}
              description={
                activityTab === 'recent'
                  ? 'Create your first task and it will show up here.'
                  : 'Mark a task as completed to celebrate your progress here.'
              }
              action={
                activityTab === 'recent' ? (
                  <Link to="/tasks?new=1" className="btn btn-primary btn-sm">
                    <Plus size={15} />
                    New task
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="activity-list">
              {activeTaskList.map((task) => (
                <Link to="/tasks" className="activity-row" key={task._id}>
                  <span className={`activity-dot activity-dot-${taskStatusClass(task.status).replace('badge-', '')}`} />
                  <span className="activity-copy">
                    <strong>{task.title}</strong>
                    <span>
                      {task.project?.name || 'No project'}
                      {activityTab === 'completed' && task.completedAt
                        ? ` · completed ${formatRelativeTime(task.completedAt)}`
                        : ` · updated ${formatRelativeTime(task.updatedAt)}`}
                    </span>
                  </span>
                  <span className={`badge ${priorityClass(task.priority)}`}>{task.priority}</span>
                  <span className={`badge ${taskStatusClass(task.status)}`}>{task.status}</span>
                </Link>
              ))}
            </div>
          )}

          <div className="card-foot-link">
            <Link to="/tasks" className="text-link">
              View all tasks <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

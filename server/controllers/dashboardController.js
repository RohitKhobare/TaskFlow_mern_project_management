import Project from '../models/Project.js';
import Task, { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import asyncHandler from '../utils/asyncHandler.js';
import { addProjectStats } from '../utils/queryHelpers.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * GET /api/dashboard/stats
 * Every number is calculated from the authenticated user's projects and tasks.
 */
export const getDashboardStats = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;

  const [projects, tasks] = await Promise.all([
    Project.find({ owner: ownerId }).sort({ dueDate: 1 }).lean(),
    Task.find({ owner: ownerId }).lean(),
  ]);

  const now = new Date();

  const statusCounts = Object.fromEntries(TASK_STATUSES.map((status) => [status, 0]));
  const priorityCounts = Object.fromEntries(TASK_PRIORITIES.map((priority) => [priority, 0]));

  for (const task of tasks) {
    if (statusCounts[task.status] !== undefined) statusCounts[task.status] += 1;
    if (priorityCounts[task.priority] !== undefined) priorityCounts[task.priority] += 1;
  }

  const totalTasks = tasks.length;
  const completedTasks = statusCounts.Completed;
  const overdueTasks = tasks.filter(
    (task) => task.status !== 'Completed' && new Date(task.dueDate) < now
  ).length;

  const tasksByStatus = TASK_STATUSES.map((name) => ({ name, value: statusCounts[name] }));
  const tasksByPriority = TASK_PRIORITIES.map((name) => ({ name, value: priorityCounts[name] }));

  const projectProgress = projects
    .map((project) => {
      const projectTasks = tasks.filter((task) => String(task.project) === String(project._id));
      const completed = projectTasks.filter((task) => task.status === 'Completed').length;
      const total = projectTasks.length;

      return {
        _id: project._id,
        name: project.name,
        status: project.status,
        dueDate: project.dueDate,
        taskCount: total,
        completedTasks: completed,
        progress: total ? Math.round((completed / total) * 100) : 0,
        isOverdue: project.status !== 'Completed' && new Date(project.dueDate) < now,
      };
    })
    .sort((first, second) => new Date(first.dueDate) - new Date(second.dueDate));

  // Weekly productivity: completions and new tasks for the last seven days.
  const today = startOfDay(now);
  const weeklyProductivity = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayStart = new Date(today.getTime() - offset * DAY_IN_MS);
    const dayEnd = new Date(dayStart.getTime() + DAY_IN_MS);

    weeklyProductivity.push({
      date: localDateKey(dayStart),
      label: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
      completed: tasks.filter((task) => {
        if (!task.completedAt) return false;
        const completedAt = new Date(task.completedAt);
        return completedAt >= dayStart && completedAt < dayEnd;
      }).length,
      created: tasks.filter((task) => {
        const createdAt = new Date(task.createdAt);
        return createdAt >= dayStart && createdAt < dayEnd;
      }).length,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalProjects: projects.length,
        activeProjects: projects.filter((project) => project.status === 'In Progress').length,
        totalTasks,
        completedTasks,
        inProgressTasks: statusCounts['In Progress'],
        pendingTasks: statusCounts['To Do'] + statusCounts.Review,
        todoTasks: statusCounts['To Do'],
        reviewTasks: statusCounts.Review,
        overdueTasks,
        completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      tasksByStatus,
      tasksByPriority,
      projectProgress,
      weeklyProductivity,
    },
  });
});

/**
 * GET /api/dashboard/activity
 * Recent and upcoming lists for the dashboard, scoped to the logged-in user.
 */
export const getDashboardActivity = asyncHandler(async (req, res) => {
  const ownerId = req.user._id;
  const now = new Date();

  const taskPopulate = [
    { path: 'project', select: 'name status' },
    { path: 'assignedTo', select: 'name email' },
  ];

  const [recentTasks, recentlyCompleted, upcomingDeadlines, overdueDeadlines, recentProjects] =
    await Promise.all([
      Task.find({ owner: ownerId }).sort({ updatedAt: -1 }).limit(6).populate(taskPopulate),
      Task.find({ owner: ownerId, status: 'Completed' })
        .sort({ completedAt: -1, updatedAt: -1 })
        .limit(5)
        .populate(taskPopulate),
      Task.find({ owner: ownerId, status: { $ne: 'Completed' }, dueDate: { $gte: now } })
        .sort({ dueDate: 1 })
        .limit(5)
        .populate(taskPopulate),
      Task.find({ owner: ownerId, status: { $ne: 'Completed' }, dueDate: { $lt: now } })
        .sort({ dueDate: 1 })
        .limit(5)
        .populate(taskPopulate),
      Project.find({ owner: ownerId }).sort({ updatedAt: -1 }).limit(5).lean(),
    ]);

  const projectsWithStats = await addProjectStats(recentProjects, ownerId);

  res.status(200).json({
    success: true,
    data: {
      recentTasks,
      recentlyCompleted,
      upcomingDeadlines,
      overdueDeadlines,
      recentProjects: projectsWithStats,
    },
  });
});

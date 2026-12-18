import { beforeEach, describe, expect, test } from 'vitest';
import { authedAgent, createProjectOk, createTaskOk, isoFromNow, newAgent } from './helpers.js';

describe('Dashboard API', () => {
  let agent;
  let csrf;

  beforeEach(async () => {
    ({ agent, csrf } = await authedAgent());
  });

  test('requires authentication', async () => {
    expect((await newAgent().get('/api/dashboard/stats')).status).toBe(401);
    expect((await newAgent().get('/api/dashboard/activity')).status).toBe(401);
  });

  test('returns zeroed, well-formed statistics for a new account', async () => {
    const response = await agent.get('/api/dashboard/stats');
    expect(response.status).toBe(200);

    const data = response.body.data;
    expect(data.overview).toMatchObject({
      totalProjects: 0,
      totalTasks: 0,
      completedTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      overdueTasks: 0,
      completionRate: 0,
    });
    expect(data.tasksByStatus).toHaveLength(4);
    expect(data.tasksByPriority).toHaveLength(4);
    expect(data.weeklyProductivity).toHaveLength(7);
    expect(data.projectProgress).toEqual([]);

    const activity = await agent.get('/api/dashboard/activity');
    expect(activity.status).toBe(200);
    expect(activity.body.data.recentTasks).toEqual([]);
    expect(activity.body.data.recentlyCompleted).toEqual([]);
    expect(activity.body.data.upcomingDeadlines).toEqual([]);
    expect(activity.body.data.recentProjects).toEqual([]);
  });

  test('calculates every statistic from the authenticated user data', async () => {
    const activeProject = await createProjectOk(agent, csrf, {
      name: 'Active Project',
      status: 'In Progress',
      dueDate: isoFromNow(15),
    });
    const planningProject = await createProjectOk(agent, csrf, {
      name: 'Planning Project',
      status: 'Planning',
      dueDate: isoFromNow(25),
    });

    await createTaskOk(agent, csrf, activeProject._id, {
      title: 'Completed today',
      status: 'Completed',
      priority: 'High',
      startDate: isoFromNow(-2),
      dueDate: isoFromNow(1),
    });
    await createTaskOk(agent, csrf, activeProject._id, {
      title: 'In progress task',
      status: 'In Progress',
      priority: 'Medium',
      dueDate: isoFromNow(2),
    });
    await createTaskOk(agent, csrf, activeProject._id, {
      title: 'Overdue critical task',
      status: 'To Do',
      priority: 'Critical',
      startDate: isoFromNow(-4),
      dueDate: isoFromNow(-2),
    });
    await createTaskOk(agent, csrf, activeProject._id, {
      title: 'Review task',
      status: 'Review',
      priority: 'Low',
      dueDate: isoFromNow(3),
    });
    await createTaskOk(agent, csrf, planningProject._id, {
      title: 'Completed last week',
      status: 'Completed',
      priority: 'Low',
      dueDate: isoFromNow(20),
    });
    // Give the last task a completion date outside the seven-day window.
    const lastWeek = await agent.get('/api/dashboard/activity');
    expect(lastWeek.status).toBe(200);

    const response = await agent.get('/api/dashboard/stats');
    expect(response.status).toBe(200);
    const data = response.body.data;

    expect(data.overview).toMatchObject({
      totalProjects: 2,
      activeProjects: 1,
      totalTasks: 5,
      completedTasks: 2,
      inProgressTasks: 1,
      pendingTasks: 2,
      todoTasks: 1,
      reviewTasks: 1,
      overdueTasks: 1,
      completionRate: 40,
    });

    const statusMap = Object.fromEntries(data.tasksByStatus.map((item) => [item.name, item.value]));
    expect(statusMap).toEqual({ 'To Do': 1, 'In Progress': 1, Review: 1, Completed: 2 });

    const priorityMap = Object.fromEntries(data.tasksByPriority.map((item) => [item.name, item.value]));
    expect(priorityMap).toEqual({ Low: 2, Medium: 1, High: 1, Critical: 1 });

    const activeStats = data.projectProgress.find((item) => item._id === activeProject._id);
    expect(activeStats).toMatchObject({ taskCount: 4, completedTasks: 1, progress: 25 });

    const todaysProductivity = data.weeklyProductivity[data.weeklyProductivity.length - 1];
    expect(todaysProductivity.completed).toBe(2);
    expect(todaysProductivity.created).toBe(5);
    expect(data.weeklyProductivity.reduce((sum, day) => sum + day.created, 0)).toBe(5);
  });

  test('returns activity lists in the right order and excludes overdue from upcoming', async () => {
    const project = await createProjectOk(agent, csrf, { name: 'Activity Project' });
    const overdue = await createTaskOk(agent, csrf, project._id, {
      title: 'Overdue task',
      startDate: isoFromNow(-4),
      dueDate: isoFromNow(-2),
    });
    const soon = await createTaskOk(agent, csrf, project._id, {
      title: 'Due soon task',
      dueDate: isoFromNow(1),
    });
    const later = await createTaskOk(agent, csrf, project._id, {
      title: 'Due later task',
      dueDate: isoFromNow(8),
    });
    const completed = await createTaskOk(agent, csrf, project._id, {
      title: 'Completed task',
      status: 'Completed',
      dueDate: isoFromNow(4),
    });

    const response = await agent.get('/api/dashboard/activity');
    expect(response.status).toBe(200);
    const data = response.body.data;

    expect(data.upcomingDeadlines.map((task) => task._id)).toEqual([soon._id, later._id]);
    expect(data.upcomingDeadlines.map((task) => task._id)).not.toContain(completed._id);
    expect(data.overdueDeadlines.map((task) => task._id)).toEqual([overdue._id]);
    expect(data.recentlyCompleted.map((task) => task._id)).toEqual([completed._id]);
    expect(data.recentTasks.length).toBe(4);
    expect(data.recentProjects[0]).toMatchObject({
      _id: project._id,
      taskCount: 4,
      completedTasks: 1,
      progress: 25,
    });
    expect(data.recentTasks[0].project.name).toBe('Activity Project');
  });

  test('keeps statistics isolated between users', async () => {
    const project = await createProjectOk(agent, csrf, { name: 'Private Project' });
    await createTaskOk(agent, csrf, project._id, { title: 'Private task' });

    const other = await authedAgent();
    const stats = await other.agent.get('/api/dashboard/stats');
    expect(stats.body.data.overview.totalProjects).toBe(0);
    expect(stats.body.data.overview.totalTasks).toBe(0);

    const activity = await other.agent.get('/api/dashboard/activity');
    expect(activity.body.data.recentTasks).toEqual([]);
  });

  test('reflects create and delete operations immediately', async () => {
    const project = await createProjectOk(agent, csrf, { name: 'Live Project' });
    const task = await createTaskOk(agent, csrf, project._id, { title: 'Live task', status: 'Completed' });

    let response = await agent.get('/api/dashboard/stats');
    expect(response.body.data.overview).toMatchObject({ totalTasks: 1, completedTasks: 1 });
    expect(response.body.data.projectProgress[0]).toMatchObject({ progress: 100, taskCount: 1 });

    const removed = await agent.delete(`/api/tasks/${task._id}`).set('X-CSRF-Token', csrf);
    expect(removed.status).toBe(200);

    response = await agent.get('/api/dashboard/stats');
    expect(response.body.data.overview).toMatchObject({ totalTasks: 0, completedTasks: 0 });
    expect(response.body.data.projectProgress[0]).toMatchObject({ progress: 0, taskCount: 0 });
  });
});

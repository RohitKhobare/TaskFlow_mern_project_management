import { beforeEach, describe, expect, test } from 'vitest';
import {
  authedAgent,
  createProjectOk,
  createTaskOk,
  isoFromNow,
  newAgent,
  taskPayload,
} from './helpers.js';

describe('Tasks API', () => {
  let agent;
  let csrf;
  let project;

  beforeEach(async () => {
    ({ agent, csrf } = await authedAgent());
    project = await createProjectOk(agent, csrf);
  });

  test('requires authentication', async () => {
    const response = await newAgent().get('/api/tasks');
    expect(response.status).toBe(401);
  });

  test('creates a task linked to an owned project', async () => {
    const response = await agent
      .post('/api/tasks')
      .set('X-CSRF-Token', csrf)
      .send(taskPayload(project._id));

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      title: 'Design landing page',
      priority: 'High',
      status: 'To Do',
      assignedTo: null,
      completedAt: null,
    });
    expect(response.body.data.project).toMatchObject({
      _id: project._id,
      name: project.name,
    });
  });

  test('sets completedAt when a task is created as Completed', async () => {
    const task = await createTaskOk(agent, csrf, project._id, { status: 'Completed' });
    expect(task.completedAt).toBeTruthy();
  });

  test('validates task input, project ownership and allowed assignees', async () => {
    const missing = await agent.post('/api/tasks').set('X-CSRF-Token', csrf).send({ title: 'x' });
    expect(missing.status).toBe(422);
    expect(missing.body.errors.map((error) => error.field)).toEqual(
      expect.arrayContaining(['title', 'project', 'dueDate'])
    );

    const badDateRange = await agent
      .post('/api/tasks')
      .set('X-CSRF-Token', csrf)
      .send(taskPayload(project._id, { startDate: isoFromNow(5), dueDate: isoFromNow(2) }));
    expect(badDateRange.status).toBe(422);

    const other = await authedAgent();
    const notOwnedProject = await createProjectOk(other.agent, other.csrf, { name: 'Other project' });

    const foreignProject = await agent
      .post('/api/tasks')
      .set('X-CSRF-Token', csrf)
      .send(taskPayload(notOwnedProject._id));
    expect(foreignProject.status).toBe(404);

    const foreignAssignee = await agent
      .post('/api/tasks')
      .set('X-CSRF-Token', csrf)
      .send(taskPayload(project._id, { assignedTo: other.user._id }));
    expect(foreignAssignee.status).toBe(400);
  });

  test('allows assigning a task to the workspace owner and clearing the assignee', async () => {
    const me = await agent.get('/api/auth/me');
    const ownerId = me.body.data.user._id;

    const assigned = await createTaskOk(agent, csrf, project._id, { assignedTo: ownerId });
    expect(assigned.assignedTo).toMatchObject({ _id: ownerId, email: me.body.data.user.email });

    const cleared = await agent
      .put(`/api/tasks/${assigned._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ assignedTo: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.assignedTo).toBeNull();
  });

  test('lists tasks with search, filters, sorting and pagination', async () => {
    const secondProject = await createProjectOk(agent, csrf, { name: 'Second Project' });

    await createTaskOk(agent, csrf, project._id, {
      title: 'Write API documentation',
      priority: 'Low',
      status: 'To Do',
      dueDate: isoFromNow(10),
    });
    await createTaskOk(agent, csrf, project._id, {
      title: 'Fix login bug',
      priority: 'Critical',
      status: 'In Progress',
      dueDate: isoFromNow(3),
    });
    await createTaskOk(agent, csrf, secondProject._id, {
      title: 'Launch campaign',
      priority: 'High',
      status: 'Completed',
      dueDate: isoFromNow(2),
    });

    const all = await agent.get('/api/tasks');
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(3);
    expect(all.body.pagination).toMatchObject({ total: 3, page: 1, totalPages: 1 });

    const search = await agent.get('/api/tasks').query({ search: 'api DOC' });
    expect(search.body.data).toHaveLength(1);
    expect(search.body.data[0].title).toBe('Write API documentation');

    const byStatus = await agent.get('/api/tasks').query({ status: 'In Progress' });
    expect(byStatus.body.data.map((task) => task.title)).toEqual(['Fix login bug']);

    const byPriority = await agent.get('/api/tasks').query({ priority: 'Low' });
    expect(byPriority.body.data.map((task) => task.title)).toEqual(['Write API documentation']);

    const byProject = await agent.get('/api/tasks').query({ project: secondProject._id });
    expect(byProject.body.data.map((task) => task.title)).toEqual(['Launch campaign']);

    const byPrioritySort = await agent.get('/api/tasks').query({ sort: 'priority' });
    expect(byPrioritySort.body.data.map((task) => task.priority)).toEqual(['Critical', 'High', 'Low']);

    const dueSort = await agent.get('/api/tasks').query({ sort: 'due_date_asc' });
    expect(dueSort.body.data.map((task) => task.title)).toEqual([
      'Launch campaign',
      'Fix login bug',
      'Write API documentation',
    ]);

    const paginated = await agent.get('/api/tasks').query({ page: 2, limit: 2, sort: 'title' });
    expect(paginated.body.data).toHaveLength(1);
    expect(paginated.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  test('filters overdue, today, week and upcoming deadlines', async () => {
    const overdue = await createTaskOk(agent, csrf, project._id, {
      title: 'Overdue pending task',
      startDate: isoFromNow(-5),
      dueDate: isoFromNow(-2),
    });
    await createTaskOk(agent, csrf, project._id, {
      title: 'Overdue completed task',
      status: 'Completed',
      startDate: isoFromNow(-5),
      dueDate: isoFromNow(-2),
    });
    const dueToday = await createTaskOk(agent, csrf, project._id, {
      title: 'Due today task',
      startDate: isoFromNow(-1),
      dueDate: isoFromNow(0, 2),
    });
    const dueLater = await createTaskOk(agent, csrf, project._id, {
      title: 'Due later task',
      startDate: isoFromNow(-1),
      dueDate: isoFromNow(20),
    });

    const overdueResult = await agent.get('/api/tasks').query({ deadline: 'overdue' });
    expect(overdueResult.body.data.map((task) => task._id)).toEqual([overdue._id]);

    const todayResult = await agent.get('/api/tasks').query({ deadline: 'today' });
    expect(todayResult.body.data.map((task) => task._id)).toContain(dueToday._id);
    expect(todayResult.body.data.map((task) => task._id)).not.toContain(dueLater._id);

    const weekResult = await agent.get('/api/tasks').query({ deadline: 'week' });
    expect(weekResult.body.data.map((task) => task._id)).toContain(dueToday._id);
    expect(weekResult.body.data.map((task) => task._id)).not.toContain(dueLater._id);

    const upcomingResult = await agent.get('/api/tasks').query({ deadline: 'upcoming', limit: 50 });
    expect(upcomingResult.body.data.map((task) => task._id)).toEqual(
      expect.arrayContaining([dueToday._id, dueLater._id])
    );
    expect(upcomingResult.body.data.map((task) => task._id)).not.toContain(overdue._id);
  });

  test('updates task fields and keeps completedAt in sync with status', async () => {
    const task = await createTaskOk(agent, csrf, project._id);

    const completed = await agent
      .put(`/api/tasks/${task._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ status: 'Completed' });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe('Completed');
    expect(completed.body.data.completedAt).toBeTruthy();

    const reopened = await agent
      .put(`/api/tasks/${task._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ status: 'Review', priority: 'Critical', title: 'Design landing page v2' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data).toMatchObject({
      status: 'Review',
      priority: 'Critical',
      title: 'Design landing page v2',
      completedAt: null,
    });

    const invalidRange = await agent
      .put(`/api/tasks/${task._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ dueDate: isoFromNow(-10) });
    expect(invalidRange.status).toBe(422);
  });

  test('rejects invalid ids and nonexistent tasks', async () => {
    expect((await agent.get('/api/tasks/not-an-id')).status).toBe(400);
    expect((await agent.get('/api/tasks/64b7f8f8f8f8f8f8f8f8f8f8')).status).toBe(404);
    expect(
      (await agent.delete('/api/tasks/64b7f8f8f8f8f8f8f8f8f8f8').set('X-CSRF-Token', csrf)).status
    ).toBe(404);
  });

  test('moves a task to another owned project but not to a foreign project', async () => {
    const secondProject = await createProjectOk(agent, csrf, { name: 'Second Project' });
    const other = await authedAgent();
    const foreignProject = await createProjectOk(other.agent, other.csrf, { name: 'Foreign Project' });
    const task = await createTaskOk(agent, csrf, project._id);

    const moved = await agent
      .put(`/api/tasks/${task._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ project: secondProject._id });
    expect(moved.status).toBe(200);
    expect(moved.body.data.project._id).toBe(secondProject._id);

    const hijack = await agent
      .put(`/api/tasks/${task._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ project: foreignProject._id });
    expect(hijack.status).toBe(404);
  });

  test('deletes a task owned by the user', async () => {
    const task = await createTaskOk(agent, csrf, project._id);
    const deleted = await agent.delete(`/api/tasks/${task._id}`).set('X-CSRF-Token', csrf);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data.deletedTaskId).toBe(task._id);
    expect((await agent.get(`/api/tasks/${task._id}`)).status).toBe(404);
  });

  test('prevents one user from reading, updating or deleting another user tasks', async () => {
    const task = await createTaskOk(agent, csrf, project._id);
    const other = await authedAgent();

    const list = await other.agent.get('/api/tasks');
    expect(list.body.data).toHaveLength(0);

    expect((await other.agent.get(`/api/tasks/${task._id}`)).status).toBe(404);
    expect(
      (
        await other.agent
          .put(`/api/tasks/${task._id}`)
          .set('X-CSRF-Token', other.csrf)
          .send({ title: 'Hijacked task' })
      ).status
    ).toBe(404);
    expect(
      (await other.agent.delete(`/api/tasks/${task._id}`).set('X-CSRF-Token', other.csrf)).status
    ).toBe(404);

    const stillThere = await agent.get(`/api/tasks/${task._id}`);
    expect(stillThere.status).toBe(200);
    expect(stillThere.body.data.title).toBe(task.title);
  });
});

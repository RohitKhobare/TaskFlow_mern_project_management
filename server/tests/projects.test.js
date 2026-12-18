import { beforeEach, describe, expect, test } from 'vitest';
import {
  authedAgent,
  createProjectOk,
  createTaskOk,
  isoFromNow,
  newAgent,
  projectPayload,
} from './helpers.js';

describe('Projects API', () => {
  let agent;
  let csrf;

  beforeEach(async () => {
    ({ agent, csrf } = await authedAgent());
  });

  test('requires authentication', async () => {
    const response = await newAgent().get('/api/projects');
    expect(response.status).toBe(401);
  });

  test('creates a project with real initial task statistics', async () => {
    const response = await agent.post('/api/projects').set('X-CSRF-Token', csrf).send(projectPayload());

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      name: 'Website Redesign',
      status: 'In Progress',
      taskCount: 0,
      completedTasks: 0,
      progress: 0,
    });
    expect(response.body.data.owner).toBeTruthy();
  });

  test('validates project input and date ranges', async () => {
    const missing = await agent
      .post('/api/projects')
      .set('X-CSRF-Token', csrf)
      .send({ name: 'x' });
    expect(missing.status).toBe(422);
    const fields = missing.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'dueDate']));

    const badDates = await agent
      .post('/api/projects')
      .set('X-CSRF-Token', csrf)
      .send(projectPayload({ startDate: isoFromNow(5), dueDate: isoFromNow(1) }));
    expect(badDates.status).toBe(422);
    expect(badDates.body.errors[0].field).toBe('dueDate');

    const badStatus = await agent
      .post('/api/projects')
      .set('X-CSRF-Token', csrf)
      .send(projectPayload({ status: 'Archived' }));
    expect(badStatus.status).toBe(422);
  });

  test('lists only the owner projects with search, filter, sort and pagination', async () => {
    await createProjectOk(agent, csrf, { name: 'Alpha Website', status: 'Planning' });
    await createProjectOk(agent, csrf, { name: 'Beta Mobile App', status: 'In Progress' });
    await createProjectOk(agent, csrf, { name: 'Gamma API', status: 'Planning' });

    const all = await agent.get('/api/projects');
    expect(all.status).toBe(200);
    expect(all.body.data).toHaveLength(3);
    expect(all.body.pagination).toMatchObject({ total: 3, totalPages: 1, page: 1 });

    const search = await agent.get('/api/projects').query({ search: 'ALPHA' });
    expect(search.body.data).toHaveLength(1);
    expect(search.body.data[0].name).toBe('Alpha Website');

    const planning = await agent.get('/api/projects').query({ status: 'Planning', sort: 'name_asc' });
    expect(planning.body.data.map((project) => project.name)).toEqual(['Alpha Website', 'Gamma API']);

    const pageTwo = await agent.get('/api/projects').query({ page: 2, limit: 2, sort: 'name_asc' });
    expect(pageTwo.body.data).toHaveLength(1);
    expect(pageTwo.body.pagination).toMatchObject({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  test('search treats regular expression characters as literal text', async () => {
    await createProjectOk(agent, csrf, { name: 'Alpha Website' });
    const response = await agent.get('/api/projects').query({ search: '.*' });
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(0);
  });

  test('gets, updates and deletes a project', async () => {
    const project = await createProjectOk(agent, csrf);

    const getResponse = await agent.get(`/api/projects/${project._id}`);
    expect(getResponse.status).toBe(200);
    expect(getResponse.body.data.name).toBe(project.name);

    const updateResponse = await agent
      .put(`/api/projects/${project._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Website Redesign v2', status: 'On Hold' });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data).toMatchObject({ name: 'Website Redesign v2', status: 'On Hold' });

    const deleteResponse = await agent.delete(`/api/projects/${project._id}`).set('X-CSRF-Token', csrf);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.data.deletedProjectId).toBe(project._id);

    const missing = await agent.get(`/api/projects/${project._id}`);
    expect(missing.status).toBe(404);
  });

  test('rejects malformed ids and invalid update dates', async () => {
    const invalid = await agent.get('/api/projects/not-an-id');
    expect(invalid.status).toBe(400);

    const project = await createProjectOk(agent, csrf);
    const badDates = await agent
      .put(`/api/projects/${project._id}`)
      .set('X-CSRF-Token', csrf)
      .send({ dueDate: isoFromNow(-5) });
    expect(badDates.status).toBe(422);
    expect(badDates.body.errors[0].field).toBe('dueDate');
  });

  test('prevents one user from reading, updating or deleting another user project', async () => {
    const project = await createProjectOk(agent, csrf);
    const other = await authedAgent();

    const list = await other.agent.get('/api/projects');
    expect(list.body.data).toHaveLength(0);

    const read = await other.agent.get(`/api/projects/${project._id}`);
    expect(read.status).toBe(404);

    const update = await other.agent
      .put(`/api/projects/${project._id}`)
      .set('X-CSRF-Token', other.csrf)
      .send({ name: 'Hijacked' });
    expect(update.status).toBe(404);

    const remove = await other.agent
      .delete(`/api/projects/${project._id}`)
      .set('X-CSRF-Token', other.csrf);
    expect(remove.status).toBe(404);

    const stillThere = await agent.get(`/api/projects/${project._id}`);
    expect(stillThere.status).toBe(200);
    expect(stillThere.body.data.name).toBe(project.name);
  });

  test('returns 404 for a valid but missing project id', async () => {
    const missingId = '64b7f8f8f8f8f8f8f8f8f8f8';
    const response = await agent.delete(`/api/projects/${missingId}`).set('X-CSRF-Token', csrf);
    expect(response.status).toBe(404);
  });

  test('deleting a project removes its tasks and keeps other projects intact', async () => {
    const first = await createProjectOk(agent, csrf, { name: 'First Project' });
    const second = await createProjectOk(agent, csrf, { name: 'Second Project' });

    const firstTaskA = await createTaskOk(agent, csrf, first._id, { title: 'First project task A' });
    const firstTaskB = await createTaskOk(agent, csrf, first._id, { title: 'First project task B' });
    const secondTask = await createTaskOk(agent, csrf, second._id, { title: 'Second project task' });

    const deleted = await agent.delete(`/api/projects/${first._id}`).set('X-CSRF-Token', csrf);
    expect(deleted.status).toBe(200);
    expect(deleted.body.data.deletedTasks).toBe(2);
    expect(typeof deleted.body.data.usedTransaction).toBe('boolean');

    expect((await agent.get(`/api/tasks/${firstTaskA._id}`)).status).toBe(404);
    expect((await agent.get(`/api/tasks/${firstTaskB._id}`)).status).toBe(404);

    const keptTask = await agent.get(`/api/tasks/${secondTask._id}`);
    expect(keptTask.status).toBe(200);
    expect(keptTask.body.data.project._id).toBe(second._id);

    const keptProject = await agent.get(`/api/projects/${second._id}`);
    expect(keptProject.status).toBe(200);
    expect(keptProject.body.data.taskCount).toBe(1);
  });

  test('reports accurate task counts and progress for a project', async () => {
    const project = await createProjectOk(agent, csrf);
    await createTaskOk(agent, csrf, project._id, { title: 'Task one', status: 'Completed' });
    await createTaskOk(agent, csrf, project._id, { title: 'Task two', status: 'In Progress' });

    const response = await agent.get(`/api/projects/${project._id}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ taskCount: 2, completedTasks: 1, progress: 50 });
  });
});

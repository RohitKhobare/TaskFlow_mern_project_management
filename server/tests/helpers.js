import request from 'supertest';
import app from '../app.js';

let emailCounter = 0;

export function uniqueEmail(prefix = 'user') {
  emailCounter += 1;
  return `${prefix}.${emailCounter}.${Date.now()}@example.com`;
}

/** ISO timestamp relative to now. Useful for stable deadline tests. */
export function isoFromNow(days = 0, hours = 0) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000 + hours * 60 * 60 * 1000);
  return date.toISOString();
}

export function newAgent() {
  return request.agent(app);
}

export async function getCsrf(agent) {
  const response = await agent.get('/api/auth/csrf');
  if (response.status !== 200) {
    throw new Error(`Could not get CSRF token: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data.csrfToken;
}

export async function registerUser(agent, overrides = {}) {
  const csrf = await getCsrf(agent);
  const payload = {
    name: 'Rohit Khobare',
    email: uniqueEmail(),
    password: 'Password123',
    ...overrides,
  };

  const response = await agent
    .post('/api/auth/register')
    .set('X-CSRF-Token', csrf)
    .send(payload);

  return { response, csrf, payload };
}

export async function registerOk(agent, overrides = {}) {
  const { response, csrf, payload } = await registerUser(agent, overrides);
  if (response.status !== 201) {
    throw new Error(`Registration failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { agent, csrf, payload, user: response.body.data.user };
}

export async function authedAgent(overrides = {}) {
  return registerOk(newAgent(), overrides);
}

export function projectPayload(overrides = {}) {
  return {
    name: 'Website Redesign',
    description: 'Rebuild the company marketing website.',
    status: 'In Progress',
    startDate: isoFromNow(-1),
    dueDate: isoFromNow(30),
    ...overrides,
  };
}

export async function createProjectOk(agent, csrf, overrides = {}) {
  const response = await agent
    .post('/api/projects')
    .set('X-CSRF-Token', csrf)
    .send(projectPayload(overrides));

  if (response.status !== 201) {
    throw new Error(`Project creation failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

export function taskPayload(projectId, overrides = {}) {
  return {
    title: 'Design landing page',
    description: 'Create the hero and feature sections.',
    project: projectId,
    priority: 'High',
    status: 'To Do',
    startDate: isoFromNow(-1),
    dueDate: isoFromNow(7),
    ...overrides,
  };
}

export async function createTaskOk(agent, csrf, projectId, overrides = {}) {
  const response = await agent
    .post('/api/tasks')
    .set('X-CSRF-Token', csrf)
    .send(taskPayload(projectId, overrides));

  if (response.status !== 201) {
    throw new Error(`Task creation failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

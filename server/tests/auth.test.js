import { describe, expect, test } from 'vitest';
import {
  authedAgent,
  getCsrf,
  newAgent,
  registerOk,
  registerUser,
  uniqueEmail,
} from './helpers.js';

describe('Auth API', () => {
  test('registers a user, issues an HTTP-only cookie, and never returns the password', async () => {
    const agent = newAgent();
    const { response, payload } = await registerUser(agent);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user).toMatchObject({ name: payload.name, email: payload.email });
    expect(response.body.data.user.password).toBeUndefined();

    const cookies = response.headers['set-cookie'].join(';');
    expect(cookies).toContain('taskflow_token=');
    expect(cookies).toContain('HttpOnly');

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe(payload.email);
    expect(me.body.data.user.password).toBeUndefined();
  });

  test('rejects registration when the email already exists', async () => {
    const { payload } = await registerOk(newAgent());
    const { response } = await registerUser(newAgent(), { email: payload.email.toUpperCase() });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/already exists/i);
  });

  test('returns field errors for invalid registration input', async () => {
    const agent = newAgent();
    const csrf = await getCsrf(agent);
    const response = await agent
      .post('/api/auth/register')
      .set('X-CSRF-Token', csrf)
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(422);
    expect(response.body.success).toBe(false);
    const fields = response.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  test('blocks state-changing requests without a CSRF token', async () => {
    const response = await newAgent()
      .post('/api/auth/register')
      .send({ name: 'No Token', email: uniqueEmail(), password: 'Password123' });

    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/CSRF/i);
  });

  test('logs in with valid credentials and rejects a wrong password', async () => {
    const { payload } = await registerOk(newAgent());

    const wrongAgent = newAgent();
    const wrongCsrf = await getCsrf(wrongAgent);
    const wrong = await wrongAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', wrongCsrf)
      .send({ email: payload.email, password: 'WrongPassword999' });

    expect(wrong.status).toBe(401);
    expect(wrong.body.message).toMatch(/invalid email or password/i);

    const goodAgent = newAgent();
    const goodCsrf = await getCsrf(goodAgent);
    const good = await goodAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', goodCsrf)
      .send({ email: payload.email, password: payload.password });

    expect(good.status).toBe(200);
    expect(good.body.data.user.email).toBe(payload.email);
    expect(good.body.data.user.password).toBeUndefined();

    const me = await goodAgent.get('/api/auth/me');
    expect(me.status).toBe(200);
  });

  test('rejects an unknown email with the same generic login error', async () => {
    const agent = newAgent();
    const csrf = await getCsrf(agent);
    const response = await agent
      .post('/api/auth/login')
      .set('X-CSRF-Token', csrf)
      .send({ email: uniqueEmail('nobody'), password: 'Password123' });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Invalid email or password.');
  });

  test('logout clears the authentication cookie and blocks /me', async () => {
    const { agent, csrf } = await authedAgent();

    const logout = await agent.post('/api/auth/logout').set('X-CSRF-Token', csrf);
    expect(logout.status).toBe(200);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });

  test('protects private routes from missing and invalid tokens', async () => {
    const missing = await newAgent().get('/api/auth/me');
    expect(missing.status).toBe(401);

    const invalid = await newAgent()
      .get('/api/auth/me')
      .set('Cookie', 'taskflow_token=not-a-real-jwt');
    expect(invalid.status).toBe(401);
  });

  test('updates the profile and blocks duplicate emails or empty updates', async () => {
    const { agent, csrf } = await authedAgent();
    const other = await registerOk(newAgent());

    const noFields = await agent.put('/api/auth/profile').set('X-CSRF-Token', csrf).send({});
    expect(noFields.status).toBe(422);

    const duplicate = await agent
      .put('/api/auth/profile')
      .set('X-CSRF-Token', csrf)
      .send({ email: other.payload.email });
    expect(duplicate.status).toBe(409);

    const updated = await agent
      .put('/api/auth/profile')
      .set('X-CSRF-Token', csrf)
      .send({ name: 'Rohit M. Khobare', email: uniqueEmail('updated') });

    expect(updated.status).toBe(200);
    expect(updated.body.data.user.name).toBe('Rohit M. Khobare');
    expect(updated.body.data.user.password).toBeUndefined();

    const me = await agent.get('/api/auth/me');
    expect(me.body.data.user.name).toBe('Rohit M. Khobare');
  });

  test('changes the password after verifying the current password', async () => {
    const { agent, csrf, payload } = await authedAgent();

    const wrongCurrent = await agent
      .put('/api/auth/change-password')
      .set('X-CSRF-Token', csrf)
      .send({ currentPassword: 'WrongPass123', newPassword: 'NewPassword456', confirmPassword: 'NewPassword456' });
    expect(wrongCurrent.status).toBe(400);
    expect(wrongCurrent.body.message).toMatch(/current password is incorrect/i);
    // A wrong current password must not destroy the existing session.
    expect((await agent.get('/api/auth/me')).status).toBe(200);

    const mismatch = await agent
      .put('/api/auth/change-password')
      .set('X-CSRF-Token', csrf)
      .send({ currentPassword: payload.password, newPassword: 'NewPassword456', confirmPassword: 'Different456' });
    expect(mismatch.status).toBe(422);

    const samePassword = await agent
      .put('/api/auth/change-password')
      .set('X-CSRF-Token', csrf)
      .send({ currentPassword: payload.password, newPassword: payload.password, confirmPassword: payload.password });
    expect(samePassword.status).toBe(400);

    const changed = await agent
      .put('/api/auth/change-password')
      .set('X-CSRF-Token', csrf)
      .send({ currentPassword: payload.password, newPassword: 'NewPassword456', confirmPassword: 'NewPassword456' });
    expect(changed.status).toBe(200);

    const oldLoginAgent = newAgent();
    const oldCsrf = await getCsrf(oldLoginAgent);
    const oldLogin = await oldLoginAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', oldCsrf)
      .send({ email: payload.email, password: payload.password });
    expect(oldLogin.status).toBe(401);

    const newLoginAgent = newAgent();
    const newCsrf = await getCsrf(newLoginAgent);
    const newLogin = await newLoginAgent
      .post('/api/auth/login')
      .set('X-CSRF-Token', newCsrf)
      .send({ email: payload.email, password: 'NewPassword456' });
    expect(newLogin.status).toBe(200);
  });
});

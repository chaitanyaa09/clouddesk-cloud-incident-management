const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const env = require('../src/config/env');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./testSetup');

beforeAll(async () => {
  await setupTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await teardownTestDB();
});

describe('Authentication & Admin Bootstrap API', () => {
  const validUser = {
    name: 'Aarav Mehta',
    email: 'aarav@clouddesk.dev',
    password: 'Password123!',
    confirmPassword: 'Password123!',
  };

  test('first and subsequent public registrations receive engineer role, never admin, and set HTTP-only cookie without exposing token in JSON', async () => {
    const firstRes = await request(app).post('/api/auth/register').send(validUser);

    expect(firstRes.status).toBe(201);
    expect(firstRes.body.success).toBe(true);
    expect(firstRes.body.data.user.role).toBe('engineer');
    expect(firstRes.body.data.token).toBeUndefined();
    expect(firstRes.headers['set-cookie']).toBeDefined();
    expect(firstRes.headers['set-cookie'][0]).toContain('HttpOnly');

    const secondRes = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: 'second@clouddesk.dev' });
    expect(secondRes.status).toBe(201);
    expect(secondRes.body.data.user.role).toBe('engineer');

    const dbUser = await User.findOne({ email: validUser.email }).select('+password');
    expect(dbUser).not.toBeNull();
    expect(dbUser.password).not.toBe(validUser.password);
  });

  test('rejects invalid bootstrap secret with 403 and allows valid one-time bootstrap', async () => {
    const badRes = await request(app).post('/api/auth/bootstrap-admin').send({
      ...validUser,
      email: 'admin@clouddesk.dev',
      bootstrapSecret: 'wrong-secret',
    });
    expect(badRes.status).toBe(403);

    const goodRes = await request(app).post('/api/auth/bootstrap-admin').send({
      ...validUser,
      email: 'admin@clouddesk.dev',
      bootstrapSecret: env.adminBootstrapSecret,
    });
    expect(goodRes.status).toBe(201);
    expect(goodRes.body.data.user.role).toBe('admin');

    const repeatRes = await request(app).post('/api/auth/bootstrap-admin').send({
      ...validUser,
      email: 'admin2@clouddesk.dev',
      bootstrapSecret: env.adminBootstrapSecret,
    });
    expect(repeatRes.status).toBe(409);
  });

  test('prevents concurrent bootstrap attempts from creating multiple admins', async () => {
    const attempts = await Promise.all([
      request(app).post('/api/auth/bootstrap-admin').send({
        ...validUser,
        email: 'admin1@clouddesk.dev',
        bootstrapSecret: env.adminBootstrapSecret,
      }),
      request(app).post('/api/auth/bootstrap-admin').send({
        ...validUser,
        email: 'admin2@clouddesk.dev',
        bootstrapSecret: env.adminBootstrapSecret,
      }),
    ]);

    const statuses = attempts.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);

    const adminCount = await User.countDocuments({ role: 'admin' });
    expect(adminCount).toBe(1);
  });

  test('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('rejects mismatched confirmPassword with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, confirmPassword: 'DifferentPassword!' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('logs in via HTTP-only cookie, retrieves /api/auth/me, and clears cookie on logout', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const agent = request.agent(app);
    const loginRes = await agent.post('/api/auth/login').send({
      email: validUser.email,
      password: validUser.password,
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.token).toBeUndefined();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(validUser.email);

    const logoutRes = await agent
      .post('/api/auth/logout')
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  test('rejects invalid login credentials with 401', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const res = await request(app).post('/api/auth/login').send({
      email: validUser.email,
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('blocks unauthenticated access to /api/auth/me with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

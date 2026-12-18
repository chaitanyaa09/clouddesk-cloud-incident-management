const request = require('supertest');
const app = require('../src/app');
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

async function registerAndLogin(email, name = 'Ops Engineer') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
    confirmPassword: 'Password123!',
  });
  return { user: res.body.data.user, agent };
}

describe('Services, Team, Dashboard, and Profile APIs', () => {
  test('creates, lists, updates services and aggregates dashboard metrics', async () => {
    const { agent, user } = await registerAndLogin('lead@clouddesk.dev', 'Lead SRE');

    const svcRes = await agent
      .post('/api/services')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Core API Gateway',
        description: 'Primary edge routing and auth gateway.',
        status: 'degraded',
        tier: 'critical',
      });

    expect(svcRes.status).toBe(201);
    const serviceId = svcRes.body.data._id;

    await agent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Gateway latency',
        description: 'High p99 latency on edge nodes.',
        category: 'network',
        priority: 'critical',
        status: 'open',
        service: serviceId,
        assignee: user.id,
      });

    const overviewRes = await agent.get('/api/dashboard/overview');
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.metrics.totalIncidents).toBe(1);
    expect(overviewRes.body.data.metrics.criticalIncidents).toBe(1);
    expect(overviewRes.body.data.serviceHealth.degraded).toBe(1);

    const analyticsRes = await agent.get('/api/dashboard/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.dailyTrend.length).toBe(7);
    expect(analyticsRes.body.data.dailyTrend[6].created).toBe(1);

    const teamRes = await agent.get(`/api/team/${user.id}`);
    expect(teamRes.status).toBe(200);
    expect(teamRes.body.data.assignedIncidents.length).toBe(1);
  });

  test('updates user profile and changes password securely', async () => {
    const { agent } = await registerAndLogin('user@clouddesk.dev', 'Dev User');

    const profRes = await agent
      .patch('/api/users/profile')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ title: 'Staff SRE', themePreference: 'dark' });

    expect(profRes.status).toBe(200);
    expect(profRes.body.data.user.title).toBe('Staff SRE');
    expect(profRes.body.data.user.themePreference).toBe('dark');

    const pwRes = await agent
      .patch('/api/users/change-password')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        currentPassword: 'Password123!',
        newPassword: 'NewPassword456!',
        confirmNewPassword: 'NewPassword456!',
      });

    expect(pwRes.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'user@clouddesk.dev',
      password: 'NewPassword456!',
    });
    expect(loginNew.status).toBe(200);
  });
});

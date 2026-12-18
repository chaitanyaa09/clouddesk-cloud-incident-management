const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/User');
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

async function createAgent(email, name = 'User', role = 'engineer') {
  const agent = request.agent(app);
  if (role === 'admin') {
    const res = await agent.post('/api/auth/bootstrap-admin').send({
      name,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      bootstrapSecret: env.adminBootstrapSecret,
    });
    return { user: res.body.data.user, agent };
  }

  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
    confirmPassword: 'Password123!',
  });

  if (role === 'viewer') {
    await User.findByIdAndUpdate(res.body.data.user.id, { role: 'viewer' });
  }

  return { user: res.body.data.user, agent };
}

describe('Security, CSRF, and RBAC Verification', () => {
  test('rejects malformed and expired JWT cookies with 401', async () => {
    const malformedRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.cookieName}=not.a.valid.jwt`);
    expect(malformedRes.status).toBe(401);

    const { user } = await createAgent('expired@clouddesk.dev');
    const expiredToken = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
      expiresIn: '-10s',
    });

    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.cookieName}=${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toMatch(/expired/i);
  });

  test('blocks CSRF attempts (missing X-Requested-With or disallowed Origin)', async () => {
    const { agent } = await createAgent('csrf@clouddesk.dev', 'CSRF Tester');

    const missingHeader = await agent.post('/api/incidents').send({
      title: 'CSRF attempt',
      description: 'Should be blocked without X-Requested-With.',
      category: 'security',
      priority: 'high',
    });
    expect(missingHeader.status).toBe(403);

    const badOrigin = await agent
      .post('/api/incidents')
      .set('Origin', 'https://evil.example.com')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Cross-origin CSRF attempt',
        description: 'Should be blocked for untrusted origin.',
        category: 'security',
        priority: 'high',
      });
    expect(badOrigin.status).toBe(403);

    const validOrigin = await agent
      .post('/api/incidents')
      .set('Origin', env.clientUrl)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Valid origin request',
        description: 'Allowed from configured frontend origin.',
        category: 'security',
        priority: 'low',
      });
    expect(validOrigin.status).toBe(201);
  });

  test('enforces viewer read-only permissions across incidents and services', async () => {
    const { agent: engAgent } = await createAgent('eng@clouddesk.dev', 'Engineer', 'engineer');
    const { agent: viewerAgent } = await createAgent('viewer@clouddesk.dev', 'Viewer', 'viewer');

    const svcRes = await engAgent
      .post('/api/services')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Auth Service',
        description: 'Handles user sessions.',
        status: 'operational',
        tier: 'critical',
      });
    const svcId = svcRes.body.data._id;

    const incRes = await engAgent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Token latency',
        description: 'Slow token verification.',
        category: 'security',
        priority: 'medium',
      });
    const incId = incRes.body.data._id;

    // Viewer can read
    expect((await viewerAgent.get('/api/incidents')).status).toBe(200);
    expect((await viewerAgent.get(`/api/incidents/${incId}`)).status).toBe(200);
    expect((await viewerAgent.get('/api/services')).status).toBe(200);
    expect((await viewerAgent.get('/api/dashboard/overview')).status).toBe(200);

    // Viewer is denied all write operations with 403
    expect(
      (
        await viewerAgent
          .post('/api/incidents')
          .set('X-Requested-With', 'XMLHttpRequest')
          .send({ title: 'Blocked', description: 'Should fail', category: 'other' })
      ).status
    ).toBe(403);
    expect(
      (
        await viewerAgent
          .patch(`/api/incidents/${incId}`)
          .set('X-Requested-With', 'XMLHttpRequest')
          .send({ status: 'resolved' })
      ).status
    ).toBe(403);
    expect(
      (
        await viewerAgent
          .delete(`/api/incidents/${incId}`)
          .set('X-Requested-With', 'XMLHttpRequest')
      ).status
    ).toBe(403);
    expect(
      (
        await viewerAgent
          .post('/api/services')
          .set('X-Requested-With', 'XMLHttpRequest')
          .send({ name: 'Blocked', description: 'Should fail' })
      ).status
    ).toBe(403);
    expect(
      (
        await viewerAgent
          .patch(`/api/services/${svcId}`)
          .set('X-Requested-With', 'XMLHttpRequest')
          .send({ status: 'degraded' })
      ).status
    ).toBe(403);
    expect(
      (
        await viewerAgent
          .delete(`/api/services/${svcId}`)
          .set('X-Requested-With', 'XMLHttpRequest')
      ).status
    ).toBe(403);
  });

  test('prevents mass-assignment of role during registration and profile update', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Attempt Escalation',
      email: 'escalate@clouddesk.dev',
      password: 'Password123!',
      confirmPassword: 'Password123!',
      role: 'admin',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('engineer');

    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({
      email: 'escalate@clouddesk.dev',
      password: 'Password123!',
    });

    const profRes = await agent
      .patch('/api/users/profile')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ name: 'Updated Name', role: 'admin' });

    expect(profRes.status).toBe(200);
    expect(profRes.body.data.user.role).toBe('engineer');
  });

  test('enforces ownership authorization on service deletion', async () => {
    const { agent: adminAgent } = await createAgent('admin@clouddesk.dev', 'Admin', 'admin');
    const { agent: ownerAgent } = await createAgent('owner@clouddesk.dev', 'Owner', 'engineer');
    const { agent: otherAgent } = await createAgent('other@clouddesk.dev', 'Other', 'engineer');

    const svcRes = await ownerAgent
      .post('/api/services')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        name: 'Billing API',
        description: 'Handles subscription invoices.',
        status: 'operational',
        tier: 'critical',
      });

    const svcId = svcRes.body.data._id;

    const forbidden = await otherAgent
      .delete(`/api/services/${svcId}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(forbidden.status).toBe(403);

    const allowed = await adminAgent
      .delete(`/api/services/${svcId}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(allowed.status).toBe(200);
  });

  test('includes Helmet security headers and CORS allow-origin for configured client', async () => {
    const res = await request(app).get('/api/health').set('Origin', env.clientUrl);

    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['access-control-allow-origin']).toBe(env.clientUrl);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  test('records activity when only category is updated on an incident', async () => {
    const { agent } = await createAgent('cat@clouddesk.dev', 'Engineer');

    const createRes = await agent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'DNS resolution flakiness',
        description: 'Intermittent NXDOMAIN errors in us-east-1.',
        category: 'application',
        priority: 'medium',
      });

    const incId = createRes.body.data._id;

    const patchRes = await agent
      .patch(`/api/incidents/${incId}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ category: 'network' });

    expect(patchRes.status).toBe(200);

    const actRes = await agent.get(`/api/incidents/${incId}/activities`);
    expect(actRes.body.data.some((a) => a.action === 'updated')).toBe(true);
  });
});

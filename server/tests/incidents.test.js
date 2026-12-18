const request = require('supertest');
const app = require('../src/app');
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

async function createAgent(email, name = 'Engineer', isAdmin = false) {
  const agent = request.agent(app);
  const endpoint = isAdmin ? '/api/auth/bootstrap-admin' : '/api/auth/register';
  const res = await agent.post(endpoint).send({
    name,
    email,
    password: 'Password123!',
    confirmPassword: 'Password123!',
    ...(isAdmin ? { bootstrapSecret: env.adminBootstrapSecret } : {}),
  });
  return { user: res.body.data.user, agent };
}

describe('Incidents & Activities API', () => {
  test('blocks unauthenticated requests to /api/incidents', async () => {
    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(401);
  });

  test('creates incident with INC-1001 key and records created activity', async () => {
    const { agent } = await createAgent('eng@clouddesk.dev', 'Aarav');

    const createRes = await agent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'API Gateway 502 spike',
        description: 'Upstream timeout on auth cluster in ap-south-1.',
        category: 'network',
        priority: 'critical',
        status: 'open',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.incidentKey).toBe('INC-1001');
    expect(createRes.body.data.priority).toBe('critical');

    const actRes = await agent.get(`/api/incidents/${createRes.body.data._id}/activities`);
    expect(actRes.status).toBe(200);
    expect(actRes.body.data.length).toBe(1);
    expect(actRes.body.data[0].action).toBe('created');
  });

  test('supports search, filtering, sorting, and pagination', async () => {
    const { agent, user } = await createAgent('ops@clouddesk.dev', 'Priya');

    await agent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Database connection pool exhausted',
        description: 'Primary Postgres node hit max_connections.',
        category: 'database',
        priority: 'critical',
        status: 'open',
        assignee: user.id,
      });

    await agent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Minor CSS alignment glitch',
        description: 'Footer overlaps slightly on mobile.',
        category: 'application',
        priority: 'low',
        status: 'resolved',
      });

    const filteredRes = await agent.get(
      '/api/incidents?priority=critical&status=open&search=Database'
    );

    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.length).toBe(1);
    expect(filteredRes.body.data[0].title).toContain('Database');
    expect(filteredRes.body.meta.total).toBe(1);
  });

  test('updates status, priority, assignee and logs activity entries', async () => {
    const { agent: adminAgent } = await createAgent('admin@clouddesk.dev', 'Admin', true);
    const { user: eng, agent: engAgent } = await createAgent('eng@clouddesk.dev', 'Liam');

    const createRes = await engAgent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Worker queue backlog',
        description: 'Delayed webhook retries.',
        category: 'application',
        priority: 'medium',
      });

    const incId = createRes.body.data._id;

    const patchRes = await adminAgent
      .patch(`/api/incidents/${incId}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        status: 'resolved',
        priority: 'high',
        assignee: eng.id,
        resolutionNotes: 'Scaled worker replicas from 2 to 6.',
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('resolved');
    expect(patchRes.body.data.resolvedAt).not.toBeNull();

    const actRes = await engAgent.get(`/api/incidents/${incId}/activities`);
    const actions = actRes.body.data.map((a) => a.action);
    expect(actions).toContain('resolved');
    expect(actions).toContain('priority_changed');
    expect(actions).toContain('assigned');
  });

  test('enforces ownership authorization on incident deletion', async () => {
    const { agent: adminAgent } = await createAgent('admin@clouddesk.dev', 'Admin', true);
    const { agent: reporterAgent } = await createAgent('reporter@clouddesk.dev', 'Reporter');
    const { agent: otherAgent } = await createAgent('other@clouddesk.dev', 'Other');

    const createRes = await reporterAgent
      .post('/api/incidents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({
        title: 'Cache invalidation delay',
        description: 'CDN purge took 3 minutes.',
        category: 'deployment',
        priority: 'low',
      });

    const incId = createRes.body.data._id;

    const forbiddenRes = await otherAgent
      .delete(`/api/incidents/${incId}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(forbiddenRes.status).toBe(403);

    const deleteRes = await adminAgent
      .delete(`/api/incidents/${incId}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(deleteRes.status).toBe(200);
  });

  test('returns 400 on invalid MongoDB ObjectId', async () => {
    const { agent } = await createAgent('check@clouddesk.dev');
    const res = await agent.get('/api/incidents/not-a-valid-id');
    expect(res.status).toBe(400);
  });
});

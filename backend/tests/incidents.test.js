const request = require('supertest');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./helpers');

let app;

beforeAll(async () => {
  app = await setupTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await teardownTestDB();
});

async function registerUser(email = 'sre@example.com', name = 'SRE User') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return res.body.data.token;
}

describe('Incidents API', () => {
  test('Full CRUD lifecycle, timeline tracking, status transitions, and summary', async () => {
    const token = await registerUser();

    // Create incident
    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'API Gateway latency spike',
        service: 'api-gateway',
        environment: 'production',
        severity: 'P1',
        summary: 'p99 jumped to 4s in us-east-1',
        tags: ['Latency', 'latency', 'gateway'],
      });

    expect(createRes.status).toBe(201);
    const incident = createRes.body.data.incident;
    expect(incident.tags).toEqual(['latency', 'gateway']);
    expect(incident.timeline).toHaveLength(1);
    expect(incident.resolvedAt).toBeNull();

    // Add investigation note
    const noteRes = await request(app)
      .post(`/api/incidents/${incident._id}/notes`)
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Scaled gateway replicas from 4 to 8.' });

    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.incident.timeline).toHaveLength(2);

    // Resolve incident -> sets resolvedAt and appends resolution timeline entry
    const patchRes = await request(app)
      .patch(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'resolved', resolution: 'Rollback completed.' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.incident.resolvedAt).toBeTruthy();
    expect(patchRes.body.data.incident.timeline).toHaveLength(3);

    // Summary endpoint reflects resolved count and MTTR
    const summaryRes = await request(app)
      .get('/api/incidents/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.data.totalIncidents).toBe(1);
    expect(summaryRes.body.data.resolvedIncidents).toBe(1);
    expect(summaryRes.body.data.activeIncidents).toBe(0);
    expect(summaryRes.body.data.mttrMinutes).toBeGreaterThanOrEqual(1);

    // Delete incident
    const delRes = await request(app)
      .delete(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const getAfterDel = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getAfterDel.status).toBe(404);
  });

  test('Filters, regex-safe search, and severity sorting work properly', async () => {
    const token = await registerUser();

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Minor disk warning', service: 'worker', severity: 'P3' });

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Critical outage [prod]', service: 'checkout-api', severity: 'P1' });

    const sortRes = await request(app)
      .get('/api/incidents?sort=severity')
      .set('Authorization', `Bearer ${token}`);

    expect(sortRes.status).toBe(200);
    expect(sortRes.body.data.items[0].severity).toBe('P1');

    // Search with regex special characters must not crash
    const searchRes = await request(app)
      .get('/api/incidents?search=[prod]')
      .set('Authorization', `Bearer ${token}`);

    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.items).toHaveLength(1);
  });

  test('Export returns filtered RFC-4180 CSV scoped to the authenticated user', async () => {
    const token = await registerUser();
    const otherToken = await registerUser('other@example.com', 'Other User');

    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Checkout, "database" outage',
        service: 'checkout',
        severity: 'P1',
        summary: 'Line one\r\nLine two',
      });
    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Worker issue', service: 'worker', severity: 'P2' });
    await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ title: 'Private checkout incident', service: 'checkout', severity: 'P1' });

    const res = await request(app)
      .get('/api/incidents/export?service=checkout')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toContain('incidents.csv');
    expect(res.text).toContain('"Checkout, ""database"" outage"');
    expect(res.text).toContain('"Line one\r\nLine two"');
    expect(res.text).not.toContain('Worker issue');
    expect(res.text).not.toContain('Private checkout incident');
  });

  test('Reopening a resolved incident clears resolvedAt', async () => {
    const token = await registerUser();
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Resolved issue', service: 'api', status: 'resolved' });
    const incidentId = created.body.data.incident._id;

    const reopened = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'investigating' });

    expect(reopened.status).toBe(200);
    expect(reopened.body.data.incident.status).toBe('investigating');
    expect(reopened.body.data.incident.resolvedAt).toBeNull();
  });

  test('Empty PATCH body and limit above 100 return 400', async () => {
    const token = await registerUser();
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Patch validation issue', service: 'api' });
    const incidentId = created.body.data.incident._id;

    const patchRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    const limitRes = await request(app)
      .get('/api/incidents?limit=999')
      .set('Authorization', `Bearer ${token}`);

    expect(patchRes.status).toBe(400);
    expect(limitRes.status).toBe(400);
  });

  test('Users cannot access another user’s incidents', async () => {
    const tokenA = await registerUser('a@example.com', 'User A');
    const tokenB = await registerUser('b@example.com', 'User B');

    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Private incident', service: 'billing', severity: 'P2' });

    const res = await request(app)
      .get(`/api/incidents/${created.body.data.incident._id}`)
      .set('Authorization', `Bearer ${tokenB}`);

    expect(res.status).toBe(404);
  });

  test('Invalid ObjectId returns clean 400 error', async () => {
    const token = await registerUser();
    const res = await request(app)
      .get('/api/incidents/not-a-valid-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});


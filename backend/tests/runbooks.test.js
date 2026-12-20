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

async function registerUser() {
  const res = await request(app).post('/api/auth/register').send({
    name: 'SRE Lead',
    email: 'lead@example.com',
    password: 'Password123!',
  });
  return res.body.data.token;
}

describe('Runbooks API & Incident Linking', () => {
  test('Creates runbook with normalized step ordering and links on incident detail', async () => {
    const token = await registerUser();

    const rbRes = await request(app)
      .post('/api/runbooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Restart stuck payment pods',
        service: 'checkout-api',
        severity: 'P1',
        triggerCondition: 'Error rate > 5%',
        steps: [
          { title: 'Check pod status', command: 'kubectl get pods' },
          { title: 'Perform rolling restart', command: 'kubectl rollout restart deploy/checkout-api' },
        ],
      });

    expect(rbRes.status).toBe(201);
    expect(rbRes.body.data.runbook.steps[0].order).toBe(1);
    expect(rbRes.body.data.runbook.steps[1].order).toBe(2);

    const incRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Checkout pods unresponsive',
        service: 'checkout-api',
        severity: 'P1',
      });

    const detailRes = await request(app)
      .get(`/api/incidents/${incRes.body.data.incident._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.relatedRunbooks).toHaveLength(1);
    expect(detailRes.body.data.relatedRunbooks[0].title).toBe(
      'Restart stuck payment pods'
    );
  });

  test('Updates and deletes a runbook', async () => {
    const token = await registerUser();

    const created = await request(app)
      .post('/api/runbooks')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Old title',
        service: 'worker',
        severity: 'P3',
        steps: [{ title: 'Step one' }],
      });

    const id = created.body.data.runbook._id;

    const patchRes = await request(app)
      .patch(`/api/runbooks/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated title' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.runbook.title).toBe('Updated title');

    const delRes = await request(app)
      .delete(`/api/runbooks/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
  });
});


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

describe('Auth & Health API', () => {
  test('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database).toBe('connected');
  });

  test('POST /api/auth/register creates user and returns JWT without passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Engineer',
      email: 'ALICE@example.com',
      password: 'Password123!',
      team: 'SRE Core',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    const payload = {
      name: 'Alice Engineer',
      email: 'alice@example.com',
      password: 'Password123!',
    };
    await request(app).post('/api/auth/register').send(payload);
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/register rejects weak password with 400 validation details', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(2);
  });

  test('POST /api/auth/login succeeds with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob SRE',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123!',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${okRes.body.data.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('bob@example.com');
  });

  test('Protected route returns 401 without Bearer token', async () => {
    const res = await request(app).get('/api/incidents');
    expect(res.status).toBe(401);
  });
});


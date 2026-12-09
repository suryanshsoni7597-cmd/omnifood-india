const request = require('supertest');
const { start, stop, api, DEMO, getApp } = require('./helpers');

beforeAll(start, 120000);
afterAll(stop);

const cookieOf = (res) => (res.headers['set-cookie'] || []).map((c) => c.split(';')[0]).find((c) => c.startsWith('omnifood_rt='));

describe('Authentication', () => {
  it('rejects a wrong password with 401', async () => {
    const res = await api('post', '/auth/login', { body: { email: DEMO.customer[0], password: 'wrong' } });
    expect(res.status).toBe(401);
  });

  it('logs in and sets the refresh cookie', async () => {
    const res = await api('post', '/auth/login', { body: { email: DEMO.customer[0], password: DEMO.customer[1] } });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeDefined();
    expect(cookieOf(res)).toBeDefined();
  });

  it('returns the signed-in user from /auth/me', async () => {
    const login = await api('post', '/auth/login', { body: { email: DEMO.customer[0], password: DEMO.customer[1] } });
    const res = await api('get', '/auth/me', { token: login.body.data.accessToken });
    expect(res.body.data.user.email).toBe(DEMO.customer[0]);
  });

  it('rejects requests without a token', async () => {
    const res = await api('get', '/auth/me');
    expect(res.status).toBe(401);
  });

  it('rotates refresh tokens and revokes the family when an old one is reused', async () => {
    const login = await api('post', '/auth/login', { body: { email: DEMO.customer[0], password: DEMO.customer[1] } });
    const first = cookieOf(login);

    const refreshed = await api('post', '/auth/refresh', { cookie: first });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toBeDefined();
    const second = cookieOf(refreshed);

    const reuse = await api('post', '/auth/refresh', { cookie: first });
    expect(reuse.status).toBe(401);

    const afterTheft = await api('post', '/auth/refresh', { cookie: second });
    expect(afterTheft.status).toBe(401);
  });

  it('rejects a weak password at sign-up', async () => {
    const res = await api('post', '/auth/register', { body: { name: 'Test User', email: 'weak@test.in', password: 'short' } });
    expect(res.status).toBe(400);
  });

  it('registers a new user', async () => {
    const res = await api('post', '/auth/register', { body: { name: 'Test User', email: 'new@test.in', password: 'Testing123' } });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('refuses a duplicate email', async () => {
    const res = await api('post', '/auth/register', { body: { name: 'Test User', email: 'new@test.in', password: 'Testing123' } });
    expect(res.status).toBe(409);
  });

  it('blocks NoSQL injection in the login form', async () => {
    const res = await api('post', '/auth/login', { body: { email: { $gt: '' }, password: 'x' } });
    expect(res.status).toBe(400);
  });

  it('answers the health checks', async () => {
    expect((await request(getApp()).get('/healthz')).status).toBe(200);
    expect((await api('get', '/health')).status).toBe(200);
  });
});

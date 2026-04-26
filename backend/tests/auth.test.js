'use strict';

/**
 * Auth Routes Tests
 * POST /api/v1/auth/login
 * GET  /api/v1/auth/me
 * POST /api/v1/auth/logout
 * POST /api/v1/auth/refresh
 */

const request = require('supertest');

// ── Mock the database pool before anything imports it ──────────────────────────
jest.mock('../src/config/database');

const pool = require('../src/config/database');

// ── Helpers ────────────────────────────────────────────────────────────────────
const bcrypt = require('bcrypt');
const jwtConfig = require('../src/config/jwt');

// Pre-hashed Password123! (bcrypt rounds=12 is slow; use 1 in tests)
let passwordHash;
let validUser;

beforeAll(async () => {
  passwordHash = await bcrypt.hash('Password123!', 1);
  validUser = {
    id: 'aaaaaaaa-0000-0000-0000-000000000001',
    email: 'sarah.chen@breviqos.com',
    first_name: 'Sarah',
    last_name: 'Chen',
    role: 'PARTNER',
    password_hash: passwordHash,
    is_active: true,
    avatar_url: null,
  };
});

// ── App (imported after mock) ─────────────────────────────────────────────────
let app;
beforeAll(() => {
  // Suppress morgan / console output during tests
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_secret_32_characters_longenough';
  process.env.JWT_REFRESH_SECRET = 'test_refresh_32_characters_longenough';
  app = require('../src/index');
});

// ── Reset mocks between tests ─────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/login
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/auth/login', () => {
  test('200 – valid credentials → returns accessToken + user', async () => {
    pool.query
      // SELECT user by email
      .mockResolvedValueOnce({ rows: [validUser] })
      // INSERT refresh_token
      .mockResolvedValueOnce({ rows: [] })
      // UPDATE last_login_at
      .mockResolvedValueOnce({ rows: [] })
      // INSERT activity_log (fire-and-forget, may not be awaited in strict order)
      .mockResolvedValue({ rows: [] });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'sarah.chen@breviqos.com', password: 'Password123!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(res.body.data.user).toMatchObject({
      email: 'sarah.chen@breviqos.com',
      role: 'PARTNER',
    });
  });

  test('401 – wrong password', async () => {
    pool.query.mockResolvedValueOnce({ rows: [validUser] });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'sarah.chen@breviqos.com', password: 'WrongPass!' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('401 – unknown email', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123!' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('422 – missing email field → validation error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ password: 'Password123!' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('422 – missing password field → validation error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'sarah.chen@breviqos.com' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
  });

  test('422 – missing both fields → validation error', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({});

    expect(res.status).toBe(422);
  });

  test('429 – rate limit after 11 attempts', async () => {
    // The rate limiter on /api/v1/auth/login allows 10 req/minute.
    // Each attempt returns 401 (unknown user); the 11th must get 429.
    pool.query.mockResolvedValue({ rows: [] });

    let lastRes;
    for (let i = 0; i < 11; i++) {
      lastRes = await request(app) // eslint-disable-line no-await-in-loop
        .post('/api/v1/auth/login')
        .send({ email: `attempt${i}@example.com`, password: 'x' });
    }

    expect(lastRes.status).toBe(429);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/auth/me
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/v1/auth/me', () => {
  test('401 – no Authorization header', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  test('401 – malformed / invalid token', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer this.is.not.valid');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_INVALID');
  });

  test('200 – valid token → returns user profile', async () => {
    const token = jwtConfig.generateAccessToken({
      userId: validUser.id,
      role: validUser.role,
    });

    const meRow = {
      id: validUser.id,
      email: validUser.email,
      first_name: validUser.first_name,
      last_name: validUser.last_name,
      role: validUser.role,
      avatar_url: null,
      is_active: true,
      must_change_password: false,
      last_login_at: null,
      created_at: new Date().toISOString(),
    };

    pool.query
      // authenticate middleware: SELECT user by id
      .mockResolvedValueOnce({ rows: [{ ...meRow }] })
      // getMe controller: SELECT full user
      .mockResolvedValueOnce({ rows: [meRow] });

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.role).toBe('PARTNER');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/logout
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/auth/logout', () => {
  test('200 – clears cookie and confirms logout', async () => {
    // No refresh-token cookie sent → logout still succeeds gracefully
    pool.query.mockResolvedValue({ rows: [] });

    const res = await request(app).post('/api/v1/auth/logout');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.message).toMatch(/logged out/i);

    // Cookie should be cleared
    const setCookie = res.headers['set-cookie'] || [];
    const refreshCookieCleared = setCookie.some(
      (c) => c.startsWith('refreshToken=;') || c.includes('refreshToken=;')
    );
    expect(refreshCookieCleared).toBe(true);
  });

  test('200 – with a valid refresh-token cookie → revokes token', async () => {
    // Simulate a stored token row
    const fakeToken = 'fake-refresh-token-value';
    const fakeHash = await bcrypt.hash(fakeToken, 1);

    pool.query
      // SELECT active refresh tokens
      .mockResolvedValueOnce({ rows: [{ id: 'tok-1', token_hash: fakeHash }] })
      // UPDATE revoked_at
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', `refreshToken=${fakeToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/auth/refresh
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/auth/refresh', () => {
  test('401 – no refresh-token cookie', async () => {
    const res = await request(app).post('/api/v1/auth/refresh');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_REFRESH_TOKEN');
  });

  test('401 – invalid / unrecognised refresh token', async () => {
    pool.query.mockResolvedValueOnce({ rows: [] }); // no stored tokens

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', 'refreshToken=bad-token-value');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_REFRESH_TOKEN');
  });

  test('200 – valid refresh cookie → returns new accessToken', async () => {
    const fakeToken = 'valid-refresh-token-abc123';
    const fakeHash = await bcrypt.hash(fakeToken, 1);

    const storedToken = {
      id: 'tok-abc',
      user_id: validUser.id,
      token_hash: fakeHash,
      expires_at: new Date(Date.now() + 86400000),
      revoked_at: null,
    };

    pool.query
      // SELECT active refresh tokens
      .mockResolvedValueOnce({ rows: [storedToken] })
      // UPDATE revoked_at (revoke old)
      .mockResolvedValueOnce({ rows: [] })
      // SELECT user
      .mockResolvedValueOnce({ rows: [{ id: validUser.id, email: validUser.email, role: validUser.role, is_active: true }] })
      // INSERT new refresh token
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', `refreshToken=${fakeToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
    expect(typeof res.body.data.accessToken).toBe('string');
  });
});

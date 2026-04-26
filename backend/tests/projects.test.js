'use strict';

/**
 * Projects Routes Tests
 * GET    /api/v1/projects
 * POST   /api/v1/projects
 * GET    /api/v1/projects/:id
 * PATCH  /api/v1/projects/:id
 * DELETE /api/v1/projects/:id
 */

const request = require('supertest');

// ── Mock DB pool ──────────────────────────────────────────────────────────────
jest.mock('../src/config/database');
const pool = require('../src/config/database');

// ── Fixtures ──────────────────────────────────────────────────────────────────
const jwtConfig = require('../src/config/jwt');

const PARTNER_ID    = 'user-0000-0000-0000-partner000001';
const PM_ID         = 'user-0000-0000-0000-pm000000000001';
const CONSULTANT_ID = 'user-0000-0000-0000-consultant0001';
const PROJECT_ID    = 'proj-0000-0000-0000-project000001';
const NONEXIST_ID   = 'proj-0000-0000-0000-doesnotexist1';

const partnerUser = {
  id: PARTNER_ID,
  email: 'partner@breviqos.com',
  first_name: 'Partner',
  last_name: 'User',
  role: 'PARTNER',
  is_active: true,
};

const pmUser = {
  id: PM_ID,
  email: 'pm@breviqos.com',
  first_name: 'PM',
  last_name: 'User',
  role: 'PROJECT_MANAGER',
  is_active: true,
};

const consultantUser = {
  id: CONSULTANT_ID,
  email: 'consultant@breviqos.com',
  first_name: 'Consultant',
  last_name: 'User',
  role: 'CONSULTANT',
  is_active: true,
};

const sampleProject = {
  id: PROJECT_ID,
  name: 'Alpha Project',
  description: 'A test project',
  status: 'PLANNING',
  billing_type: 'FIXED',
  budget_total: 50000,
  start_date: null,
  end_date: null,
  deadline: null,
  created_at: new Date().toISOString(),
  client_name: 'ACME Corp',
  owner_name: 'Partner User',
  member_count: '2',
  task_count: '5',
  owner_id: PARTNER_ID,
};

// ── Token helpers ─────────────────────────────────────────────────────────────
function makeToken(user) {
  return jwtConfig.generateAccessToken({ userId: user.id, role: user.role });
}

// ── App ───────────────────────────────────────────────────────────────────────
let app;
beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_secret_32_characters_longenough';
  process.env.JWT_REFRESH_SECRET = 'test_refresh_32_characters_longenough';
  app = require('../src/index');
});

beforeEach(() => {
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/projects
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/v1/projects', () => {
  test('401 – no token', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(401);
  });

  test('200 – PARTNER token → returns array of projects', async () => {
    pool.query
      // authenticate middleware
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // list projects (no join condition for PARTNER / FINANCE_ADMIN)
      .mockResolvedValueOnce({ rows: [sampleProject, { ...sampleProject, id: 'proj-2' }] });

    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.projects)).toBe(true);
    expect(res.body.data.projects.length).toBeGreaterThanOrEqual(1);
  });

  test('200 – CONSULTANT token → only returns projects they are members of', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [consultantUser] })
      // list with inner join on project_members
      .mockResolvedValueOnce({ rows: [sampleProject] });

    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.projects)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/projects
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/projects', () => {
  test('201 – PARTNER creates project', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // INSERT project
      .mockResolvedValueOnce({ rows: [sampleProject] })
      // INSERT project_member (auto-add creator as LEAD)
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({ name: 'Alpha Project', billingType: 'FIXED' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.project).toHaveProperty('id');
    expect(res.body.data.project.name).toBe('Alpha Project');
  });

  test('403 – CONSULTANT cannot create project', async () => {
    pool.query.mockResolvedValueOnce({ rows: [consultantUser] });

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({ name: 'Beta Project' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('422 – missing required name field', async () => {
    pool.query.mockResolvedValueOnce({ rows: [partnerUser] });

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({ billingType: 'FIXED' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('422 – invalid billingType enum', async () => {
    pool.query.mockResolvedValueOnce({ rows: [partnerUser] });

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({ name: 'New Project', billingType: 'INVALID_TYPE' });

    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/v1/projects/:id
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/v1/projects/:id', () => {
  test('200 – PARTNER fetches existing project', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // SELECT project (PARTNER skips access check)
      .mockResolvedValueOnce({ rows: [sampleProject] })
      // SELECT members
      .mockResolvedValueOnce({ rows: [] })
      // SELECT task stats
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get(`/api/v1/projects/${PROJECT_ID}`)
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`);

    expect(res.status).toBe(200);
    expect(res.body.data.project.id).toBe(PROJECT_ID);
  });

  test('404 – project does not exist', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // SELECT project returns empty
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get(`/api/v1/projects/${NONEXIST_ID}`)
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  test('403 – CONSULTANT with no membership', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [consultantUser] })
      // access check (project_members lookup) → no rows
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get(`/api/v1/projects/${PROJECT_ID}`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`);

    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/projects/:id
// ─────────────────────────────────────────────────────────────────────────────
describe('PATCH /api/v1/projects/:id', () => {
  test('200 – owner PM updates project', async () => {
    const updatedProject = { ...sampleProject, name: 'Renamed Project', owner_id: PM_ID };

    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [pmUser] })
      // SELECT owner_id check
      .mockResolvedValueOnce({ rows: [{ owner_id: PM_ID }] })
      // UPDATE project
      .mockResolvedValueOnce({ rows: [updatedProject] });

    const res = await request(app)
      .patch(`/api/v1/projects/${PROJECT_ID}`)
      .set('Authorization', `Bearer ${makeToken(pmUser)}`)
      .send({ name: 'Renamed Project' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.project.name).toBe('Renamed Project');
  });

  test('403 – PM who is not the owner cannot update', async () => {
    const otherPm = { ...pmUser, id: 'user-0000-0000-0000-otherpm00001' };

    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [otherPm] })
      // SELECT owner_id: owner is PARTNER_ID, not otherPm
      .mockResolvedValueOnce({ rows: [{ owner_id: PARTNER_ID }] });

    const res = await request(app)
      .patch(`/api/v1/projects/${PROJECT_ID}`)
      .set('Authorization', `Bearer ${jwtConfig.generateAccessToken({ userId: otherPm.id, role: otherPm.role })}`)
      .send({ name: 'Hacked Name' });

    expect(res.status).toBe(403);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/v1/projects/:id
// ─────────────────────────────────────────────────────────────────────────────
describe('DELETE /api/v1/projects/:id', () => {
  test('403 – PROJECT_MANAGER cannot delete (only PARTNER can)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [pmUser] });

    const res = await request(app)
      .delete(`/api/v1/projects/${PROJECT_ID}`)
      .set('Authorization', `Bearer ${makeToken(pmUser)}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('200 – PARTNER archives (soft-deletes) project', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // UPDATE project status = ARCHIVED
      .mockResolvedValueOnce({ rows: [{ id: PROJECT_ID, name: 'Alpha Project', status: 'ARCHIVED' }] });

    const res = await request(app)
      .delete(`/api/v1/projects/${PROJECT_ID}`)
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.project.status).toBe('ARCHIVED');
  });
});

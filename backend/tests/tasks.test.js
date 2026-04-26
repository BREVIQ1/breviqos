'use strict';

/**
 * Tasks Routes Tests
 * GET   /api/v1/tasks
 * POST  /api/v1/tasks
 * PATCH /api/v1/tasks/:id/status
 * POST  /api/v1/tasks/:id/time-logs
 * POST  /api/v1/tasks/:id/comments
 */

const request = require('supertest');

// ── Mock DB pool ──────────────────────────────────────────────────────────────
jest.mock('../src/config/database');
const pool = require('../src/config/database');

// ── Fixtures ──────────────────────────────────────────────────────────────────
const jwtConfig = require('../src/config/jwt');

const PARTNER_ID    = 'user-0000-task-0000-partner000001';
const CONSULTANT_ID = 'user-0000-task-0000-consultant0001';
const CLIENT_ID     = 'user-0000-task-0000-client0000001';
const PROJECT_ID    = 'proj-0000-task-0000-project000001';
const TASK_ID       = 'task-0000-task-0000-task00000001a';

const partnerUser = {
  id: PARTNER_ID,
  email: 'partner@breviqos.com',
  first_name: 'Partner',
  last_name: 'User',
  role: 'PARTNER',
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

const clientUser = {
  id: CLIENT_ID,
  email: 'client@acme.com',
  first_name: 'Client',
  last_name: 'User',
  role: 'CLIENT',
  is_active: true,
};

const sampleTask = {
  id: TASK_ID,
  title: 'Build login page',
  status: 'TODO',
  priority: 'MEDIUM',
  type: 'TASK',
  story_points: 3,
  due_date: null,
  estimated_hours: 8,
  tags: null,
  order_index: 0,
  created_at: new Date().toISOString(),
  project_id: PROJECT_ID,
  sprint_id: null,
  epic_id: null,
  assignee_name: 'Consultant User',
  assignee_avatar: null,
  project_name: 'Alpha Project',
  epic_title: null,
  epic_color: null,
  reporter_id: PARTNER_ID,
  assignee_id: CONSULTANT_ID,
};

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
// GET /api/v1/tasks
// ─────────────────────────────────────────────────────────────────────────────
describe('GET /api/v1/tasks', () => {
  test('401 – requires authentication', async () => {
    const res = await request(app).get('/api/v1/tasks');
    expect(res.status).toBe(401);
  });

  test('200 – PARTNER can list all tasks', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // list tasks
      .mockResolvedValueOnce({ rows: [sampleTask] });

    const res = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.tasks)).toBe(true);
  });

  test('200 – filters by project_id when param provided', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // list tasks filtered by project_id
      .mockResolvedValueOnce({ rows: [sampleTask] });

    const res = await request(app)
      .get(`/api/v1/tasks?project_id=${PROJECT_ID}`)
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`);

    expect(res.status).toBe(200);
    // The controller should use the project_id param in its query
    const [, queryArgs] = pool.query.mock.calls[1];
    expect(queryArgs).toContain(PROJECT_ID);
  });

  test('200 – CONSULTANT only sees tasks from their projects', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [consultantUser] })
      // list tasks (subquery filters by project membership)
      .mockResolvedValueOnce({ rows: [sampleTask] });

    const res = await request(app)
      .get('/api/v1/tasks')
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`);

    expect(res.status).toBe(200);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/tasks
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/tasks', () => {
  test('201 – creates task with valid payload', async () => {
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [partnerUser] })
      // access check (PARTNER skips)
      .mockResolvedValueOnce({ rows: [{ id: 'member-row' }] })
      // INSERT task
      .mockResolvedValueOnce({ rows: [sampleTask] })
      // INSERT activity_log
      .mockResolvedValue({ rows: [] });

    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({
        projectId: PROJECT_ID,
        title: 'Build login page',
        priority: 'MEDIUM',
        type: 'TASK',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.task).toHaveProperty('id');
    expect(res.body.data.task.title).toBe('Build login page');
  });

  test('422 – missing projectId', async () => {
    pool.query.mockResolvedValueOnce({ rows: [partnerUser] });

    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({ title: 'No project ID' });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('422 – missing title', async () => {
    pool.query.mockResolvedValueOnce({ rows: [partnerUser] });

    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({ projectId: PROJECT_ID });

    expect(res.status).toBe(422);
  });

  test('422 – invalid storyPoints (not in Fibonacci set)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [partnerUser] });

    const res = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${makeToken(partnerUser)}`)
      .send({ projectId: PROJECT_ID, title: 'Some task', storyPoints: 7 });

    expect(res.status).toBe(422);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/v1/tasks/:id/status
// ─────────────────────────────────────────────────────────────────────────────
describe('PATCH /api/v1/tasks/:id/status', () => {
  test('200 – updates status and logs activity', async () => {
    const updatedTask = { ...sampleTask, status: 'IN_PROGRESS' };

    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [consultantUser] })
      // SELECT existing task
      .mockResolvedValueOnce({ rows: [sampleTask] })
      // UPDATE status
      .mockResolvedValueOnce({ rows: [updatedTask] })
      // INSERT activity_log
      .mockResolvedValueOnce({ rows: [] })
      // Notification (status IN_REVIEW triggers PM lookup; IN_PROGRESS does not)
      .mockResolvedValue({ rows: [] });

    const res = await request(app)
      .patch(`/api/v1/tasks/${TASK_ID}/status`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.task.status).toBe('IN_PROGRESS');

    // Verify activity was logged (3rd pool.query call is for the log)
    const activityCall = pool.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('activity_log')
    );
    expect(activityCall).toBeTruthy();
  });

  test('422 – invalid status value', async () => {
    pool.query.mockResolvedValueOnce({ rows: [consultantUser] });

    const res = await request(app)
      .patch(`/api/v1/tasks/${TASK_ID}/status`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({ status: 'INVALID_STATUS' });

    expect(res.status).toBe(422);
  });

  test('401 – no token', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${TASK_ID}/status`)
      .send({ status: 'DONE' });

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/tasks/:id/time-logs
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/tasks/:id/time-logs', () => {
  const validTimeLog = {
    date: '2026-04-10',
    hours: 3.5,
    description: 'Implemented auth flow',
    isBillable: true,
  };

  test('201 – logs time with valid hours', async () => {
    const timeLogRow = {
      id: 'log-0001',
      task_id: TASK_ID,
      user_id: CONSULTANT_ID,
      project_id: PROJECT_ID,
      date: '2026-04-10',
      hours: 3.5,
      description: 'Implemented auth flow',
      is_billable: true,
    };

    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [consultantUser] })
      // SELECT task for project_id
      .mockResolvedValueOnce({ rows: [{ project_id: PROJECT_ID }] })
      // INSERT time_log
      .mockResolvedValueOnce({ rows: [timeLogRow] });

    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/time-logs`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send(validTimeLog);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.timeLog.hours).toBe(3.5);
  });

  test('422 – hours > 24 is rejected', async () => {
    pool.query.mockResolvedValueOnce({ rows: [consultantUser] });

    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/time-logs`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({ ...validTimeLog, hours: 25 });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('422 – hours = 0 is rejected (min 0.01)', async () => {
    pool.query.mockResolvedValueOnce({ rows: [consultantUser] });

    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/time-logs`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({ ...validTimeLog, hours: 0 });

    expect(res.status).toBe(422);
  });

  test('422 – missing date', async () => {
    pool.query.mockResolvedValueOnce({ rows: [consultantUser] });

    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/time-logs`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({ hours: 2 });

    expect(res.status).toBe(422);
  });

  test('401 – requires auth', async () => {
    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/time-logs`)
      .send(validTimeLog);

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/v1/tasks/:id/comments
// ─────────────────────────────────────────────────────────────────────────────
describe('POST /api/v1/tasks/:id/comments', () => {
  const internalComment = { body: 'Internal note for team', isInternal: true };
  const publicComment   = { body: 'Visible to client too', isInternal: false };

  test('201 – adds comment (internal)', async () => {
    const commentRow = {
      id: 'cmt-0001',
      task_id: TASK_ID,
      author_id: CONSULTANT_ID,
      body: internalComment.body,
      is_internal: true,
      created_at: new Date().toISOString(),
    };

    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [consultantUser] })
      // INSERT comment
      .mockResolvedValueOnce({ rows: [commentRow] });

    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/comments`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send(internalComment);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.comment.is_internal).toBe(true);
  });

  test('422 – missing body field', async () => {
    pool.query.mockResolvedValueOnce({ rows: [consultantUser] });

    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/comments`)
      .set('Authorization', `Bearer ${makeToken(consultantUser)}`)
      .send({});

    expect(res.status).toBe(422);
  });

  test('401 – requires auth', async () => {
    const res = await request(app)
      .post(`/api/v1/tasks/${TASK_ID}/comments`)
      .send(publicComment);

    expect(res.status).toBe(401);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// CLIENT role cannot see is_internal comments
// ─────────────────────────────────────────────────────────────────────────────
describe('CLIENT role – internal comment visibility', () => {
  const internalCommentRow = {
    id: 'cmt-internal-1',
    body: 'Internal only',
    is_internal: true,
    created_at: new Date().toISOString(),
    author_id: CONSULTANT_ID,
    first_name: 'Consultant',
    last_name: 'User',
    avatar_url: null,
  };

  const publicCommentRow = {
    id: 'cmt-public-1',
    body: 'Public comment',
    is_internal: false,
    created_at: new Date().toISOString(),
    author_id: CONSULTANT_ID,
    first_name: 'Consultant',
    last_name: 'User',
    avatar_url: null,
  };

  test('CLIENT sees only non-internal comments via GET /:id/comments', async () => {
    // CLIENT has membership so access check passes
    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [clientUser] })
      // SELECT comments (controller filters is_internal=FALSE for CLIENT)
      .mockResolvedValueOnce({ rows: [publicCommentRow] }); // internal row NOT returned by DB due to WHERE clause

    const res = await request(app)
      .get(`/api/v1/tasks/${TASK_ID}/comments`)
      .set('Authorization', `Bearer ${makeToken(clientUser)}`);

    expect(res.status).toBe(200);
    const comments = res.body.data.comments;
    // All returned comments must not be internal
    comments.forEach((c) => expect(c.is_internal).toBe(false));
  });

  test('CLIENT cannot see internal comment when fetching task detail', async () => {
    const taskWithProject = { ...sampleTask, project_id: PROJECT_ID };

    pool.query
      // authenticate
      .mockResolvedValueOnce({ rows: [clientUser] })
      // SELECT task by id
      .mockResolvedValueOnce({ rows: [taskWithProject] })
      // access check (project_members)
      .mockResolvedValueOnce({ rows: [{ id: 'member-row' }] })
      // SELECT comments – controller adds AND is_internal = FALSE for CLIENT
      .mockResolvedValueOnce({ rows: [publicCommentRow] })
      // attachments
      .mockResolvedValueOnce({ rows: [] })
      // time logs
      .mockResolvedValueOnce({ rows: [] })
      // activity
      .mockResolvedValueOnce({ rows: [] });

    const res = await request(app)
      .get(`/api/v1/tasks/${TASK_ID}`)
      .set('Authorization', `Bearer ${makeToken(clientUser)}`);

    expect(res.status).toBe(200);
    // Confirm internal comment was not included
    res.body.data.comments.forEach((c) => expect(c.is_internal).toBeFalsy());
    // The DB query for comments should contain the CLIENT filter
    const commentQuery = pool.query.mock.calls.find(
      ([sql]) => typeof sql === 'string' && sql.includes('task_comments') && sql.includes('is_internal')
    );
    expect(commentQuery).toBeTruthy();
    expect(commentQuery[0]).toContain('is_internal = FALSE');
  });
});

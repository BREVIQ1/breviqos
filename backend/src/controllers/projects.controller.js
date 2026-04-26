const pool = require('../config/database');
const { createNotification } = require('../models/notifications.model');

const FULL_ACCESS_ROLES = ['PARTNER', 'FINANCE_ADMIN'];

async function hasProjectAccess(userId, projectId) {
  const result = await pool.query(
    'SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2',
    [projectId, userId]
  );
  return result.rows.length > 0;
}

async function list(req, res) {
  try {
    const user = req.user;
    const { status, limit } = req.query;
    const params = [];
    let joinCondition = '';
    const conditions = [];

    if (!FULL_ACCESS_ROLES.includes(user.role)) {
      params.push(user.id);
      joinCondition = `INNER JOIN project_members pm_access ON pm_access.project_id = p.id AND pm_access.user_id = $${params.length}`;
    }

    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const limitClause = limit ? `LIMIT ${parseInt(limit, 10)}` : '';

    const result = await pool.query(
      `SELECT DISTINCT p.id, p.name, p.description, p.status, p.billing_type, p.budget_total,
              p.start_date, p.end_date, p.deadline, p.created_at,
              c.name AS client_name,
              u.first_name || ' ' || u.last_name AS owner_name,
              COUNT(DISTINCT pm.user_id) AS member_count,
              COUNT(DISTINCT t.id) AS task_count,
              CASE WHEN COUNT(DISTINCT t.id) > 0
                THEN ROUND((COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'DONE')::numeric / COUNT(DISTINCT t.id)) * 100, 1)
                ELSE 0
              END AS progress
       FROM projects p
       ${joinCondition}
       LEFT JOIN clients c ON c.id = p.client_id
       LEFT JOIN users u ON u.id = p.owner_id
       LEFT JOIN project_members pm ON pm.project_id = p.id
       LEFT JOIN tasks t ON t.project_id = p.id
       ${where}
       GROUP BY p.id, c.name, u.first_name, u.last_name
       ORDER BY p.created_at DESC
       ${limitClause}`,
      params
    );

    return res.json({ success: true, data: { projects: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    if (!FULL_ACCESS_ROLES.includes(user.role)) {
      const access = await hasProjectAccess(user.id, id);
      if (!access) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No access to this project' } });
      }
    }

    const projectResult = await pool.query(
      `SELECT p.*, c.name AS client_name,
              u.first_name || ' ' || u.last_name AS owner_name,
              COUNT(DISTINCT s.id) AS sprint_count,
              COUNT(DISTINCT t.id) AS task_count,
              CASE WHEN COUNT(DISTINCT t.id) > 0
                THEN ROUND((COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'DONE')::numeric / COUNT(DISTINCT t.id)) * 100, 1)
                ELSE 0
              END AS progress
       FROM projects p
       LEFT JOIN clients c ON c.id = p.client_id
       LEFT JOIN users u ON u.id = p.owner_id
       LEFT JOIN sprints s ON s.project_id = p.id
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.id = $1
       GROUP BY p.id, c.name, u.first_name, u.last_name`,
      [id]
    );

    if (!projectResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } });
    }

    const membersResult = await pool.query(
      `SELECT pm.id, pm.user_id, pm.role_on_project, pm.billing_rate, pm.joined_at,
              u.first_name, u.last_name, u.email, u.role, u.avatar_url
       FROM project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = $1`,
      [id]
    );

    const taskStatsResult = await pool.query(
      `SELECT status, COUNT(*) AS count FROM tasks WHERE project_id = $1 GROUP BY status`,
      [id]
    );

    return res.json({
      success: true,
      data: {
        project: projectResult.rows[0],
        members: membersResult.rows,
        taskStats: taskStatsResult.rows,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const { name, description, clientId, status, startDate, endDate, deadline, budgetTotal, billingType } = req.body;
    const userId = req.user.id;

    const result = await pool.query(
      `INSERT INTO projects (name, description, client_id, status, start_date, end_date, deadline, budget_total, billing_type, owner_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)
       RETURNING *`,
      [
        name, description || null, clientId || null,
        status || 'PLANNING', startDate || null, endDate || null,
        deadline || null, budgetTotal || null, billingType || 'FIXED',
        userId,
      ]
    );

    const project = result.rows[0];

    // Auto-add creator as LEAD
    await pool.query(
      'INSERT INTO project_members (project_id, user_id, role_on_project) VALUES ($1, $2, $3)',
      [project.id, userId, 'LEAD']
    );

    return res.status(201).json({ success: true, data: { project } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;
    const { name, description, clientId, status, startDate, endDate, deadline, budgetTotal, billingType } = req.body;

    const projectResult = await pool.query('SELECT owner_id FROM projects WHERE id = $1', [id]);
    if (!projectResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } });
    }

    if (user.role !== 'PARTNER' && projectResult.rows[0].owner_id !== user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not authorized to update this project' } });
    }

    const result = await pool.query(
      `UPDATE projects
       SET name         = COALESCE($1, name),
           description  = COALESCE($2, description),
           client_id    = COALESCE($3, client_id),
           status       = COALESCE($4, status),
           start_date   = COALESCE($5, start_date),
           end_date     = COALESCE($6, end_date),
           deadline     = COALESCE($7, deadline),
           budget_total = COALESCE($8, budget_total),
           billing_type = COALESCE($9, billing_type)
       WHERE id = $10
       RETURNING *`,
      [
        name || null, description || null, clientId || null,
        status || null, startDate || null, endDate || null,
        deadline || null, budgetTotal !== undefined ? budgetTotal : null,
        billingType || null, id,
      ]
    );

    return res.json({ success: true, data: { project: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function archive(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "UPDATE projects SET status = 'ARCHIVED' WHERE id = $1 RETURNING id, name, status",
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } });
    }

    return res.json({ success: true, data: { project: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getMembers(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT pm.id, pm.user_id, pm.role_on_project, pm.billing_rate, pm.joined_at,
              u.first_name, u.last_name, u.email, u.role, u.avatar_url
       FROM project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = $1
       ORDER BY pm.joined_at ASC`,
      [id]
    );

    return res.json({ success: true, data: { members: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function addMember(req, res) {
  try {
    const { id } = req.params;
    const { userId, roleOnProject, billingRate } = req.body;
    const requester = req.user;

    if (!FULL_ACCESS_ROLES.includes(requester.role)) {
      const access = await hasProjectAccess(requester.id, id);
      if (!access) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No access to this project' } });
      }
    }

    const result = await pool.query(
      `INSERT INTO project_members (project_id, user_id, role_on_project, billing_rate)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (project_id, user_id) DO UPDATE SET role_on_project = EXCLUDED.role_on_project, billing_rate = EXCLUDED.billing_rate
       RETURNING *`,
      [id, userId, roleOnProject || 'MEMBER', billingRate || null]
    );

    return res.status(201).json({ success: true, data: { member: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function removeMember(req, res) {
  try {
    const { id, userId } = req.params;

    const result = await pool.query(
      'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Member not found in project' } });
    }

    return res.json({ success: true, data: { message: 'Member removed' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getStats(req, res) {
  try {
    const { id } = req.params;

    const expensesResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_expenses
       FROM expenses WHERE project_id = $1 AND status IN ('APPROVED', 'REIMBURSED')`,
      [id]
    );

    const timeResult = await pool.query(
      `SELECT COALESCE(SUM(tl.hours), 0) AS total_hours,
              COALESCE(SUM(CASE WHEN tl.is_billable THEN tl.hours ELSE 0 END), 0) AS billable_hours
       FROM time_logs tl WHERE tl.project_id = $1`,
      [id]
    );

    const taskStatusResult = await pool.query(
      `SELECT status, COUNT(*) AS count FROM tasks WHERE project_id = $1 GROUP BY status`,
      [id]
    );

    const budgetResult = await pool.query(
      'SELECT budget_total FROM projects WHERE id = $1',
      [id]
    );

    const sprintVelocityResult = await pool.query(
      `SELECT AVG(velocity_achieved) AS avg_velocity
       FROM sprints WHERE project_id = $1 AND status = 'COMPLETED'`,
      [id]
    );

    return res.json({
      success: true,
      data: {
        budgetTotal: budgetResult.rows[0]?.budget_total || 0,
        totalExpenses: expensesResult.rows[0].total_expenses,
        totalHours: timeResult.rows[0].total_hours,
        billableHours: timeResult.rows[0].billable_hours,
        tasksByStatus: taskStatusResult.rows,
        avgSprintVelocity: sprintVelocityResult.rows[0]?.avg_velocity || 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getTimeline(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT e.id, e.title, e.description, e.color, e.status, e.order_index,
              MIN(t.due_date) AS earliest_task_due,
              MAX(t.due_date) AS latest_task_due,
              COUNT(t.id) AS task_count
       FROM epics e
       LEFT JOIN tasks t ON t.epic_id = e.id
       WHERE e.project_id = $1
       GROUP BY e.id
       ORDER BY e.order_index ASC`,
      [id]
    );

    return res.json({ success: true, data: { epics: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { list, getById, create, update, archive, getMembers, addMember, removeMember, getStats, getTimeline };

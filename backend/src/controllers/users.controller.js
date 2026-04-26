const bcrypt = require('bcrypt');
const pool = require('../config/database');

async function list(req, res) {
  try {
    const { role, is_active } = req.query;
    const params = [];
    const conditions = [];

    if (role) {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }

    if (is_active !== undefined) {
      params.push(is_active === 'true');
      conditions.push(`u.is_active = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.avatar_url, u.is_active, u.last_login_at, u.created_at,
              COUNT(DISTINCT pm.project_id) AS project_count
       FROM users u
       LEFT JOIN project_members pm ON pm.user_id = u.id
       ${where}
       GROUP BY u.id
       ORDER BY u.created_at DESC`,
      params
    );

    return res.json({ success: true, data: { users: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.role, u.avatar_url, u.is_active, u.last_login_at, u.created_at,
              COUNT(DISTINCT pm.project_id) AS project_count,
              COALESCE(SUM(tl.hours), 0) AS total_hours_logged
       FROM users u
       LEFT JOIN project_members pm ON pm.user_id = u.id
       LEFT JOIN time_logs tl ON tl.user_id = u.id
       WHERE u.id = $1
       GROUP BY u.id`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (existing.rows.length) {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Email already in use' } });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, role, is_active, created_at`,
      [email.toLowerCase().trim(), passwordHash, firstName, lastName, role]
    );

    return res.status(201).json({ success: true, data: { user: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { firstName, lastName, role, isActive, avatarUrl } = req.body;

    const result = await pool.query(
      `UPDATE users
       SET first_name  = COALESCE($1, first_name),
           last_name   = COALESCE($2, last_name),
           role        = COALESCE($3, role),
           is_active   = COALESCE($4, is_active),
           avatar_url  = COALESCE($5, avatar_url)
       WHERE id = $6
       RETURNING id, email, first_name, last_name, role, avatar_url, is_active`,
      [firstName || null, lastName || null, role || null, isActive !== undefined ? isActive : null, avatarUrl || null, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function deactivate(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE users SET is_active = FALSE WHERE id = $1 RETURNING id, email, is_active',
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getTimeLogs(req, res) {
  try {
    const { id } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { date_from, date_to } = req.query;

    const conditions = ['tl.user_id = $1'];
    const params = [id];

    if (date_from) {
      params.push(date_from);
      conditions.push(`tl.date >= $${params.length}`);
    }
    if (date_to) {
      params.push(date_to);
      conditions.push(`tl.date <= $${params.length}`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    params.push(limit, offset);
    const result = await pool.query(
      `SELECT tl.id, tl.date, tl.hours, tl.description, tl.is_billable, tl.approved_at,
              t.title AS task_title, p.name AS project_name
       FROM time_logs tl
       LEFT JOIN tasks t ON t.id = tl.task_id
       LEFT JOIN projects p ON p.id = tl.project_id
       ${where}
       ORDER BY tl.date DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM time_logs tl ${where}`,
      params.slice(0, params.length - 2)
    );

    return res.json({
      success: true,
      data: {
        timeLogs: result.rows,
        pagination: { page, limit, total: parseInt(countResult.rows[0].count) },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getGoals(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT g.id, g.title, g.description, g.type, g.status, g.start_date, g.due_date, g.created_at,
              json_agg(
                json_build_object('id', kr.id, 'title', kr.title, 'metric_type', kr.metric_type,
                                  'target_value', kr.target_value, 'current_value', kr.current_value, 'unit', kr.unit)
              ) FILTER (WHERE kr.id IS NOT NULL) AS key_results
       FROM goals g
       LEFT JOIN key_results kr ON kr.goal_id = g.id
       WHERE g.owner_id = $1
       GROUP BY g.id
       ORDER BY g.created_at DESC`,
      [id]
    );

    return res.json({ success: true, data: { goals: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getActivity(req, res) {
  try {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const result = await pool.query(
      `SELECT id, action, entity_type, entity_id, new_value, old_value, ip_address, created_at
       FROM activity_log
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [id, limit]
    );

    return res.json({ success: true, data: { activity: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { list, getById, create, update, deactivate, getTimeLogs, getGoals, getActivity };

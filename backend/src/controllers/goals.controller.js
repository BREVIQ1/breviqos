const pool = require('../config/database');

async function list(req, res) {
  try {
    const { type, owner_id, project_id } = req.query;
    const user = req.user;

    const params = [];
    const conditions = [];

    if (type) {
      params.push(type);
      conditions.push(`g.type = $${params.length}`);
    }

    if (owner_id) {
      params.push(owner_id);
      conditions.push(`g.owner_id = $${params.length}`);
    } else if (!['PARTNER', 'PROJECT_MANAGER'].includes(user.role)) {
      params.push(user.id);
      conditions.push(`g.owner_id = $${params.length}`);
    }

    if (project_id) {
      params.push(project_id);
      conditions.push(`g.project_id = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT g.id, g.title, g.description, g.type, g.status, g.start_date, g.due_date, g.created_at,
              u.first_name || ' ' || u.last_name AS owner_name,
              json_agg(
                json_build_object(
                  'id', kr.id, 'title', kr.title, 'metric_type', kr.metric_type,
                  'target_value', kr.target_value, 'current_value', kr.current_value,
                  'unit', kr.unit, 'due_date', kr.due_date
                )
              ) FILTER (WHERE kr.id IS NOT NULL) AS key_results
       FROM goals g
       JOIN users u ON u.id = g.owner_id
       LEFT JOIN key_results kr ON kr.goal_id = g.id
       ${where}
       GROUP BY g.id, u.first_name, u.last_name
       ORDER BY g.created_at DESC`,
      params
    );

    return res.json({ success: true, data: { goals: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;

    const goalResult = await pool.query(
      `SELECT g.*, u.first_name || ' ' || u.last_name AS owner_name
       FROM goals g
       JOIN users u ON u.id = g.owner_id
       WHERE g.id = $1`,
      [id]
    );

    if (!goalResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Goal not found' } });
    }

    const krResult = await pool.query(
      'SELECT * FROM key_results WHERE goal_id = $1 ORDER BY created_at ASC',
      [id]
    );

    return res.json({ success: true, data: { goal: goalResult.rows[0], keyResults: krResult.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const { title, description, ownerId, projectId, type, startDate, dueDate } = req.body;
    const user = req.user;

    const result = await pool.query(
      `INSERT INTO goals (title, description, owner_id, project_id, type, start_date, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        title, description || null,
        ownerId || user.id,
        projectId || null, type || 'INDIVIDUAL',
        startDate || null, dueDate || null,
      ]
    );

    return res.status(201).json({ success: true, data: { goal: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { title, description, type, status, startDate, dueDate, projectId } = req.body;

    const result = await pool.query(
      `UPDATE goals
       SET title       = COALESCE($1, title),
           description = COALESCE($2, description),
           type        = COALESCE($3, type),
           status      = COALESCE($4, status),
           start_date  = COALESCE($5, start_date),
           due_date    = COALESCE($6, due_date),
           project_id  = COALESCE($7, project_id)
       WHERE id = $8
       RETURNING *`,
      [title || null, description || null, type || null, status || null, startDate || null, dueDate || null, projectId || null, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Goal not found' } });
    }

    return res.json({ success: true, data: { goal: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function remove(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM goals WHERE id = $1 RETURNING id', [id]);

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Goal not found' } });
    }

    return res.json({ success: true, data: { message: 'Goal deleted' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function addKeyResult(req, res) {
  try {
    const { id } = req.params;
    const { title, metricType, targetValue, currentValue, unit, dueDate } = req.body;

    const goalCheck = await pool.query('SELECT id FROM goals WHERE id = $1', [id]);
    if (!goalCheck.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Goal not found' } });
    }

    const result = await pool.query(
      `INSERT INTO key_results (goal_id, title, metric_type, target_value, current_value, unit, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, title, metricType || 'PERCENTAGE', targetValue || 100, currentValue || 0, unit || null, dueDate || null]
    );

    return res.status(201).json({ success: true, data: { keyResult: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateKeyResult(req, res) {
  try {
    const { id, krId } = req.params;
    const { currentValue, title, targetValue, unit, dueDate } = req.body;

    const krResult = await pool.query(
      `UPDATE key_results
       SET current_value = COALESCE($1, current_value),
           title         = COALESCE($2, title),
           target_value  = COALESCE($3, target_value),
           unit          = COALESCE($4, unit),
           due_date      = COALESCE($5, due_date)
       WHERE id = $6 AND goal_id = $7
       RETURNING *`,
      [
        currentValue !== undefined ? currentValue : null,
        title || null,
        targetValue !== undefined ? targetValue : null,
        unit || null, dueDate || null,
        krId, id,
      ]
    );

    if (!krResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Key result not found' } });
    }

    // Recalculate parent goal status based on avg progress of all KRs
    const allKrsResult = await pool.query(
      'SELECT current_value, target_value FROM key_results WHERE goal_id = $1',
      [id]
    );

    const krs = allKrsResult.rows;
    let avgProgress = 0;
    if (krs.length) {
      const totalProgress = krs.reduce((sum, kr) => {
        const target = parseFloat(kr.target_value) || 1;
        const progress = (parseFloat(kr.current_value) / target) * 100;
        return sum + Math.min(progress, 100);
      }, 0);
      avgProgress = totalProgress / krs.length;
    }

    let newStatus;
    if (avgProgress >= 100) {
      newStatus = 'ACHIEVED';
    } else if (avgProgress >= 70) {
      newStatus = 'ON_TRACK';
    } else if (avgProgress >= 40) {
      newStatus = 'AT_RISK';
    } else {
      newStatus = 'OFF_TRACK';
    }

    await pool.query('UPDATE goals SET status = $1 WHERE id = $2', [newStatus, id]);

    return res.json({
      success: true,
      data: { keyResult: krResult.rows[0], goalStatus: newStatus, avgProgress: Math.round(avgProgress) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function deleteKeyResult(req, res) {
  try {
    const { id, krId } = req.params;

    const result = await pool.query(
      'DELETE FROM key_results WHERE id = $1 AND goal_id = $2 RETURNING id',
      [krId, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Key result not found' } });
    }

    return res.json({ success: true, data: { message: 'Key result deleted' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function listKeyResults(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM key_results WHERE goal_id = $1 ORDER BY created_at ASC',
      [id]
    );
    return res.json({ success: true, data: { keyResults: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { list, getById, create, update, remove, listKeyResults, addKeyResult, updateKeyResult, deleteKeyResult };

const pool = require('../config/database');

async function list(req, res) {
  try {
    const { projectId } = req.params;

    const result = await pool.query(
      `SELECT e.id, e.title, e.description, e.color, e.status, e.order_index, e.created_at,
              COUNT(t.id) AS task_count,
              COUNT(CASE WHEN t.status = 'DONE' THEN 1 END) AS done_count
       FROM epics e
       LEFT JOIN tasks t ON t.epic_id = e.id
       WHERE e.project_id = $1
       GROUP BY e.id
       ORDER BY e.order_index ASC`,
      [projectId]
    );

    return res.json({ success: true, data: { epics: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { projectId, id } = req.params;

    const result = await pool.query(
      'SELECT * FROM epics WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Epic not found' } });
    }

    const tasksResult = await pool.query(
      `SELECT id, title, status, priority, story_points, assignee_id
       FROM tasks WHERE epic_id = $1 ORDER BY order_index ASC`,
      [id]
    );

    return res.json({ success: true, data: { epic: result.rows[0], tasks: tasksResult.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const { projectId } = req.params;
    const { title, description, color, status, orderIndex } = req.body;

    const result = await pool.query(
      `INSERT INTO epics (project_id, title, description, color, status, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [projectId, title, description || null, color || '#6366F1', status || 'TODO', orderIndex || 0]
    );

    return res.status(201).json({ success: true, data: { epic: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { projectId, id } = req.params;
    const { title, description, color, status, orderIndex } = req.body;

    const result = await pool.query(
      `UPDATE epics
       SET title       = COALESCE($1, title),
           description = COALESCE($2, description),
           color       = COALESCE($3, color),
           status      = COALESCE($4, status),
           order_index = COALESCE($5, order_index)
       WHERE id = $6 AND project_id = $7
       RETURNING *`,
      [title || null, description || null, color || null, status || null, orderIndex !== undefined ? orderIndex : null, id, projectId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Epic not found' } });
    }

    return res.json({ success: true, data: { epic: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function remove(req, res) {
  try {
    const { projectId, id } = req.params;

    const result = await pool.query(
      'DELETE FROM epics WHERE id = $1 AND project_id = $2 RETURNING id',
      [id, projectId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Epic not found' } });
    }

    return res.json({ success: true, data: { message: 'Epic deleted' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { list, getById, create, update, remove };

const pool = require('../config/database');

async function list(req, res) {
  try {
    const { projectId } = req.params;

    const result = await pool.query(
      `SELECT s.id, s.name, s.goal, s.start_date, s.end_date, s.status,
              s.velocity_planned, s.velocity_achieved, s.completed_at, s.created_at,
              COUNT(t.id) AS task_count,
              COALESCE(SUM(t.story_points), 0) AS total_story_points
       FROM sprints s
       LEFT JOIN tasks t ON t.sprint_id = s.id
       WHERE s.project_id = $1
       GROUP BY s.id
       ORDER BY s.created_at DESC`,
      [projectId]
    );

    return res.json({ success: true, data: { sprints: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { projectId, id } = req.params;

    const sprintResult = await pool.query(
      `SELECT * FROM sprints WHERE id = $1 AND project_id = $2`,
      [id, projectId]
    );

    if (!sprintResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sprint not found' } });
    }

    const taskSummaryResult = await pool.query(
      `SELECT status, COUNT(*) AS count, COALESCE(SUM(story_points), 0) AS story_points
       FROM tasks WHERE sprint_id = $1 GROUP BY status`,
      [id]
    );

    return res.json({
      success: true,
      data: { sprint: sprintResult.rows[0], taskSummary: taskSummaryResult.rows },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const { projectId } = req.params;
    const { name, goal, startDate, endDate, velocityPlanned } = req.body;

    const result = await pool.query(
      `INSERT INTO sprints (project_id, name, goal, start_date, end_date, velocity_planned, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'PLANNED')
       RETURNING *`,
      [projectId, name, goal || null, startDate || null, endDate || null, velocityPlanned || 0]
    );

    return res.status(201).json({ success: true, data: { sprint: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { projectId, id } = req.params;
    const { name, goal, startDate, endDate, velocityPlanned } = req.body;

    const result = await pool.query(
      `UPDATE sprints
       SET name              = COALESCE($1, name),
           goal              = COALESCE($2, goal),
           start_date        = COALESCE($3, start_date),
           end_date          = COALESCE($4, end_date),
           velocity_planned  = COALESCE($5, velocity_planned)
       WHERE id = $6 AND project_id = $7
       RETURNING *`,
      [name || null, goal || null, startDate || null, endDate || null, velocityPlanned !== undefined ? velocityPlanned : null, id, projectId]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sprint not found' } });
    }

    return res.json({ success: true, data: { sprint: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function start(req, res) {
  try {
    const { projectId, id } = req.params;

    const sprintCheck = await pool.query(
      'SELECT id, status FROM sprints WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (!sprintCheck.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sprint not found' } });
    }

    if (sprintCheck.rows[0].status !== 'PLANNED') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Sprint must be in PLANNED status to start' } });
    }

    const activeSprint = await pool.query(
      "SELECT id FROM sprints WHERE project_id = $1 AND status = 'ACTIVE' AND id != $2",
      [projectId, id]
    );

    if (activeSprint.rows.length) {
      return res.status(400).json({ success: false, error: { code: 'ACTIVE_SPRINT_EXISTS', message: 'Another sprint is already active in this project' } });
    }

    const result = await pool.query(
      "UPDATE sprints SET status = 'ACTIVE' WHERE id = $1 RETURNING *",
      [id]
    );

    return res.json({ success: true, data: { sprint: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function complete(req, res) {
  try {
    const { projectId, id } = req.params;

    const sprintCheck = await pool.query(
      'SELECT id, status FROM sprints WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (!sprintCheck.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sprint not found' } });
    }

    if (sprintCheck.rows[0].status !== 'ACTIVE') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Sprint must be ACTIVE to complete' } });
    }

    // Move non-DONE tasks to backlog
    await pool.query(
      "UPDATE tasks SET sprint_id = NULL WHERE sprint_id = $1 AND status != 'DONE'",
      [id]
    );

    // Calculate velocity achieved (sum of DONE task story points)
    const velocityResult = await pool.query(
      "SELECT COALESCE(SUM(story_points), 0) AS velocity FROM tasks WHERE sprint_id = $1 AND status = 'DONE'",
      [id]
    );

    const velocityAchieved = parseInt(velocityResult.rows[0].velocity) || 0;

    const result = await pool.query(
      `UPDATE sprints
       SET status = 'COMPLETED', completed_at = NOW(), velocity_achieved = $1
       WHERE id = $2
       RETURNING *`,
      [velocityAchieved, id]
    );

    return res.json({ success: true, data: { sprint: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getBurndown(req, res) {
  try {
    const { projectId, id } = req.params;

    const sprintCheck = await pool.query(
      'SELECT id, start_date, end_date, velocity_planned FROM sprints WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (!sprintCheck.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Sprint not found' } });
    }

    const snapshots = await pool.query(
      `SELECT date, remaining_points, ideal_remaining
       FROM sprint_daily_snapshots
       WHERE sprint_id = $1
       ORDER BY date ASC`,
      [id]
    );

    const todayRemaining = await pool.query(
      "SELECT COALESCE(SUM(story_points), 0) AS remaining FROM tasks WHERE sprint_id = $1 AND status != 'DONE'",
      [id]
    );

    return res.json({
      success: true,
      data: {
        sprint: sprintCheck.rows[0],
        snapshots: snapshots.rows,
        todayRemaining: parseInt(todayRemaining.rows[0].remaining) || 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { list, getById, create, update, start, complete, getBurndown };

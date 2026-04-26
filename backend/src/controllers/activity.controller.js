const pool = require('../config/database');

async function listFirmwide(req, res) {
  try {
    const result = await pool.query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.old_value, al.new_value,
              al.ip_address, al.created_at,
              u.id AS user_id, u.first_name, u.last_name, u.role, u.avatar_url
       FROM activity_log al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC
       LIMIT 100`
    );

    return res.json({ success: true, data: { activity: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function listForProject(req, res) {
  try {
    const { projectId } = req.params;

    const result = await pool.query(
      `SELECT al.id, al.action, al.entity_type, al.entity_id, al.old_value, al.new_value, al.created_at,
              u.id AS user_id, u.first_name, u.last_name, u.avatar_url
       FROM activity_log al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE
         (al.entity_type = 'projects' AND al.entity_id = $1)
         OR (al.entity_type = 'tasks' AND al.entity_id IN (
               SELECT id FROM tasks WHERE project_id = $1
             ))
         OR (al.entity_type = 'sprints' AND al.entity_id IN (
               SELECT id FROM sprints WHERE project_id = $1
             ))
       ORDER BY al.created_at DESC
       LIMIT 200`,
      [projectId]
    );

    return res.json({ success: true, data: { activity: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { listFirmwide, listForProject };

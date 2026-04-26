const pool = require('../config/database');

function auditLog(action, entityType, getEntityId, getOldValue, getNewValue) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      if (body && body.success) {
        try {
          const entityId = getEntityId ? getEntityId(req, body) : null;
          const oldValue = getOldValue ? await getOldValue(req) : null;
          const newValue = getNewValue ? getNewValue(req, body) : null;
          await pool.query(
            `INSERT INTO activity_log (user_id, action, entity_type, entity_id, old_value, new_value, ip_address)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              req.user?.id || null,
              action,
              entityType,
              entityId,
              oldValue ? JSON.stringify(oldValue) : null,
              newValue ? JSON.stringify(newValue) : null,
              req.ip,
            ]
          );
        } catch (_) {}
      }
      return originalJson(body);
    };
    next();
  };
}

module.exports = auditLog;

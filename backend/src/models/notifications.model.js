const pool = require('../config/database');

async function createNotification(userId, type, title, body, link) {
  await pool.query(
    'INSERT INTO notifications (user_id, type, title, body, link) VALUES ($1, $2, $3, $4, $5)',
    [userId, type, title, body, link]
  );
}

module.exports = { createNotification };

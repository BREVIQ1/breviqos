const express = require('express');
const router = express.Router();

const notificationsController = require('../controllers/notifications.controller');
const authenticate = require('../middleware/authenticate');

// GET /api/v1/notifications
router.get('/', authenticate, notificationsController.list);

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', authenticate, notificationsController.markRead);

// POST /api/v1/notifications/read-all
router.post('/read-all', authenticate, notificationsController.markAllRead);

module.exports = router;

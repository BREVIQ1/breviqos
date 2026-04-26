const express = require('express');
const router = express.Router();

const activityController = require('../controllers/activity.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

// GET /api/v1/activity — firmwide, PARTNER only
router.get('/', authenticate, authorize('PARTNER'), activityController.listFirmwide);

// GET /api/v1/activity/projects/:projectId
router.get('/projects/:projectId', authenticate, activityController.listForProject);

module.exports = router;

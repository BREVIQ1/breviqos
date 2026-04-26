const express = require('express');
const router = express.Router();

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./users.routes'));
router.use('/clients', require('./clients.routes'));
router.use('/projects', require('./projects.routes'));
router.use('/projects/:projectId/sprints', require('./sprints.routes'));
router.use('/projects/:projectId/epics', require('./epics.routes'));
router.use('/tasks', require('./tasks.routes'));
router.use('/goals', require('./goals.routes'));
router.use('/finance', require('./finance.routes'));
router.use('/notifications', require('./notifications.routes'));
router.use('/activity', require('./activity.routes'));

module.exports = router;

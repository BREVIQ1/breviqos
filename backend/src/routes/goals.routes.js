const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const goalsController = require('../controllers/goals.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');

const GOAL_TYPES = ['COMPANY', 'TEAM', 'INDIVIDUAL'];
const GOAL_STATUSES = ['ON_TRACK', 'AT_RISK', 'OFF_TRACK', 'ACHIEVED', 'DROPPED'];
const METRIC_TYPES = ['PERCENTAGE', 'NUMBER', 'CURRENCY', 'BOOLEAN'];

// GET /api/v1/goals
router.get('/', authenticate, goalsController.list);

// GET /api/v1/goals/:id
router.get('/:id', authenticate, goalsController.getById);

// POST /api/v1/goals
router.post(
  '/',
  authenticate,
  [
    body('title').notEmpty().trim().withMessage('Goal title is required'),
    body('type').optional().isIn(GOAL_TYPES),
    body('ownerId').optional().isUUID(),
    body('projectId').optional().isUUID(),
    body('startDate').optional().isISO8601(),
    body('dueDate').optional().isISO8601(),
  ],
  validate,
  goalsController.create
);

// PATCH /api/v1/goals/:id
router.patch(
  '/:id',
  authenticate,
  [
    body('title').optional().notEmpty().trim(),
    body('type').optional().isIn(GOAL_TYPES),
    body('status').optional().isIn(GOAL_STATUSES),
    body('startDate').optional().isISO8601(),
    body('dueDate').optional().isISO8601(),
  ],
  validate,
  goalsController.update
);

// DELETE /api/v1/goals/:id
router.delete('/:id', authenticate, goalsController.remove);

// GET /api/v1/goals/:id/key-results
router.get('/:id/key-results', authenticate, goalsController.listKeyResults);

// POST /api/v1/goals/:id/key-results
router.post(
  '/:id/key-results',
  authenticate,
  [
    body('title').notEmpty().trim().withMessage('Key result title is required'),
    body('metricType').optional().isIn(METRIC_TYPES),
    body('targetValue').optional().isFloat({ min: 0 }),
    body('currentValue').optional().isFloat({ min: 0 }),
    body('dueDate').optional().isISO8601(),
  ],
  validate,
  goalsController.addKeyResult
);

// PATCH /api/v1/goals/:id/key-results/:krId
router.patch(
  '/:id/key-results/:krId',
  authenticate,
  [
    body('currentValue').optional().isFloat({ min: 0 }),
    body('targetValue').optional().isFloat({ min: 0 }),
    body('title').optional().notEmpty().trim(),
    body('dueDate').optional().isISO8601(),
  ],
  validate,
  goalsController.updateKeyResult
);

// DELETE /api/v1/goals/:id/key-results/:krId
router.delete('/:id/key-results/:krId', authenticate, goalsController.deleteKeyResult);

module.exports = router;

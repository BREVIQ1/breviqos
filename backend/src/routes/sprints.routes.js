const express = require('express');
const { body } = require('express-validator');
const router = express.Router({ mergeParams: true });

const sprintsController = require('../controllers/sprints.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');

// GET /api/v1/projects/:projectId/sprints
router.get('/', authenticate, sprintsController.list);

// GET /api/v1/projects/:projectId/sprints/:id
router.get('/:id', authenticate, sprintsController.getById);

// POST /api/v1/projects/:projectId/sprints
router.post(
  '/',
  authenticate,
  [
    body('name').notEmpty().trim().withMessage('Sprint name is required'),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('velocityPlanned').optional().isInt({ min: 0 }),
  ],
  validate,
  sprintsController.create
);

// PATCH /api/v1/projects/:projectId/sprints/:id
router.patch(
  '/:id',
  authenticate,
  [
    body('name').optional().notEmpty().trim(),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('velocityPlanned').optional().isInt({ min: 0 }),
  ],
  validate,
  sprintsController.update
);

// POST /api/v1/projects/:projectId/sprints/:id/start
router.post('/:id/start', authenticate, sprintsController.start);

// POST /api/v1/projects/:projectId/sprints/:id/complete
router.post('/:id/complete', authenticate, sprintsController.complete);

// GET /api/v1/projects/:projectId/sprints/:id/burndown
router.get('/:id/burndown', authenticate, sprintsController.getBurndown);

module.exports = router;

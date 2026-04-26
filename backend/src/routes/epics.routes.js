const express = require('express');
const { body } = require('express-validator');
const router = express.Router({ mergeParams: true });

const epicsController = require('../controllers/epics.controller');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validate');

const EPIC_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];

// GET /api/v1/projects/:projectId/epics
router.get('/', authenticate, epicsController.list);

// GET /api/v1/projects/:projectId/epics/:id
router.get('/:id', authenticate, epicsController.getById);

// POST /api/v1/projects/:projectId/epics
router.post(
  '/',
  authenticate,
  [
    body('title').notEmpty().trim().withMessage('Epic title is required'),
    body('status').optional().isIn(EPIC_STATUSES),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Color must be a valid hex color'),
    body('orderIndex').optional().isInt({ min: 0 }),
  ],
  validate,
  epicsController.create
);

// PATCH /api/v1/projects/:projectId/epics/:id
router.patch(
  '/:id',
  authenticate,
  [
    body('title').optional().notEmpty().trim(),
    body('status').optional().isIn(EPIC_STATUSES),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('orderIndex').optional().isInt({ min: 0 }),
  ],
  validate,
  epicsController.update
);

// DELETE /api/v1/projects/:projectId/epics/:id
router.delete('/:id', authenticate, epicsController.remove);

module.exports = router;

const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const projectsController = require('../controllers/projects.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const BILLING_TYPES = ['FIXED', 'TIME_AND_MATERIALS', 'RETAINER'];
const PROJECT_STATUSES = ['PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'ARCHIVED'];

// GET /api/v1/projects
router.get('/', authenticate, projectsController.list);

// GET /api/v1/projects/:id
router.get('/:id', authenticate, projectsController.getById);

// POST /api/v1/projects
router.post(
  '/',
  authenticate,
  authorize('PARTNER', 'PROJECT_MANAGER'),
  [
    body('name').notEmpty().trim().withMessage('Project name is required'),
    body('clientId').optional().isUUID().withMessage('Client ID must be a valid UUID'),
    body('status').optional().isIn(PROJECT_STATUSES),
    body('billingType').optional().isIn(BILLING_TYPES),
    body('budgetTotal').optional().isFloat({ min: 0 }),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('deadline').optional().isISO8601(),
  ],
  validate,
  projectsController.create
);

// PATCH /api/v1/projects/:id
router.patch(
  '/:id',
  authenticate,
  authorize('PARTNER', 'PROJECT_MANAGER'),
  [
    body('name').optional().notEmpty().trim(),
    body('status').optional().isIn(PROJECT_STATUSES),
    body('billingType').optional().isIn(BILLING_TYPES),
    body('budgetTotal').optional().isFloat({ min: 0 }),
  ],
  validate,
  projectsController.update
);

// DELETE /api/v1/projects/:id (archive)
router.delete('/:id', authenticate, authorize('PARTNER'), projectsController.archive);

// GET /api/v1/projects/:id/members
router.get('/:id/members', authenticate, projectsController.getMembers);

// POST /api/v1/projects/:id/members
router.post(
  '/:id/members',
  authenticate,
  authorize('PARTNER', 'PROJECT_MANAGER'),
  [
    body('userId').isUUID().withMessage('User ID must be a valid UUID'),
    body('roleOnProject').optional().isIn(['LEAD', 'MEMBER', 'OBSERVER']),
    body('billingRate').optional().isFloat({ min: 0 }),
  ],
  validate,
  projectsController.addMember
);

// DELETE /api/v1/projects/:id/members/:userId
router.delete(
  '/:id/members/:userId',
  authenticate,
  authorize('PARTNER', 'PROJECT_MANAGER'),
  projectsController.removeMember
);

// GET /api/v1/projects/:id/stats
router.get('/:id/stats', authenticate, projectsController.getStats);

// GET /api/v1/projects/:id/timeline
router.get('/:id/timeline', authenticate, projectsController.getTimeline);

module.exports = router;

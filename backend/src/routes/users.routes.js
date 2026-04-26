const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const usersController = require('../controllers/users.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const VALID_ROLES = ['PARTNER', 'PROJECT_MANAGER', 'CONSULTANT', 'FINANCE_ADMIN', 'CLIENT'];

// GET /api/v1/users
router.get('/', authenticate, authorize('PARTNER'), usersController.list);

// GET /api/v1/users/:id
router.get('/:id', authenticate, usersController.getById);

// POST /api/v1/users
router.post(
  '/',
  authenticate,
  authorize('PARTNER'),
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('firstName').notEmpty().trim().withMessage('First name is required'),
    body('lastName').notEmpty().trim().withMessage('Last name is required'),
    body('role').isIn(VALID_ROLES).withMessage(`Role must be one of: ${VALID_ROLES.join(', ')}`),
  ],
  validate,
  usersController.create
);

// PATCH /api/v1/users/:id
router.patch(
  '/:id',
  authenticate,
  authorize('PARTNER'),
  [
    body('firstName').optional().notEmpty().trim(),
    body('lastName').optional().notEmpty().trim(),
    body('role').optional().isIn(VALID_ROLES),
    body('isActive').optional().isBoolean(),
    body('avatarUrl').optional().isURL(),
  ],
  validate,
  usersController.update
);

// DELETE /api/v1/users/:id
router.delete('/:id', authenticate, authorize('PARTNER'), usersController.deactivate);

// GET /api/v1/users/:id/time-logs
router.get('/:id/time-logs', authenticate, usersController.getTimeLogs);

// GET /api/v1/users/:id/goals
router.get('/:id/goals', authenticate, usersController.getGoals);

// GET /api/v1/users/:id/activity
router.get('/:id/activity', authenticate, authorize('PARTNER'), usersController.getActivity);

module.exports = router;

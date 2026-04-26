const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const clientsController = require('../controllers/clients.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const guardRoles = authorize('PARTNER', 'FINANCE_ADMIN');

// GET /api/v1/clients
router.get('/', authenticate, guardRoles, clientsController.list);

// GET /api/v1/clients/:id
router.get('/:id', authenticate, guardRoles, clientsController.getById);

// POST /api/v1/clients
router.post(
  '/',
  authenticate,
  guardRoles,
  [
    body('name').notEmpty().trim().withMessage('Client name is required'),
    body('contactEmail').optional().isEmail().withMessage('Contact email must be valid'),
    body('billingRateDefault').optional().isFloat({ min: 0 }).withMessage('Billing rate must be a positive number'),
  ],
  validate,
  clientsController.create
);

// PATCH /api/v1/clients/:id
router.patch(
  '/:id',
  authenticate,
  guardRoles,
  [
    body('name').optional().notEmpty().trim(),
    body('contactEmail').optional().isEmail(),
    body('billingRateDefault').optional().isFloat({ min: 0 }),
  ],
  validate,
  clientsController.update
);

// DELETE /api/v1/clients/:id
router.delete('/:id', authenticate, guardRoles, clientsController.remove);

// GET /api/v1/clients/:id/projects
router.get('/:id/projects', authenticate, guardRoles, clientsController.getProjects);

module.exports = router;

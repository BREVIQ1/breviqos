const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const financeController = require('../controllers/finance.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const EXPENSE_CATEGORIES = ['TRAVEL', 'SOFTWARE', 'HARDWARE', 'CONTRACTOR', 'MEALS', 'OTHER'];
const LINE_TYPES = ['TIME', 'EXPENSE', 'FIXED_FEE', 'DISCOUNT'];

// GET /api/v1/finance/overview
router.get('/overview', authenticate, authorize('PARTNER', 'FINANCE_ADMIN'), financeController.getOverview);

// GET /api/v1/finance/projects/:projectId
router.get('/projects/:projectId', authenticate, financeController.getProjectFinance);

// GET /api/v1/finance/expenses
router.get('/expenses', authenticate, financeController.listExpenses);

// POST /api/v1/finance/expenses
router.post(
  '/expenses',
  authenticate,
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be positive'),
    body('date').isISO8601().withMessage('Date is required'),
    body('category').optional().isIn(EXPENSE_CATEGORIES),
    body('currency').optional().isLength({ min: 3, max: 3 }),
    body('projectId').optional().isUUID(),
    body('receiptUrl').optional().isURL(),
  ],
  validate,
  financeController.createExpense
);

// PATCH /api/v1/finance/expenses/:id
router.patch(
  '/expenses/:id',
  authenticate,
  [
    body('amount').optional().isFloat({ min: 0.01 }),
    body('date').optional().isISO8601(),
    body('category').optional().isIn(EXPENSE_CATEGORIES),
  ],
  validate,
  financeController.updateExpense
);

// POST /api/v1/finance/expenses/:id/approve
router.post(
  '/expenses/:id/approve',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  financeController.approveExpense
);

// POST /api/v1/finance/expenses/:id/reject
router.post(
  '/expenses/:id/reject',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  [body('reason').optional().trim()],
  validate,
  financeController.rejectExpense
);

// GET /api/v1/finance/invoices
router.get('/invoices', authenticate, financeController.listInvoices);

// POST /api/v1/finance/invoices
router.post(
  '/invoices',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  [
    body('clientId').isUUID().withMessage('Client ID is required'),
    body('projectId').optional().isUUID(),
    body('lineItems').isArray({ min: 1 }).withMessage('At least one line item is required'),
    body('lineItems.*.description').notEmpty().withMessage('Line item description is required'),
    body('lineItems.*.unitPrice').isFloat({ min: 0 }).withMessage('Unit price must be non-negative'),
    body('lineItems.*.quantity').optional().isFloat({ min: 0.01 }),
    body('lineItems.*.lineType').optional().isIn(LINE_TYPES),
    body('taxRate').optional().isFloat({ min: 0, max: 100 }),
    body('paymentTerms').optional().trim(),
    body('notes').optional().trim(),
  ],
  validate,
  financeController.createInvoice
);

// GET /api/v1/finance/invoices/:id
router.get('/invoices/:id', authenticate, financeController.getInvoice);

// PATCH /api/v1/finance/invoices/:id
router.patch(
  '/invoices/:id',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  [
    body('taxRate').optional().isFloat({ min: 0, max: 100 }),
    body('notes').optional().trim(),
    body('paymentTerms').optional().trim(),
  ],
  validate,
  financeController.updateInvoice
);

// POST /api/v1/finance/invoices/:id/send
router.post(
  '/invoices/:id/send',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  financeController.sendInvoice
);

// POST /api/v1/finance/invoices/:id/paid
router.post(
  '/invoices/:id/paid',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  [body('paidDate').optional().isISO8601()],
  validate,
  financeController.markPaid
);

// GET /api/v1/finance/reports/utilization
router.get(
  '/reports/utilization',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  financeController.getUtilizationReport
);

// GET /api/v1/finance/reports/profitability
router.get(
  '/reports/profitability',
  authenticate,
  authorize('PARTNER', 'FINANCE_ADMIN'),
  financeController.getProfitabilityReport
);

module.exports = router;

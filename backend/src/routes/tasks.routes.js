const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const tasksController = require('../controllers/tasks.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

const TASK_STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED'];
const TASK_PRIORITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const TASK_TYPES = ['STORY', 'BUG', 'TASK', 'SPIKE'];
const VALID_STORY_POINTS = [1, 2, 3, 5, 8, 13];

// GET /api/v1/tasks
router.get('/', authenticate, tasksController.list);

// GET /api/v1/tasks/:id
router.get('/:id', authenticate, tasksController.getById);

// POST /api/v1/tasks
router.post(
  '/',
  authenticate,
  [
    body('projectId').isUUID().withMessage('Project ID must be a valid UUID'),
    body('title').notEmpty().trim().withMessage('Task title is required'),
    body('status').optional().isIn(TASK_STATUSES),
    body('priority').optional().isIn(TASK_PRIORITIES),
    body('type').optional().isIn(TASK_TYPES),
    body('storyPoints').optional().isIn(VALID_STORY_POINTS).withMessage(`Story points must be one of: ${VALID_STORY_POINTS.join(', ')}`),
    body('assigneeId').optional().isUUID(),
    body('sprintId').optional().isUUID(),
    body('epicId').optional().isUUID(),
    body('dueDate').optional().isISO8601(),
    body('estimatedHours').optional().isFloat({ min: 0 }),
    body('tags').optional().isArray(),
  ],
  validate,
  tasksController.create
);

// PATCH /api/v1/tasks/:id
router.patch(
  '/:id',
  authenticate,
  [
    body('title').optional().notEmpty().trim(),
    body('status').optional().isIn(TASK_STATUSES),
    body('priority').optional().isIn(TASK_PRIORITIES),
    body('type').optional().isIn(TASK_TYPES),
    body('storyPoints').optional().isIn(VALID_STORY_POINTS),
    body('assigneeId').optional().isUUID(),
    body('sprintId').optional().isUUID(),
    body('epicId').optional().isUUID(),
    body('dueDate').optional().isISO8601(),
    body('estimatedHours').optional().isFloat({ min: 0 }),
    body('tags').optional().isArray(),
  ],
  validate,
  tasksController.update
);

// DELETE /api/v1/tasks/:id
router.delete('/:id', authenticate, authorize('PARTNER', 'PROJECT_MANAGER'), tasksController.remove);

// PATCH /api/v1/tasks/:id/status
router.patch(
  '/:id/status',
  authenticate,
  [body('status').isIn(TASK_STATUSES).withMessage('Valid status is required')],
  validate,
  tasksController.updateStatus
);

// PATCH /api/v1/tasks/:id/assign
router.patch(
  '/:id/assign',
  authenticate,
  [body('assigneeId').optional({ nullable: true }).isUUID()],
  validate,
  tasksController.assign
);

// GET /api/v1/tasks/:id/comments
router.get('/:id/comments', authenticate, tasksController.getComments);

// POST /api/v1/tasks/:id/comments
router.post(
  '/:id/comments',
  authenticate,
  [
    body('body').notEmpty().withMessage('Comment body is required'),
    body('isInternal').optional().isBoolean(),
  ],
  validate,
  tasksController.addComment
);

// PATCH /api/v1/tasks/:id/comments/:commentId
router.patch(
  '/:id/comments/:commentId',
  authenticate,
  [body('body').notEmpty().withMessage('Comment body is required')],
  validate,
  tasksController.updateComment
);

// DELETE /api/v1/tasks/:id/comments/:commentId
router.delete('/:id/comments/:commentId', authenticate, tasksController.deleteComment);

// GET /api/v1/tasks/:id/time-logs
router.get('/:id/time-logs', authenticate, tasksController.getTimeLogs);

// POST /api/v1/tasks/:id/time-logs
router.post(
  '/:id/time-logs',
  authenticate,
  [
    body('date').isISO8601().withMessage('Date is required'),
    body('hours').isFloat({ min: 0.01, max: 24 }).withMessage('Hours must be between 0.01 and 24'),
    body('description').optional().trim(),
    body('isBillable').optional().isBoolean(),
  ],
  validate,
  tasksController.addTimeLog
);

// PATCH /api/v1/tasks/time-logs/:logId
router.patch(
  '/time-logs/:logId',
  authenticate,
  [
    body('date').optional().isISO8601(),
    body('hours').optional().isFloat({ min: 0.01, max: 24 }),
    body('description').optional().trim(),
    body('isBillable').optional().isBoolean(),
  ],
  validate,
  tasksController.updateTimeLog
);

// DELETE /api/v1/tasks/time-logs/:logId
router.delete('/time-logs/:logId', authenticate, tasksController.deleteTimeLog);

module.exports = router;

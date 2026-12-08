import { Router } from 'express';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  updateTaskStatus,
  addTaskComment,
  updateTaskDependencies,
  deleteTask,
  escalateOverdue,
} from '../controllers/taskController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizePermission } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  taskCreateSchema,
  taskUpdateSchema,
  taskStatusSchema,
  taskCommentSchema,
  taskDependenciesSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', getTasks);
router.post(
  '/escalate-overdue',
  authorizePermission('escalation:trigger'),
  escalateOverdue
);
router.post(
  '/',
  authorizePermission('tasks:create'),
  validateRequest(taskCreateSchema),
  createTask
);
router.get('/:id', getTask);
router.patch(
  '/:id',
  authorizePermission('tasks:edit'),
  validateRequest(taskUpdateSchema),
  updateTask
);
router.delete('/:id', authorizePermission('tasks:delete'), deleteTask);
router.patch(
  '/:id/status',
  authorizePermission('tasks:update_status'),
  validateRequest(taskStatusSchema),
  updateTaskStatus
);
router.post('/:id/comments', validateRequest(taskCommentSchema), addTaskComment);
router.post(
  '/:id/dependencies',
  authorizePermission('tasks:edit'),
  validateRequest(taskDependenciesSchema),
  updateTaskDependencies
);

export default router;

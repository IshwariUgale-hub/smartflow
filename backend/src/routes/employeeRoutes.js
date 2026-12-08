import { Router } from 'express';
import {
  listEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  updateEmployeeStatus,
} from '../controllers/employeeController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizePermission } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { employeeSchema, employeeStatusSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', listEmployees);
router.post(
  '/',
  authorizePermission('employees:manage'),
  validateRequest(employeeSchema),
  createEmployee
);
router.get('/:id', getEmployeeById);
router.patch(
  '/:id',
  authorizePermission('employees:manage'),
  validateRequest(employeeSchema.partial()),
  updateEmployee
);
router.patch(
  '/:id/status',
  authorizePermission('employees:manage'),
  validateRequest(employeeStatusSchema),
  updateEmployeeStatus
);

export default router;

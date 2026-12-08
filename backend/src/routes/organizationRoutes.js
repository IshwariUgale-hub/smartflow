import { Router } from 'express';
import {
  getOrganizations,
  getOrganizationById,
  updateOrganization,
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '../controllers/organizationController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizePermission } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { departmentSchema, organizationUpdateSchema } from '../validators/schemas.js';

export const organizationRouter = Router();
organizationRouter.use(authenticate);
organizationRouter.get('/', getOrganizations);
organizationRouter.get('/:id', getOrganizationById);
organizationRouter.patch(
  '/:id',
  authorizePermission('org:manage'),
  validateRequest(organizationUpdateSchema),
  updateOrganization
);

export const departmentRouter = Router();
departmentRouter.use(authenticate);
departmentRouter.get('/', listDepartments);
departmentRouter.post(
  '/',
  authorizePermission('departments:manage'),
  validateRequest(departmentSchema),
  createDepartment
);
departmentRouter.patch(
  '/:id',
  authorizePermission('departments:manage'),
  validateRequest(departmentSchema.partial()),
  updateDepartment
);
departmentRouter.delete('/:id', authorizePermission('departments:manage'), deleteDepartment);

export default organizationRouter;

import { Router } from 'express';
import {
  getEquipment,
  createEquipment,
  updateEquipment,
  getMaintenanceRequests,
  getMaintenanceRequest,
  createMaintenanceRequest,
  updateMaintenanceRequest,
} from '../controllers/maintenanceController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizePermission } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  equipmentSchema,
  equipmentUpdateSchema,
  maintenanceCreateSchema,
  maintenanceUpdateSchema,
} from '../validators/schemas.js';

export const equipmentRouter = Router();
equipmentRouter.use(authenticate);
equipmentRouter.get('/', getEquipment);
equipmentRouter.post(
  '/',
  authorizePermission('maintenance:manage'),
  validateRequest(equipmentSchema),
  createEquipment
);
equipmentRouter.patch(
  '/:id',
  validateRequest(equipmentUpdateSchema),
  updateEquipment
);

export const maintenanceRouter = Router();
maintenanceRouter.use(authenticate);
maintenanceRouter.get('/', getMaintenanceRequests);
maintenanceRouter.post('/', validateRequest(maintenanceCreateSchema), createMaintenanceRequest);
maintenanceRouter.get('/:id', getMaintenanceRequest);
maintenanceRouter.patch(
  '/:id',
  validateRequest(maintenanceUpdateSchema),
  updateMaintenanceRequest
);

export default maintenanceRouter;

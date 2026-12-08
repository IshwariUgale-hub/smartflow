import { Router } from 'express';
import {
  getWorkflows,
  getWorkflow,
  createWorkflow,
  updateWorkflow,
  submitWorkflow,
  listPendingApprovals,
  approveWorkflowStage,
  rejectWorkflowStage,
} from '../controllers/workflowController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizePermission } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { approvalDecisionSchema, workflowCreateSchema } from '../validators/schemas.js';

export const workflowRouter = Router();
workflowRouter.use(authenticate);
workflowRouter.get('/', getWorkflows);
workflowRouter.post('/', validateRequest(workflowCreateSchema), createWorkflow);
workflowRouter.get('/:id', getWorkflow);
workflowRouter.patch('/:id', updateWorkflow);
workflowRouter.post('/:id/submit', submitWorkflow);

export const approvalRouter = Router();
approvalRouter.use(authenticate);
approvalRouter.get('/', listPendingApprovals);
approvalRouter.post(
  '/:id/approve',
  authorizePermission('approvals:decide'),
  validateRequest(approvalDecisionSchema),
  approveWorkflowStage
);
approvalRouter.post(
  '/:id/reject',
  authorizePermission('approvals:decide'),
  validateRequest(approvalDecisionSchema),
  rejectWorkflowStage
);

export default workflowRouter;

import { Router } from 'express';
import {
  getOverview,
  getDepartmentsAnalytics,
  getWorkloadAnalytics,
  getMaintenanceAnalytics,
  getReportsSummary,
  getActivityLogs,
  getEscalationRules,
  updateEscalationRules,
} from '../controllers/analyticsController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizePermission } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { escalationRuleSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/overview', authorizePermission('analytics:view'), getOverview);
router.get('/departments', authorizePermission('analytics:view'), getDepartmentsAnalytics);
router.get('/workload', authorizePermission('analytics:view'), getWorkloadAnalytics);
router.get('/maintenance', authorizePermission('analytics:view'), getMaintenanceAnalytics);
router.get('/reports', authorizePermission('analytics:view'), getReportsSummary);
router.get('/activity', getActivityLogs);
router.get('/escalation-rules', getEscalationRules);
router.patch(
  '/escalation-rules',
  authorizePermission('settings:manage'),
  validateRequest(escalationRuleSchema),
  updateEscalationRules
);

export default router;

import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getOverviewAnalytics } from '../services/analyticsService.js';
import * as maintenanceService from '../services/maintenanceService.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await getOverviewAnalytics(req.user, req.query);
  return ApiResponse.send(res, 200, 'Analytics overview retrieved', data);
});

export const getDepartmentsAnalytics = asyncHandler(async (req, res) => {
  const data = await getOverviewAnalytics(req.user, req.query);
  return ApiResponse.send(res, 200, 'Department analytics retrieved', data.departmentPerformance);
});

export const getWorkloadAnalytics = asyncHandler(async (req, res) => {
  const data = await getOverviewAnalytics(req.user, req.query);
  return ApiResponse.send(res, 200, 'Workload analytics retrieved', data.employeeWorkload);
});

export const getMaintenanceAnalytics = asyncHandler(async (req, res) => {
  const [equipment, requests] = await Promise.all([
    maintenanceService.listEquipment(req.user),
    maintenanceService.listMaintenanceRequests(req.user),
  ]);
  return ApiResponse.send(res, 200, 'Maintenance analytics retrieved', {
    totalEquipment: equipment.length,
    operational: equipment.filter((e) => e.status === 'Operational').length,
    underMaintenance: equipment.filter((e) => e.status === 'Under Maintenance').length,
    breakdown: equipment.filter((e) => e.status === 'Breakdown').length,
    openRequests: requests.filter((r) => !['Resolved', 'Closed'].includes(r.status)).length,
  });
});

export const getReportsSummary = asyncHandler(async (req, res) => {
  const data = await getOverviewAnalytics(req.user, req.query);
  return ApiResponse.send(res, 200, 'Reports summary generated', data);
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const snap = await getCollection(COLLECTIONS.ACTIVITY_LOGS)
    .where('organizationId', '==', req.user.organizationId)
    .get();
  const data = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return ApiResponse.send(res, 200, 'Activity logs retrieved', data);
});

export const getEscalationRules = asyncHandler(async (req, res) => {
  const doc = await getCollection(COLLECTIONS.ESCALATION_RULES)
    .doc(req.user.organizationId)
    .get();
  const data = doc.exists
    ? { id: doc.id, ...doc.data() }
    : {
        id: req.user.organizationId,
        organizationId: req.user.organizationId,
        enabled: true,
        overdueThresholdHours: 24,
        notifyAssignee: true,
        notifySupervisor: true,
        escalateToManagerAfterHours: 48,
      };
  return ApiResponse.send(res, 200, 'Escalation rules retrieved', data);
});

export const updateEscalationRules = asyncHandler(async (req, res) => {
  const payload = {
    organizationId: req.user.organizationId,
    ...req.validatedBody,
    updatedAt: new Date().toISOString(),
  };
  await getCollection(COLLECTIONS.ESCALATION_RULES)
    .doc(req.user.organizationId)
    .set(payload, { merge: true });
  return ApiResponse.send(res, 200, 'Escalation rules updated', payload);
});

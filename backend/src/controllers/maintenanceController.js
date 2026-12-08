import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as maintenanceService from '../services/maintenanceService.js';

export const getEquipment = asyncHandler(async (req, res) => {
  const list = await maintenanceService.listEquipment(req.user);
  return ApiResponse.send(res, 200, 'Equipment retrieved', list);
});

export const createEquipment = asyncHandler(async (req, res) => {
  const eq = await maintenanceService.createEquipment(req.user, req.validatedBody);
  return ApiResponse.send(res, 201, 'Equipment registered', eq);
});

export const updateEquipment = asyncHandler(async (req, res) => {
  const eq = await maintenanceService.updateEquipment(
    req.user,
    req.params.id,
    req.validatedBody
  );
  return ApiResponse.send(res, 200, 'Equipment updated', eq);
});

export const getMaintenanceRequests = asyncHandler(async (req, res) => {
  const list = await maintenanceService.listMaintenanceRequests(req.user);
  return ApiResponse.send(res, 200, 'Maintenance requests retrieved', list);
});

export const getMaintenanceRequest = asyncHandler(async (req, res) => {
  const item = await maintenanceService.getMaintenanceById(req.user, req.params.id);
  return ApiResponse.send(res, 200, 'Maintenance request retrieved', item);
});

export const createMaintenanceRequest = asyncHandler(async (req, res) => {
  const item = await maintenanceService.createMaintenanceRequest(req.user, req.validatedBody);
  return ApiResponse.send(res, 201, 'Maintenance request created', item);
});

export const updateMaintenanceRequest = asyncHandler(async (req, res) => {
  const item = await maintenanceService.updateMaintenanceRequest(
    req.user,
    req.params.id,
    req.validatedBody
  );
  return ApiResponse.send(res, 200, 'Maintenance request updated', item);
});

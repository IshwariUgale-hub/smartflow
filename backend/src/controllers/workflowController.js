import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as workflowService from '../services/workflowService.js';

export const getWorkflows = asyncHandler(async (req, res) => {
  const workflows = await workflowService.listWorkflows(req.user);
  return ApiResponse.send(res, 200, 'Workflows retrieved', workflows);
});

export const getWorkflow = asyncHandler(async (req, res) => {
  const wf = await workflowService.getWorkflowById(req.user, req.params.id);
  return ApiResponse.send(res, 200, 'Workflow retrieved', wf);
});

export const createWorkflow = asyncHandler(async (req, res) => {
  const wf = await workflowService.createWorkflow(req.user, req.validatedBody);
  return ApiResponse.send(res, 201, 'Workflow created successfully', wf);
});

export const updateWorkflow = asyncHandler(async (req, res) => {
  const wf = await workflowService.getWorkflowById(req.user, req.params.id);
  return ApiResponse.send(res, 200, 'Workflow retrieved', wf);
});

export const submitWorkflow = asyncHandler(async (req, res) => {
  const wf = await workflowService.submitWorkflow(req.user, req.params.id);
  return ApiResponse.send(res, 200, 'Workflow submitted for approval', wf);
});

export const listPendingApprovals = asyncHandler(async (req, res) => {
  const all = await workflowService.listWorkflows(req.user);
  const pending = all.filter((w) => w.status === 'Pending Approval');
  return ApiResponse.send(res, 200, 'Pending approvals retrieved', pending);
});

export const approveWorkflowStage = asyncHandler(async (req, res) => {
  const wf = await workflowService.processApprovalDecision(
    req.user,
    req.params.id,
    'approve',
    req.validatedBody?.remarks
  );
  return ApiResponse.send(res, 200, 'Workflow stage approved', wf);
});

export const rejectWorkflowStage = asyncHandler(async (req, res) => {
  const wf = await workflowService.processApprovalDecision(
    req.user,
    req.params.id,
    'reject',
    req.validatedBody?.remarks
  );
  return ApiResponse.send(res, 200, 'Workflow rejected', wf);
});

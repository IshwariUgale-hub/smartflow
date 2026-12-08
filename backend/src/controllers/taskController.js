import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as taskService from '../services/taskService.js';

export const getTasks = asyncHandler(async (req, res) => {
  const tasks = await taskService.listTasks(req.user, req.query);
  return ApiResponse.send(res, 200, 'Tasks retrieved', tasks);
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.user, req.params.id);
  return ApiResponse.send(res, 200, 'Task retrieved', task);
});

export const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.user, req.validatedBody);
  return ApiResponse.send(res, 201, 'Task created successfully', task);
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user, req.params.id, req.validatedBody);
  return ApiResponse.send(res, 200, 'Task updated successfully', task);
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await taskService.updateTaskStatus(
    req.user,
    req.params.id,
    req.validatedBody.status
  );
  return ApiResponse.send(res, 200, 'Task status updated', task);
});

export const addTaskComment = asyncHandler(async (req, res) => {
  const task = await taskService.addTaskComment(
    req.user,
    req.params.id,
    req.validatedBody.text
  );
  return ApiResponse.send(res, 201, 'Comment added', task);
});

export const updateTaskDependencies = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user, req.params.id, {
    dependencies: req.validatedBody.dependencies,
  });
  return ApiResponse.send(res, 200, 'Task dependencies updated', task);
});

export const deleteTask = asyncHandler(async (req, res) => {
  await taskService.deleteTask(req.user, req.params.id);
  return ApiResponse.send(res, 200, 'Task deleted successfully', null);
});

export const escalateOverdue = asyncHandler(async (req, res) => {
  const result = await taskService.escalateOverdueTasks(req.user);
  return ApiResponse.send(res, 200, 'Overdue escalation check completed', result);
});

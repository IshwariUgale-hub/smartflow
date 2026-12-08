import { COLLECTIONS, getCollection, getDb } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { assertSameOrganization } from '../middleware/authorize.js';
import { createNotification, logActivity } from './notificationService.js';

/**
 * Graph DFS cycle check for task dependencies.
 * Ensures no task can directly or indirectly depend on itself.
 */
export function detectCircularDependency(tasks, targetTaskId, proposedDependencies = []) {
  if (proposedDependencies.includes(targetTaskId)) return true;
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const visited = new Set();
  const stack = [...proposedDependencies];

  while (stack.length > 0) {
    const depId = stack.pop();
    if (depId === targetTaskId) return true;
    if (visited.has(depId)) continue;
    visited.add(depId);
    const depTask = taskMap.get(depId);
    if (depTask?.dependencies?.length) {
      for (const nextId of depTask.dependencies) {
        stack.push(nextId);
      }
    }
  }
  return false;
}

export function findBlockingPrerequisites(tasks, dependencies = []) {
  if (!dependencies.length) return [];
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  return dependencies
    .map((id) => taskMap.get(id))
    .filter((dep) => dep && dep.status !== 'Completed');
}

export async function listTasks(user, query = {}) {
  const snapshot = await getCollection(COLLECTIONS.TASKS)
    .where('organizationId', '==', user.organizationId)
    .get();

  let tasks = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

  if (query.departmentId) {
    tasks = tasks.filter((t) => t.departmentId === query.departmentId);
  }
  if (query.status) {
    tasks = tasks.filter((t) => t.status === query.status);
  }
  if (query.priority) {
    tasks = tasks.filter((t) => t.priority === query.priority);
  }
  return tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getTaskById(user, taskId) {
  const doc = await getCollection(COLLECTIONS.TASKS).doc(taskId).get();
  if (!doc.exists) throw new ApiError(404, 'Task not found');
  const task = { id: doc.id, ...doc.data() };
  assertSameOrganization(task, user);
  return task;
}

export async function createTask(user, data) {
  const orgTasks = await listTasks(user);
  const docRef = getCollection(COLLECTIONS.TASKS).doc();
  const dependencies = data.dependencies || [];

  for (const depId of dependencies) {
    const depExists = orgTasks.some((t) => t.id === depId);
    if (!depExists) {
      throw new ApiError(400, `Invalid prerequisite task ID: ${depId}`);
    }
  }

  if (detectCircularDependency(orgTasks, docRef.id, dependencies)) {
    throw new ApiError(400, 'Circular task dependency detected');
  }

  const blockers = findBlockingPrerequisites(orgTasks, dependencies);
  let status = data.status || 'To Do';
  if (blockers.length > 0 && ['In Progress', 'Under Review', 'Completed'].includes(status)) {
    throw new ApiError(
      400,
      `Task is blocked by incomplete prerequisite(s): ${blockers.map((b) => b.taskCode).join(', ')}`
    );
  }
  if (blockers.length > 0 && status === 'To Do') {
    status = 'Blocked';
  }

  const taskCode = `TSK-${101 + orgTasks.length}`;
  const payload = {
    organizationId: user.organizationId,
    taskCode,
    title: data.title,
    description: data.description,
    departmentId: data.departmentId,
    assignedTo: data.assignedTo,
    createdBy: user.id,
    priority: data.priority,
    status,
    startDate: data.startDate,
    dueDate: data.dueDate,
    dependencies,
    checklist: data.checklist || [],
    comments: [],
    attachments: data.attachments || [],
    escalated: false,
    createdAt: new Date().toISOString(),
  };

  await docRef.set(payload);

  await Promise.all([
    createNotification({
      organizationId: user.organizationId,
      recipientId: data.assignedTo,
      type: 'Task assigned',
      title: `New Task Assigned: ${taskCode}`,
      message: `${data.title} has been assigned to you.`,
      relatedPath: `/tasks/${docRef.id}`,
    }),
    logActivity({
      organizationId: user.organizationId,
      eventType: 'Task created',
      actor: user,
      description: `Created ${taskCode}: ${data.title}`,
      entityType: 'task',
      entityId: docRef.id,
    }),
  ]);

  return { id: docRef.id, ...payload };
}

export async function updateTask(user, taskId, updates) {
  const existing = await getTaskById(user, taskId);
  const orgTasks = await listTasks(user);

  const nextDeps = updates.dependencies ?? existing.dependencies ?? [];
  if (detectCircularDependency(orgTasks, taskId, nextDeps)) {
    throw new ApiError(400, 'Circular task dependency detected');
  }

  const nextStatus = updates.status ?? existing.status;
  const blockers = findBlockingPrerequisites(orgTasks, nextDeps);
  if (blockers.length > 0 && ['In Progress', 'Under Review', 'Completed'].includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition to "${nextStatus}" while prerequisites are incomplete: ${blockers
        .map((b) => b.taskCode)
        .join(', ')}`
    );
  }

  const updated = {
    ...updates,
    dependencies: nextDeps,
    updatedAt: new Date().toISOString(),
  };
  if (nextStatus === 'Completed' && !existing.completedAt) {
    updated.completedAt = new Date().toISOString();
  }

  await getCollection(COLLECTIONS.TASKS).doc(taskId).update(updated);
  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Task updated',
    actor: user,
    description: `Updated ${existing.taskCode}: ${existing.title}`,
    entityType: 'task',
    entityId: taskId,
  });

  return { ...existing, ...updated };
}

export async function updateTaskStatus(user, taskId, newStatus) {
  const existing = await getTaskById(user, taskId);

  if (user.role === 'Employee' && existing.assignedTo !== user.id) {
    throw new ApiError(403, 'Employees can only update tasks assigned to them');
  }

  const orgTasks = await listTasks(user);
  const blockers = findBlockingPrerequisites(orgTasks, existing.dependencies || []);

  if (blockers.length > 0 && ['In Progress', 'Under Review', 'Completed'].includes(newStatus)) {
    throw new ApiError(
      400,
      `Task is blocked by incomplete prerequisite(s): ${blockers
        .map((b) => `${b.taskCode} (${b.status})`)
        .join(', ')}`
    );
  }

  const batch = getDb().batch();
  const taskRef = getCollection(COLLECTIONS.TASKS).doc(taskId);
  const updatePayload = {
    status: newStatus,
    updatedAt: new Date().toISOString(),
  };
  if (newStatus === 'Completed') {
    updatePayload.completedAt = new Date().toISOString();

    // Unblock downstream tasks whose prerequisites are now complete
    for (const candidate of orgTasks) {
      if (
        candidate.id !== taskId &&
        candidate.status === 'Blocked' &&
        candidate.dependencies?.includes(taskId)
      ) {
        const remainingBlockers = findBlockingPrerequisites(
          orgTasks.map((t) => (t.id === taskId ? { ...t, status: 'Completed' } : t)),
          candidate.dependencies
        );
        if (remainingBlockers.length === 0) {
          batch.update(getCollection(COLLECTIONS.TASKS).doc(candidate.id), {
            status: 'To Do',
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  }

  batch.update(taskRef, updatePayload);
  await batch.commit();

  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Status updated',
    actor: user,
    description: `Changed ${existing.taskCode} status to ${newStatus}`,
    entityType: 'task',
    entityId: taskId,
  });

  return { ...existing, ...updatePayload };
}

export async function addTaskComment(user, taskId, text) {
  const existing = await getTaskById(user, taskId);
  const comment = {
    id: `cm-${Date.now().toString(36)}`,
    authorId: user.id,
    authorName: user.fullName,
    text,
    createdAt: new Date().toISOString(),
  };
  const nextComments = [...(existing.comments || []), comment];
  await getCollection(COLLECTIONS.TASKS).doc(taskId).update({ comments: nextComments });
  return { ...existing, comments: nextComments };
}

export async function deleteTask(user, taskId) {
  const existing = await getTaskById(user, taskId);
  const orgTasks = await listTasks(user);
  const batch = getDb().batch();

  batch.delete(getCollection(COLLECTIONS.TASKS).doc(taskId));
  for (const t of orgTasks) {
    if (t.dependencies?.includes(taskId)) {
      batch.update(getCollection(COLLECTIONS.TASKS).doc(t.id), {
        dependencies: t.dependencies.filter((d) => d !== taskId),
      });
    }
  }
  await batch.commit();

  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Task deleted',
    actor: user,
    description: `Deleted ${existing.taskCode}: ${existing.title}`,
    entityType: 'task',
    entityId: taskId,
  });
}

export async function escalateOverdueTasks(user) {
  const orgTasks = await listTasks(user);
  const now = new Date();
  const overdueTasks = orgTasks.filter(
    (t) => t.status !== 'Completed' && !t.escalated && t.dueDate && new Date(t.dueDate) < now
  );

  if (overdueTasks.length === 0) {
    return { escalatedCount: 0, escalatedTasks: [] };
  }

  const batch = getDb().batch();
  for (const t of overdueTasks) {
    batch.update(getCollection(COLLECTIONS.TASKS).doc(t.id), {
      escalated: true,
      escalatedAt: now.toISOString(),
    });
  }
  await batch.commit();

  for (const t of overdueTasks) {
    await createNotification({
      organizationId: user.organizationId,
      recipientId: t.assignedTo || 'ALL',
      type: 'Task overdue',
      title: `Overdue Escalation: ${t.taskCode}`,
      message: `${t.title} is past due (${t.dueDate}) and has been escalated.`,
      relatedPath: `/tasks/${t.id}`,
    });
    await logActivity({
      organizationId: user.organizationId,
      eventType: 'Task escalated',
      actor: user,
      description: `Escalated overdue task ${t.taskCode}`,
      entityType: 'task',
      entityId: t.id,
    });
  }

  return { escalatedCount: overdueTasks.length, escalatedTasks: overdueTasks };
}

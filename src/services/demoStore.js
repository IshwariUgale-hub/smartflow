import {
  DEMO_ORG_ID,
  DEMO_ORGANIZATION,
  DEMO_DEPARTMENTS,
  DEMO_EMPLOYEES,
  DEMO_TASKS,
  DEMO_WORKFLOWS,
  DEMO_EQUIPMENT,
  DEMO_MAINTENANCE_REQUESTS,
  DEMO_NOTIFICATIONS,
  DEMO_ACTIVITY_LOGS,
  DEMO_ESCALATION_RULES,
} from '../data/demoData';
import { isTaskOverdue } from '../utils/dateUtils';

const STORAGE_KEY = 'smartflow_demo_state_v1';

const buildInitialState = () => ({
  organization: structuredClone(DEMO_ORGANIZATION),
  departments: structuredClone(DEMO_DEPARTMENTS),
  employees: structuredClone(DEMO_EMPLOYEES),
  tasks: structuredClone(DEMO_TASKS),
  workflows: structuredClone(DEMO_WORKFLOWS),
  equipment: structuredClone(DEMO_EQUIPMENT),
  maintenanceRequests: structuredClone(DEMO_MAINTENANCE_REQUESTS),
  notifications: structuredClone(DEMO_NOTIFICATIONS),
  activityLogs: structuredClone(DEMO_ACTIVITY_LOGS),
  escalationRules: structuredClone(DEMO_ESCALATION_RULES),
});

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = buildInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return buildInitialState();
  }
}

export function saveDemoState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemoState() {
  const initial = buildInitialState();
  saveDemoState(initial);
  return initial;
}

/**
 * Detects circular dependencies using DFS before saving task dependencies.
 * Prevents A -> B -> A or self-dependency cycles.
 */
export function hasCircularDependency(tasks, taskId, newDeps = []) {
  if (newDeps.includes(taskId)) return true;
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  const visits = new Set();
  const stack = [...newDeps];

  while (stack.length > 0) {
    const currentId = stack.pop();
    if (currentId === taskId) return true;
    if (visits.has(currentId)) continue;
    visits.add(currentId);
    const currentTask = taskMap.get(currentId);
    if (currentTask?.dependencies?.length) {
      for (const depId of currentTask.dependencies) {
        stack.push(depId);
      }
    }
  }
  return false;
}

/**
 * Checks whether a task has any incomplete prerequisite tasks.
 */
export function getBlockingPrerequisites(tasks, task) {
  if (!task?.dependencies?.length) return [];
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  return task.dependencies
    .map((depId) => taskMap.get(depId))
    .filter((dep) => dep && dep.status !== 'Completed');
}

export function createDemoId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function appendDemoActivity(state, { eventType, actor, description, entityType, entityId }) {
  const entry = {
    id: createDemoId('act'),
    organizationId: DEMO_ORG_ID,
    eventType,
    actorName: actor?.fullName || 'System',
    actorRole: actor?.role || 'System',
    description,
    entityType,
    entityId,
    createdAt: new Date().toISOString(),
  };
  state.activityLogs = [entry, ...(state.activityLogs || [])];
  return entry;
}

export function appendDemoNotification(state, { type, title, message, relatedPath, recipientId = 'ALL' }) {
  const notif = {
    id: createDemoId('notif'),
    organizationId: DEMO_ORG_ID,
    recipientId,
    type,
    title,
    message,
    relatedPath,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  state.notifications = [notif, ...(state.notifications || [])];
  return notif;
}

/**
 * Runs the Overdue Escalation Engine against current demo tasks.
 */
export function runDemoOverdueEscalation(state, actor) {
  const overdueTasks = state.tasks.filter(
    (t) => isTaskOverdue(t.dueDate, t.status) && !t.escalated
  );

  if (overdueTasks.length === 0) {
    state.escalationRules = {
      ...state.escalationRules,
      lastEvaluatedAt: new Date().toISOString(),
    };
    saveDemoState(state);
    return { escalatedCount: 0, escalatedTasks: [] };
  }

  const empMap = new Map(state.employees.map((e) => [e.id, e]));

  for (const task of overdueTasks) {
    task.escalated = true;
    const assignee = empMap.get(task.assignedTo);
    appendDemoNotification(state, {
      type: 'Task overdue',
      title: `Overdue Escalation: ${task.taskCode}`,
      message: `"${task.title}" assigned to ${assignee?.fullName || 'Unassigned'} is overdue (Due ${task.dueDate}). Supervisor & Manager notified.`,
      relatedPath: `/tasks/${task.id}`,
    });
    appendDemoActivity(state, {
      eventType: 'Task escalated',
      actor: actor || { fullName: 'Overdue Escalation Engine', role: 'System' },
      description: `Escalated overdue task ${task.taskCode} (${task.title}) to Supervisor & Manager.`,
      entityType: 'task',
      entityId: task.id,
    });
  }

  state.escalationRules = {
    ...state.escalationRules,
    lastEvaluatedAt: new Date().toISOString(),
  };
  saveDemoState(state);

  return {
    escalatedCount: overdueTasks.length,
    escalatedTasks: overdueTasks,
  };
}

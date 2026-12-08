import api from './api';
import {
  loadDemoState,
  saveDemoState,
  createDemoId,
  hasCircularDependency,
  getBlockingPrerequisites,
  appendDemoActivity,
  appendDemoNotification,
  runDemoOverdueEscalation,
} from './demoStore';
import { DEMO_ORG_ID } from '../data/demoData';

export const taskService = {
  async getTasks(isDemo, params = {}) {
    if (!isDemo) {
      const { data } = await api.get('/tasks', { params });
      return data.data;
    }
    return loadDemoState().tasks;
  },

  async getTaskById(isDemo, id) {
    if (!isDemo) {
      const { data } = await api.get(`/tasks/${id}`);
      return data.data;
    }
    const task = loadDemoState().tasks.find((t) => t.id === id);
    if (!task) throw new Error('Task not found');
    return task;
  },

  async createTask(isDemo, payload, actor) {
    if (!isDemo) {
      const { data } = await api.post('/tasks', payload);
      return data.data;
    }
    const state = loadDemoState();
    const newId = createDemoId('task');
    const deps = payload.dependencies || [];
    if (hasCircularDependency(state.tasks, newId, deps)) {
      throw new Error('Circular task dependency detected. Please verify prerequisite tasks.');
    }

    const tempTask = { id: newId, dependencies: deps };
    const blockers = getBlockingPrerequisites(state.tasks, tempTask);
    let resolvedStatus = payload.status || 'To Do';
    if (blockers.length > 0 && ['In Progress', 'Under Review', 'Completed'].includes(resolvedStatus)) {
      throw new Error(
        `Cannot set status to "${resolvedStatus}" because prerequisite task(s) are incomplete: ${blockers
          .map((b) => b.taskCode)
          .join(', ')}`
      );
    }
    if (blockers.length > 0 && resolvedStatus === 'To Do') {
      resolvedStatus = 'Blocked';
    }

    const nextNum = 101 + state.tasks.length;
    const newTask = {
      id: newId,
      organizationId: DEMO_ORG_ID,
      taskCode: `TSK-${nextNum}`,
      ...payload,
      status: resolvedStatus,
      createdBy: actor?.id || 'emp-01',
      checklist: payload.checklist || [],
      comments: [],
      attachments: payload.attachments || [],
      escalated: false,
      createdAt: new Date().toISOString(),
    };

    state.tasks.unshift(newTask);
    const assignee = state.employees.find((e) => e.id === newTask.assignedTo);
    appendDemoNotification(state, {
      type: 'Task assigned',
      title: `New Task Assigned: ${newTask.taskCode}`,
      message: `${newTask.title} assigned to ${assignee?.fullName || 'Team Member'}.`,
      relatedPath: `/tasks/${newTask.id}`,
    });
    appendDemoActivity(state, {
      eventType: 'Task created',
      actor,
      description: `Created ${newTask.taskCode}: ${newTask.title}.`,
      entityType: 'task',
      entityId: newTask.id,
    });
    saveDemoState(state);
    return newTask;
  },

  async updateTask(isDemo, id, payload, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/tasks/${id}`, payload);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Task not found');

    const deps = payload.dependencies ?? state.tasks[idx].dependencies ?? [];
    if (hasCircularDependency(state.tasks, id, deps)) {
      throw new Error('Circular dependency detected! A task cannot depend on itself or its downstream dependents.');
    }

    const candidate = { ...state.tasks[idx], ...payload, dependencies: deps };
    const blockers = getBlockingPrerequisites(state.tasks, candidate);

    if (
      blockers.length > 0 &&
      ['In Progress', 'Under Review', 'Completed'].includes(candidate.status)
    ) {
      throw new Error(
        `Task is blocked by incomplete prerequisite(s): ${blockers
          .map((b) => `${b.taskCode} (${b.status})`)
          .join(', ')}`
      );
    }

    if (candidate.status === 'Completed' && !candidate.completedAt) {
      candidate.completedAt = new Date().toISOString();
    }

    state.tasks[idx] = candidate;
    appendDemoActivity(state, {
      eventType: 'Task updated',
      actor,
      description: `Updated ${candidate.taskCode}: ${candidate.title}.`,
      entityType: 'task',
      entityId: id,
    });
    saveDemoState(state);
    return candidate;
  },

  async updateTaskStatus(isDemo, id, status, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/tasks/${id}/status`, { status });
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Task not found');

    const task = state.tasks[idx];
    const blockers = getBlockingPrerequisites(state.tasks, task);
    if (
      blockers.length > 0 &&
      ['In Progress', 'Under Review', 'Completed'].includes(status)
    ) {
      throw new Error(
        `Blocked! Complete prerequisite task(s) first: ${blockers
          .map((b) => `${b.taskCode} — ${b.title}`)
          .join('; ')}`
      );
    }

    task.status = status;
    if (status === 'Completed') {
      task.completedAt = new Date().toISOString();
      // Unblock downstream tasks whose dependencies are now all Completed
      state.tasks.forEach((other) => {
        if (
          other.status === 'Blocked' &&
          other.dependencies?.includes(task.id) &&
          getBlockingPrerequisites(state.tasks, other).length === 0
        ) {
          other.status = 'To Do';
        }
      });
      appendDemoNotification(state, {
        type: 'Task completed',
        title: `Task Completed: ${task.taskCode}`,
        message: `${actor?.fullName || 'Assignee'} completed "${task.title}".`,
        relatedPath: `/tasks/${task.id}`,
      });
    }

    appendDemoActivity(state, {
      eventType: 'Status updated',
      actor,
      description: `Changed ${task.taskCode} status to ${status}.`,
      entityType: 'task',
      entityId: id,
    });
    saveDemoState(state);
    return task;
  },

  async deleteTask(isDemo, id, actor) {
    if (!isDemo) {
      await api.delete(`/tasks/${id}`);
      return true;
    }
    const state = loadDemoState();
    const task = state.tasks.find((t) => t.id === id);
    state.tasks = state.tasks
      .filter((t) => t.id !== id)
      .map((t) => ({
        ...t,
        dependencies: (t.dependencies || []).filter((d) => d !== id),
      }));
    appendDemoActivity(state, {
      eventType: 'Task deleted',
      actor,
      description: `Deleted task ${task?.taskCode || id}.`,
      entityType: 'task',
      entityId: id,
    });
    saveDemoState(state);
    return true;
  },

  async addComment(isDemo, id, text, actor) {
    if (!isDemo) {
      const { data } = await api.post(`/tasks/${id}/comments`, { text });
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('Task not found');
    const comment = {
      id: createDemoId('cm'),
      authorId: actor?.id || 'emp-01',
      authorName: actor?.fullName || 'User',
      text,
      createdAt: new Date().toISOString(),
    };
    state.tasks[idx].comments = [...(state.tasks[idx].comments || []), comment];
    appendDemoActivity(state, {
      eventType: 'Comment added',
      actor,
      description: `Commented on ${state.tasks[idx].taskCode}.`,
      entityType: 'task',
      entityId: id,
    });
    saveDemoState(state);
    return state.tasks[idx];
  },

  async toggleChecklistItem(isDemo, taskId, itemId) {
    const state = loadDemoState();
    const idx = state.tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) throw new Error('Task not found');
    state.tasks[idx].checklist = (state.tasks[idx].checklist || []).map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    if (isDemo) {
      saveDemoState(state);
      return state.tasks[idx];
    }
    const { data } = await api.patch(`/tasks/${taskId}`, {
      checklist: state.tasks[idx].checklist,
    });
    return data.data;
  },

  async triggerEscalationCheck(isDemo, actor) {
    if (!isDemo) {
      const { data } = await api.post('/tasks/escalate-overdue');
      return data.data;
    }
    const state = loadDemoState();
    return runDemoOverdueEscalation(state, actor);
  },
};

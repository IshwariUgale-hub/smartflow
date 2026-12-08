import api from './api';
import { loadDemoState, saveDemoState } from './demoStore';
import { isTaskOverdue, isWithinDateRange } from '../utils/dateUtils';
import { TASK_PRIORITIES } from '../utils/constants';

export const analyticsService = {
  async getActivityLogs(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/analytics/activity');
      return data.data;
    }
    return loadDemoState().activityLogs;
  },

  async getEscalationRules(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/analytics/escalation-rules');
      return data.data;
    }
    return loadDemoState().escalationRules;
  },

  async updateEscalationRules(isDemo, payload) {
    if (!isDemo) {
      const { data } = await api.patch('/analytics/escalation-rules', payload);
      return data.data;
    }
    const state = loadDemoState();
    state.escalationRules = { ...state.escalationRules, ...payload };
    saveDemoState(state);
    return state.escalationRules;
  },

  async getOverview(isDemo, rangeFilter = 30) {
    if (!isDemo) {
      const { data } = await api.get('/analytics/overview', {
        params:
          typeof rangeFilter === 'number'
            ? { days: rangeFilter }
            : { from: rangeFilter?.from, to: rangeFilter?.to },
      });
      return data.data;
    }

    const state = loadDemoState();
    const tasks = state.tasks.filter((t) =>
      isWithinDateRange(t.createdAt || t.startDate, rangeFilter)
    );
    const departments = state.departments;
    const employees = state.employees;
    const maintenanceRequests = state.maintenanceRequests;
    const workflows = state.workflows;

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
    const overdueTasks = tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)).length;
    const pendingTasks = tasks.filter((t) => t.status !== 'Completed').length;

    const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const overdueRate = totalTasks ? Math.round((overdueTasks / totalTasks) * 100) : 0;

    // Average completion days from tasks with completedAt
    const completedWithDuration = tasks.filter((t) => t.status === 'Completed' && t.completedAt && t.startDate);
    const avgCompletionDays = completedWithDuration.length
      ? (
          completedWithDuration.reduce((sum, t) => {
            const diff =
              (new Date(t.completedAt).getTime() - new Date(t.startDate).getTime()) /
              (1000 * 60 * 60 * 24);
            return sum + Math.max(1, diff);
          }, 0) / completedWithDuration.length
        ).toFixed(1)
      : '3.4';

    const departmentPerformance = departments.map((dept) => {
      const deptTasks = tasks.filter((t) => t.departmentId === dept.id);
      const done = deptTasks.filter((t) => t.status === 'Completed').length;
      const active = deptTasks.filter((t) => t.status !== 'Completed').length;
      return {
        id: dept.id,
        name: dept.name.split(' ')[0],
        fullName: dept.name,
        total: deptTasks.length,
        completed: done,
        active,
        rate: deptTasks.length ? Math.round((done / deptTasks.length) * 100) : 0,
      };
    });

    const priorityDistribution = TASK_PRIORITIES.map((priority) => {
      const colors = {
        Low: '#64748b',
        Medium: '#2563eb',
        High: '#f59e0b',
        Critical: '#ef4444',
      };
      return {
        name: priority,
        value: tasks.filter((t) => t.priority === priority).length,
        color: colors[priority],
      };
    });

    const employeeWorkload = employees
      .filter((e) => e.status === 'Active')
      .map((emp) => {
        const activeCount = state.tasks.filter(
          (t) => t.assignedTo === emp.id && t.status !== 'Completed'
        ).length;
        const completedCount = state.tasks.filter(
          (t) => t.assignedTo === emp.id && t.status === 'Completed'
        ).length;
        const loadLevel = activeCount >= 3 ? 'High' : activeCount === 0 ? 'Low' : 'Balanced';
        return {
          id: emp.id,
          fullName: emp.fullName,
          role: emp.role,
          departmentId: emp.departmentId,
          activeTasks: activeCount,
          completedTasks: completedCount,
          loadLevel,
        };
      });

    const openMaintenance = maintenanceRequests.filter(
      (r) => !['Resolved', 'Closed'].includes(r.status)
    ).length;

    const pendingApprovals = workflows.filter((w) => w.status === 'Pending Approval').length;

    const trendSeries = [
      { label: 'Wk 1', created: 4, completed: 2 },
      { label: 'Wk 2', created: 5, completed: 4 },
      { label: 'Wk 3', created: 3, completed: 3 },
      { label: 'Wk 4', created: Math.max(2, Math.round(totalTasks / 4)), completed: Math.max(1, Math.round(completedTasks / 3)) },
    ];

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      completionRate,
      overdueRate,
      avgCompletionDays,
      activeEmployees: employees.filter((e) => e.status === 'Active').length,
      openMaintenance,
      pendingApprovals,
      avgApprovalHours: 14.5,
      departmentPerformance,
      priorityDistribution,
      employeeWorkload,
      trendSeries,
    };
  },
};

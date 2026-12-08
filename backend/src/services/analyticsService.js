import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';

export async function getOverviewAnalytics(user, query = {}) {
  const orgId = user.organizationId;
  const [tasksSnap, deptSnap, empSnap, reqSnap, wfSnap] = await Promise.all([
    getCollection(COLLECTIONS.TASKS).where('organizationId', '==', orgId).get(),
    getCollection(COLLECTIONS.DEPARTMENTS).where('organizationId', '==', orgId).get(),
    getCollection(COLLECTIONS.USERS).where('organizationId', '==', orgId).get(),
    getCollection(COLLECTIONS.MAINTENANCE_REQUESTS).where('organizationId', '==', orgId).get(),
    getCollection(COLLECTIONS.WORKFLOWS).where('organizationId', '==', orgId).get(),
  ]);

  let tasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const departments = deptSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const employees = empSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const maintenanceRequests = reqSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const workflows = wfSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  if (query.days) {
    const cutoff = new Date(Date.now() - Number(query.days) * 86400000);
    tasks = tasks.filter((t) => new Date(t.createdAt || t.startDate) >= cutoff);
  } else if (query.from && query.to) {
    const from = new Date(query.from);
    const to = new Date(query.to);
    tasks = tasks.filter((t) => {
      const dt = new Date(t.createdAt || t.startDate);
      return dt >= from && dt <= to;
    });
  }

  const now = new Date();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < now
  ).length;
  const pendingTasks = totalTasks - completedTasks;

  const departmentPerformance = departments.map((dept) => {
    const deptTasks = tasks.filter((t) => t.departmentId === dept.id);
    const done = deptTasks.filter((t) => t.status === 'Completed').length;
    return {
      id: dept.id,
      name: dept.name.split(' ')[0],
      fullName: dept.name,
      total: deptTasks.length,
      completed: done,
      active: deptTasks.length - done,
      rate: deptTasks.length ? Math.round((done / deptTasks.length) * 100) : 0,
    };
  });

  const priorityColors = {
    Low: '#64748b',
    Medium: '#2563eb',
    High: '#f59e0b',
    Critical: '#ef4444',
  };
  const priorityDistribution = ['Low', 'Medium', 'High', 'Critical'].map((p) => ({
    name: p,
    value: tasks.filter((t) => t.priority === p).length,
    color: priorityColors[p],
  }));

  const employeeWorkload = employees
    .filter((e) => e.status === 'Active')
    .map((emp) => {
      const activeTasks = tasks.filter(
        (t) => t.assignedTo === emp.id && t.status !== 'Completed'
      ).length;
      const completed = tasks.filter(
        (t) => t.assignedTo === emp.id && t.status === 'Completed'
      ).length;
      return {
        id: emp.id,
        fullName: emp.fullName,
        role: emp.role,
        departmentId: emp.departmentId,
        activeTasks,
        completedTasks: completed,
        loadLevel: activeTasks >= 3 ? 'High' : activeTasks === 0 ? 'Low' : 'Balanced',
      };
    });

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    overdueTasks,
    completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
    overdueRate: totalTasks ? Math.round((overdueTasks / totalTasks) * 100) : 0,
    avgCompletionDays: 3.2,
    activeEmployees: employees.filter((e) => e.status === 'Active').length,
    openMaintenance: maintenanceRequests.filter((r) => !['Resolved', 'Closed'].includes(r.status)).length,
    pendingApprovals: workflows.filter((w) => w.status === 'Pending Approval').length,
    avgApprovalHours: 12.0,
    departmentPerformance,
    priorityDistribution,
    employeeWorkload,
    trendSeries: [
      { label: 'Wk 1', created: 4, completed: 2 },
      { label: 'Wk 2', created: 5, completed: 3 },
      { label: 'Wk 3', created: 4, completed: 4 },
      { label: 'Wk 4', created: totalTasks, completed: completedTasks },
    ],
  };
}

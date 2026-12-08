import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Users,
  Wrench,
  GitPullRequest,
  TrendingUp,
  BellRing,
  Activity,
  CalendarClock,
  ShieldAlert,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { analyticsService } from '../../services/analyticsService';
import { taskService } from '../../services/taskService';
import { maintenanceService } from '../../services/maintenanceService';
import { employeeService } from '../../services/employeeService';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import AreaChart from '../../components/charts/AreaChart';
import BarChart from '../../components/charts/BarChart';
import DonutChart from '../../components/charts/DonutChart';
import { formatDate, formatRelativeTime, isDueSoon, isTaskOverdue } from '../../utils/dateUtils';
import { formatPercentage } from '../../utils/formatters';

export function Dashboard() {
  const { isDemo, user, can } = useAuth();
  const [loading, setLoading] = useState(true);
  const [escalating, setEscalating] = useState(false);
  const [overview, setOverview] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [activities, setActivities] = useState([]);
  const [departments, setDepartments] = useState([]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, taskList, eqList, reqList, actList, deptList] = await Promise.all([
        analyticsService.getOverview(isDemo, 90),
        taskService.getTasks(isDemo),
        maintenanceService.getEquipment(isDemo),
        maintenanceService.getRequests(isDemo),
        analyticsService.getActivityLogs(isDemo),
        employeeService.getDepartments(isDemo),
      ]);
      setOverview(ov);
      setTasks(taskList);
      setEquipment(eqList);
      setMaintenanceRequests(reqList);
      setActivities(actList);
      setDepartments(deptList);
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRunEscalation = async () => {
    setEscalating(true);
    try {
      const result = await taskService.triggerEscalationCheck(isDemo, user);
      if (result.escalatedCount > 0) {
        toast.success(`Escalated ${result.escalatedCount} overdue task(s) and sent alerts.`);
      } else {
        toast.success('All overdue tasks are already escalated.');
      }
      await loadDashboardData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setEscalating(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading operations dashboard..." />;
  }

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));

  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'Completed' && (isDueSoon(t.dueDate, t.status, 5) || isTaskOverdue(t.dueDate, t.status)))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  const maintenanceAlerts = [
    ...equipment
      .filter((e) => e.status === 'Breakdown' || e.status === 'Under Maintenance')
      .map((e) => ({
        id: e.id,
        title: `${e.equipmentCode} — ${e.name}`,
        status: e.status,
        meta: `Location: ${e.location}`,
        to: '/maintenance/equipment',
      })),
    ...maintenanceRequests
      .filter((r) => r.priority === 'Critical' && !['Resolved', 'Closed'].includes(r.status))
      .map((r) => ({
        id: r.id,
        title: `${r.requestCode} — ${r.issueTitle}`,
        status: r.status,
        meta: `Due ${formatDate(r.dueDate)}`,
        to: `/maintenance/requests/${r.id}`,
      })),
  ].slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Dashboard"
        description={`Real-time plant overview for ${user?.organizationName || 'your organization'}`}
        actions={
          <>
            {can('escalation:trigger') && (
              <Button
                variant="secondary"
                size="sm"
                icon={BellRing}
                loading={escalating}
                onClick={handleRunEscalation}
              >
                Run Overdue Escalation
              </Button>
            )}
            {can('tasks:create') && (
              <Link to="/tasks/create">
                <Button size="sm" icon={CheckSquare}>
                  New Task
                </Button>
              </Link>
            )}
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Tasks"
          value={overview?.totalTasks ?? 0}
          subtitle={`${overview?.pendingTasks ?? 0} active / pending`}
          icon={CheckSquare}
          accent="blue"
        />
        <StatCard
          title="Completed Tasks"
          value={overview?.completedTasks ?? 0}
          subtitle="Completion rate"
          trend={formatPercentage(overview?.completionRate ?? 0)}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Overdue Tasks"
          value={overview?.overdueTasks ?? 0}
          subtitle="Requires escalation review"
          trend={formatPercentage(overview?.overdueRate ?? 0)}
          icon={AlertTriangle}
          accent="red"
        />
        <StatCard
          title="Pending Tasks"
          value={overview?.pendingTasks ?? 0}
          subtitle={`Avg cycle: ${overview?.avgCompletionDays || 0} days`}
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Secondary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Employees"
          value={overview?.activeEmployees ?? 0}
          subtitle={`Across ${departments.length} departments`}
          icon={Users}
          accent="slate"
        />
        <StatCard
          title="Open Maintenance"
          value={overview?.openMaintenance ?? 0}
          subtitle="Active equipment service tickets"
          icon={Wrench}
          accent="amber"
        />
        <StatCard
          title="Workflow Approvals"
          value={overview?.pendingApprovals ?? 0}
          subtitle="Awaiting stage decision"
          icon={GitPullRequest}
          accent="blue"
        />
        <StatCard
          title="Avg Approval Time"
          value={`${overview?.avgApprovalHours ?? 0}h`}
          subtitle="Multi-stage SLA average"
          icon={TrendingUp}
          accent="green"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Task Completion Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Weekly created vs completed operational tasks
              </p>
            </div>
          </div>
          <AreaChart
            data={overview?.trendSeries || []}
            dataKey="completed"
            secondaryKey="created"
            primaryName="Completed"
            secondaryName="Created"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Task Priority Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown by urgency level
            </p>
          </div>
          <DonutChart data={overview?.priorityDistribution || []} />
        </div>
      </div>

      {/* Department Performance & Employee Workload */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Department-wise Performance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed vs active tasks per department
              </p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Full analytics
            </Link>
          </div>
          <BarChart
            data={overview?.departmentPerformance || []}
            xKey="name"
            bars={[
              { key: 'completed', name: 'Completed', color: '#10b981' },
              { key: 'active', name: 'Active', color: '#2563eb' },
            ]}
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Employee Workload Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active assigned tasks & load balancing status
              </p>
            </div>
            <Link
              to="/analytics"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Workload details
            </Link>
          </div>
          <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1 scrollbar-thin">
            {(overview?.employeeWorkload || []).slice(0, 7).map((emp) => (
              <div
                key={emp.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                    {emp.fullName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {deptMap.get(emp.departmentId) || emp.role}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {emp.activeTasks} active
                  </span>
                  <Badge
                    tone={
                      emp.loadLevel === 'High'
                        ? 'danger'
                        : emp.loadLevel === 'Low'
                        ? 'warning'
                        : 'success'
                    }
                  >
                    {emp.loadLevel}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Operational Feeds: Deadlines, Maintenance Alerts, Recent Activities */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upcoming Deadlines */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upcoming & Overdue Deadlines
              </h2>
            </div>
            <Link to="/tasks" className="text-xs font-medium text-blue-600 hover:text-blue-700">
              View all
            </Link>
          </div>
          <div className="space-y-3">
            {upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No urgent deadlines.</p>
            ) : (
              upcomingDeadlines.map((t) => {
                const overdue = isTaskOverdue(t.dueDate, t.status);
                return (
                  <Link
                    key={t.id}
                    to={`/tasks/${t.id}`}
                    className="block rounded-lg border border-slate-100 p-3 transition-colors hover:border-blue-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold text-slate-500">
                        {t.taskCode}
                      </span>
                      <Badge tone={overdue ? 'danger' : 'warning'}>
                        {overdue ? 'Overdue' : `Due ${formatDate(t.dueDate, 'dd MMM')}`}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {t.title}
                    </p>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Maintenance Alerts */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Maintenance Alerts
              </h2>
            </div>
            <Link
              to="/maintenance/requests"
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Tickets
            </Link>
          </div>
          <div className="space-y-3">
            {maintenanceAlerts.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                All equipment operating normally.
              </p>
            ) : (
              maintenanceAlerts.map((alert) => (
                <Link
                  key={alert.id}
                  to={alert.to}
                  className="block rounded-lg border border-slate-100 p-3 transition-colors hover:border-amber-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {alert.title}
                    </span>
                    <Badge value={alert.status}>{alert.status}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {alert.meta}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Activity History
            </h2>
          </div>
          <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1 scrollbar-thin">
            {activities.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="border-l-2 border-blue-500 pl-3 py-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {act.eventType}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatRelativeTime(act.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {act.description}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  By {act.actorName} ({act.actorRole})
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

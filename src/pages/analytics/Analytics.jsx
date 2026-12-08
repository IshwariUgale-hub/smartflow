import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wrench,
  FileSpreadsheet,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { analyticsService } from '../../services/analyticsService';
import { employeeService } from '../../services/employeeService';
import { maintenanceService } from '../../services/maintenanceService';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/common/StatCard';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import BarChart from '../../components/charts/BarChart';
import DonutChart from '../../components/charts/DonutChart';
import { formatPercentage } from '../../utils/formatters';

export function Analytics() {
  const { isDemo } = useAuth();
  const [rangeMode, setRangeMode] = useState('90'); // '7' | '30' | '90' | 'custom'
  const [customFrom, setCustomFrom] = useState('2026-11-01');
  const [customTo, setCustomTo] = useState('2026-12-31');
  const [workloadFilter, setWorkloadFilter] = useState('ALL');

  const [overview, setOverview] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const filterArg =
        rangeMode === 'custom'
          ? { from: customFrom, to: customTo }
          : Number(rangeMode);
      const [ov, depts, eq] = await Promise.all([
        analyticsService.getOverview(isDemo, filterArg),
        employeeService.getDepartments(isDemo),
        maintenanceService.getEquipment(isDemo),
      ]);
      setOverview(ov);
      setDepartments(depts);
      setEquipment(eq);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo, rangeMode, customFrom, customTo]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading || !overview) return <LoadingSpinner label="Computing operational analytics..." />;

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const operationalEq = equipment.filter((e) => e.status === 'Operational').length;
  const eqUptimeRate = equipment.length
    ? Math.round((operationalEq / equipment.length) * 100)
    : 0;

  const filteredWorkload = (overview.employeeWorkload || []).filter(
    (w) => workloadFilter === 'ALL' || w.loadLevel === workloadFilter
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Analytics & Workload Balancing"
        description="Analyze plant throughput, SLA adherence, equipment uptime, and team capacity."
        actions={
          <Link to="/analytics/reports">
            <Button size="sm" icon={FileSpreadsheet}>
              CSV Reports & Export
            </Button>
          </Link>
        }
      />

      {/* Date Range Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Timeframe:
        </span>
        {[
          { key: '7', label: 'Last 7 Days' },
          { key: '30', label: 'Last 30 Days' },
          { key: '90', label: 'Last 90 Days' },
          { key: 'custom', label: 'Custom Range' },
        ].map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setRangeMode(opt.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              rangeMode === opt.key
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {opt.label}
          </button>
        ))}

        {rangeMode === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        )}
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Task Completion Rate"
          value={formatPercentage(overview.completionRate)}
          subtitle={`${overview.completedTasks} of ${overview.totalTasks} tasks`}
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Avg Completion Time"
          value={`${overview.avgCompletionDays} days`}
          subtitle="From task start to sign-off"
          icon={Clock}
          accent="blue"
        />
        <StatCard
          title="Overdue Percentage"
          value={formatPercentage(overview.overdueRate)}
          subtitle={`${overview.overdueTasks} overdue task(s)`}
          icon={AlertTriangle}
          accent="red"
        />
        <StatCard
          title="Equipment Availability"
          value={formatPercentage(eqUptimeRate)}
          subtitle={`${operationalEq}/${equipment.length} assets operational`}
          icon={Wrench}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
            Department Throughput & Efficiency
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Completed vs active workload per department
          </p>
          <BarChart
            data={overview.departmentPerformance}
            xKey="name"
            bars={[
              { key: 'completed', name: 'Completed', color: '#10b981' },
              { key: 'active', name: 'Active', color: '#2563eb' },
            ]}
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-sm font-semibold text-slate-900 dark:text-white">
            Priority Breakdown
          </h2>
          <p className="mb-4 text-xs text-slate-500">Task volume by urgency</p>
          <DonutChart data={overview.priorityDistribution} />
        </div>
      </div>

      {/* Workload Balancing Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Employee Workload Balancing
              </h2>
              <p className="text-xs text-slate-500">
                High-load (3+ active tasks) and available-capacity team members. Reassignment requires explicit manager/supervisor action.
              </p>
            </div>
          </div>

          <select
            value={workloadFilter}
            onChange={(e) => setWorkloadFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="ALL">All Load Levels</option>
            <option value="High">High Workload (3+)</option>
            <option value="Balanced">Balanced (1–2)</option>
            <option value="Low">Low / Available (0)</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
            <thead className="bg-slate-50 dark:bg-slate-950/50">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500">
                  Employee
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500">
                  Department
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500">
                  Active Tasks
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500">
                  Completed
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-slate-500">
                  Capacity Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredWorkload.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                    {row.fullName}{' '}
                    <span className="text-xs font-normal text-slate-400">({row.role})</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                    {deptMap.get(row.departmentId) || '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold">{row.activeTasks}</td>
                  <td className="px-4 py-3 text-slate-500">{row.completedTasks}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={
                        row.loadLevel === 'High'
                          ? 'danger'
                          : row.loadLevel === 'Low'
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {row.loadLevel}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Analytics;

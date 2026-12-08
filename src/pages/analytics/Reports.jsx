import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { maintenanceService } from '../../services/maintenanceService';
import { analyticsService } from '../../services/analyticsService';
import { exportToCSV } from '../../utils/formatters';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function Reports() {
  const { isDemo } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [t, d, e, r, ov] = await Promise.all([
          taskService.getTasks(isDemo),
          employeeService.getDepartments(isDemo),
          employeeService.getEmployees(isDemo),
          maintenanceService.getRequests(isDemo),
          analyticsService.getOverview(isDemo, 90),
        ]);
        setTasks(t);
        setDepartments(d);
        setEmployees(e);
        setRequests(r);
        setOverview(ov);
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isDemo]);

  if (loading) return <LoadingSpinner label="Preparing exportable datasets..." />;

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));

  const exportTasks = () => {
    exportToCSV(
      'smartflow-tasks-report',
      ['Task Code', 'Title', 'Department', 'Assignee', 'Priority', 'Status', 'Start Date', 'Due Date'],
      tasks.map((t) => [
        t.taskCode,
        t.title,
        deptMap.get(t.departmentId) || '',
        empMap.get(t.assignedTo) || '',
        t.priority,
        t.status,
        t.startDate,
        t.dueDate,
      ])
    );
    toast.success('Tasks report exported as CSV.');
  };

  const exportDepartments = () => {
    exportToCSV(
      'smartflow-department-performance',
      ['Department', 'Total Tasks', 'Completed', 'Active', 'Completion Rate %'],
      (overview?.departmentPerformance || []).map((d) => [
        d.fullName,
        d.total,
        d.completed,
        d.active,
        `${d.rate}%`,
      ])
    );
    toast.success('Department performance CSV exported.');
  };

  const exportWorkload = () => {
    exportToCSV(
      'smartflow-employee-workload',
      ['Employee', 'Role', 'Department', 'Active Tasks', 'Completed Tasks', 'Load Level'],
      (overview?.employeeWorkload || []).map((w) => [
        w.fullName,
        w.role,
        deptMap.get(w.departmentId) || '',
        w.activeTasks,
        w.completedTasks,
        w.loadLevel,
      ])
    );
    toast.success('Employee workload CSV exported.');
  };

  const exportMaintenance = () => {
    exportToCSV(
      'smartflow-maintenance-report',
      ['Ticket Code', 'Issue Title', 'Priority', 'Status', 'Technician', 'Reported Date', 'Due Date'],
      requests.map((r) => [
        r.requestCode,
        r.issueTitle,
        r.priority,
        r.status,
        empMap.get(r.assignedTechnicianId) || 'Unassigned',
        r.reportedDate,
        r.dueDate,
      ])
    );
    toast.success('Maintenance requests CSV exported.');
  };

  const reports = [
    {
      title: 'Operational Tasks Register',
      description: 'Complete task inventory with assignees, departments, priorities, and SLA dates.',
      count: `${tasks.length} tasks`,
      onExport: exportTasks,
    },
    {
      title: 'Department Performance Summary',
      description: 'Task completion rates and active backlog grouped by facility department.',
      count: `${departments.length} departments`,
      onExport: exportDepartments,
    },
    {
      title: 'Employee Workload Distribution',
      description: 'Active vs completed task counts and capacity load indicators per employee.',
      count: `${overview?.employeeWorkload?.length || 0} active staff`,
      onExport: exportWorkload,
    },
    {
      title: 'Equipment Maintenance Tickets',
      description: 'Breakdown and preventive maintenance tickets with technician assignments.',
      count: `${requests.length} tickets`,
      onExport: exportMaintenance,
    },
  ];

  return (
    <div className="space-y-6">
      <Link
        to="/analytics"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Analytics
      </Link>

      <PageHeader
        title="Operational Reports & CSV Export"
        description="Download live operational datasets for plant reviews, ISO audits, and management reporting."
      />

      <div className="grid gap-5 md:grid-cols-2">
        {reports.map((rep) => (
          <div
            key={rep.title}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {rep.count}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                {rep.title}
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{rep.description}</p>
            </div>
            <div className="mt-5">
              <Button variant="secondary" size="sm" icon={Download} onClick={rep.onExport}>
                Export CSV
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Reports;

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  LayoutList,
  Kanban,
  Link2,
  AlertTriangle,
  Edit3,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { getBlockingPrerequisites } from '../../services/demoStore';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants';
import { formatDate, isDueSoon, isTaskOverdue } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import TaskForm from '../../features/tasks/TaskForm';

export function Tasks() {
  const { isDemo, user, can } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('table'); // 'table' | 'kanban'
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dueFilter, setDueFilter] = useState('ALL');

  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tData, dData, eData] = await Promise.all([
        taskService.getTasks(isDemo),
        employeeService.getDepartments(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setTasks(tData);
      setDepartments(dData);
      setEmployees(eData);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d.name])), [departments]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.taskCode.toLowerCase().includes(q) ||
        (empMap.get(t.assignedTo) || '').toLowerCase().includes(q);
      const matchesDept = deptFilter === 'ALL' || t.departmentId === deptFilter;
      const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;

      let matchesDue = true;
      if (dueFilter === 'OVERDUE') matchesDue = isTaskOverdue(t.dueDate, t.status);
      if (dueFilter === 'DUE_SOON') matchesDue = isDueSoon(t.dueDate, t.status, 3);

      return matchesSearch && matchesDept && matchesPriority && matchesStatus && matchesDue;
    });
  }, [tasks, search, deptFilter, priorityFilter, statusFilter, dueFilter, empMap]);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await taskService.updateTaskStatus(isDemo, taskId, newStatus, user);
      toast.success(`Status updated to ${newStatus}`);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEditSave = async (values) => {
    try {
      await taskService.updateTask(isDemo, editingTask.id, values, user);
      toast.success('Task updated.');
      setEditingTask(null);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await taskService.deleteTask(isDemo, deleteTarget.id, user);
      toast.success('Task deleted.');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'taskCode',
      label: 'Task ID',
      sortable: true,
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
            {r.taskCode}
          </span>
          {r.dependencies?.length > 0 && (
            <span title={`Depends on ${r.dependencies.length} task(s)`}>
              <Link2 className="h-3.5 w-3.5 text-blue-500" />
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'title',
      label: 'Task',
      sortable: true,
      render: (r) => {
        const blockers = getBlockingPrerequisites(tasks, r);
        return (
          <div className="max-w-xs">
            <p className="truncate font-semibold text-slate-900 dark:text-white">{r.title}</p>
            {blockers.length > 0 && (
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                Blocked by {blockers.map((b) => b.taskCode).join(', ')}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'departmentId',
      label: 'Department',
      sortable: true,
      sortValue: (r) => deptMap.get(r.departmentId) || '',
      render: (r) => <span className="text-xs">{deptMap.get(r.departmentId) || '—'}</span>,
    },
    {
      key: 'assignedTo',
      label: 'Assignee',
      sortable: true,
      sortValue: (r) => empMap.get(r.assignedTo) || '',
      render: (r) => <span className="text-xs">{empMap.get(r.assignedTo) || 'Unassigned'}</span>,
    },
    {
      key: 'priority',
      label: 'Priority',
      sortable: true,
      render: (r) => <Badge value={r.priority}>{r.priority}</Badge>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <Badge value={r.status}>{r.status}</Badge>,
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (r) => {
        const overdue = isTaskOverdue(r.dueDate, r.status);
        return (
          <span
            className={`text-xs font-medium ${
              overdue ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {formatDate(r.dueDate)}
            {overdue && ' (Overdue)'}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {can('tasks:edit') && (
            <button
              type="button"
              onClick={() => setEditingTask(r)}
              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
              title="Edit task"
            >
              <Edit3 className="h-4 w-4" />
            </button>
          )}
          {can('tasks:delete') && (
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
              title="Delete task"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <LoadingSpinner label="Loading operational tasks..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task Management"
        description="Track production tasks, prerequisite dependencies, checklists, and shop-floor execution."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'table'
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                <Kanban className="h-3.5 w-3.5" />
                Kanban
              </button>
            </div>

            {can('tasks:create') && (
              <Link to="/tasks/create">
                <Button icon={Plus} size="sm">
                  Create Task
                </Button>
              </Link>
            )}
          </div>
        }
      />

      {/* Filter Toolbar */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search ID, title, assignee..."
        />
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={dueFilter}
          onChange={(e) => setDueFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">Any Due Date</option>
          <option value="OVERDUE">Overdue Only</option>
          <option value="DUE_SOON">Due Within 3 Days</option>
        </select>
      </div>

      {/* Table or Kanban */}
      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          data={filteredTasks}
          onRowClick={(task) => navigate(`/tasks/${task.id}`)}
          emptyTitle="No tasks match your filters"
          emptyDescription="Adjust filters or create a new operational task."
        />
      ) : (
        <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-3 xl:grid-cols-5">
          {TASK_STATUSES.map((statusCol) => {
            const colTasks = filteredTasks.filter((t) => t.status === statusCol);
            return (
              <div
                key={statusCol}
                className="flex min-w-[240px] flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-3 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <Badge value={statusCol}>{statusCol}</Badge>
                  <span className="text-xs font-semibold text-slate-500">{colTasks.length}</span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((task) => {
                    const blockers = getBlockingPrerequisites(tasks, task);
                    const overdue = isTaskOverdue(task.dueDate, task.status);
                    return (
                      <div
                        key={task.id}
                        className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            to={`/tasks/${task.id}`}
                            className="font-mono text-[11px] font-semibold text-blue-600 hover:underline"
                          >
                            {task.taskCode}
                          </Link>
                          <Badge value={task.priority}>{task.priority}</Badge>
                        </div>
                        <Link
                          to={`/tasks/${task.id}`}
                          className="mt-1.5 block text-xs font-semibold text-slate-900 hover:text-blue-600 dark:text-white"
                        >
                          {task.title}
                        </Link>

                        {blockers.length > 0 && (
                          <p className="mt-1.5 flex items-center gap-1 rounded bg-red-50 px-2 py-1 text-[10px] font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            Blocked by {blockers.map((b) => b.taskCode).join(', ')}
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="truncate max-w-[110px]">
                            {empMap.get(task.assignedTo) || 'Unassigned'}
                          </span>
                          <span className={overdue ? 'font-semibold text-red-600' : ''}>
                            {formatDate(task.dueDate, 'dd MMM')}
                          </span>
                        </div>

                        <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                          <select
                            value={task.status}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                Move to: {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                  {colTasks.length === 0 && (
                    <div className="rounded-lg border border-dashed border-slate-300 py-6 text-center text-xs text-slate-400 dark:border-slate-700">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Task Modal */}
      <Modal
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title={`Edit Task ${editingTask?.taskCode || ''}`}
        size="lg"
      >
        {editingTask && (
          <TaskForm
            initialData={editingTask}
            departments={departments}
            employees={employees}
            allTasks={tasks}
            onSubmit={handleEditSave}
            onCancel={() => setEditingTask(null)}
            submitLabel="Update Task"
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Task"
        description={`Are you sure you want to delete "${deleteTarget?.taskCode}: ${deleteTarget?.title}"? Downstream dependencies on this task will be unlinked.`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}

export default Tasks;

import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Link2,
  AlertTriangle,
  CheckSquare,
  MessageSquare,
  Paperclip,
  Send,
  Edit3,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { taskService } from '../../services/taskService';
import { employeeService } from '../../services/employeeService';
import { getBlockingPrerequisites } from '../../services/demoStore';
import { TASK_STATUSES } from '../../utils/constants';
import { formatDate, formatDateTime, isTaskOverdue } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import TaskForm from '../../features/tasks/TaskForm';

export function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDemo, user, can } = useAuth();

  const [task, setTask] = useState(null);
  const [allTasks, setAllTasks] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tList, dList, eList] = await Promise.all([
        taskService.getTasks(isDemo),
        employeeService.getDepartments(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      const found = tList.find((t) => t.id === id);
      if (!found) {
        toast.error('Task not found');
        navigate('/tasks');
        return;
      }
      setAllTasks(tList);
      setTask(found);
      setDepartments(dList);
      setEmployees(eList);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, isDemo, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (newStatus) => {
    try {
      await taskService.updateTaskStatus(isDemo, task.id, newStatus, user);
      toast.success(`Task status changed to ${newStatus}`);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleChecklist = async (itemId) => {
    try {
      await taskService.toggleChecklistItem(isDemo, task.id, itemId);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await taskService.addComment(isDemo, task.id, commentText.trim(), user);
      setCommentText('');
      toast.success('Comment posted.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEditSave = async (values) => {
    try {
      await taskService.updateTask(isDemo, task.id, values, user);
      toast.success('Task updated.');
      setEditOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await taskService.deleteTask(isDemo, task.id, user);
      toast.success('Task deleted.');
      navigate('/tasks');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading || !task) return <LoadingSpinner label="Loading task details..." />;

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));

  const prerequisites = (task.dependencies || [])
    .map((depId) => allTasks.find((t) => t.id === depId))
    .filter(Boolean);
  const blockers = getBlockingPrerequisites(allTasks, task);
  const downstreamTasks = allTasks.filter((t) => t.dependencies?.includes(task.id));
  const overdue = isTaskOverdue(task.dueDate, task.status);

  return (
    <div className="space-y-6">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Tasks
      </Link>

      <PageHeader
        title={`${task.taskCode}: ${task.title}`}
        description={`Department: ${deptMap.get(task.departmentId) || '—'} · Assigned to ${
          empMap.get(task.assignedTo) || 'Unassigned'
        }`}
        badge={<Badge value={task.status}>{task.status}</Badge>}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  Status: {s}
                </option>
              ))}
            </select>
            {can('tasks:edit') && (
              <Button variant="secondary" size="sm" icon={Edit3} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
            )}
            {can('tasks:delete') && (
              <Button variant="danger" size="sm" icon={Trash2} onClick={() => setDeleteOpen(true)}>
                Delete
              </Button>
            )}
          </div>
        }
      />

      {/* Blocking Dependency Explanation Banner */}
      {blockers.length > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Execution Blocked by Incomplete Prerequisite(s)</p>
            <p className="mt-1 text-xs">
              This task cannot transition to <strong>In Progress</strong>,{' '}
              <strong>Under Review</strong>, or <strong>Completed</strong> until all prerequisite
              tasks are marked <strong>Completed</strong>:
            </p>
            <ul className="mt-2 list-disc pl-5 text-xs space-y-1">
              {blockers.map((b) => (
                <li key={b.id}>
                  <Link to={`/tasks/${b.id}`} className="font-semibold underline">
                    {b.taskCode}: {b.title}
                  </Link>{' '}
                  (currently {b.status})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Main Content */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Task Specification
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {task.description}
            </p>
          </div>

          {/* Checklist */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Operational Checklist
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                {(task.checklist || []).filter((i) => i.done).length} /{' '}
                {(task.checklist || []).length} completed
              </span>
            </div>
            {(task.checklist || []).length === 0 ? (
              <p className="text-xs text-slate-400">No checklist items added.</p>
            ) : (
              <div className="space-y-2">
                {task.checklist.map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-100 px-3 py-2.5 text-sm hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                  >
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => handleToggleChecklist(item.id)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span
                      className={
                        item.done
                          ? 'line-through text-slate-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }
                    >
                      {item.text}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Dependencies Graph / Relationships */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <Link2 className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Dependency Relationships
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Prerequisites (Must Complete First)
                </p>
                {prerequisites.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">None — independent task</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {prerequisites.map((p) => (
                      <Link
                        key={p.id}
                        to={`/tasks/${p.id}`}
                        className="flex items-center justify-between rounded-lg bg-white p-2.5 text-xs shadow-sm hover:border-blue-300 border border-slate-200 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <span className="truncate font-medium">
                          {p.taskCode}: {p.title}
                        </span>
                        <Badge value={p.status}>{p.status}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Downstream Dependent Tasks
                </p>
                {downstreamTasks.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">No tasks waiting on this task</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {downstreamTasks.map((d) => (
                      <Link
                        key={d.id}
                        to={`/tasks/${d.id}`}
                        className="flex items-center justify-between rounded-lg bg-white p-2.5 text-xs shadow-sm hover:border-blue-300 border border-slate-200 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <span className="truncate font-medium">
                          {d.taskCode}: {d.title}
                        </span>
                        <Badge value={d.status}>{d.status}</Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Comments */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Shift Notes & Comments
              </h2>
            </div>

            <div className="space-y-3">
              {(task.comments || []).length === 0 ? (
                <p className="text-xs text-slate-400">No comments posted yet.</p>
              ) : (
                task.comments.map((cm) => (
                  <div
                    key={cm.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {cm.authorName}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(cm.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">{cm.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="mt-4 flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add shift handover note or progress comment..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <Button type="submit" size="sm" icon={Send}>
                Post
              </Button>
            </form>
          </div>
        </div>

        {/* Right Metadata Sidebar */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Task Metadata
            </h3>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Priority</dt>
                <dd>
                  <Badge value={task.priority}>{task.priority}</Badge>
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Department</dt>
                <dd className="font-medium text-slate-900 dark:text-white">
                  {deptMap.get(task.departmentId) || '—'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Assignee</dt>
                <dd className="font-medium text-slate-900 dark:text-white">
                  {empMap.get(task.assignedTo) || 'Unassigned'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Start Date</dt>
                <dd className="font-medium">{formatDate(task.startDate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Due Date</dt>
                <dd className={`font-medium ${overdue ? 'text-red-600' : ''}`}>
                  {formatDate(task.dueDate)} {overdue && '(Overdue)'}
                </dd>
              </div>
              {task.escalated && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Escalation</dt>
                  <dd>
                    <Badge tone="danger">Escalated</Badge>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-slate-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Attachments & Evidence
              </h3>
            </div>
            {(task.attachments || []).length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">No files attached.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {task.attachments.map((att, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                      {att.name}
                    </span>
                    <span className="text-[11px] text-slate-400 shrink-0">{att.size}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title={`Edit Task ${task.taskCode}`}
        size="lg"
      >
        <TaskForm
          initialData={task}
          departments={departments}
          employees={employees}
          allTasks={allTasks}
          onSubmit={handleEditSave}
          onCancel={() => setEditOpen(false)}
          submitLabel="Save Changes"
        />
      </Modal>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Task"
        description={`Confirm permanent deletion of ${task.taskCode}: "${task.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}

export default TaskDetails;

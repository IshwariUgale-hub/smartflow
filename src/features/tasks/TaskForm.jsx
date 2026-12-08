import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, Link2, AlertTriangle } from 'lucide-react';
import { taskSchema } from '../../utils/validators';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants';
import { hasCircularDependency } from '../../services/demoStore';
import Button from '../../components/common/Button';

export function TaskForm({
  initialData,
  departments = [],
  employees = [],
  allTasks = [],
  onSubmit,
  onCancel,
  submitLabel = 'Save Task',
}) {
  const [checklist, setChecklist] = useState(initialData?.checklist || []);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [selectedDeps, setSelectedDeps] = useState(initialData?.dependencies || []);
  const [depError, setDepError] = useState('');

  const activeEmployees = employees.filter((e) => e.status === 'Active');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: initialData?.title || '',
      description: initialData?.description || '',
      departmentId: initialData?.departmentId || departments[0]?.id || '',
      assignedTo: initialData?.assignedTo || activeEmployees[0]?.id || '',
      priority: initialData?.priority || 'Medium',
      status: initialData?.status || 'To Do',
      startDate: initialData?.startDate || new Date().toISOString().slice(0, 10),
      dueDate:
        initialData?.dueDate ||
        new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      dependencies: initialData?.dependencies || [],
    },
  });

  const candidateTasks = allTasks.filter((t) => t.id !== initialData?.id);

  const toggleDep = (depId) => {
    setDepError('');
    const next = selectedDeps.includes(depId)
      ? selectedDeps.filter((id) => id !== depId)
      : [...selectedDeps, depId];

    if (initialData?.id && hasCircularDependency(allTasks, initialData.id, next)) {
      setDepError('Circular dependency detected! That task already depends on this task.');
      return;
    }
    setSelectedDeps(next);
  };

  const addCheckItem = () => {
    const trimmed = newCheckItem.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      { id: `chk-${Date.now().toString(36)}`, text: trimmed, done: false },
    ]);
    setNewCheckItem('');
  };

  const handleFormSubmit = async (values) => {
    await onSubmit({
      ...values,
      dependencies: selectedDeps,
      checklist,
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
          Task Title
        </label>
        <input
          {...register('title')}
          placeholder="e.g., CNC Rough Turning for Drive Shafts"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
          Operational Description
        </label>
        <textarea
          rows={3}
          {...register('description')}
          placeholder="Specify tolerances, SOP references, or safety requirements..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Department
          </label>
          <select
            {...register('departmentId')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Assigned Employee
          </label>
          <select
            {...register('assignedTo')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {activeEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.fullName} ({emp.role})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Priority
          </label>
          <select
            {...register('priority')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Status
          </label>
          <select
            {...register('status')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Start Date
          </label>
          <input
            type="date"
            {...register('startDate')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Due Date
          </label>
          <input
            type="date"
            {...register('dueDate')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          {errors.dueDate && (
            <p className="mt-1 text-xs text-red-600">{errors.dueDate.message}</p>
          )}
        </div>
      </div>

      {/* Prerequisite Dependencies */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
          <Link2 className="h-4 w-4 text-blue-600" />
          Prerequisite Task Dependencies
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Select tasks that must reach <strong>Completed</strong> before this task can begin.
        </p>

        {depError && (
          <div className="mt-2 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{depError}</span>
          </div>
        )}

        <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto pr-1 scrollbar-thin">
          {candidateTasks.length === 0 ? (
            <p className="text-xs text-slate-400">No existing tasks available to link.</p>
          ) : (
            candidateTasks.map((t) => (
              <label
                key={t.id}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedDeps.includes(t.id)}
                    onChange={() => toggleDep(t.id)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-mono font-semibold text-slate-500">{t.taskCode}</span>
                  <span className="truncate text-slate-800 dark:text-slate-200">{t.title}</span>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400">{t.status}</span>
              </label>
            ))
          )}
        </div>
      </div>

      {/* Checklist / Subtasks */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
        <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
          Checklist & Subtasks
        </label>
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={newCheckItem}
            onChange={(e) => setNewCheckItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCheckItem();
              }
            }}
            placeholder="Add verification step..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <Button type="button" variant="secondary" size="xs" icon={Plus} onClick={addCheckItem}>
            Add
          </Button>
        </div>
        {checklist.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 dark:bg-slate-900"
              >
                <span>{item.text}</span>
                <button
                  type="button"
                  onClick={() => setChecklist((c) => c.filter((x) => x.id !== item.id))}
                  className="text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default TaskForm;

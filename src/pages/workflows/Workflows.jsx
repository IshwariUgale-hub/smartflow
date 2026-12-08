import { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, GitBranch, Send, Trash2, ArrowRight, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { workflowService } from '../../services/workflowService';
import { employeeService } from '../../services/employeeService';
import { workflowSchema } from '../../utils/validators';
import { ROLE_LIST, WORKFLOW_STATUSES } from '../../utils/constants';
import { formatDate } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import SearchBar from '../../components/common/SearchBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';

export function Workflows() {
  const { isDemo, user, can } = useAuth();
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(workflowSchema),
    defaultValues: {
      title: '',
      departmentId: '',
      description: '',
      stages: [
        { name: 'Supervisor Review', approverRole: 'Supervisor', approverId: '' },
        { name: 'Manager Approval', approverRole: 'Manager', approverId: '' },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'stages' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [wfList, dList, eList] = await Promise.all([
        workflowService.getWorkflows(isDemo),
        employeeService.getDepartments(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setWorkflows(wfList);
      setDepartments(dList);
      setEmployees(eList);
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

  const openCreate = () => {
    reset({
      title: '',
      departmentId: departments[0]?.id || '',
      description: '',
      stages: [
        { name: 'Supervisor Review', approverRole: 'Supervisor', approverId: '' },
        { name: 'Quality Inspection', approverRole: 'Manager', approverId: '' },
        { name: 'Final Release', approverRole: 'Super Admin', approverId: '' },
      ],
    });
    setCreateOpen(true);
  };

  const onCreateSubmit = async (values) => {
    try {
      const created = await workflowService.createWorkflow(isDemo, values, user);
      toast.success(`Workflow ${created.workflowCode} created as Draft.`);
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSubmitWorkflow = async (e, id) => {
    e.stopPropagation();
    try {
      await workflowService.submitWorkflow(isDemo, id, user);
      toast.success('Workflow submitted for stage approval.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filtered = workflows.filter((w) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q || w.title.toLowerCase().includes(q) || w.workflowCode.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || w.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) return <LoadingSpinner label="Loading workflows..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Approval Workflows"
        description="Configure multi-stage operational approvals, stage owners, and track sign-off progress."
        actions={
          <div className="flex items-center gap-2">
            <Link to="/approvals">
              <Button variant="secondary" size="sm">
                Approval Queue
              </Button>
            </Link>
            {(can('workflows:manage') || can('workflows:submit')) && (
              <Button icon={Plus} size="sm" onClick={openCreate}>
                New Workflow
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search workflow code or title..."
          className="w-full sm:w-80"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="ALL">All Statuses</option>
          {WORKFLOW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={GitBranch} title="No workflows found" />
      ) : (
        <div className="grid gap-4">
          {filtered.map((wf) => {
            const currentStage = wf.stages?.[wf.currentStageIndex];
            return (
              <div
                key={wf.id}
                onClick={() => navigate(`/workflows/${wf.id}`)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600">
                        {wf.workflowCode}
                      </span>
                      <Badge value={wf.status}>{wf.status}</Badge>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                      {wf.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {deptMap.get(wf.departmentId) || '—'} · Requested by{' '}
                      {empMap.get(wf.requestedBy) || 'User'} on {formatDate(wf.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {wf.status === 'Draft' && (
                      <Button
                        size="xs"
                        icon={Send}
                        onClick={(e) => handleSubmitWorkflow(e, wf.id)}
                      >
                        Submit for Approval
                      </Button>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600">
                      Timeline <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>

                {/* Stage progress bar */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {wf.stages.map((st, idx) => (
                    <div key={st.id || idx} className="flex items-center gap-2">
                      <div
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                          st.status === 'Approved'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : st.status === 'Rejected'
                            ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300'
                            : st.status === 'Pending'
                            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50'
                        }`}
                      >
                        {idx + 1}. {st.name} ({st.status})
                      </div>
                      {idx < wf.stages.length - 1 && (
                        <span className="text-slate-300 dark:text-slate-700">→</span>
                      )}
                    </div>
                  ))}
                </div>

                {wf.status === 'Pending Approval' && currentStage && (
                  <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
                    Current Stage: <strong>{currentStage.name}</strong> (Awaiting{' '}
                    {currentStage.approverRole})
                  </p>
                )}

                {wf.status === 'Rejected' && wf.rejectionReason && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>
                      <strong>Rejection Reason:</strong> {wf.rejectionReason}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Workflow Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Approval Workflow"
        size="lg"
      >
        <form onSubmit={handleSubmit(onCreateSubmit)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium">Workflow Title</label>
            <input
              {...register('title')}
              placeholder="e.g., Production Release — Batch #45"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Department</label>
            <select
              {...register('departmentId')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Scope & Description</label>
            <textarea
              rows={2}
              {...register('description')}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Approval Stages</span>
              <Button
                type="button"
                size="xs"
                variant="secondary"
                icon={Plus}
                onClick={() =>
                  append({ name: 'Stage Review', approverRole: 'Manager', approverId: '' })
                }
              >
                Add Stage
              </Button>
            </div>

            {fields.map((field, index) => (
              <div key={field.id} className="grid gap-2 sm:grid-cols-12 items-center">
                <div className="sm:col-span-5">
                  <input
                    {...register(`stages.${index}.name`)}
                    placeholder="Stage name"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div className="sm:col-span-3">
                  <select
                    {...register(`stages.${index}.approverRole`)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {ROLE_LIST.filter((r) =>
                      ['Super Admin', 'Manager', 'Supervisor'].includes(r)
                    ).map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <select
                    {...register(`stages.${index}.approverId`)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">Any in role</option>
                    {employees
                      .filter((e) => ['Super Admin', 'Manager', 'Supervisor'].includes(e.role))
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.fullName}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="sm:col-span-1 text-right">
                  {fields.length > 2 && (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="rounded p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Create Draft Workflow
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Workflows;

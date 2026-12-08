import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Circle,
  Send,
  History,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { workflowService } from '../../services/workflowService';
import { employeeService } from '../../services/employeeService';
import { formatDateTime } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function WorkflowDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDemo, user, can } = useAuth();

  const [workflow, setWorkflow] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [wf, dList, eList] = await Promise.all([
        workflowService.getWorkflowById(isDemo, id),
        employeeService.getDepartments(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setWorkflow(wf);
      setDepartments(dList);
      setEmployees(eList);
    } catch (err) {
      toast.error(err.message);
      navigate('/workflows');
    } finally {
      setLoading(false);
    }
  }, [id, isDemo, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDecision = async (decision) => {
    if (decision === 'reject' && !remarks.trim()) {
      toast.error('Please enter a rejection reason in remarks.');
      return;
    }
    setSubmitting(true);
    try {
      await workflowService.decideApproval(isDemo, workflow.id, decision, remarks.trim(), user);
      toast.success(
        decision === 'approve' ? 'Stage approved successfully.' : 'Workflow rejected.'
      );
      setRemarks('');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitDraft = async () => {
    setSubmitting(true);
    try {
      await workflowService.submitWorkflow(isDemo, workflow.id, user);
      toast.success('Workflow submitted for approval.');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !workflow) return <LoadingSpinner label="Loading workflow timeline..." />;

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));
  const currentStage = workflow.stages?.[workflow.currentStageIndex];

  return (
    <div className="space-y-6">
      <Link
        to="/workflows"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Workflows
      </Link>

      <PageHeader
        title={`${workflow.workflowCode}: ${workflow.title}`}
        description={`Department: ${deptMap.get(workflow.departmentId) || '—'} · Initiated by ${
          empMap.get(workflow.requestedBy) || 'User'
        }`}
        badge={<Badge value={workflow.status}>{workflow.status}</Badge>}
        actions={
          workflow.status === 'Draft' && (
            <Button icon={Send} loading={submitting} onClick={handleSubmitDraft}>
              Submit for Approval
            </Button>
          )
        }
      />

      {workflow.status === 'Rejected' && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Workflow Rejected</p>
            <p className="mt-0.5 text-xs">{workflow.rejectionReason}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Visual Approval Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Visual Approval Timeline
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {workflow.description}
            </p>

            <ol className="mt-6 space-y-5">
              {workflow.stages.map((st, idx) => {
                const isDone = st.status === 'Approved';
                const isRejected = st.status === 'Rejected';
                const isPending = st.status === 'Pending';

                return (
                  <li key={st.id || idx} className="relative flex gap-4">
                    {idx < workflow.stages.length - 1 && (
                      <div className="absolute left-3.5 top-8 bottom-[-20px] w-0.5 bg-slate-200 dark:bg-slate-800" />
                    )}
                    <div className="relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900">
                      {isDone ? (
                        <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                      ) : isRejected ? (
                        <XCircle className="h-6 w-6 text-red-600" />
                      ) : isPending ? (
                        <Clock className="h-6 w-6 text-amber-500" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 dark:text-slate-700" />
                      )}
                    </div>

                    <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            Stage {idx + 1}: {st.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Required Role: {st.approverRole}
                            {st.approverId && ` · Designated: ${empMap.get(st.approverId) || ''}`}
                          </p>
                        </div>
                        <Badge value={st.status === 'Waiting' ? 'To Do' : st.status}>
                          {st.status}
                        </Badge>
                      </div>

                      {st.remarks && (
                        <p className="mt-2 rounded bg-white px-3 py-2 text-xs text-slate-700 border border-slate-100 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300">
                          <strong>Remarks:</strong> {st.remarks}
                        </p>
                      )}
                      {st.decidedAt && (
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          Decided by {empMap.get(st.decidedBy) || 'Approver'} ·{' '}
                          {formatDateTime(st.decidedAt)}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Decision Panel */}
          {workflow.status === 'Pending Approval' && currentStage && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Stage Decision: {currentStage.name}
              </h3>
              {can('approvals:decide') ? (
                <div className="mt-3 space-y-3">
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Enter approval notes or rejection reason..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="success"
                      icon={CheckCircle2}
                      loading={submitting}
                      onClick={() => handleDecision('approve')}
                    >
                      Approve Stage
                    </Button>
                    <Button
                      variant="danger"
                      icon={XCircle}
                      loading={submitting}
                      onClick={() => handleDecision('reject')}
                    >
                      Reject Workflow
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  Your current role (<strong>{user?.role}</strong>) has read-only access. Only
                  Supervisors, Managers, or Super Admins can approve or reject stages.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Audit History */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <History className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Workflow Audit Trail
            </h3>
          </div>
          <div className="space-y-3">
            {(workflow.history || []).map((entry, idx) => (
              <div key={idx} className="border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {entry.action}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{entry.note}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {entry.actorName} · {formatDateTime(entry.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkflowDetails;

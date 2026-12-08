import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, ClipboardCheck, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import { workflowService } from '../../services/workflowService';
import { employeeService } from '../../services/employeeService';
import { formatDate } from '../../utils/dateUtils';
import PageHeader from '../../components/layout/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export function Approvals() {
  const { isDemo, user, can } = useAuth();
  const [workflows, setWorkflows] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalTarget, setModalTarget] = useState(null); // { workflow, decision }
  const [remarks, setRemarks] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [wfList, empList] = await Promise.all([
        workflowService.getWorkflows(isDemo),
        employeeService.getEmployees(isDemo),
      ]);
      setWorkflows(wfList);
      setEmployees(empList);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [isDemo]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const empMap = new Map(employees.map((e) => [e.id, e.fullName]));
  const pendingWorkflows = workflows.filter((w) => w.status === 'Pending Approval');

  const handleConfirmDecision = async () => {
    if (!modalTarget) return;
    if (modalTarget.decision === 'reject' && !remarks.trim()) {
      toast.error('Please provide a rejection reason.');
      return;
    }
    setProcessing(true);
    try {
      await workflowService.decideApproval(
        isDemo,
        modalTarget.workflow.id,
        modalTarget.decision,
        remarks.trim(),
        user
      );
      toast.success(
        modalTarget.decision === 'approve'
          ? 'Workflow stage approved.'
          : 'Workflow rejected.'
      );
      setModalTarget(null);
      setRemarks('');
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading approval queue..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Approvals"
        description="Review multi-stage operational requests awaiting sign-off."
      />

      {pendingWorkflows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Approval queue is clear"
          description="There are no workflows currently awaiting stage approval."
        />
      ) : (
        <div className="space-y-4">
          {pendingWorkflows.map((wf) => {
            const stage = wf.stages?.[wf.currentStageIndex];
            return (
              <div
                key={wf.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600">
                        {wf.workflowCode}
                      </span>
                      <Badge value="Pending">Stage: {stage?.name}</Badge>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                      {wf.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Requested by {empMap.get(wf.requestedBy) || 'User'} ·{' '}
                      {formatDate(wf.createdAt)} · Awaiting{' '}
                      <strong>{stage?.approverRole}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/workflows/${wf.id}`}>
                      <Button variant="secondary" size="sm" icon={ArrowRight}>
                        Inspect
                      </Button>
                    </Link>
                    {can('approvals:decide') && (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          icon={CheckCircle2}
                          onClick={() => {
                            setRemarks('');
                            setModalTarget({ workflow: wf, decision: 'approve' });
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={XCircle}
                          onClick={() => {
                            setRemarks('');
                            setModalTarget({ workflow: wf, decision: 'reject' });
                          }}
                        >
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(modalTarget)}
        onClose={() => setModalTarget(null)}
        title={
          modalTarget?.decision === 'approve'
            ? `Approve Stage: ${modalTarget?.workflow?.workflowCode}`
            : `Reject Workflow: ${modalTarget?.workflow?.workflowCode}`
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {modalTarget?.decision === 'approve'
              ? 'Add optional sign-off remarks before advancing this workflow to the next stage.'
              : 'Provide a clear reason for rejecting this workflow request.'}
          </p>
          <textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder={
              modalTarget?.decision === 'approve' ? 'Approval remarks...' : 'Rejection reason...'
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setModalTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={modalTarget?.decision === 'approve' ? 'success' : 'danger'}
              loading={processing}
              onClick={handleConfirmDecision}
            >
              {modalTarget?.decision === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default Approvals;

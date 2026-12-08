import { COLLECTIONS, getCollection, getDb } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { assertSameOrganization } from '../middleware/authorize.js';
import { createNotification, logActivity } from './notificationService.js';

export async function listWorkflows(user) {
  const snap = await getCollection(COLLECTIONS.WORKFLOWS)
    .where('organizationId', '==', user.organizationId)
    .get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getWorkflowById(user, id) {
  const doc = await getCollection(COLLECTIONS.WORKFLOWS).doc(id).get();
  if (!doc.exists) throw new ApiError(404, 'Workflow not found');
  const wf = { id: doc.id, ...doc.data() };
  assertSameOrganization(wf, user);
  return wf;
}

export async function createWorkflow(user, data) {
  const existing = await listWorkflows(user);
  const docRef = getCollection(COLLECTIONS.WORKFLOWS).doc();
  const workflowCode = `WF-${new Date().getFullYear()}-0${existing.length + 1}`;
  const payload = {
    organizationId: user.organizationId,
    workflowCode,
    title: data.title,
    departmentId: data.departmentId,
    description: data.description,
    requestedBy: user.id,
    status: 'Draft',
    currentStageIndex: 0,
    stages: data.stages.map((s, idx) => ({
      id: `st-${idx + 1}`,
      name: s.name,
      approverRole: s.approverRole,
      approverId: s.approverId || '',
      status: 'Waiting',
      remarks: '',
    })),
    history: [
      {
        action: 'Workflow Created (Draft)',
        actorName: user.fullName,
        timestamp: new Date().toISOString(),
        note: 'Initial draft created.',
      },
    ],
    createdAt: new Date().toISOString(),
  };

  await docRef.set(payload);
  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Workflow created',
    actor: user,
    description: `Created workflow ${workflowCode}: ${data.title}`,
    entityType: 'workflow',
    entityId: docRef.id,
  });

  return { id: docRef.id, ...payload };
}

export async function submitWorkflow(user, id) {
  const wf = await getWorkflowById(user, id);
  if (wf.status !== 'Draft') {
    throw new ApiError(400, 'Only Draft workflows can be submitted');
  }
  const stages = [...wf.stages];
  if (stages[0]) stages[0].status = 'Pending';

  const history = [
    ...(wf.history || []),
    {
      action: 'Workflow Submitted',
      actorName: user.fullName,
      timestamp: new Date().toISOString(),
      note: 'Submitted for multi-stage approval.',
    },
  ];

  await getCollection(COLLECTIONS.WORKFLOWS).doc(id).update({
    status: 'Pending Approval',
    currentStageIndex: 0,
    stages,
    history,
  });

  await createNotification({
    organizationId: user.organizationId,
    type: 'Approval pending',
    title: `Approval Pending: ${wf.workflowCode}`,
    message: `${wf.title} requires stage 1 review.`,
    relatedPath: `/workflows/${id}`,
  });

  return { ...wf, status: 'Pending Approval', currentStageIndex: 0, stages, history };
}

export async function processApprovalDecision(user, workflowId, decision, remarks = '') {
  const db = getDb();
  const wfRef = getCollection(COLLECTIONS.WORKFLOWS).doc(workflowId);

  const updatedWorkflow = await db.runTransaction(async (tx) => {
    const snap = await tx.get(wfRef);
    if (!snap.exists) throw new ApiError(404, 'Workflow not found');
    const wf = { id: snap.id, ...snap.data() };
    assertSameOrganization(wf, user);

    if (wf.status !== 'Pending Approval') {
      throw new ApiError(400, 'Workflow is not pending approval');
    }

    const stages = [...wf.stages];
    const currentStage = stages[wf.currentStageIndex];
    if (!currentStage) throw new ApiError(400, 'Invalid workflow stage');

    if (
      user.role !== 'Super Admin' &&
      currentStage.approverRole !== user.role &&
      !(currentStage.approverRole === 'Supervisor' && user.role === 'Manager')
    ) {
      throw new ApiError(
        403,
        `Stage "${currentStage.name}" requires "${currentStage.approverRole}" authorization`
      );
    }

    const history = [...(wf.history || [])];
    let nextStatus = wf.status;
    let nextIndex = wf.currentStageIndex;
    let rejectionReason = wf.rejectionReason || '';

    if (decision === 'reject') {
      currentStage.status = 'Rejected';
      currentStage.decidedBy = user.id;
      currentStage.decidedAt = new Date().toISOString();
      currentStage.remarks = remarks || 'Rejected';
      nextStatus = 'Rejected';
      rejectionReason = currentStage.remarks;
      history.push({
        action: `Workflow Rejected (${currentStage.name})`,
        actorName: user.fullName,
        timestamp: new Date().toISOString(),
        note: currentStage.remarks,
      });
    } else {
      currentStage.status = 'Approved';
      currentStage.decidedBy = user.id;
      currentStage.decidedAt = new Date().toISOString();
      currentStage.remarks = remarks || 'Approved';
      history.push({
        action: `Stage Approved (${currentStage.name})`,
        actorName: user.fullName,
        timestamp: new Date().toISOString(),
        note: currentStage.remarks,
      });

      if (wf.currentStageIndex + 1 < stages.length) {
        nextIndex = wf.currentStageIndex + 1;
        stages[nextIndex].status = 'Pending';
      } else {
        nextStatus = 'Completed';
        history.push({
          action: 'Workflow Completed',
          actorName: user.fullName,
          timestamp: new Date().toISOString(),
          note: 'All stages approved.',
        });
      }
    }

    tx.update(wfRef, {
      status: nextStatus,
      currentStageIndex: nextIndex,
      stages,
      history,
      rejectionReason,
    });

    return {
      ...wf,
      status: nextStatus,
      currentStageIndex: nextIndex,
      stages,
      history,
      rejectionReason,
    };
  });

  await createNotification({
    organizationId: user.organizationId,
    recipientId: updatedWorkflow.requestedBy || 'ALL',
    type: decision === 'reject' ? 'Workflow rejected' : 'Workflow approved',
    title:
      decision === 'reject'
        ? `Workflow Rejected: ${updatedWorkflow.workflowCode}`
        : `Workflow Updated: ${updatedWorkflow.workflowCode}`,
    message:
      decision === 'reject'
        ? updatedWorkflow.rejectionReason
        : `Stage approved by ${user.fullName}. Status: ${updatedWorkflow.status}`,
    relatedPath: `/workflows/${workflowId}`,
  });

  await logActivity({
    organizationId: user.organizationId,
    eventType: decision === 'reject' ? 'Workflow rejected' : 'Workflow approved',
    actor: user,
    description: `${decision === 'reject' ? 'Rejected' : 'Approved'} ${updatedWorkflow.workflowCode}`,
    entityType: 'workflow',
    entityId: workflowId,
  });

  return updatedWorkflow;
}

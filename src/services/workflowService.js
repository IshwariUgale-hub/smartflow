import api from './api';
import {
  loadDemoState,
  saveDemoState,
  createDemoId,
  appendDemoActivity,
  appendDemoNotification,
} from './demoStore';
import { DEMO_ORG_ID } from '../data/demoData';

export const workflowService = {
  async getWorkflows(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/workflows');
      return data.data;
    }
    return loadDemoState().workflows;
  },

  async getWorkflowById(isDemo, id) {
    if (!isDemo) {
      const { data } = await api.get(`/workflows/${id}`);
      return data.data;
    }
    const wf = loadDemoState().workflows.find((w) => w.id === id);
    if (!wf) throw new Error('Workflow not found');
    return wf;
  },

  async createWorkflow(isDemo, payload, actor) {
    if (!isDemo) {
      const { data } = await api.post('/workflows', payload);
      return data.data;
    }
    const state = loadDemoState();
    const code = `WF-2026-0${state.workflows.length + 1}`;
    const workflow = {
      id: createDemoId('wf'),
      organizationId: DEMO_ORG_ID,
      workflowCode: code,
      title: payload.title,
      departmentId: payload.departmentId,
      description: payload.description,
      requestedBy: actor?.id || 'emp-01',
      status: 'Draft',
      currentStageIndex: 0,
      stages: payload.stages.map((st, idx) => ({
        id: createDemoId('st'),
        name: st.name,
        approverRole: st.approverRole,
        approverId: st.approverId || '',
        status: idx === 0 ? 'Waiting' : 'Waiting',
        remarks: '',
      })),
      history: [
        {
          action: 'Workflow Created (Draft)',
          actorName: actor?.fullName || 'User',
          timestamp: new Date().toISOString(),
          note: 'Initial workflow template created.',
        },
      ],
      createdAt: new Date().toISOString(),
    };
    state.workflows.unshift(workflow);
    appendDemoActivity(state, {
      eventType: 'Workflow created',
      actor,
      description: `Created workflow ${workflow.workflowCode}: ${workflow.title}.`,
      entityType: 'workflow',
      entityId: workflow.id,
    });
    saveDemoState(state);
    return workflow;
  },

  async submitWorkflow(isDemo, id, actor) {
    if (!isDemo) {
      const { data } = await api.post(`/workflows/${id}/submit`);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.workflows.findIndex((w) => w.id === id);
    if (idx === -1) throw new Error('Workflow not found');
    const wf = state.workflows[idx];
    if (wf.status !== 'Draft') {
      throw new Error('Only Draft workflows can be submitted for approval.');
    }
    wf.status = 'Pending Approval';
    wf.currentStageIndex = 0;
    if (wf.stages[0]) wf.stages[0].status = 'Pending';
    wf.history.push({
      action: 'Workflow Submitted',
      actorName: actor?.fullName || 'User',
      timestamp: new Date().toISOString(),
      note: 'Submitted into approval pipeline.',
    });
    appendDemoNotification(state, {
      type: 'Approval pending',
      title: `Approval Pending: ${wf.workflowCode}`,
      message: `${wf.title} submitted for Stage 1 (${wf.stages[0]?.name}) review.`,
      relatedPath: `/workflows/${wf.id}`,
    });
    appendDemoActivity(state, {
      eventType: 'Approval submitted',
      actor,
      description: `Submitted ${wf.workflowCode} for multi-stage approval.`,
      entityType: 'workflow',
      entityId: wf.id,
    });
    saveDemoState(state);
    return wf;
  },

  async decideApproval(isDemo, workflowId, decision, remarks, actor) {
    if (!isDemo) {
      const endpoint =
        decision === 'approve'
          ? `/approvals/${workflowId}/approve`
          : `/approvals/${workflowId}/reject`;
      const { data } = await api.post(endpoint, { remarks });
      return data.data;
    }

    const state = loadDemoState();
    const idx = state.workflows.findIndex((w) => w.id === workflowId);
    if (idx === -1) throw new Error('Workflow not found');
    const wf = state.workflows[idx];

    if (wf.status !== 'Pending Approval') {
      throw new Error('This workflow is not awaiting approval.');
    }

    const currentStage = wf.stages[wf.currentStageIndex];
    if (!currentStage) throw new Error('No active stage found.');

    if (!['Super Admin', 'Manager', 'Supervisor'].includes(actor?.role)) {
      throw new Error('Your current role is not authorized to approve or reject workflow stages.');
    }

    if (decision === 'reject') {
      currentStage.status = 'Rejected';
      currentStage.decidedBy = actor.id;
      currentStage.decidedAt = new Date().toISOString();
      currentStage.remarks = remarks || 'Rejected during review.';
      wf.status = 'Rejected';
      wf.rejectionReason = currentStage.remarks;
      wf.history.push({
        action: `Workflow Rejected (${currentStage.name})`,
        actorName: actor.fullName,
        timestamp: new Date().toISOString(),
        note: currentStage.remarks,
      });
      appendDemoNotification(state, {
        type: 'Workflow rejected',
        title: `Workflow Rejected: ${wf.workflowCode}`,
        message: `${wf.title} rejected at ${currentStage.name}: ${currentStage.remarks}`,
        relatedPath: `/workflows/${wf.id}`,
      });
      appendDemoActivity(state, {
        eventType: 'Workflow rejected',
        actor,
        description: `Rejected ${wf.workflowCode} at stage "${currentStage.name}".`,
        entityType: 'workflow',
        entityId: wf.id,
      });
    } else {
      currentStage.status = 'Approved';
      currentStage.decidedBy = actor.id;
      currentStage.decidedAt = new Date().toISOString();
      currentStage.remarks = remarks || 'Approved.';
      wf.history.push({
        action: `Stage Approved (${currentStage.name})`,
        actorName: actor.fullName,
        timestamp: new Date().toISOString(),
        note: currentStage.remarks,
      });

      const nextIndex = wf.currentStageIndex + 1;
      if (nextIndex < wf.stages.length) {
        wf.currentStageIndex = nextIndex;
        wf.stages[nextIndex].status = 'Pending';
        appendDemoNotification(state, {
          type: 'Approval pending',
          title: `Next Stage Pending: ${wf.workflowCode}`,
          message: `${wf.stages[nextIndex].name} now awaits ${wf.stages[nextIndex].approverRole} approval.`,
          relatedPath: `/workflows/${wf.id}`,
        });
      } else {
        wf.status = 'Completed';
        wf.history.push({
          action: 'Workflow Completed',
          actorName: actor.fullName,
          timestamp: new Date().toISOString(),
          note: 'All approval stages cleared.',
        });
        appendDemoNotification(state, {
          type: 'Workflow approved',
          title: `Workflow Completed: ${wf.workflowCode}`,
          message: `${wf.title} received final approval and is now Completed.`,
          relatedPath: `/workflows/${wf.id}`,
        });
      }

      appendDemoActivity(state, {
        eventType: 'Workflow approved',
        actor,
        description: `Approved stage "${currentStage.name}" of ${wf.workflowCode}.`,
        entityType: 'workflow',
        entityId: wf.id,
      });
    }

    saveDemoState(state);
    return wf;
  },
};

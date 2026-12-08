import api from './api';
import {
  loadDemoState,
  saveDemoState,
  createDemoId,
  appendDemoActivity,
  appendDemoNotification,
} from './demoStore';
import { DEMO_ORG_ID } from '../data/demoData';

export const maintenanceService = {
  async getEquipment(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/equipment');
      return data.data;
    }
    return loadDemoState().equipment;
  },

  async createEquipment(isDemo, payload, actor) {
    if (!isDemo) {
      const { data } = await api.post('/equipment', payload);
      return data.data;
    }
    const state = loadDemoState();
    const equipment = {
      id: createDemoId('eq'),
      organizationId: DEMO_ORG_ID,
      ...payload,
    };
    state.equipment.unshift(equipment);
    appendDemoActivity(state, {
      eventType: 'Equipment added',
      actor,
      description: `Registered equipment ${equipment.equipmentCode} — ${equipment.name}.`,
      entityType: 'equipment',
      entityId: equipment.id,
    });
    saveDemoState(state);
    return equipment;
  },

  async updateEquipment(isDemo, id, payload, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/equipment/${id}`, payload);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.equipment.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Equipment not found');
    const prevStatus = state.equipment[idx].status;
    state.equipment[idx] = { ...state.equipment[idx], ...payload };
    if (payload.status && payload.status !== prevStatus) {
      appendDemoActivity(state, {
        eventType: 'Equipment status changed',
        actor,
        description: `Changed ${state.equipment[idx].equipmentCode} status from ${prevStatus} to ${payload.status}.`,
        entityType: 'equipment',
        entityId: id,
      });
    }
    saveDemoState(state);
    return state.equipment[idx];
  },

  async getRequests(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/maintenance');
      return data.data;
    }
    return loadDemoState().maintenanceRequests;
  },

  async getRequestById(isDemo, id) {
    if (!isDemo) {
      const { data } = await api.get(`/maintenance/${id}`);
      return data.data;
    }
    const req = loadDemoState().maintenanceRequests.find((r) => r.id === id);
    if (!req) throw new Error('Maintenance request not found');
    return req;
  },

  async createRequest(isDemo, payload, actor) {
    if (!isDemo) {
      const { data } = await api.post('/maintenance', payload);
      return data.data;
    }
    const state = loadDemoState();
    const code = `MNT-${201 + state.maintenanceRequests.length}`;
    const eq = state.equipment.find((e) => e.id === payload.equipmentId);
    const request = {
      id: createDemoId('mnt'),
      organizationId: DEMO_ORG_ID,
      requestCode: code,
      equipmentId: payload.equipmentId,
      issueTitle: payload.issueTitle,
      description: payload.description,
      reportedBy: actor?.id || 'emp-01',
      assignedTechnicianId: payload.assignedTechnicianId || '',
      priority: payload.priority,
      reportedDate: new Date().toISOString().slice(0, 10),
      dueDate: payload.dueDate,
      status: payload.assignedTechnicianId ? 'Assigned' : 'Reported',
      repairNotes: [],
      createdAt: new Date().toISOString(),
    };

    state.maintenanceRequests.unshift(request);
    if (eq && payload.priority === 'Critical' && eq.status === 'Operational') {
      eq.status = 'Under Maintenance';
    }

    appendDemoNotification(state, {
      type: 'Maintenance request created',
      title: `Maintenance Logged: ${code}`,
      message: `${request.issueTitle} on ${eq?.name || 'Equipment'} (${request.priority} priority).`,
      relatedPath: `/maintenance/requests/${request.id}`,
    });
    appendDemoActivity(state, {
      eventType: 'Maintenance request created',
      actor,
      description: `Created ${code}: ${request.issueTitle}.`,
      entityType: 'maintenance',
      entityId: request.id,
    });
    saveDemoState(state);
    return request;
  },

  async updateRequest(isDemo, id, payload, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/maintenance/${id}`, payload);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.maintenanceRequests.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Maintenance request not found');

    const req = state.maintenanceRequests[idx];
    const updatedNotes = [...(req.repairNotes || [])];
    if (payload.newRepairNote?.trim()) {
      updatedNotes.push({
        id: createDemoId('rn'),
        authorId: actor?.id || 'emp-10',
        authorName: actor?.fullName || 'Technician',
        note: payload.newRepairNote.trim(),
        createdAt: new Date().toISOString(),
      });
    }

    const { newRepairNote: _omit, ...rest } = payload;
    state.maintenanceRequests[idx] = {
      ...req,
      ...rest,
      repairNotes: updatedNotes,
    };

    const eq = state.equipment.find((e) => e.id === req.equipmentId);
    if (eq && (rest.status === 'Resolved' || rest.status === 'Closed')) {
      eq.status = 'Operational';
      eq.lastMaintenanceDate = new Date().toISOString().slice(0, 10);
    }

    appendDemoNotification(state, {
      type: 'Maintenance request updated',
      title: `Maintenance Updated: ${req.requestCode}`,
      message: `${req.issueTitle} is now ${state.maintenanceRequests[idx].status}.`,
      relatedPath: `/maintenance/requests/${req.id}`,
    });
    appendDemoActivity(state, {
      eventType: 'Maintenance request updated',
      actor,
      description: `Updated ${req.requestCode} status to ${state.maintenanceRequests[idx].status}.`,
      entityType: 'maintenance',
      entityId: id,
    });
    saveDemoState(state);
    return state.maintenanceRequests[idx];
  },
};

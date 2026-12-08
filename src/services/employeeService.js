import api from './api';
import {
  loadDemoState,
  saveDemoState,
  createDemoId,
  appendDemoActivity,
} from './demoStore';
import { DEMO_ORG_ID } from '../data/demoData';

export const employeeService = {
  async getOrganization(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/organizations');
      return data.data?.[0] || data.data;
    }
    return loadDemoState().organization;
  },

  async updateOrganization(isDemo, orgId, payload) {
    if (!isDemo) {
      const { data } = await api.patch(`/organizations/${orgId}`, payload);
      return data.data;
    }
    const state = loadDemoState();
    state.organization = { ...state.organization, ...payload };
    saveDemoState(state);
    return state.organization;
  },

  async getDepartments(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/departments');
      return data.data;
    }
    return loadDemoState().departments;
  },

  async createDepartment(isDemo, payload, actor) {
    if (!isDemo) {
      const { data } = await api.post('/departments', payload);
      return data.data;
    }
    const state = loadDemoState();
    const dept = {
      id: createDemoId('dept'),
      organizationId: DEMO_ORG_ID,
      ...payload,
      targetEfficiency: 92,
      createdAt: new Date().toISOString(),
    };
    state.departments.push(dept);
    appendDemoActivity(state, {
      eventType: 'Department created',
      actor,
      description: `Created department ${dept.name} (${dept.code}).`,
      entityType: 'department',
      entityId: dept.id,
    });
    saveDemoState(state);
    return dept;
  },

  async updateDepartment(isDemo, id, payload, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/departments/${id}`, payload);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.departments.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error('Department not found');
    state.departments[idx] = { ...state.departments[idx], ...payload };
    appendDemoActivity(state, {
      eventType: 'Department updated',
      actor,
      description: `Updated department ${state.departments[idx].name}.`,
      entityType: 'department',
      entityId: id,
    });
    saveDemoState(state);
    return state.departments[idx];
  },

  async deleteDepartment(isDemo, id, actor) {
    if (!isDemo) {
      await api.delete(`/departments/${id}`);
      return true;
    }
    const state = loadDemoState();
    const dept = state.departments.find((d) => d.id === id);
    const hasEmployees = state.employees.some((e) => e.departmentId === id && e.status === 'Active');
    if (hasEmployees) {
      throw new Error('Cannot delete a department with active employees. Reassign them first.');
    }
    state.departments = state.departments.filter((d) => d.id !== id);
    appendDemoActivity(state, {
      eventType: 'Department deleted',
      actor,
      description: `Removed department ${dept?.name || id}.`,
      entityType: 'department',
      entityId: id,
    });
    saveDemoState(state);
    return true;
  },

  async getEmployees(isDemo) {
    if (!isDemo) {
      const { data } = await api.get('/employees');
      return data.data;
    }
    return loadDemoState().employees;
  },

  async createEmployee(isDemo, payload, actor) {
    if (!isDemo) {
      const { data } = await api.post('/employees', payload);
      return data.data;
    }
    const state = loadDemoState();
    const duplicate = state.employees.some(
      (e) => e.email.toLowerCase() === payload.email.toLowerCase() || e.employeeCode === payload.employeeCode
    );
    if (duplicate) {
      throw new Error('An employee with this email or employee ID already exists.');
    }
    const employee = {
      id: createDemoId('emp'),
      organizationId: DEMO_ORG_ID,
      ...payload,
    };
    state.employees.push(employee);
    appendDemoActivity(state, {
      eventType: 'Employee added',
      actor,
      description: `Onboarded ${employee.fullName} (${employee.role}) in ${employee.designation}.`,
      entityType: 'employee',
      entityId: employee.id,
    });
    saveDemoState(state);
    return employee;
  },

  async updateEmployee(isDemo, id, payload, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/employees/${id}`, payload);
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.employees.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Employee not found');
    state.employees[idx] = { ...state.employees[idx], ...payload };
    appendDemoActivity(state, {
      eventType: 'Employee updated',
      actor,
      description: `Updated employee record for ${state.employees[idx].fullName}.`,
      entityType: 'employee',
      entityId: id,
    });
    saveDemoState(state);
    return state.employees[idx];
  },

  async toggleEmployeeStatus(isDemo, id, status, actor) {
    if (!isDemo) {
      const { data } = await api.patch(`/employees/${id}/status`, { status });
      return data.data;
    }
    const state = loadDemoState();
    const idx = state.employees.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('Employee not found');
    state.employees[idx].status = status;
    appendDemoActivity(state, {
      eventType: 'Employee status changed',
      actor,
      description: `Marked ${state.employees[idx].fullName} as ${status}.`,
      entityType: 'employee',
      entityId: id,
    });
    saveDemoState(state);
    return state.employees[idx];
  },
};

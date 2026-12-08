export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  SUPERVISOR: 'Supervisor',
  EMPLOYEE: 'Employee',
  MAINTENANCE_STAFF: 'Maintenance Staff',
};

export const ROLE_LIST = [
  ROLES.SUPER_ADMIN,
  ROLES.MANAGER,
  ROLES.SUPERVISOR,
  ROLES.EMPLOYEE,
  ROLES.MAINTENANCE_STAFF,
];

export const ROLE_DESCRIPTIONS = {
  [ROLES.SUPER_ADMIN]: 'Full organization control, departments, employees, roles, analytics, and system settings.',
  [ROLES.MANAGER]: 'Department operations, task creation, workflow approvals, employee monitoring, and reports.',
  [ROLES.SUPERVISOR]: 'Team task assignment, progress monitoring, work review, delay reporting, and maintenance requests.',
  [ROLES.EMPLOYEE]: 'View assigned tasks, update progress status, comment, and submit completion evidence.',
  [ROLES.MAINTENANCE_STAFF]: 'Manage assigned equipment maintenance requests, repair notes, and equipment status.',
};

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const TASK_STATUSES = [
  'To Do',
  'In Progress',
  'Under Review',
  'Completed',
  'Blocked',
];

export const EQUIPMENT_STATUSES = [
  'Operational',
  'Under Maintenance',
  'Breakdown',
  'Inactive',
];

export const MAINTENANCE_STATUSES = [
  'Reported',
  'Assigned',
  'In Progress',
  'Waiting for Parts',
  'Resolved',
  'Closed',
];

export const WORKFLOW_STATUSES = [
  'Draft',
  'Pending Approval',
  'Approved',
  'Rejected',
  'Completed',
];

export const NOTIFICATION_TYPES = [
  'Task assigned',
  'Task due soon',
  'Task overdue',
  'Task completed',
  'Approval pending',
  'Workflow approved',
  'Workflow rejected',
  'Maintenance request created',
  'Maintenance request updated',
];

export const EMPLOYMENT_STATUSES = ['Active', 'Inactive'];

export const STATUS_BADGE_MAP = {
  // Task statuses
  'To Do': 'neutral',
  'In Progress': 'info',
  'Under Review': 'warning',
  Completed: 'success',
  Blocked: 'danger',

  // Priorities
  Low: 'neutral',
  Medium: 'info',
  High: 'warning',
  Critical: 'danger',

  // Employment
  Active: 'success',
  Inactive: 'neutral',

  // Equipment
  Operational: 'success',
  'Under Maintenance': 'warning',
  Breakdown: 'danger',

  // Maintenance
  Reported: 'warning',
  Assigned: 'info',
  'Waiting for Parts': 'warning',
  Resolved: 'success',
  Closed: 'neutral',

  // Workflows & Approvals
  Draft: 'neutral',
  'Pending Approval': 'warning',
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
};

export const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: [
    'org:manage',
    'departments:manage',
    'employees:manage',
    'tasks:create',
    'tasks:edit',
    'tasks:delete',
    'tasks:assign',
    'tasks:update_status',
    'workflows:manage',
    'approvals:decide',
    'maintenance:manage',
    'maintenance:repair',
    'analytics:view',
    'settings:manage',
    'escalation:trigger',
  ],
  [ROLES.MANAGER]: [
    'departments:view',
    'employees:view',
    'tasks:create',
    'tasks:edit',
    'tasks:delete',
    'tasks:assign',
    'tasks:update_status',
    'workflows:manage',
    'approvals:decide',
    'maintenance:manage',
    'analytics:view',
    'escalation:trigger',
  ],
  [ROLES.SUPERVISOR]: [
    'departments:view',
    'employees:view',
    'tasks:create',
    'tasks:edit',
    'tasks:assign',
    'tasks:update_status',
    'workflows:submit',
    'approvals:decide',
    'maintenance:manage',
    'analytics:view',
  ],
  [ROLES.EMPLOYEE]: [
    'tasks:update_status',
    'tasks:comment',
    'workflows:submit',
  ],
  [ROLES.MAINTENANCE_STAFF]: [
    'maintenance:repair',
    'tasks:comment',
  ],
};

export const hasPermission = (role, permission) => {
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(permission);
};

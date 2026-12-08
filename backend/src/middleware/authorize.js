import { ApiError } from '../utils/ApiError.js';

export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  SUPERVISOR: 'Supervisor',
  EMPLOYEE: 'Employee',
  MAINTENANCE_STAFF: 'Maintenance Staff',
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
  [ROLES.EMPLOYEE]: ['tasks:update_status', 'tasks:comment', 'workflows:submit'],
  [ROLES.MAINTENANCE_STAFF]: ['maintenance:repair', 'tasks:comment'],
};

export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Role "${req.user.role}" is not authorized to perform this action`
        )
      );
    }
    return next();
  };
}

export function authorizePermission(permission) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    const perms = ROLE_PERMISSIONS[req.user.role] || [];
    if (!perms.includes(permission)) {
      return next(
        new ApiError(403, `You are not authorized to perform this action (${permission})`)
      );
    }
    return next();
  };
}

export function assertSameOrganization(record, user) {
  if (!record) {
    throw new ApiError(404, 'Requested resource not found');
  }
  if (record.organizationId !== user.organizationId) {
    throw new ApiError(403, 'Cross-organization access is strictly prohibited');
  }
}

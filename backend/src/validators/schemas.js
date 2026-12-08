import { z } from 'zod';

export const profileUpdateSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().optional(),
  designation: z.string().min(2).optional(),
});

export const organizationUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  industry: z.string().min(2).optional(),
  registrationCode: z.string().min(2).optional(),
  headquarters: z.string().min(2).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().min(6).optional(),
});

export const departmentSchema = z.object({
  name: z.string().min(2).max(60),
  code: z.string().min(2).max(16),
  headName: z.string().min(2),
  location: z.string().min(2),
  description: z.string().min(5).max(300),
});

export const employeeSchema = z.object({
  employeeCode: z.string().min(3),
  fullName: z.string().min(2),
  email: z.string().email(),
  departmentId: z.string().min(1),
  designation: z.string().min(2),
  role: z.enum(['Super Admin', 'Manager', 'Supervisor', 'Employee', 'Maintenance Staff']),
  joiningDate: z.string().min(1),
  status: z.enum(['Active', 'Inactive']),
});

export const employeeStatusSchema = z.object({
  status: z.enum(['Active', 'Inactive']),
});

export const taskCreateSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10),
  departmentId: z.string().min(1),
  assignedTo: z.string().min(1),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  status: z.enum(['To Do', 'In Progress', 'Under Review', 'Completed', 'Blocked']).default('To Do'),
  startDate: z.string().min(1),
  dueDate: z.string().min(1),
  dependencies: z.array(z.string()).optional().default([]),
  checklist: z.array(z.any()).optional().default([]),
  attachments: z.array(z.any()).optional().default([]),
});

export const taskUpdateSchema = taskCreateSchema.partial();

export const taskStatusSchema = z.object({
  status: z.enum(['To Do', 'In Progress', 'Under Review', 'Completed', 'Blocked']),
});

export const taskCommentSchema = z.object({
  text: z.string().min(1, 'Comment cannot be empty').max(1000),
});

export const taskDependenciesSchema = z.object({
  dependencies: z.array(z.string()),
});

export const workflowCreateSchema = z.object({
  title: z.string().min(3),
  departmentId: z.string().min(1),
  description: z.string().min(8),
  stages: z
    .array(
      z.object({
        name: z.string().min(2),
        approverRole: z.string().min(2),
        approverId: z.string().optional(),
      })
    )
    .min(2),
});

export const approvalDecisionSchema = z.object({
  remarks: z.string().optional().default(''),
});

export const equipmentSchema = z.object({
  equipmentCode: z.string().min(3),
  name: z.string().min(2),
  category: z.string().min(2),
  departmentId: z.string().min(1),
  location: z.string().min(2),
  installationDate: z.string().min(1),
  status: z.enum(['Operational', 'Under Maintenance', 'Breakdown', 'Inactive']),
  lastMaintenanceDate: z.string().optional(),
  nextScheduledMaintenance: z.string().min(1),
});

export const equipmentUpdateSchema = equipmentSchema.partial();

export const maintenanceCreateSchema = z.object({
  equipmentId: z.string().min(1),
  issueTitle: z.string().min(4),
  description: z.string().min(10),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']),
  assignedTechnicianId: z.string().optional(),
  dueDate: z.string().min(1),
});

export const maintenanceUpdateSchema = z.object({
  status: z
    .enum(['Reported', 'Assigned', 'In Progress', 'Waiting for Parts', 'Resolved', 'Closed'])
    .optional(),
  assignedTechnicianId: z.string().optional(),
  newRepairNote: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.enum(['Low', 'Medium', 'High', 'Critical']).optional(),
});

export const escalationRuleSchema = z.object({
  enabled: z.boolean(),
  overdueThresholdHours: z.number().min(1),
  escalateToManagerAfterHours: z.number().min(1),
});

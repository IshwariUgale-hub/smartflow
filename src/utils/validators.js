import { z } from 'zod';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  EQUIPMENT_STATUSES,
  MAINTENANCE_STATUSES,
  ROLE_LIST,
} from './constants';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid work email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid work email address'),
});

export const departmentSchema = z.object({
  name: z.string().min(2, 'Department name is required').max(60),
  code: z.string().min(2, 'Department code is required').max(12),
  headName: z.string().min(2, 'Department head name is required'),
  location: z.string().min(2, 'Plant/floor location is required'),
  description: z.string().min(5, 'Brief description is required').max(300),
});

export const employeeSchema = z.object({
  employeeCode: z.string().min(3, 'Employee ID is required (e.g., EMP-101)'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  departmentId: z.string().min(1, 'Select a department'),
  designation: z.string().min(2, 'Designation is required'),
  role: z.enum(ROLE_LIST, { errorMap: () => ({ message: 'Select a valid role' }) }),
  joiningDate: z.string().min(1, 'Joining date is required'),
  status: z.enum(['Active', 'Inactive']),
});

export const taskSchema = z
  .object({
    title: z.string().min(3, 'Task title must be at least 3 characters').max(120),
    description: z.string().min(10, 'Provide a clear operational description (min 10 chars)'),
    departmentId: z.string().min(1, 'Select a department'),
    assignedTo: z.string().min(1, 'Assign an employee'),
    priority: z.enum(TASK_PRIORITIES),
    status: z.enum(TASK_STATUSES),
    startDate: z.string().min(1, 'Start date is required'),
    dueDate: z.string().min(1, 'Due date is required'),
    dependencies: z.array(z.string()).optional().default([]),
  })
  .refine((data) => new Date(data.dueDate) >= new Date(data.startDate), {
    message: 'Due date cannot be earlier than start date',
    path: ['dueDate'],
  });

export const workflowSchema = z.object({
  title: z.string().min(3, 'Workflow title is required'),
  departmentId: z.string().min(1, 'Select a department'),
  description: z.string().min(8, 'Describe the workflow scope'),
  stages: z
    .array(
      z.object({
        name: z.string().min(2, 'Stage name required'),
        approverRole: z.string().min(2, 'Approver role required'),
        approverId: z.string().optional(),
      })
    )
    .min(2, 'A workflow must have at least 2 stages'),
});

export const equipmentSchema = z.object({
  equipmentCode: z.string().min(3, 'Equipment ID is required (e.g., EQ-CNC-01)'),
  name: z.string().min(2, 'Equipment name is required'),
  category: z.string().min(2, 'Category is required'),
  departmentId: z.string().min(1, 'Select a department'),
  location: z.string().min(2, 'Location / bay is required'),
  installationDate: z.string().min(1, 'Installation date is required'),
  status: z.enum(EQUIPMENT_STATUSES),
  lastMaintenanceDate: z.string().optional(),
  nextScheduledMaintenance: z.string().min(1, 'Next maintenance date is required'),
});

export const maintenanceRequestSchema = z.object({
  equipmentId: z.string().min(1, 'Select equipment'),
  issueTitle: z.string().min(4, 'Issue title must be at least 4 characters'),
  description: z.string().min(10, 'Describe the fault or preventive service details'),
  priority: z.enum(TASK_PRIORITIES),
  assignedTechnicianId: z.string().optional(),
  dueDate: z.string().min(1, 'Target resolution date is required'),
  status: z.enum(MAINTENANCE_STATUSES).optional(),
  repairNotes: z.string().optional(),
});

export const organizationSchema = z.object({
  name: z.string().min(2, 'Organization name is required'),
  industry: z.string().min(2, 'Industry sector is required'),
  registrationCode: z.string().min(2, 'Registration code is required'),
  headquarters: z.string().min(2, 'Headquarters address is required'),
  contactEmail: z.string().email('Enter a valid contact email'),
  contactPhone: z.string().min(6, 'Enter a valid phone number'),
});

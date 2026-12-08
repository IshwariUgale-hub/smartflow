import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../components/layout/AppLayout';
import { ROLES } from '../utils/constants';

import Login from '../pages/authentication/Login';
import ForgotPassword from '../pages/authentication/ForgotPassword';
import Dashboard from '../pages/dashboard/Dashboard';
import Organization from '../pages/organization/Organization';
import Departments from '../pages/organization/Departments';
import Employees from '../pages/organization/Employees';
import Tasks from '../pages/tasks/Tasks';
import CreateTask from '../pages/tasks/CreateTask';
import TaskDetails from '../pages/tasks/TaskDetails';
import Workflows from '../pages/workflows/Workflows';
import WorkflowDetails from '../pages/workflows/WorkflowDetails';
import Approvals from '../pages/workflows/Approvals';
import Equipment from '../pages/maintenance/Equipment';
import MaintenanceRequests from '../pages/maintenance/MaintenanceRequests';
import MaintenanceDetails from '../pages/maintenance/MaintenanceDetails';
import Notifications from '../pages/notifications/Notifications';
import Analytics from '../pages/analytics/Analytics';
import Reports from '../pages/analytics/Reports';
import Settings from '../pages/settings/Settings';
import Profile from '../pages/settings/Profile';
import NotFound from '../pages/errors/NotFound';
import Unauthorized from '../pages/errors/Unauthorized';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Organization */}
        <Route path="/organization" element={<Organization />} />
        <Route path="/organization/departments" element={<Departments />} />
        <Route path="/organization/employees" element={<Employees />} />

        {/* Tasks */}
        <Route path="/tasks" element={<Tasks />} />
        <Route
          path="/tasks/create"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPERVISOR]}>
              <CreateTask />
            </ProtectedRoute>
          }
        />
        <Route path="/tasks/:id" element={<TaskDetails />} />

        {/* Workflows & Approvals */}
        <Route path="/workflows" element={<Workflows />} />
        <Route path="/workflows/:id" element={<WorkflowDetails />} />
        <Route path="/approvals" element={<Approvals />} />

        {/* Maintenance */}
        <Route path="/maintenance/equipment" element={<Equipment />} />
        <Route path="/maintenance/requests" element={<MaintenanceRequests />} />
        <Route path="/maintenance/requests/:id" element={<MaintenanceDetails />} />

        {/* Analytics & Reports */}
        <Route
          path="/analytics"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPERVISOR]}>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics/reports"
          element={
            <ProtectedRoute allowedRoles={[ROLES.SUPER_ADMIN, ROLES.MANAGER, ROLES.SUPERVISOR]}>
              <Reports />
            </ProtectedRoute>
          }
        />

        {/* Notifications & Settings */}
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/settings/profile" element={<Profile />} />

        <Route path="/unauthorized" element={<Unauthorized />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;

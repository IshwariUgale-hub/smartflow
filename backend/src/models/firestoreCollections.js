import { adminDb, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/ApiError.js';

export const COLLECTIONS = {
  ORGANIZATIONS: 'organizations',
  USERS: 'users',
  DEPARTMENTS: 'departments',
  TASKS: 'tasks',
  WORKFLOWS: 'workflows',
  APPROVALS: 'approvals',
  EQUIPMENT: 'equipment',
  MAINTENANCE_REQUESTS: 'maintenanceRequests',
  NOTIFICATIONS: 'notifications',
  ACTIVITY_LOGS: 'activityLogs',
  ESCALATION_RULES: 'escalationRules',
};

export function getDb() {
  if (!isFirebaseAdminConfigured || !adminDb) {
    throw new ApiError(
      503,
      'Firebase Admin SDK is not configured on the backend. Set FIREBASE_PROJECT_ID and GOOGLE_APPLICATION_CREDENTIALS in backend/.env to enable Firestore persistence.'
    );
  }
  return adminDb;
}

export function getCollection(name) {
  return getDb().collection(name);
}

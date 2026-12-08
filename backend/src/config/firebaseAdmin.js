import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseAdminApp = null;
let adminAuth = null;
let adminDb = null;
let adminStorage = null;
let isFirebaseAdminConfigured = false;
let firebaseInitMessage = 'Firebase Admin credentials are not configured.';

try {
  if (env.googleApplicationCredentials || env.firebaseProjectId) {
    if (admin.apps.length === 0) {
      firebaseAdminApp = admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: env.firebaseProjectId || undefined,
      });
    } else {
      firebaseAdminApp = admin.apps[0];
    }
    adminAuth = admin.auth(firebaseAdminApp);
    adminDb = admin.firestore(firebaseAdminApp);
    adminStorage = admin.storage(firebaseAdminApp);
    isFirebaseAdminConfigured = true;
    firebaseInitMessage = 'Firebase Admin SDK initialized successfully.';
  }
} catch (error) {
  isFirebaseAdminConfigured = false;
  firebaseInitMessage = `Firebase Admin initialization failed: ${error.message}`;
}

export {
  admin,
  adminAuth,
  adminDb,
  adminStorage,
  isFirebaseAdminConfigured,
  firebaseInitMessage,
};

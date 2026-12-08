import { adminAuth, isFirebaseAdminConfigured } from '../config/firebaseAdmin.js';
import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the Firebase ID token from Authorization: Bearer <token>,
 * then loads the authoritative user record (role, organizationId, status) from Firestore.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  if (!isFirebaseAdminConfigured || !adminAuth) {
    throw new ApiError(
      503,
      'Firebase Admin authentication is not configured. Configure backend/.env credentials or use Frontend Demo Mode.'
    );
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Missing or malformed Authorization Bearer token');
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    throw new ApiError(401, 'Authentication token is required');
  }

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired Firebase authentication token');
  }

  const userDoc = await getCollection(COLLECTIONS.USERS).doc(decoded.uid).get();
  if (!userDoc.exists) {
    throw new ApiError(
      403,
      'User profile is not provisioned in SmartFlow. Contact your organization Super Admin.'
    );
  }

  const userData = userDoc.data();
  if (userData.status === 'Inactive') {
    throw new ApiError(403, 'Your employee account has been deactivated.');
  }

  req.user = {
    id: userDoc.id,
    uid: decoded.uid,
    email: decoded.email || userData.email,
    fullName: userData.fullName,
    role: userData.role,
    organizationId: userData.organizationId,
    departmentId: userData.departmentId,
  };

  next();
});

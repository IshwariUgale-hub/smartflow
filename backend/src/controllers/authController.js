import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMe = asyncHandler(async (req, res) => {
  const orgDoc = await getCollection(COLLECTIONS.ORGANIZATIONS)
    .doc(req.user.organizationId)
    .get();
  const orgName = orgDoc.exists ? orgDoc.data().name : '';

  return ApiResponse.send(res, 200, 'Authenticated user profile fetched', {
    ...req.user,
    organizationName: orgName,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phone, designation } = req.validatedBody;
  const updates = {
    ...(fullName ? { fullName } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(designation ? { designation } : {}),
    updatedAt: new Date().toISOString(),
  };

  await getCollection(COLLECTIONS.USERS).doc(req.user.id).update(updates);
  return ApiResponse.send(res, 200, 'Profile updated successfully', {
    ...req.user,
    ...updates,
  });
});

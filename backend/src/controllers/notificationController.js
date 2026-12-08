import { COLLECTIONS, getCollection, getDb } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertSameOrganization } from '../middleware/authorize.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const snap = await getCollection(COLLECTIONS.NOTIFICATIONS)
    .where('organizationId', '==', req.user.organizationId)
    .get();
  const data = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((n) => n.recipientId === 'ALL' || n.recipientId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return ApiResponse.send(res, 200, 'Notifications retrieved', data);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const ref = getCollection(COLLECTIONS.NOTIFICATIONS).doc(req.params.id);
  const doc = await ref.get();
  if (!doc.exists) throw new ApiError(404, 'Notification not found');
  assertSameOrganization(doc.data(), req.user);
  await ref.update({ isRead: true, readAt: new Date().toISOString() });
  return ApiResponse.send(res, 200, 'Notification marked as read', {
    id: doc.id,
    ...doc.data(),
    isRead: true,
  });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const snap = await getCollection(COLLECTIONS.NOTIFICATIONS)
    .where('organizationId', '==', req.user.organizationId)
    .where('isRead', '==', false)
    .get();

  const batch = getDb().batch();
  snap.docs.forEach((d) => {
    const item = d.data();
    if (item.recipientId === 'ALL' || item.recipientId === req.user.id) {
      batch.update(d.ref, { isRead: true, readAt: new Date().toISOString() });
    }
  });
  await batch.commit();
  return ApiResponse.send(res, 200, 'All notifications marked as read', null);
});

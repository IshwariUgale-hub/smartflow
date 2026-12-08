import { FieldValue } from 'firebase-admin/firestore';
import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';

export async function createNotification({
  organizationId,
  recipientId = 'ALL',
  type,
  title,
  message,
  relatedPath = '',
}) {
  const docRef = getCollection(COLLECTIONS.NOTIFICATIONS).doc();
  const payload = {
    organizationId,
    recipientId,
    type,
    title,
    message,
    relatedPath,
    isRead: false,
    createdAt: new Date().toISOString(),
    serverTimestamp: FieldValue.serverTimestamp(),
  };
  await docRef.set(payload);
  return { id: docRef.id, ...payload };
}

export async function logActivity({
  organizationId,
  eventType,
  actor,
  description,
  entityType,
  entityId,
}) {
  const docRef = getCollection(COLLECTIONS.ACTIVITY_LOGS).doc();
  const payload = {
    organizationId,
    eventType,
    actorId: actor?.id || 'system',
    actorName: actor?.fullName || 'System',
    actorRole: actor?.role || 'System',
    description,
    entityType,
    entityId,
    createdAt: new Date().toISOString(),
    serverTimestamp: FieldValue.serverTimestamp(),
  };
  await docRef.set(payload);
  return { id: docRef.id, ...payload };
}

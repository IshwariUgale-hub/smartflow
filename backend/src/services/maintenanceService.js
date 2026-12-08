import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { assertSameOrganization } from '../middleware/authorize.js';
import { createNotification, logActivity } from './notificationService.js';

export async function listEquipment(user) {
  const snap = await getCollection(COLLECTIONS.EQUIPMENT)
    .where('organizationId', '==', user.organizationId)
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createEquipment(user, data) {
  const docRef = getCollection(COLLECTIONS.EQUIPMENT).doc();
  const payload = {
    organizationId: user.organizationId,
    ...data,
    createdAt: new Date().toISOString(),
  };
  await docRef.set(payload);
  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Equipment added',
    actor: user,
    description: `Registered equipment ${data.equipmentCode} — ${data.name}`,
    entityType: 'equipment',
    entityId: docRef.id,
  });
  return { id: docRef.id, ...payload };
}

export async function updateEquipment(user, id, updates) {
  const docRef = getCollection(COLLECTIONS.EQUIPMENT).doc(id);
  const doc = await docRef.get();
  if (!doc.exists) throw new ApiError(404, 'Equipment not found');
  const existing = { id: doc.id, ...doc.data() };
  assertSameOrganization(existing, user);

  await docRef.update({ ...updates, updatedAt: new Date().toISOString() });
  if (updates.status && updates.status !== existing.status) {
    await logActivity({
      organizationId: user.organizationId,
      eventType: 'Equipment status changed',
      actor: user,
      description: `Changed ${existing.equipmentCode} from ${existing.status} to ${updates.status}`,
      entityType: 'equipment',
      entityId: id,
    });
  }
  return { ...existing, ...updates };
}

export async function listMaintenanceRequests(user) {
  const snap = await getCollection(COLLECTIONS.MAINTENANCE_REQUESTS)
    .where('organizationId', '==', user.organizationId)
    .get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getMaintenanceById(user, id) {
  const doc = await getCollection(COLLECTIONS.MAINTENANCE_REQUESTS).doc(id).get();
  if (!doc.exists) throw new ApiError(404, 'Maintenance request not found');
  const req = { id: doc.id, ...doc.data() };
  assertSameOrganization(req, user);
  return req;
}

export async function createMaintenanceRequest(user, data) {
  const eqDoc = await getCollection(COLLECTIONS.EQUIPMENT).doc(data.equipmentId).get();
  if (!eqDoc.exists) throw new ApiError(404, 'Referenced equipment not found');
  assertSameOrganization(eqDoc.data(), user);

  const existing = await listMaintenanceRequests(user);
  const requestCode = `MNT-${201 + existing.length}`;
  const docRef = getCollection(COLLECTIONS.MAINTENANCE_REQUESTS).doc();
  const payload = {
    organizationId: user.organizationId,
    requestCode,
    equipmentId: data.equipmentId,
    issueTitle: data.issueTitle,
    description: data.description,
    reportedBy: user.id,
    assignedTechnicianId: data.assignedTechnicianId || '',
    priority: data.priority,
    reportedDate: new Date().toISOString().slice(0, 10),
    dueDate: data.dueDate,
    status: data.assignedTechnicianId ? 'Assigned' : 'Reported',
    repairNotes: [],
    createdAt: new Date().toISOString(),
  };

  await docRef.set(payload);

  await createNotification({
    organizationId: user.organizationId,
    recipientId: data.assignedTechnicianId || 'ALL',
    type: 'Maintenance request created',
    title: `Maintenance Logged: ${requestCode}`,
    message: `${data.issueTitle} (${data.priority} priority)`,
    relatedPath: `/maintenance/requests/${docRef.id}`,
  });

  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Maintenance request created',
    actor: user,
    description: `Created ${requestCode}: ${data.issueTitle}`,
    entityType: 'maintenance',
    entityId: docRef.id,
  });

  return { id: docRef.id, ...payload };
}

export async function updateMaintenanceRequest(user, id, data) {
  const existing = await getMaintenanceById(user, id);
  const repairNotes = [...(existing.repairNotes || [])];
  if (data.newRepairNote?.trim()) {
    repairNotes.push({
      id: `rn-${Date.now().toString(36)}`,
      authorId: user.id,
      authorName: user.fullName,
      note: data.newRepairNote.trim(),
      createdAt: new Date().toISOString(),
    });
  }

  const { newRepairNote: _omit, ...rest } = data;
  const updated = {
    ...rest,
    repairNotes,
    updatedAt: new Date().toISOString(),
  };

  await getCollection(COLLECTIONS.MAINTENANCE_REQUESTS).doc(id).update(updated);

  if (rest.status === 'Resolved' || rest.status === 'Closed') {
    await getCollection(COLLECTIONS.EQUIPMENT).doc(existing.equipmentId).update({
      status: 'Operational',
      lastMaintenanceDate: new Date().toISOString().slice(0, 10),
    });
  }

  await logActivity({
    organizationId: user.organizationId,
    eventType: 'Maintenance request updated',
    actor: user,
    description: `Updated ${existing.requestCode} status to ${rest.status || existing.status}`,
    entityType: 'maintenance',
    entityId: id,
  });

  return { ...existing, ...updated };
}

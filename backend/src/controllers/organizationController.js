import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertSameOrganization } from '../middleware/authorize.js';

export const getOrganizations = asyncHandler(async (req, res) => {
  const doc = await getCollection(COLLECTIONS.ORGANIZATIONS)
    .doc(req.user.organizationId)
    .get();
  if (!doc.exists) throw new ApiError(404, 'Organization not found');
  return ApiResponse.send(res, 200, 'Organization retrieved', [{ id: doc.id, ...doc.data() }]);
});

export const getOrganizationById = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.organizationId) {
    throw new ApiError(403, 'Cross-organization access denied');
  }
  const doc = await getCollection(COLLECTIONS.ORGANIZATIONS).doc(req.params.id).get();
  if (!doc.exists) throw new ApiError(404, 'Organization not found');
  return ApiResponse.send(res, 200, 'Organization retrieved', { id: doc.id, ...doc.data() });
});

export const updateOrganization = asyncHandler(async (req, res) => {
  if (req.params.id !== req.user.organizationId) {
    throw new ApiError(403, 'Cross-organization access denied');
  }
  const ref = getCollection(COLLECTIONS.ORGANIZATIONS).doc(req.params.id);
  const doc = await ref.get();
  if (!doc.exists) throw new ApiError(404, 'Organization not found');
  const updated = { ...req.validatedBody, updatedAt: new Date().toISOString() };
  await ref.update(updated);
  return ApiResponse.send(res, 200, 'Organization updated', { id: doc.id, ...doc.data(), ...updated });
});

export const listDepartments = asyncHandler(async (req, res) => {
  const snap = await getCollection(COLLECTIONS.DEPARTMENTS)
    .where('organizationId', '==', req.user.organizationId)
    .get();
  const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return ApiResponse.send(res, 200, 'Departments retrieved', data);
});

export const createDepartment = asyncHandler(async (req, res) => {
  const docRef = getCollection(COLLECTIONS.DEPARTMENTS).doc();
  const payload = {
    organizationId: req.user.organizationId,
    ...req.validatedBody,
    createdAt: new Date().toISOString(),
  };
  await docRef.set(payload);
  return ApiResponse.send(res, 201, 'Department created successfully', {
    id: docRef.id,
    ...payload,
  });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const ref = getCollection(COLLECTIONS.DEPARTMENTS).doc(req.params.id);
  const doc = await ref.get();
  if (!doc.exists) throw new ApiError(404, 'Department not found');
  assertSameOrganization(doc.data(), req.user);
  await ref.update({ ...req.validatedBody, updatedAt: new Date().toISOString() });
  return ApiResponse.send(res, 200, 'Department updated', {
    id: doc.id,
    ...doc.data(),
    ...req.validatedBody,
  });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const ref = getCollection(COLLECTIONS.DEPARTMENTS).doc(req.params.id);
  const doc = await ref.get();
  if (!doc.exists) throw new ApiError(404, 'Department not found');
  assertSameOrganization(doc.data(), req.user);

  const empSnap = await getCollection(COLLECTIONS.USERS)
    .where('organizationId', '==', req.user.organizationId)
    .where('departmentId', '==', req.params.id)
    .where('status', '==', 'Active')
    .limit(1)
    .get();
  if (!empSnap.empty) {
    throw new ApiError(400, 'Cannot delete department with active employees');
  }

  await ref.delete();
  return ApiResponse.send(res, 200, 'Department deleted successfully', null);
});

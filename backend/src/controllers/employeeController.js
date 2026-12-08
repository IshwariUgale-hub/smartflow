import { COLLECTIONS, getCollection } from '../models/firestoreCollections.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertSameOrganization } from '../middleware/authorize.js';

export const listEmployees = asyncHandler(async (req, res) => {
  const snap = await getCollection(COLLECTIONS.USERS)
    .where('organizationId', '==', req.user.organizationId)
    .get();
  const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return ApiResponse.send(res, 200, 'Employees retrieved', data);
});

export const getEmployeeById = asyncHandler(async (req, res) => {
  const doc = await getCollection(COLLECTIONS.USERS).doc(req.params.id).get();
  if (!doc.exists) throw new ApiError(404, 'Employee not found');
  const emp = { id: doc.id, ...doc.data() };
  assertSameOrganization(emp, req.user);
  return ApiResponse.send(res, 200, 'Employee retrieved', emp);
});

export const createEmployee = asyncHandler(async (req, res) => {
  const existing = await getCollection(COLLECTIONS.USERS)
    .where('organizationId', '==', req.user.organizationId)
    .where('email', '==', req.validatedBody.email)
    .limit(1)
    .get();
  if (!existing.empty) {
    throw new ApiError(409, 'An employee with this email already exists');
  }

  const docRef = getCollection(COLLECTIONS.USERS).doc();
  const payload = {
    organizationId: req.user.organizationId,
    ...req.validatedBody,
    createdAt: new Date().toISOString(),
  };
  await docRef.set(payload);
  return ApiResponse.send(res, 201, 'Employee added successfully', {
    id: docRef.id,
    ...payload,
  });
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const ref = getCollection(COLLECTIONS.USERS).doc(req.params.id);
  const doc = await ref.get();
  if (!doc.exists) throw new ApiError(404, 'Employee not found');
  assertSameOrganization(doc.data(), req.user);
  await ref.update({ ...req.validatedBody, updatedAt: new Date().toISOString() });
  return ApiResponse.send(res, 200, 'Employee updated', {
    id: doc.id,
    ...doc.data(),
    ...req.validatedBody,
  });
});

export const updateEmployeeStatus = asyncHandler(async (req, res) => {
  const ref = getCollection(COLLECTIONS.USERS).doc(req.params.id);
  const doc = await ref.get();
  if (!doc.exists) throw new ApiError(404, 'Employee not found');
  assertSameOrganization(doc.data(), req.user);
  const { status } = req.validatedBody;
  await ref.update({ status, updatedAt: new Date().toISOString() });
  return ApiResponse.send(res, 200, `Employee marked as ${status}`, {
    id: doc.id,
    ...doc.data(),
    status,
  });
});

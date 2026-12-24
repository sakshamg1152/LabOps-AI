import api from '../api/axios';

function normalizeApiError(error) {
  const backendMessage = error?.response?.data?.message;
  if (backendMessage) {
    error.message = backendMessage;
  }
  return error;
}

async function handleRequest(requestFn) {
  try {
    const response = await requestFn();
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export function getStudents(status) {
  const config = status ? { params: { status } } : undefined;
  return handleRequest(() => api.get('/memberships/students', config));
}

export function approveStudent(membershipId) {
  return handleRequest(() => api.patch(`/memberships/students/${membershipId}/approve`));
}

export function rejectStudent(membershipId) {
  return handleRequest(() => api.patch(`/memberships/students/${membershipId}/reject`));
}

export function suspendStudent(membershipId) {
  return handleRequest(() => api.patch(`/memberships/students/${membershipId}/suspend`));
}

export function reactivateStudent(membershipId) {
  return handleRequest(() => api.patch(`/memberships/students/${membershipId}/reactivate`));
}

export function getStaff(filters) {
  const params = {};
  if (filters?.role) params.role = filters.role;
  if (filters?.status) params.status = filters.status;
  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get('/memberships/staff', config));
}

export function suspendStaff(membershipId) {
  return handleRequest(() => api.patch(`/memberships/staff/${membershipId}/suspend`));
}

export function reactivateStaff(membershipId) {
  return handleRequest(() => api.patch(`/memberships/staff/${membershipId}/reactivate`));
}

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

export function createLaboratory(data) {
  return handleRequest(() => api.post('/laboratories', data));
}

export function getLaboratories(filters) {
  const params = {};
  if (filters?.department) params.department = filters.department;
  if (filters?.type) params.type = filters.type;
  if (typeof filters?.isActive === 'boolean') {
    params.isActive = String(filters.isActive);
  } else if (filters?.isActive === 'true' || filters?.isActive === 'false') {
    params.isActive = filters.isActive;
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get('/laboratories', config));
}

export function updateLaboratory(id, data) {
  return handleRequest(() => api.patch(`/laboratories/${id}`, data));
}

export function deactivateLaboratory(id) {
  return handleRequest(() => api.patch(`/laboratories/${id}/deactivate`));
}

export function reactivateLaboratory(id) {
  return handleRequest(() => api.patch(`/laboratories/${id}/reactivate`));
}

export function assignLabAssistant(id, membershipId) {
  return handleRequest(() => api.post(`/laboratories/${id}/assistants`, { membershipId }));
}

export function removeLabAssistant(id, membershipId) {
  return handleRequest(() => api.delete(`/laboratories/${id}/assistants/${membershipId}`));
}

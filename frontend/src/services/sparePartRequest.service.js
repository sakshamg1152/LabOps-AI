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

export function createSparePartRequest(data) {
  return handleRequest(() => api.post('/spare-part-requests', data));
}

export function getSparePartRequests(filters) {
  const params = {};
  if (filters?.maintenanceTaskId && filters.maintenanceTaskId !== 'all') {
    params.maintenanceTaskId = filters.maintenanceTaskId;
  }
  if (filters?.status && filters.status !== 'all') {
    params.status = filters.status;
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get('/spare-part-requests', config));
}

export function getSparePartRequest(requestId) {
  return handleRequest(() => api.get(`/spare-part-requests/${requestId}`));
}

export function reviewSparePartRequest(requestId, data) {
  return handleRequest(() => api.patch(`/spare-part-requests/${requestId}/review`, data));
}

export function issueSpareParts(requestId, data) {
  return handleRequest(() => api.patch(`/spare-part-requests/${requestId}/issue`, data));
}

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

export function createProcurementRequest(data) {
  return handleRequest(() => api.post('/procurement-requests', data));
}

export function getProcurementRequests(filters) {
  const params = {};
  if (filters?.status && filters.status !== 'all') {
    params.status = filters.status;
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get('/procurement-requests', config));
}

export function reviewProcurementRequest(requestId, data) {
  return handleRequest(() => api.patch(`/procurement-requests/${requestId}/review`, data));
}

export function receiveProcurementStock(requestId, data) {
  return handleRequest(() => api.patch(`/procurement-requests/${requestId}/receive`, data));
}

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

export function createEquipment(data) {
  return handleRequest(() => api.post('/equipment', data));
}

export function getEquipment(filters) {
  const params = {};
  if (filters?.category) params.category = filters.category;
  if (filters?.status) params.status = filters.status;
  if (filters?.condition) params.condition = filters.condition;

  if (filters?.allocation === 'allocated' || filters?.allocation === 'unallocated') {
    params.allocation = filters.allocation;
  }

  // Never send conflicting laboratoryId and unallocated filters
  if (filters?.laboratoryId && params.allocation !== 'unallocated') {
    params.laboratoryId = filters.laboratoryId;
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get('/equipment', config));
}

export function updateEquipment(id, data) {
  return handleRequest(() => api.patch(`/equipment/${id}`, data));
}

export function allocateEquipment(id, laboratoryId) {
  return handleRequest(() => api.patch(`/equipment/${id}/allocate`, { laboratoryId }));
}

export function unallocateEquipment(id) {
  return handleRequest(() => api.patch(`/equipment/${id}/unallocate`));
}

export function updateEquipmentStatus(id, status) {
  return handleRequest(() => api.patch(`/equipment/${id}/status`, { status }));
}

export function retireEquipment(id, retirementReason) {
  return handleRequest(() => api.patch(`/equipment/${id}/retire`, { retirementReason }));
}

export function generateEquipmentQR(id) {
  return handleRequest(() => api.get(`/equipment/${id}/qr`));
}

export function getEquipmentByQR(qrToken) {
  return handleRequest(() => api.get(`/equipment/scan/${qrToken}`));
}

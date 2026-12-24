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

export function getAssignedLaboratories() {
  return handleRequest(() => api.get('/lab-assistant/laboratories'));
}

export function getAssignedLaboratoryDetails(laboratoryId) {
  return handleRequest(() => api.get(`/lab-assistant/laboratories/${laboratoryId}`));
}

export function getLaboratoryEquipment(laboratoryId, filters) {
  const params = {};
  if (filters?.category && filters.category !== 'all') {
    params.category = filters.category;
  }
  if (filters?.status && filters.status !== 'all') {
    params.status = filters.status;
  }
  if (filters?.condition && filters.condition !== 'all') {
    params.condition = filters.condition;
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() =>
    api.get(`/lab-assistant/laboratories/${laboratoryId}/equipment`, config)
  );
}

export function getLaboratoryEquipmentStats(laboratoryId) {
  return handleRequest(() =>
    api.get(`/lab-assistant/laboratories/${laboratoryId}/equipment/stats`)
  );
}

export function getLaboratoryEquipmentDetails(laboratoryId, equipmentId) {
  return handleRequest(() =>
    api.get(`/lab-assistant/laboratories/${laboratoryId}/equipment/${equipmentId}`)
  );
}

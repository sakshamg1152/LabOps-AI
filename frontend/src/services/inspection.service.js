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

function buildInspectionFilterParams(filters) {
  const params = {};
  if (filters?.overallStatus && filters.overallStatus !== 'all') {
    params.overallStatus = filters.overallStatus;
  }
  if (filters?.inspectionType && filters.inspectionType !== 'all') {
    params.inspectionType = filters.inspectionType;
  }
  if (filters?.followUpRequired === 'true' || filters?.followUpRequired === 'false') {
    params.followUpRequired = filters.followUpRequired;
  }
  if (filters?.from) {
    params.from = filters.from;
  }
  if (filters?.to) {
    params.to = filters.to;
  }
  return Object.keys(params).length > 0 ? { params } : undefined;
}

export function createInspection(laboratoryId, data) {
  return handleRequest(() =>
    api.post(`/inspections/laboratories/${laboratoryId}`, data)
  );
}

export function getLaboratoryInspections(laboratoryId, filters) {
  const config = buildInspectionFilterParams(filters);
  return handleRequest(() =>
    api.get(`/inspections/laboratories/${laboratoryId}`, config)
  );
}

export function getInspectionDetails(laboratoryId, inspectionId) {
  return handleRequest(() =>
    api.get(`/inspections/laboratories/${laboratoryId}/${inspectionId}`)
  );
}

export function getMyInspections(filters) {
  const config = buildInspectionFilterParams(filters);
  return handleRequest(() => api.get('/inspections/my-inspections', config));
}

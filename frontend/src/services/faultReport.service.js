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

function buildFaultFilterParams(filters) {
  const params = {};
  if (filters?.status && filters.status !== 'all') {
    params.status = filters.status;
  }
  if (filters?.category && filters.category !== 'all') {
    params.category = filters.category;
  }
  if (filters?.severity && filters.severity !== 'all') {
    params.severity = filters.severity;
  }
  return Object.keys(params).length > 0 ? { params } : undefined;
}

export function createFaultReport(data) {
  return handleRequest(() => api.post('/fault-reports', data));
}

export function getMyFaultReports(filters) {
  const config = buildFaultFilterParams(filters);
  return handleRequest(() => api.get('/fault-reports/my-reports', config));
}

export function getLaboratoryFaultReports(laboratoryId, filters) {
  const config = buildFaultFilterParams(filters);
  return handleRequest(() =>
    api.get(`/fault-reports/laboratories/${laboratoryId}`, config)
  );
}

export function getLaboratoryFaultReportDetails(laboratoryId, faultReportId) {
  return handleRequest(() =>
    api.get(`/fault-reports/laboratories/${laboratoryId}/${faultReportId}`)
  );
}

export function verifyFaultReport(laboratoryId, faultReportId, data) {
  return handleRequest(() =>
    api.patch(`/fault-reports/laboratories/${laboratoryId}/${faultReportId}/verify`, data)
  );
}

export function rejectFaultReport(laboratoryId, faultReportId, data) {
  return handleRequest(() =>
    api.patch(`/fault-reports/laboratories/${laboratoryId}/${faultReportId}/reject`, data)
  );
}

export function resolveFaultReport(laboratoryId, faultReportId, data) {
  return handleRequest(() =>
    api.patch(`/fault-reports/laboratories/${laboratoryId}/${faultReportId}/resolve`, data)
  );
}

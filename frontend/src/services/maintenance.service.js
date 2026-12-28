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

function buildMaintenanceFilterParams(filters, { allowTechnician = true } = {}) {
  const params = {};
  if (filters?.status && filters.status !== 'all') {
    params.status = filters.status;
  }
  if (filters?.priority && filters.priority !== 'all') {
    params.priority = filters.priority;
  }
  if (filters?.maintenanceType && filters.maintenanceType !== 'all') {
    params.maintenanceType = filters.maintenanceType;
  }
  if (filters?.laboratoryId && filters.laboratoryId !== 'all') {
    params.laboratoryId = filters.laboratoryId;
  }
  if (filters?.equipmentId && filters.equipmentId !== 'all') {
    params.equipmentId = filters.equipmentId;
  }
  if (
    allowTechnician &&
    filters?.assignedTechnician &&
    filters.assignedTechnician !== 'all'
  ) {
    params.assignedTechnician = filters.assignedTechnician;
  }
  return Object.keys(params).length > 0 ? { params } : undefined;
}

/* -------------------------------------------------------------------------- */
/* Administrator Maintenance APIs                                             */
/* -------------------------------------------------------------------------- */

export function createMaintenanceTask(data) {
  return handleRequest(() => api.post('/maintenance', data));
}

export function getMaintenanceTasks(filters) {
  const config = buildMaintenanceFilterParams(filters, { allowTechnician: true });
  return handleRequest(() => api.get('/maintenance', config));
}

export function getMaintenanceTaskDetails(taskId) {
  return handleRequest(() => api.get(`/maintenance/${taskId}`));
}

export function getEligibleTechnicians() {
  return handleRequest(() => api.get('/maintenance/technicians'));
}

export function getEligibleFaultReports(equipmentId) {
  return handleRequest(() =>
    api.get(`/maintenance/equipment/${equipmentId}/eligible-faults`)
  );
}

export function assignTechnician(taskId, technicianId) {
  return handleRequest(() =>
    api.patch(`/maintenance/${taskId}/assign`, { technicianId })
  );
}

export function reassignTechnician(taskId, technicianId) {
  return handleRequest(() =>
    api.patch(`/maintenance/${taskId}/reassign`, { technicianId })
  );
}

export function approveMaintenanceTask(taskId, data) {
  return handleRequest(() => api.patch(`/maintenance/${taskId}/approve`, data));
}

export function returnMaintenanceTask(taskId, data) {
  return handleRequest(() => api.patch(`/maintenance/${taskId}/return`, data));
}

export function cancelMaintenanceTask(taskId, data) {
  return handleRequest(() => api.patch(`/maintenance/${taskId}/cancel`, data));
}

/* -------------------------------------------------------------------------- */
/* Technician Maintenance APIs                                                */
/* -------------------------------------------------------------------------- */

export function getMyMaintenanceTasks(filters) {
  const config = buildMaintenanceFilterParams(filters, { allowTechnician: false });
  return handleRequest(() => api.get('/maintenance/my-tasks', config));
}

export function getMyMaintenanceTaskDetails(taskId) {
  return handleRequest(() => api.get(`/maintenance/my-tasks/${taskId}`));
}

export function startMaintenanceTask(taskId) {
  return handleRequest(() => api.patch(`/maintenance/my-tasks/${taskId}/start`));
}

export function blockMaintenanceTask(taskId, data) {
  return handleRequest(() => api.patch(`/maintenance/my-tasks/${taskId}/block`, data));
}

export function resumeMaintenanceTask(taskId) {
  return handleRequest(() => api.patch(`/maintenance/my-tasks/${taskId}/resume`));
}

export function submitMaintenanceTask(taskId, data) {
  return handleRequest(() => api.patch(`/maintenance/my-tasks/${taskId}/submit`, data));
}

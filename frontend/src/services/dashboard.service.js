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

export function getAdminDashboard() {
  return handleRequest(() => api.get('/dashboard/admin'));
}

export function getLabAssistantDashboard() {
  return handleRequest(() => api.get('/dashboard/lab-assistant'));
}

export function getStudentDashboard() {
  return handleRequest(() => api.get('/dashboard/student'));
}

export function getFacultyDashboard() {
  return handleRequest(() => api.get('/dashboard/faculty'));
}

export function getTechnicianDashboard() {
  return handleRequest(() => api.get('/dashboard/technician'));
}

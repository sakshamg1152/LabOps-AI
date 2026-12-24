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

export function registerAdmin(payload) {
  return handleRequest(() => api.post('/auth/register/admin', payload));
}

export function registerStudent(payload) {
  return handleRequest(() => api.post('/auth/register/student', payload));
}

export function registerStaff(payload) {
  return handleRequest(() => api.post('/auth/register/staff', payload));
}

export function verifyEmail(payload) {
  return handleRequest(() => api.post('/auth/verify-email', payload));
}

export function resendVerification(payload) {
  return handleRequest(() => api.post('/auth/resend-verification', payload));
}

export function login(credentials) {
  return handleRequest(() => api.post('/auth/login', credentials));
}

export function logout() {
  return handleRequest(() => api.post('/auth/logout'));
}

export function getCurrentUser(config) {
  return handleRequest(() => api.get('/auth/me', config));
}

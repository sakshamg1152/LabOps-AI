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

export function getCollegeProfile() {
  return handleRequest(() => api.get('/colleges/profile'));
}

export function updateCollegeProfile(data) {
  return handleRequest(() => api.patch('/colleges/profile', data));
}

export function updateCollegeSettings(data) {
  return handleRequest(() => api.patch('/colleges/settings', data));
}

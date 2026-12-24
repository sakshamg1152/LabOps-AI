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

export function createInvitation(data) {
  return handleRequest(() => api.post('/invitations', data));
}

export function getInvitations(status) {
  const config = status ? { params: { status } } : undefined;
  return handleRequest(() => api.get('/invitations', config));
}

export function revokeInvitation(invitationId) {
  return handleRequest(() => api.patch(`/invitations/${invitationId}/revoke`));
}

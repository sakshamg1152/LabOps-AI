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

export function getLaboratoryBookings(laboratoryId, filters) {
  const params = {};
  if (filters?.status && filters.status !== 'all') {
    params.status = filters.status;
  }
  if (filters?.bookingType && filters.bookingType !== 'all') {
    params.bookingType = filters.bookingType;
  }
  if (filters?.from) {
    params.from = filters.from;
  }
  if (filters?.to) {
    params.to = filters.to;
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get(`/bookings/laboratories/${laboratoryId}`, config));
}

export function approveBooking(laboratoryId, bookingId, data) {
  return handleRequest(() =>
    api.patch(`/bookings/laboratories/${laboratoryId}/${bookingId}/approve`, data || {})
  );
}

export function rejectBooking(laboratoryId, bookingId, data) {
  return handleRequest(() =>
    api.patch(`/bookings/laboratories/${laboratoryId}/${bookingId}/reject`, data)
  );
}

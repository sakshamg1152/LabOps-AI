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

export function getBookableLaboratories() {
  return handleRequest(() => api.get('/bookings/laboratories'));
}

export function getBookingAvailability(params) {
  const query = {};
  if (params?.laboratoryId) query.laboratoryId = params.laboratoryId;
  if (params?.bookingType) query.bookingType = params.bookingType;
  if (params?.startTime) query.startTime = params.startTime;
  if (params?.endTime) query.endTime = params.endTime;

  const config = Object.keys(query).length > 0 ? { params: query } : undefined;
  return handleRequest(() => api.get('/bookings/availability', config));
}

export function createBooking(data) {
  return handleRequest(() => api.post('/bookings', data));
}

export function getMyBookings(filters) {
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
  return handleRequest(() => api.get('/bookings/my-bookings', config));
}

export function cancelBooking(bookingId, data) {
  return handleRequest(() =>
    api.patch(`/bookings/${bookingId}/cancel`, data || {})
  );
}

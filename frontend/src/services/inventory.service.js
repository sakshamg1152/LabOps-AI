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

export function getInventoryItems(filters) {
  const params = {};
  if (filters?.category && filters.category !== 'all') {
    params.category = filters.category;
  }
  if (filters?.isActive === true || filters?.isActive === 'true') {
    params.isActive = 'true';
  } else if (filters?.isActive === false || filters?.isActive === 'false') {
    params.isActive = 'false';
  }
  if (filters?.lowStock === true || filters?.lowStock === 'true') {
    params.lowStock = 'true';
  }
  if (filters?.search && String(filters.search).trim()) {
    params.search = String(filters.search).trim();
  }

  const config = Object.keys(params).length > 0 ? { params } : undefined;
  return handleRequest(() => api.get('/inventory', config));
}

export function getLowStockItems() {
  return handleRequest(() => api.get('/inventory/low-stock'));
}

export function getInventoryItem(itemId) {
  return handleRequest(() => api.get(`/inventory/${itemId}`));
}

import { apiRequest, toQueryString } from './client';

export const authApi = {
  login: (email, password) => apiRequest('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name, email, password) =>
    apiRequest('/auth/register', { method: 'POST', body: { name, email, password } }),
  me: (token) => apiRequest('/auth/me', { token }),
};

/** Maps UI filter state to API query params. */
export function filtersToParams(filters) {
  return {
    q: filters.query?.trim(),
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    bedrooms: filters.bedrooms,
    property_types: filters.propertyTypes?.length ? filters.propertyTypes : undefined,
    status: filters.status,
    sort: filters.sort,
  };
}

export const propertiesApi = {
  search: (filters, { page = 1, perPage = 20, token, signal } = {}) =>
    apiRequest(`/properties${toQueryString({ ...filtersToParams(filters), page, per_page: perPage })}`, {
      token,
      signal,
    }),
};

export const watchlistApi = {
  list: (token) => apiRequest('/watchlist', { token }),
  add: (token, propertyId) => apiRequest('/watchlist', { method: 'POST', token, body: { property_id: propertyId } }),
  remove: (token, propertyId) => apiRequest(`/watchlist/${propertyId}`, { method: 'DELETE', token }),
};

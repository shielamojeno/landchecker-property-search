export function makeProperty(id, overrides = {}) {
  return {
    id,
    title: `Property ${id}`,
    address: `${id} Example St`,
    suburb: 'Richmond',
    state: 'VIC',
    postcode: '3121',
    property_type: 'house',
    status: 'active',
    price: 700000 + id * 1000,
    bedrooms: 3,
    bathrooms: 2,
    car_spaces: 1,
    image_url: null,
    ...overrides,
  };
}

export function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

/**
 * Installs a fetch mock. `handler(url, options)` returns a response (or a Promise of one).
 * Returns the jest.fn so tests can inspect calls.
 */
export function mockFetch(handler) {
  const fn = jest.fn(async (url, options = {}) => handler(String(url), options));
  global.fetch = fn;
  return fn;
}

export function pageOf(ids, { page = 1, total = ids.length, perPage = 20, nextPage = null } = {}) {
  return {
    data: ids.map((id) => makeProperty(id)),
    meta: { page, per_page: perPage, total, total_pages: Math.ceil(total / perPage), next_page: nextPage },
  };
}

export const lastObserver = () => {
  const list = global.MockIntersectionObserver.instances;
  return list[list.length - 1];
};

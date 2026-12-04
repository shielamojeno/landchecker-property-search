import { ApiError, apiRequest, toQueryString } from '../api/client';
import { filtersToParams } from '../api/endpoints';
import { jsonResponse, mockFetch } from './helpers';

describe('toQueryString', () => {
  it('skips empty values and encodes arrays with []', () => {
    expect(toQueryString({ q: 'rich', min_price: '', bedrooms: null, property_types: ['house', 'unit'] })).toBe(
      '?q=rich&property_types%5B%5D=house&property_types%5B%5D=unit',
    );
  });

  it('returns an empty string when nothing is set', () => {
    expect(toQueryString({ a: undefined, b: '' })).toBe('');
  });
});

describe('filtersToParams', () => {
  it('maps UI filter names to API params and drops an empty type list', () => {
    expect(
      filtersToParams({ query: ' fitz ', minPrice: '500000', maxPrice: '', bedrooms: '2', propertyTypes: [], status: '', sort: 'price_asc' }),
    ).toEqual({
      q: 'fitz',
      min_price: '500000',
      max_price: '',
      bedrooms: '2',
      property_types: undefined,
      status: '',
      sort: 'price_asc',
    });
  });
});

describe('apiRequest', () => {
  it('sends JSON with a bearer token', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ ok: true }));
    await apiRequest('/watchlist', { method: 'POST', token: 'abc', body: { property_id: 1 } });

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/watchlist');
    expect(options.headers.Authorization).toBe('Bearer abc');
    expect(options.body).toBe('{"property_id":1}');
  });

  it('turns error envelopes into ApiError with status, message and details', async () => {
    mockFetch(() => jsonResponse({ error: { status: 422, message: 'Validation failed', details: { email: ['is invalid'] } } }, 422));

    await expect(apiRequest('/auth/register', { method: 'POST', body: {} })).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Validation failed',
      details: { email: ['is invalid'] },
    });
  });

  it('maps network failures to a friendly ApiError(0)', async () => {
    global.fetch = jest.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    const err = await apiRequest('/properties').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
  });

  it('returns null for 204 No Content', async () => {
    mockFetch(() => ({ ok: true, status: 204, json: async () => { throw new Error('no body'); } }));
    await expect(apiRequest('/watchlist/1', { method: 'DELETE' })).resolves.toBeNull();
  });
});

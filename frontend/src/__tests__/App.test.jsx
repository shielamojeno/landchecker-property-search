import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { TOKEN_KEY } from '../context/AuthContext';
import { jsonResponse, lastObserver, makeProperty, mockFetch, pageOf } from './helpers';

// Fake ActionCable: records subscriptions so tests can push server messages.
jest.mock('@rails/actioncable', () => {
  const subscriptions = [];
  return {
    __subscriptions: subscriptions,
    createConsumer: jest.fn((url) => ({
      url,
      disconnect: jest.fn(),
      subscriptions: {
        create: jest.fn((params, handlers) => {
          const sub = { params, handlers, unsubscribe: jest.fn() };
          subscriptions.push(sub);
          handlers.connected?.();
          return sub;
        }),
      },
    })),
  };
});

const cable = jest.requireMock('@rails/actioncable');
const latestSubscription = () => cable.__subscriptions[cable.__subscriptions.length - 1];

const searchUrls = (fetchMock) =>
  fetchMock.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/v1/properties'));

function apiRoutes({ search, watchlist = { data: [] }, onAdd, me } = {}) {
  return mockFetch(async (url, options) => {
    if (url.startsWith('/api/v1/properties')) return jsonResponse(search(url));
    if (url === '/api/v1/auth/me') return jsonResponse(me || { user: { id: 1, name: 'Demo', email: 'demo@example.com' } });
    if (url === '/api/v1/auth/login') {
      const { password } = JSON.parse(options.body);
      return password === 'password123'
        ? jsonResponse({ token: 'jwt-123', user: { id: 1, name: 'Demo', email: 'demo@example.com' } })
        : jsonResponse({ error: { status: 401, message: 'Invalid email or password' } }, 401);
    }
    if (url === '/api/v1/watchlist' && options.method === 'POST') return onAdd ? onAdd(options) : jsonResponse({ data: {} }, 201);
    if (url === '/api/v1/watchlist') return jsonResponse(watchlist);
    throw new Error(`Unhandled request ${options.method || 'GET'} ${url}`);
  });
}

beforeEach(() => {
  cable.__subscriptions.length = 0;
  cable.createConsumer.mockClear();
});

describe('search and infinite scroll', () => {
  it('shows a loading state, then the first page of results', async () => {
    apiRoutes({ search: () => pageOf([1, 2, 3]) });
    render(<App />);

    expect(screen.getByLabelText('Loading properties')).toBeInTheDocument();
    expect(await screen.findByText('Property 1')).toBeInTheDocument();
    expect(screen.getByText('3 properties')).toBeInTheDocument();
    expect(screen.getByText(/reached the end/)).toBeInTheDocument();
  });

  it('loads the next page when the sentinel scrolls into view', async () => {
    const fetchMock = apiRoutes({
      search: (url) =>
        /[?&]page=2/.test(url)
          ? pageOf([3, 4], { page: 2, total: 4, perPage: 2 })
          : pageOf([1, 2], { page: 1, total: 4, perPage: 2, nextPage: 2 }),
    });
    render(<App />);
    await screen.findByText('Property 2');

    act(() => lastObserver().trigger(true));

    expect(await screen.findByText('Property 4')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(4);
    expect(searchUrls(fetchMock).filter((u) => /[?&]page=2/.test(u))).toHaveLength(1);
  });

  it('refetches from page 1 with the new params when a filter changes', async () => {
    const fetchMock = apiRoutes({ search: (url) => (url.includes('bedrooms=4') ? pageOf([9]) : pageOf([1, 2])) });
    render(<App />);
    await screen.findByText('Property 1');

    await userEvent.selectOptions(screen.getByLabelText('Bedrooms'), '4');
    await userEvent.click(screen.getByRole('button', { name: 'Apartment' }));

    expect(await screen.findByText('Property 9')).toBeInTheDocument();
    expect(screen.queryByText('Property 1')).not.toBeInTheDocument();
    const last = searchUrls(fetchMock).at(-1);
    expect(last).toContain('bedrooms=4');
    expect(last).toContain('property_types%5B%5D=apartment');
    expect(last).toContain('page=1');
  });

  it('debounces the text search', async () => {
    jest.useFakeTimers();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const fetchMock = apiRoutes({ search: () => pageOf([1]) });
    render(<App />);
    await screen.findByText('Property 1');
    const before = searchUrls(fetchMock).length;

    await user.type(screen.getByLabelText('Search location'), 'fitz');
    expect(searchUrls(fetchMock)).toHaveLength(before); // nothing yet

    await act(async () => jest.advanceTimersByTime(350));
    await waitFor(() => expect(searchUrls(fetchMock)).toHaveLength(before + 1));
    expect(searchUrls(fetchMock).at(-1)).toContain('q=fitz');
    jest.useRealTimers();
  });

  it('shows an error with a working retry button', async () => {
    let fail = true;
    mockFetch(async (url) => {
      if (url.startsWith('/api/v1/properties')) {
        return fail ? jsonResponse({ error: { status: 500, message: 'Server exploded' } }, 500) : jsonResponse(pageOf([1]));
      }
      throw new Error(url);
    });
    render(<App />);

    expect(await screen.findByText('Server exploded')).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Property 1')).toBeInTheDocument();
  });
});

describe('authentication and watchlist', () => {
  it('asks anonymous users to log in when they try to save', async () => {
    apiRoutes({ search: () => pageOf([1]) });
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /save property 1/i }));
    expect(screen.getByRole('dialog', { name: 'Log in' })).toBeInTheDocument();
  });

  it('shows the server error for bad credentials, then logs in', async () => {
    apiRoutes({ search: () => pageOf([1]) });
    render(<App />);
    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }));

    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Email'), 'demo@example.com');
    await userEvent.type(within(dialog).getByLabelText('Password'), 'wrong');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Log in' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Invalid email or password');

    await userEvent.clear(within(dialog).getByLabelText('Password'));
    await userEvent.type(within(dialog).getByLabelText('Password'), 'password123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Log in' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(window.localStorage.getItem(TOKEN_KEY)).toBe('jwt-123');
    expect(screen.getByRole('button', { name: 'Watchlist (0)' })).toBeInTheDocument();
  });

  it('saves a property optimistically and lists it in the watchlist panel', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'jwt-123');
    let resolveAdd;
    const fetchMock = apiRoutes({
      search: () => pageOf([1, 2]),
      onAdd: () => new Promise((resolve) => { resolveAdd = () => resolve(jsonResponse({ data: {} }, 201)); }),
    });
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /save property 2/i }));

    // UI updates before the server responds
    expect(screen.getByRole('button', { name: /remove property 2/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Watchlist (1)' })).toBeInTheDocument();
    const addCall = fetchMock.mock.calls.find(([u, o]) => u === '/api/v1/watchlist' && o.method === 'POST');
    expect(addCall[1].headers.Authorization).toBe('Bearer jwt-123');
    await act(async () => resolveAdd());

    await userEvent.click(screen.getByRole('button', { name: 'Watchlist (1)' }));
    const panel = screen.getByRole('complementary', { name: 'Watchlist' });
    expect(within(panel).getByText('Property 2')).toBeInTheDocument();
  });

  it('rolls back the optimistic save and shows a toast if the API fails', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'jwt-123');
    apiRoutes({
      search: () => pageOf([1]),
      onAdd: () => jsonResponse({ error: { status: 500, message: 'Database down' } }, 500),
    });
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /save property 1/i }));

    expect(await screen.findByText('Database down')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save property 1/i })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('real-time updates (ActionCable)', () => {
  it('connects with the JWT so the server can attach the personal stream', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'jwt-123');
    apiRoutes({ search: () => pageOf([1]) });
    render(<App />);
    await screen.findByText('Property 1');

    expect(cable.createConsumer).toHaveBeenLastCalledWith('/cable?token=jwt-123');
    expect(latestSubscription().params).toEqual({ channel: 'PropertyUpdatesChannel' });
    expect(screen.getByText('Live')).toBeInTheDocument();
  });

  it('updates a card in place and notifies when a watched property changes', async () => {
    window.localStorage.setItem(TOKEN_KEY, 'jwt-123');
    apiRoutes({ search: () => pageOf([1, 2]), watchlist: { data: [makeProperty(2)] } });
    render(<App />);
    const card = await screen.findByTestId('property-2');
    expect(within(card).getByTestId('price')).toHaveTextContent('$702,000');

    act(() => {
      latestSubscription().handlers.received({
        type: 'watched_property_changed',
        property: makeProperty(2, { price: 650000, status: 'sold' }),
        message: 'Price changed from $702,000 to $650,000',
      });
    });

    expect(within(card).getByTestId('price')).toHaveTextContent('$650,000');
    expect(within(card).getByText('Sold')).toBeInTheDocument();
    expect(within(card).getByText('Just updated')).toBeInTheDocument();
    expect(screen.getByText('Price changed from $702,000 to $650,000')).toBeInTheDocument();
  });

  it('applies public updates without a notification', async () => {
    apiRoutes({ search: () => pageOf([1]) });
    render(<App />);
    const card = await screen.findByTestId('property-1');

    act(() => {
      latestSubscription().handlers.received({ type: 'property_updated', property: makeProperty(1, { price: 1 }) });
    });

    expect(within(card).getByTestId('price')).toHaveTextContent('$1');
    expect(screen.queryByText(/Price changed/)).not.toBeInTheDocument();
  });
});

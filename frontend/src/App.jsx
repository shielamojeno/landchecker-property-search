import { useCallback, useMemo, useState } from 'react';
import AuthModal from './components/AuthModal';
import Header from './components/Header';
import PropertyList from './components/PropertyList';
import SearchFilters from './components/SearchFilters';
import WatchlistPanel from './components/WatchlistPanel';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationsProvider, useNotifications } from './context/NotificationsContext';
import { useWatchlist, WatchlistProvider } from './context/WatchlistContext';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { usePropertySearch } from './hooks/usePropertySearch';
import { usePropertyUpdates } from './hooks/usePropertyUpdates';

export const DEFAULT_FILTERS = {
  query: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  propertyTypes: [],
  status: '',
  sort: 'newest',
};

export function SearchPage() {
  const { token, user, isAuthenticated, logout } = useAuth();
  const watchlist = useWatchlist();
  const { notify } = useNotifications();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [authOpen, setAuthOpen] = useState(false);
  const [watchlistOpen, setWatchlistOpen] = useState(false);

  // Debounce only the free-text box; dropdowns apply immediately.
  const debouncedQuery = useDebouncedValue(filters.query, 300);
  const searchFilters = useMemo(
    () => ({ ...filters, query: debouncedQuery }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [debouncedQuery, filters.minPrice, filters.maxPrice, filters.bedrooms, filters.propertyTypes, filters.status, filters.sort],
  );

  const search = usePropertySearch(searchFilters);

  const handleFilterChange = useCallback((patch) => setFilters((f) => ({ ...f, ...patch })), []);
  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const { toggle, applyUpdate: applyWatchlistUpdate } = watchlist;
  const { applyUpdate: applySearchUpdate } = search;

  const handleToggleWatch = useCallback(
    (property) => {
      if (!isAuthenticated) {
        setAuthOpen(true);
        return;
      }
      toggle(property);
    },
    [isAuthenticated, toggle],
  );

  const handleRealtime = useCallback(
    (message) => {
      if (!message?.property) return;
      applySearchUpdate(message.property);
      applyWatchlistUpdate(message.property);
      if (message.type === 'watched_property_changed') {
        notify({ title: message.property.title, message: message.message, tone: 'success' });
      }
    },
    [applySearchUpdate, applyWatchlistUpdate, notify],
  );

  const live = usePropertyUpdates(token, handleRealtime);

  return (
    <div className="app">
      <Header
        user={user}
        isAuthenticated={isAuthenticated}
        watchCount={watchlist.items.length}
        live={live}
        onLogin={() => setAuthOpen(true)}
        onLogout={logout}
        onOpenWatchlist={() => setWatchlistOpen(true)}
      />

      <main className="main">
        <SearchFilters filters={filters} onChange={handleFilterChange} onReset={resetFilters} />
        <PropertyList search={search} watchedIds={watchlist.watchedIds} onToggleWatch={handleToggleWatch} />
      </main>

      {watchlistOpen && isAuthenticated && <WatchlistPanel onClose={() => setWatchlistOpen(false)} />}
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <NotificationsProvider>
      <AuthProvider>
        <WatchlistProvider>
          <SearchPage />
        </WatchlistProvider>
      </AuthProvider>
    </NotificationsProvider>
  );
}

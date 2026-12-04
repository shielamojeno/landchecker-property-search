import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { watchlistApi } from '../api/endpoints';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationsContext';
import { initialWatchlistState, watchlistReducer } from './watchlistReducer';

const WatchlistContext = createContext(null);

export function WatchlistProvider({ children }) {
  const { token } = useAuth();
  const { notify } = useNotifications();
  const [state, dispatch] = useReducer(watchlistReducer, initialWatchlistState);

  // Latest items for stable callbacks (keeps memoised cards from re-rendering).
  const itemsRef = useRef(state.items);
  itemsRef.current = state.items;

  useEffect(() => {
    if (!token) {
      dispatch({ type: 'RESET' });
      return undefined;
    }
    let cancelled = false;
    dispatch({ type: 'LOAD_START' });
    watchlistApi
      .list(token)
      .then((res) => !cancelled && dispatch({ type: 'LOAD_SUCCESS', items: res.data }))
      .catch((error) => !cancelled && dispatch({ type: 'LOAD_FAILURE', error: error.message }));
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Optimistic add/remove with rollback on failure.
  const add = useCallback(
    async (property) => {
      dispatch({ type: 'ADD', property });
      try {
        await watchlistApi.add(token, property.id);
      } catch (error) {
        dispatch({ type: 'REMOVE', id: property.id });
        notify({ tone: 'error', title: 'Could not save property', message: error.message });
      }
    },
    [token, notify],
  );

  const remove = useCallback(
    async (propertyId) => {
      const index = itemsRef.current.findIndex((p) => p.id === propertyId);
      const previous = itemsRef.current[index];
      dispatch({ type: 'REMOVE', id: propertyId });
      try {
        await watchlistApi.remove(token, propertyId);
      } catch (error) {
        if (error.status === 404) return; // already gone server-side
        if (previous) dispatch({ type: 'RESTORE', property: previous, index });
        notify({ tone: 'error', title: 'Could not remove property', message: error.message });
      }
    },
    [token, notify],
  );

  const toggle = useCallback(
    (property) =>
      itemsRef.current.some((p) => p.id === property.id) ? remove(property.id) : add(property),
    [add, remove],
  );

  const applyUpdate = useCallback((property) => dispatch({ type: 'UPDATE', property }), []);

  const watchedIds = useMemo(() => new Set(state.items.map((p) => p.id)), [state.items]);

  const value = useMemo(
    () => ({ ...state, watchedIds, add, remove, toggle, applyUpdate }),
    [state, watchedIds, add, remove, toggle, applyUpdate],
  );

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlist must be used inside WatchlistProvider');
  return ctx;
}

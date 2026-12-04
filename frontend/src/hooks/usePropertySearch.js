import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { propertiesApi } from '../api/endpoints';

export const PER_PAGE = 20;

const initialState = { items: [], nextPage: 1, total: null, status: 'idle', error: null };

export function searchReducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return { ...initialState, status: 'loading' };
    case 'REQUEST':
      return { ...state, status: 'loading', error: null };
    case 'SUCCESS': {
      const { data, meta } = action;
      let items;
      if (meta.page === 1) {
        items = data;
      } else {
        // De-dupe in case a listing shifted between pages.
        const seen = new Set(state.items.map((p) => p.id));
        items = [...state.items, ...data.filter((p) => !seen.has(p.id))];
      }
      return { items, nextPage: meta.next_page, total: meta.total, status: 'ready', error: null };
    }
    case 'FAILURE':
      return { ...state, status: 'error', error: action.error };
    case 'UPDATE_PROPERTY': {
      const idx = state.items.findIndex((p) => p.id === action.property.id);
      if (idx === -1) return state;
      const items = state.items.slice();
      items[idx] = { ...items[idx], ...action.property, recentlyUpdated: true };
      return { ...state, items };
    }
    default:
      return state;
  }
}

/**
 * Infinite-scroll search state. A new filter set aborts in-flight requests and starts at page 1;
 * loadMore() appends the next page. Callbacks are stable so children can be memoised.
 */
export function usePropertySearch(filters, { perPage = PER_PAGE } = {}) {
  const [state, dispatch] = useReducer(searchReducer, initialState);
  const [reloadKey, setReloadKey] = useState(0);
  const controllerRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const fetchPage = useCallback(
    async (page) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;

      try {
        const res = await propertiesApi.search(filtersRef.current, { page, perPage, signal: controller.signal });
        if (!controller.signal.aborted) dispatch({ type: 'SUCCESS', data: res.data, meta: res.meta });
      } catch (err) {
        if (err.name === 'AbortError' || controller.signal.aborted) return;
        dispatch({ type: 'FAILURE', error: err.message });
      }
    },
    [perPage],
  );

  // filters is memoised by the caller, so this only runs when a filter really changes.
  useEffect(() => {
    dispatch({ type: 'RESET' });
    fetchPage(1);
    return () => controllerRef.current?.abort();
  }, [filters, reloadKey, fetchPage]);

  const loadMore = useCallback(() => {
    const { status, nextPage } = stateRef.current;
    if (status === 'loading' || !nextPage) return;
    dispatch({ type: 'REQUEST' });
    fetchPage(nextPage);
  }, [fetchPage]);

  const retry = useCallback(() => {
    if (stateRef.current.items.length) {
      dispatch({ type: 'REQUEST' });
      fetchPage(stateRef.current.nextPage || 1);
    } else {
      setReloadKey((k) => k + 1);
    }
  }, [fetchPage]);

  const applyUpdate = useCallback((property) => dispatch({ type: 'UPDATE_PROPERTY', property }), []);

  return {
    ...state,
    hasMore: Boolean(state.nextPage),
    isInitialLoading: state.status === 'loading' && state.items.length === 0,
    loadMore,
    retry,
    applyUpdate,
  };
}

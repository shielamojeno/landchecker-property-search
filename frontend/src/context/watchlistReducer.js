export const initialWatchlistState = { items: [], status: 'idle', error: null };

/** Watchlist items are full property objects, newest first. */
export function watchlistReducer(state, action) {
  switch (action.type) {
    case 'LOAD_START':
      return { ...state, status: 'loading', error: null };
    case 'LOAD_SUCCESS':
      return { items: action.items, status: 'ready', error: null };
    case 'LOAD_FAILURE':
      return { ...state, status: 'error', error: action.error };
    case 'ADD':
      if (state.items.some((p) => p.id === action.property.id)) return state;
      return { ...state, items: [{ ...action.property, watched: true }, ...state.items] };
    case 'REMOVE':
      return { ...state, items: state.items.filter((p) => p.id !== action.id) };
    case 'RESTORE': {
      // Roll back a failed removal at its original position.
      if (state.items.some((p) => p.id === action.property.id)) return state;
      const items = [...state.items];
      items.splice(Math.min(action.index, items.length), 0, action.property);
      return { ...state, items };
    }
    case 'UPDATE':
      if (!state.items.some((p) => p.id === action.property.id)) return state;
      return {
        ...state,
        items: state.items.map((p) => (p.id === action.property.id ? { ...p, ...action.property, watched: true } : p)),
      };
    case 'RESET':
      return initialWatchlistState;
    default:
      return state;
  }
}

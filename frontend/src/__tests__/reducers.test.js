import { initialWatchlistState, watchlistReducer } from '../context/watchlistReducer';
import { searchReducer } from '../hooks/usePropertySearch';
import { makeProperty } from './helpers';

describe('searchReducer', () => {
  const page = (ids, pageNo, next) => ({
    type: 'SUCCESS',
    data: ids.map((id) => makeProperty(id)),
    meta: { page: pageNo, next_page: next, total: 50 },
  });

  it('replaces items on page 1 and appends (de-duplicated) on later pages', () => {
    let state = searchReducer({ items: [], status: 'loading' }, page([1, 2], 1, 2));
    expect(state.items.map((p) => p.id)).toEqual([1, 2]);
    expect(state.nextPage).toBe(2);

    state = searchReducer(state, page([2, 3], 2, null));
    expect(state.items.map((p) => p.id)).toEqual([1, 2, 3]);
    expect(state.nextPage).toBeNull();
  });

  it('merges a live update into the matching item and flags it', () => {
    const state = searchReducer({ items: [makeProperty(1), makeProperty(2)] }, {
      type: 'UPDATE_PROPERTY',
      property: { id: 2, price: 1, status: 'sold' },
    });
    expect(state.items[1]).toMatchObject({ id: 2, price: 1, status: 'sold', recentlyUpdated: true, title: 'Property 2' });
  });

  it('ignores updates for properties not on screen', () => {
    const before = { items: [makeProperty(1)] };
    expect(searchReducer(before, { type: 'UPDATE_PROPERTY', property: { id: 99 } })).toBe(before);
  });
});

describe('watchlistReducer', () => {
  it('adds once, removes, and restores at the original index', () => {
    let state = watchlistReducer(initialWatchlistState, { type: 'ADD', property: makeProperty(1) });
    state = watchlistReducer(state, { type: 'ADD', property: makeProperty(2) });
    state = watchlistReducer(state, { type: 'ADD', property: makeProperty(2) });
    expect(state.items.map((p) => p.id)).toEqual([2, 1]);

    const removed = state.items[1];
    state = watchlistReducer(state, { type: 'REMOVE', id: 1 });
    expect(state.items.map((p) => p.id)).toEqual([2]);

    state = watchlistReducer(state, { type: 'RESTORE', property: removed, index: 1 });
    expect(state.items.map((p) => p.id)).toEqual([2, 1]);
  });

  it('applies live updates only to watched properties', () => {
    const state = watchlistReducer({ ...initialWatchlistState, items: [makeProperty(1)] }, {
      type: 'UPDATE',
      property: { id: 1, price: 5 },
    });
    expect(state.items[0].price).toBe(5);
    expect(watchlistReducer(state, { type: 'UPDATE', property: { id: 2 } })).toBe(state);
  });
});

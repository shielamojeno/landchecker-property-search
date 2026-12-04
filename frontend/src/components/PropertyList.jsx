import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import PropertyCard from './PropertyCard';

function SkeletonGrid() {
  return (
    <div className="grid" aria-busy="true" aria-label="Loading properties">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="card card--skeleton" />
      ))}
    </div>
  );
}

export default function PropertyList({ search, watchedIds, onToggleWatch }) {
  const { items, status, error, total, hasMore, isInitialLoading, loadMore, retry } = search;
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: hasMore && status === 'ready' });

  if (isInitialLoading) return <SkeletonGrid />;

  if (status === 'error' && items.length === 0) {
    return (
      <div className="state state--error" role="alert">
        <p>{error}</p>
        <button type="button" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  if (status === 'ready' && items.length === 0) {
    return <div className="state">No properties match these filters.</div>;
  }

  return (
    <section aria-label="Search results">
      {total != null && (
        <p className="results-count">
          {total.toLocaleString()} {total === 1 ? 'property' : 'properties'}
        </p>
      )}

      <div className="grid">
        {items.map((p) => (
          <PropertyCard key={p.id} property={p} isWatched={watchedIds.has(p.id)} onToggleWatch={onToggleWatch} />
        ))}
      </div>

      <div ref={sentinelRef} data-testid="scroll-sentinel" className="sentinel" />

      {status === 'loading' && <p className="state">Loading more…</p>}
      {status === 'error' && (
        <div className="state state--error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      )}
      {status === 'ready' && !hasMore && <p className="state state--end">You’ve reached the end.</p>}
    </section>
  );
}

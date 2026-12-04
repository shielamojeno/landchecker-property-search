import { useWatchlist } from '../context/WatchlistContext';
import { formatPrice, STATUS_LABELS } from '../utils/format';

export default function WatchlistPanel({ onClose }) {
  const { items, status, error, remove } = useWatchlist();

  return (
    <aside className="panel" aria-label="Watchlist">
      <header className="panel__header">
        <h2>Your watchlist</h2>
        <button type="button" className="link-btn" onClick={onClose} aria-label="Close watchlist">
          Close
        </button>
      </header>

      {status === 'loading' && <p className="state">Loading…</p>}
      {status === 'error' && (
        <p className="state state--error" role="alert">
          {error}
        </p>
      )}
      {status === 'ready' && items.length === 0 && (
        <p className="state">No saved properties yet. Tap ☆ Save on a listing.</p>
      )}

      <ul className="panel__list">
        {items.map((p) => (
          <li key={p.id} className="panel__item">
            <div>
              <strong>{formatPrice(p.price)}</strong>
              <span className={`badge badge--${p.status}`}>{STATUS_LABELS[p.status]}</span>
              <p>{p.title}</p>
              <small>
                {p.address}, {p.suburb}
              </small>
            </div>
            <button type="button" className="link-btn" onClick={() => remove(p.id)} aria-label={`Remove ${p.title}`}>
              Remove
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

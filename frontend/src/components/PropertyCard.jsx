import { memo } from 'react';
import { capitalize, formatPrice, STATUS_LABELS } from '../utils/format';

/**
 * Memoised: with stable onToggleWatch and a boolean isWatched, toggling one card
 * or appending a page doesn't re-render every other card.
 */
function PropertyCard({ property, isWatched, onToggleWatch }) {
  const { id, title, address, suburb, state, postcode, price, bedrooms, bathrooms, car_spaces: cars } = property;

  return (
    <article className={`card${property.recentlyUpdated ? ' card--updated' : ''}`} data-testid={`property-${id}`}>
      <div className="card__image">
        {property.image_url ? <img src={property.image_url} alt="" loading="lazy" /> : <div className="card__placeholder" />}
        <span className={`badge badge--${property.status}`}>{STATUS_LABELS[property.status] || property.status}</span>
        {property.recentlyUpdated && <span className="badge badge--live">Just updated</span>}
      </div>

      <div className="card__body">
        <div className="card__price" data-testid="price">
          {formatPrice(price)}
        </div>
        <h3 className="card__title">{title}</h3>
        <p className="card__address">
          {address}, {suburb} {state} {postcode}
        </p>
        <ul className="card__features" aria-label="Features">
          <li>{bedrooms} bed</li>
          <li>{bathrooms} bath</li>
          <li>{cars} car</li>
          <li>{capitalize(property.property_type)}</li>
        </ul>
      </div>

      <button
        type="button"
        className={`watch-btn${isWatched ? ' watch-btn--active' : ''}`}
        aria-pressed={isWatched}
        aria-label={isWatched ? `Remove ${title} from watchlist` : `Save ${title} to watchlist`}
        onClick={() => onToggleWatch(property)}
      >
        {isWatched ? '★ Saved' : '☆ Save'}
      </button>
    </article>
  );
}

export default memo(PropertyCard);

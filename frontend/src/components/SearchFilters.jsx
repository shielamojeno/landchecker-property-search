import { memo } from 'react';
import { capitalize, PROPERTY_TYPES } from '../utils/format';

const PRICE_OPTIONS = [250000, 500000, 750000, 1000000, 1500000, 2000000, 3000000];
const BEDROOM_OPTIONS = [1, 2, 3, 4, 5];

const priceLabel = (v) => (v >= 1000000 ? `$${v / 1000000}M` : `$${v / 1000}k`);

function SearchFilters({ filters, onChange, onReset }) {
  const set = (key) => (e) => onChange({ [key]: e.target.value });

  const toggleType = (type) => {
    const current = filters.propertyTypes;
    onChange({
      propertyTypes: current.includes(type) ? current.filter((t) => t !== type) : [...current, type],
    });
  };

  const priceInvalid =
    filters.minPrice && filters.maxPrice && Number(filters.minPrice) > Number(filters.maxPrice);

  return (
    <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <input
        className="filters__query"
        type="search"
        placeholder="Search suburb, address or postcode"
        aria-label="Search location"
        value={filters.query}
        onChange={set('query')}
      />

      <div className="filters__row">
        <label>
          Min price
          <select value={filters.minPrice} onChange={set('minPrice')} aria-invalid={Boolean(priceInvalid)}>
            <option value="">Any</option>
            {PRICE_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {priceLabel(p)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Max price
          <select value={filters.maxPrice} onChange={set('maxPrice')} aria-invalid={Boolean(priceInvalid)}>
            <option value="">Any</option>
            {PRICE_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {priceLabel(p)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Bedrooms
          <select value={filters.bedrooms} onChange={set('bedrooms')}>
            <option value="">Any</option>
            {BEDROOM_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}+
              </option>
            ))}
          </select>
        </label>

        <label>
          Status
          <select value={filters.status} onChange={set('status')}>
            <option value="">Any</option>
            <option value="active">For sale</option>
            <option value="under_offer">Under offer</option>
            <option value="sold">Sold</option>
          </select>
        </label>

        <label>
          Sort
          <select value={filters.sort} onChange={set('sort')}>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="bedrooms">Most bedrooms</option>
          </select>
        </label>
      </div>

      <fieldset className="filters__types">
        <legend>Property type</legend>
        {PROPERTY_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            className={`chip${filters.propertyTypes.includes(type) ? ' chip--active' : ''}`}
            aria-pressed={filters.propertyTypes.includes(type)}
            onClick={() => toggleType(type)}
          >
            {capitalize(type)}
          </button>
        ))}
        <button type="button" className="link-btn" onClick={onReset}>
          Clear filters
        </button>
      </fieldset>

      {priceInvalid && (
        <p className="field-error" role="alert">
          Min price must be less than max price.
        </p>
      )}
    </form>
  );
}

export default memo(SearchFilters);

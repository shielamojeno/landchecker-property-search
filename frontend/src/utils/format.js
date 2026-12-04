const currency = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0,
});

export const formatPrice = (value) => (value == null ? '—' : currency.format(value));

export const STATUS_LABELS = {
  active: 'For sale',
  under_offer: 'Under offer',
  sold: 'Sold',
};

export const PROPERTY_TYPES = ['house', 'apartment', 'townhouse', 'unit', 'villa', 'land'];

export const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

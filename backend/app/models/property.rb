class Property < ApplicationRecord
  TYPES    = %w[house apartment townhouse unit villa land].freeze
  STATUSES = %w[active under_offer sold].freeze

  # Changes to these attributes are pushed to clients over ActionCable.
  BROADCAST_ATTRIBUTES = %w[price status].freeze

  has_many :watchlist_items, dependent: :delete_all
  has_many :watchers, through: :watchlist_items, source: :user

  validates :title, :address, :suburb, :state, :postcode, presence: true
  validates :property_type, inclusion: { in: TYPES }
  validates :status, inclusion: { in: STATUSES }
  validates :price, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :bedrooms, :bathrooms, :car_spaces,
            numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  scope :price_at_least, ->(min) { where(price: min..) }
  scope :price_at_most,  ->(max) { where(price: ..max) }
  scope :bedrooms_at_least, ->(n) { where(bedrooms: n..) }
  scope :of_types, ->(types) { where(property_type: types) }
  scope :with_status, ->(status) { where(status: status) }
  scope :matching, lambda { |term|
    pattern = "%#{sanitize_sql_like(term)}%"
    where("properties.suburb ILIKE :p OR properties.address ILIKE :p OR properties.postcode = :exact",
          p: pattern, exact: term)
  }

  after_update_commit :broadcast_changes, if: :broadcastable_change?

  private

  def broadcastable_change?
    saved_changes.keys.intersect?(BROADCAST_ATTRIBUTES)
  end

  def broadcast_changes
    changes = saved_changes.slice(*BROADCAST_ATTRIBUTES).to_h
    PropertyChangeBroadcastJob.perform_later(id, changes)
  end
end

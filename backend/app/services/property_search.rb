# Turns request params into a filtered, sorted, paginated Property relation.
class PropertySearch
  class InvalidParams < StandardError; end

  DEFAULT_PER_PAGE = 20
  MAX_PER_PAGE = 50
  SORTS = {
    "newest"     => { created_at: :desc, id: :desc },
    "price_asc"  => { price: :asc, id: :asc },
    "price_desc" => { price: :desc, id: :desc },
    "bedrooms"   => { bedrooms: :desc, id: :desc }
  }.freeze

  attr_reader :page, :per_page

  def initialize(params = {})
    @params = params.to_h.with_indifferent_access
    @page = [@params[:page].to_i, 1].max
    @per_page = @params[:per_page].presence ? @params[:per_page].to_i.clamp(1, MAX_PER_PAGE) : DEFAULT_PER_PAGE
    validate!
  end

  def filtered
    scope = Property.all
    scope = scope.price_at_least(min_price) if min_price
    scope = scope.price_at_most(max_price) if max_price
    scope = scope.bedrooms_at_least(bedrooms) if bedrooms
    scope = scope.of_types(property_types) if property_types.any?
    scope = scope.with_status(statuses) if statuses.any?
    scope = scope.matching(query) if query
    scope
  end

  def results
    filtered.order(SORTS.fetch(sort)).limit(per_page).offset((page - 1) * per_page)
  end

  # Counting is the expensive part of offset pagination, so it is cached briefly.
  # The key includes the newest updated_at so edits invalidate it.
  def total_count
    @total_count ||= Rails.cache.fetch(count_cache_key, expires_in: 1.minute) { filtered.count }
  end

  def meta
    total_pages = (total_count.to_f / per_page).ceil
    {
      page: page,
      per_page: per_page,
      total: total_count,
      total_pages: total_pages,
      next_page: page < total_pages ? page + 1 : nil
    }
  end

  private

  def validate!
    if min_price && max_price && min_price > max_price
      raise InvalidParams, "min_price cannot be greater than max_price"
    end
    invalid_types = property_types - Property::TYPES
    raise InvalidParams, "Unknown property_type: #{invalid_types.join(', ')}" if invalid_types.any?

    invalid_statuses = statuses - Property::STATUSES
    raise InvalidParams, "Unknown status: #{invalid_statuses.join(', ')}" if invalid_statuses.any?
  end

  def min_price = integer_param(:min_price)
  def max_price = integer_param(:max_price)
  def bedrooms  = integer_param(:bedrooms)
  def query     = @params[:q].to_s.strip.presence
  def sort      = SORTS.key?(@params[:sort]) ? @params[:sort] : "newest"

  def property_types = list_param(:property_types)
  def statuses       = list_param(:status)

  def integer_param(key)
    value = @params[key]
    return nil if value.blank?
    raise InvalidParams, "#{key} must be a non-negative whole number" unless value.to_s.match?(/\A\d+\z/)

    value.to_i
  end

  # Accepts ?property_types[]=house&property_types[]=unit or ?property_types=house,unit
  def list_param(key)
    Array(@params[key]).flat_map { |v| v.to_s.split(",") }.map(&:strip).reject(&:blank?).uniq
  end

  def count_cache_key
    filters = @params.slice(:min_price, :max_price, :bedrooms, :property_types, :status, :q)
    ["property-search-count", Digest::SHA1.hexdigest(filters.to_query), Property.maximum(:updated_at)&.to_f]
  end
end

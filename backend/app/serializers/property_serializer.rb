class PropertySerializer
  FIELDS = %i[
    id title address suburb state postcode property_type status price
    bedrooms bathrooms car_spaces land_size_sqm description image_url
    created_at updated_at
  ].freeze

  def self.call(property, watched: nil)
    data = FIELDS.index_with { |field| property.public_send(field) }
    data[:latitude]  = property.latitude&.to_f
    data[:longitude] = property.longitude&.to_f
    data[:watched] = watched unless watched.nil?
    data
  end
end

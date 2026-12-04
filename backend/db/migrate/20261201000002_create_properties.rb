class CreateProperties < ActiveRecord::Migration[7.2]
  def change
    # Trigram index support for fast ILIKE '%term%' text search on suburb/address.
    enable_extension "pg_trgm"

    create_table :properties do |t|
      t.string  :title,         null: false
      t.string  :address,       null: false
      t.string  :suburb,        null: false
      t.string  :state,         null: false, limit: 3
      t.string  :postcode,      null: false, limit: 4
      t.string  :property_type, null: false
      t.string  :status,        null: false, default: "active"
      t.integer :price,         null: false
      t.integer :bedrooms,      null: false, default: 0
      t.integer :bathrooms,     null: false, default: 0
      t.integer :car_spaces,    null: false, default: 0
      t.integer :land_size_sqm
      t.decimal :latitude,  precision: 10, scale: 6
      t.decimal :longitude, precision: 10, scale: 6
      t.text    :description
      t.string  :image_url
      t.timestamps
    end

    # Single-column indexes for the individual range/equality filters.
    add_index :properties, :price
    add_index :properties, :bedrooms
    add_index :properties, :property_type

    # Composite index for the most common query shape:
    # WHERE status = ? AND property_type IN (...) ORDER BY/RANGE price
    add_index :properties, %i[status property_type price]

    # Default sort (newest first) with status filter.
    add_index :properties, %i[status created_at]

    # Text search.
    add_index :properties, :suburb,  using: :gin, opclass: :gin_trgm_ops
    add_index :properties, :address, using: :gin, opclass: :gin_trgm_ops
    add_index :properties, :postcode

    add_check_constraint :properties, "price >= 0",    name: "properties_price_non_negative"
    add_check_constraint :properties, "bedrooms >= 0", name: "properties_bedrooms_non_negative"
  end
end

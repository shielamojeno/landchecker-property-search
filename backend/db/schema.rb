# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[7.2].define(version: 2026_12_01_000003) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_trgm"
  enable_extension "plpgsql"

  create_table "properties", force: :cascade do |t|
    t.string "title", null: false
    t.string "address", null: false
    t.string "suburb", null: false
    t.string "state", limit: 3, null: false
    t.string "postcode", limit: 4, null: false
    t.string "property_type", null: false
    t.string "status", default: "active", null: false
    t.integer "price", null: false
    t.integer "bedrooms", default: 0, null: false
    t.integer "bathrooms", default: 0, null: false
    t.integer "car_spaces", default: 0, null: false
    t.integer "land_size_sqm"
    t.decimal "latitude", precision: 10, scale: 6
    t.decimal "longitude", precision: 10, scale: 6
    t.text "description"
    t.string "image_url"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["address"], name: "index_properties_on_address", opclass: :gin_trgm_ops, using: :gin
    t.index ["bedrooms"], name: "index_properties_on_bedrooms"
    t.index ["postcode"], name: "index_properties_on_postcode"
    t.index ["price"], name: "index_properties_on_price"
    t.index ["property_type"], name: "index_properties_on_property_type"
    t.index ["status", "created_at"], name: "index_properties_on_status_and_created_at"
    t.index ["status", "property_type", "price"], name: "index_properties_on_status_and_property_type_and_price"
    t.index ["suburb"], name: "index_properties_on_suburb", opclass: :gin_trgm_ops, using: :gin
    t.check_constraint "bedrooms >= 0", name: "properties_bedrooms_non_negative"
    t.check_constraint "price >= 0", name: "properties_price_non_negative"
  end

  create_table "users", force: :cascade do |t|
    t.string "name"
    t.string "email", null: false
    t.string "password_digest", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  create_table "watchlist_items", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "property_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["property_id"], name: "index_watchlist_items_on_property_id"
    t.index ["user_id", "created_at"], name: "index_watchlist_items_on_user_id_and_created_at"
    t.index ["user_id", "property_id"], name: "index_watchlist_items_on_user_id_and_property_id", unique: true
  end

  add_foreign_key "watchlist_items", "properties", on_delete: :cascade
  add_foreign_key "watchlist_items", "users", on_delete: :cascade
end

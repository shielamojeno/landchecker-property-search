class CreateWatchlistItems < ActiveRecord::Migration[7.2]
  def change
    create_table :watchlist_items do |t|
      t.references :user,     null: false, foreign_key: { on_delete: :cascade }, index: false
      t.references :property, null: false, foreign_key: { on_delete: :cascade }
      t.timestamps
    end

    # Enforces one entry per user/property and doubles as the user_id lookup index.
    add_index :watchlist_items, %i[user_id property_id], unique: true
    add_index :watchlist_items, %i[user_id created_at]
  end
end

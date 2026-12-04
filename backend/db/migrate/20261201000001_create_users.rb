class CreateUsers < ActiveRecord::Migration[7.2]
  def change
    create_table :users do |t|
      t.string :name
      t.string :email, null: false
      t.string :password_digest, null: false
      t.timestamps
    end

    # Emails are normalised to lowercase in the model, so a plain unique index is enough.
    add_index :users, :email, unique: true
  end
end

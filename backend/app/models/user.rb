class User < ApplicationRecord
  has_secure_password

  has_many :watchlist_items, dependent: :delete_all
  has_many :watched_properties, through: :watchlist_items, source: :property

  normalizes :email, with: ->(email) { email.to_s.strip.downcase }

  validates :email, presence: true,
                    uniqueness: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, allow_nil: true
  validates :name, length: { maximum: 100 }
end

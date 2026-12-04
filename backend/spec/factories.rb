FactoryBot.define do
  factory :user do
    sequence(:email) { |n| "user#{n}@example.com" }
    name { "Test User" }
    password { "password123" }
  end

  factory :property do
    sequence(:title) { |n| "Property #{n}" }
    address { "1 Example St" }
    suburb { "Richmond" }
    state { "VIC" }
    postcode { "3121" }
    property_type { "house" }
    status { "active" }
    price { 750_000 }
    bedrooms { 3 }
    bathrooms { 2 }
    car_spaces { 1 }
  end

  factory :watchlist_item do
    user
    property
  end
end

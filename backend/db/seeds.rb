# Deterministic sample data: 500 Melbourne/Sydney/Brisbane listings + a demo user.
# Run with: bin/rails db:seed   (safe to re-run; it resets properties)

rng = Random.new(42)

SUBURBS = [
  ["Richmond", "VIC", "3121", -37.8230, 144.9980], ["Fitzroy", "VIC", "3065", -37.7980, 144.9780],
  ["Brunswick", "VIC", "3056", -37.7670, 144.9620], ["St Kilda", "VIC", "3182", -37.8670, 144.9800],
  ["Hawthorn", "VIC", "3122", -37.8220, 145.0350], ["Footscray", "VIC", "3011", -37.8000, 144.9000],
  ["Box Hill", "VIC", "3128", -37.8190, 145.1220], ["Geelong", "VIC", "3220", -38.1490, 144.3600],
  ["Bondi", "NSW", "2026", -33.8910, 151.2770], ["Parramatta", "NSW", "2150", -33.8150, 151.0010],
  ["Newtown", "NSW", "2042", -33.8970, 151.1790], ["Manly", "NSW", "2095", -33.7970, 151.2850],
  ["Chatswood", "NSW", "2067", -33.7970, 151.1830], ["New Farm", "QLD", "4005", -27.4670, 153.0500],
  ["Paddington", "QLD", "4064", -27.4600, 153.0000], ["Southport", "QLD", "4215", -27.9670, 153.4000]
].freeze

STREETS = %w[High Station Church Queen King Victoria Albert Park George Railway Smith Johnston Elizabeth Chapel].freeze
STREET_TYPES = %w[St Rd Ave Pde Cres Ct].freeze

# [type, bedroom range, base price range]
TYPE_PROFILES = {
  "house"     => [2..6, 750_000..3_200_000],
  "apartment" => [1..3, 380_000..1_400_000],
  "townhouse" => [2..4, 650_000..1_800_000],
  "unit"      => [1..3, 350_000..900_000],
  "villa"     => [2..4, 550_000..1_200_000],
  "land"      => [0..0, 250_000..1_500_000]
}.freeze

ADJECTIVES = ["Renovated", "Light-filled", "Spacious", "Character", "Modern", "Family-sized", "Low-maintenance", "Elevated"].freeze

puts "Resetting properties..."
WatchlistItem.delete_all
Property.delete_all

now = Time.current
rows = Array.new(500) do |i|
  suburb, state, postcode, lat, lng = SUBURBS.sample(random: rng)
  type = TYPE_PROFILES.keys.sample(random: rng)
  bedroom_range, price_range = TYPE_PROFILES[type]
  bedrooms = rng.rand(bedroom_range)
  price = (rng.rand(price_range) / 5_000) * 5_000
  street_no = rng.rand(1..250)
  street = "#{STREETS.sample(random: rng)} #{STREET_TYPES.sample(random: rng)}"
  address = type.in?(%w[apartment unit]) ? "#{rng.rand(1..40)}/#{street_no} #{street}" : "#{street_no} #{street}"
  status = rng.rand < 0.85 ? "active" : %w[under_offer sold].sample(random: rng)
  created = now - rng.rand(0..90).days - rng.rand(0..86_400).seconds

  {
    title: type == "land" ? "#{rng.rand(300..1200)}m² vacant block in #{suburb}" :
                            "#{ADJECTIVES.sample(random: rng)} #{bedrooms}-bed #{type} in #{suburb}",
    address: address,
    suburb: suburb,
    state: state,
    postcode: postcode,
    property_type: type,
    status: status,
    price: price,
    bedrooms: bedrooms,
    bathrooms: type == "land" ? 0 : [1, bedrooms - rng.rand(0..1)].max,
    car_spaces: type == "land" ? 0 : rng.rand(0..3),
    land_size_sqm: type.in?(%w[apartment unit]) ? nil : rng.rand(120..900),
    latitude: (lat + rng.rand(-0.01..0.01)).round(6),
    longitude: (lng + rng.rand(-0.01..0.01)).round(6),
    description: "A #{type} with #{bedrooms} bedrooms close to transport, shops and parks in #{suburb}.",
    image_url: "https://picsum.photos/seed/landchecker-#{i}/640/400",
    created_at: created,
    updated_at: created
  }
end

Property.insert_all!(rows)
puts "Created #{Property.count} properties"

demo = User.find_or_initialize_by(email: "demo@example.com")
demo.update!(name: "Demo User", password: "password123")
puts "Demo login: demo@example.com / password123"

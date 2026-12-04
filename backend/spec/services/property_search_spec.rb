require "rails_helper"

RSpec.describe PropertySearch do
  let!(:cheap_unit)   { create(:property, property_type: "unit", price: 400_000, bedrooms: 1, suburb: "Fitzroy") }
  let!(:mid_house)    { create(:property, property_type: "house", price: 900_000, bedrooms: 3, suburb: "Richmond") }
  let!(:big_house)    { create(:property, property_type: "house", price: 2_000_000, bedrooms: 5, suburb: "Hawthorn") }
  let!(:sold_town)    { create(:property, property_type: "townhouse", price: 1_100_000, bedrooms: 3, status: "sold", suburb: "Brunswick") }

  def ids(params) = described_class.new(params).results.map(&:id)

  it "filters by price range (inclusive)" do
    expect(ids(min_price: "400000", max_price: "900000")).to contain_exactly(cheap_unit.id, mid_house.id)
  end

  it "filters by minimum bedrooms" do
    expect(ids(bedrooms: "3")).to contain_exactly(mid_house.id, big_house.id, sold_town.id)
  end

  it "filters by one or more property types (array or comma list)" do
    expect(ids(property_types: %w[unit townhouse])).to contain_exactly(cheap_unit.id, sold_town.id)
    expect(ids(property_types: "unit,townhouse")).to contain_exactly(cheap_unit.id, sold_town.id)
  end

  it "filters by status" do
    expect(ids(status: "sold")).to eq([sold_town.id])
  end

  it "matches suburb text case-insensitively" do
    expect(ids(q: "rich")).to eq([mid_house.id])
  end

  it "sorts by price" do
    expect(ids(sort: "price_asc").first).to eq(cheap_unit.id)
    expect(ids(sort: "price_desc").first).to eq(big_house.id)
  end

  it "paginates and reports meta" do
    search = described_class.new(per_page: "3", page: "2", sort: "price_asc")
    expect(search.results.map(&:id)).to eq([big_house.id])
    expect(search.meta).to include(page: 2, per_page: 3, total: 4, total_pages: 2, next_page: nil)
  end

  it "caps per_page" do
    expect(described_class.new(per_page: "500").per_page).to eq(PropertySearch::MAX_PER_PAGE)
  end

  it "rejects an inverted price range" do
    expect { described_class.new(min_price: "10", max_price: "5") }.to raise_error(PropertySearch::InvalidParams)
  end

  it "rejects non-numeric prices and unknown types" do
    expect { described_class.new(min_price: "abc") }.to raise_error(PropertySearch::InvalidParams)
    expect { described_class.new(property_types: ["castle"]) }.to raise_error(PropertySearch::InvalidParams)
  end
end

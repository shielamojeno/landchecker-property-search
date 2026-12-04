require "rails_helper"

RSpec.describe "Properties API" do
  let(:user) { create(:user) }

  describe "GET /api/v1/properties" do
    before { create_list(:property, 5) }

    it "returns a page of results with pagination meta" do
      get "/api/v1/properties", params: { per_page: 2 }

      expect(response).to have_http_status(:ok)
      expect(json["data"].size).to eq(2)
      expect(json["meta"]).to include("page" => 1, "per_page" => 2, "total" => 5, "total_pages" => 3, "next_page" => 2)
    end

    it "applies filters" do
      apartment = create(:property, property_type: "apartment", price: 500_000, bedrooms: 2)

      get "/api/v1/properties", params: { property_types: ["apartment"], max_price: 600_000, bedrooms: 2 }

      expect(json["data"].map { |p| p["id"] }).to eq([apartment.id])
    end

    it "marks watched properties for a signed-in user" do
      watched = Property.first
      create(:watchlist_item, user: user, property: watched)

      get "/api/v1/properties", headers: auth_headers(user)

      flags = json["data"].to_h { |p| [p["id"], p["watched"]] }
      expect(flags[watched.id]).to be(true)
      expect(flags.values.count(true)).to eq(1)
    end

    it "does not grow queries with page size (no N+1)" do
      create_list(:watchlist_item, 3, user: user)

      small = count_queries { get "/api/v1/properties", params: { per_page: 2 }, headers: auth_headers(user) }
      large = count_queries { get "/api/v1/properties", params: { per_page: 8 }, headers: auth_headers(user) }

      expect(large).to eq(small)
    end

    it "returns 422 for invalid filters" do
      get "/api/v1/properties", params: { min_price: 900, max_price: 100 }

      expect(response).to have_http_status(422)
      expect(json.dig("error", "message")).to match(/min_price/)
    end
  end

  describe "GET /api/v1/properties/:id" do
    let(:property) { create(:property) }

    it "returns the property" do
      get "/api/v1/properties/#{property.id}"
      expect(json.dig("data", "id")).to eq(property.id)
    end

    it "returns 404 for an unknown id" do
      get "/api/v1/properties/0"
      expect(response).to have_http_status(:not_found)
      expect(json.dig("error", "message")).to eq("Property not found")
    end

    it "returns 304 when the ETag matches (HTTP caching)" do
      get "/api/v1/properties/#{property.id}"
      etag = response.headers["ETag"]

      get "/api/v1/properties/#{property.id}", headers: { "If-None-Match" => etag }
      expect(response).to have_http_status(:not_modified)
    end
  end
end

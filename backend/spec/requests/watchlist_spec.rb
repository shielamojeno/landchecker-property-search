require "rails_helper"

RSpec.describe "Watchlist API" do
  let(:user) { create(:user) }
  let(:property) { create(:property) }

  it "requires authentication" do
    get "/api/v1/watchlist"
    expect(response).to have_http_status(:unauthorized)

    post "/api/v1/watchlist", params: { property_id: property.id }, as: :json
    expect(response).to have_http_status(:unauthorized)
  end

  describe "POST /api/v1/watchlist" do
    it "adds a property" do
      expect do
        post "/api/v1/watchlist", params: { property_id: property.id }, headers: auth_headers(user), as: :json
      end.to change(user.watchlist_items, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(json.dig("data", "watched")).to be(true)
    end

    it "is idempotent" do
      create(:watchlist_item, user: user, property: property)

      expect do
        post "/api/v1/watchlist", params: { property_id: property.id }, headers: auth_headers(user), as: :json
      end.not_to change(WatchlistItem, :count)

      expect(response).to have_http_status(:ok)
    end

    it "returns 404 for an unknown property" do
      post "/api/v1/watchlist", params: { property_id: 0 }, headers: auth_headers(user), as: :json
      expect(response).to have_http_status(:not_found)
    end

    it "returns 400 when property_id is missing" do
      post "/api/v1/watchlist", params: {}, headers: auth_headers(user), as: :json
      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "GET /api/v1/watchlist" do
    it "lists only the current user's properties, newest first, without N+1" do
      older = create(:watchlist_item, user: user, created_at: 2.days.ago).property
      newer = create(:watchlist_item, user: user, created_at: 1.day.ago).property
      create(:watchlist_item) # someone else's

      get "/api/v1/watchlist", headers: auth_headers(user)
      expect(json["data"].map { |p| p["id"] }).to eq([newer.id, older.id])

      create_list(:watchlist_item, 5, user: user)
      queries = count_queries { get "/api/v1/watchlist", headers: auth_headers(user) }
      expect(queries).to be <= 3 # user lookup + items + properties
    end
  end

  describe "DELETE /api/v1/watchlist/:property_id" do
    it "removes the property" do
      create(:watchlist_item, user: user, property: property)

      delete "/api/v1/watchlist/#{property.id}", headers: auth_headers(user)

      expect(response).to have_http_status(:no_content)
      expect(user.watchlist_items.reload).to be_empty
    end

    it "returns 404 if the property is not on the watchlist" do
      delete "/api/v1/watchlist/#{property.id}", headers: auth_headers(user)
      expect(response).to have_http_status(:not_found)
    end
  end
end

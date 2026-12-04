require "rails_helper"

RSpec.describe "Auth API" do
  describe "POST /api/v1/auth/register" do
    it "creates a user and returns a token" do
      post "/api/v1/auth/register", params: { name: "Jane", email: "jane@example.com", password: "password123" }, as: :json

      expect(response).to have_http_status(:created)
      expect(json["token"]).to be_present
      expect(json.dig("user", "email")).to eq("jane@example.com")
      expect(json["user"]).not_to have_key("password_digest")
    end

    it "returns 422 with field errors for invalid input" do
      post "/api/v1/auth/register", params: { email: "bad", password: "x" }, as: :json

      expect(response).to have_http_status(422)
      expect(json.dig("error", "details")).to include("email", "password")
    end
  end

  describe "POST /api/v1/auth/login" do
    let!(:user) { create(:user, email: "jane@example.com", password: "password123") }

    it "returns a token for valid credentials (email is case-insensitive)" do
      post "/api/v1/auth/login", params: { email: "JANE@example.com", password: "password123" }, as: :json

      expect(response).to have_http_status(:ok)
      expect(JsonWebToken.decode(json["token"])[:sub]).to eq(user.id.to_s)
    end

    it "returns 401 for a wrong password" do
      post "/api/v1/auth/login", params: { email: "jane@example.com", password: "nope" }, as: :json

      expect(response).to have_http_status(:unauthorized)
      expect(json.dig("error", "message")).to eq("Invalid email or password")
    end

    it "returns 400 when params are missing" do
      post "/api/v1/auth/login", params: { email: "jane@example.com" }, as: :json
      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "GET /api/v1/auth/me" do
    let(:user) { create(:user) }

    it "returns the current user with a valid token" do
      get "/api/v1/auth/me", headers: auth_headers(user)
      expect(response).to have_http_status(:ok)
      expect(json.dig("user", "id")).to eq(user.id)
    end

    it "returns 401 without a token" do
      get "/api/v1/auth/me"
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns 401 with an expired token" do
      token = JsonWebToken.encode({ sub: user.id.to_s }, expires_at: 1.minute.ago)
      get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{token}" }
      expect(response).to have_http_status(:unauthorized)
    end
  end
end

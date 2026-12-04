require "rails_helper"

RSpec.describe "Rate limiting" do
  around do |example|
    original_store = Rack::Attack.cache.store
    Rack::Attack.cache.store = ActiveSupport::Cache::MemoryStore.new
    Rack::Attack.enabled = true
    example.run
  ensure
    Rack::Attack.enabled = false
    Rack::Attack.cache.store = original_store
  end

  it "throttles repeated login attempts with a 429 JSON response" do
    5.times do
      post "/api/v1/auth/login", params: { email: "x@example.com", password: "wrong" }, as: :json
      expect(response).to have_http_status(:unauthorized)
    end

    post "/api/v1/auth/login", params: { email: "x@example.com", password: "wrong" }, as: :json

    expect(response).to have_http_status(:too_many_requests)
    expect(response.headers["retry-after"]).to be_present
    expect(JSON.parse(response.body).dig("error", "status")).to eq(429)
  end
end

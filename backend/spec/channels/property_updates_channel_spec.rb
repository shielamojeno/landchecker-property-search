require "rails_helper"

RSpec.describe PropertyUpdatesChannel do
  it "streams public updates for anonymous users" do
    stub_connection current_user: nil
    subscribe

    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_from(described_class::PUBLIC_STREAM)
  end

  it "also streams the personal watchlist feed for signed-in users" do
    user = create(:user)
    stub_connection current_user: user
    subscribe

    expect(subscription).to have_stream_from(described_class::PUBLIC_STREAM)
    expect(subscription).to have_stream_from("watchlist:user_#{user.id}")
  end
end

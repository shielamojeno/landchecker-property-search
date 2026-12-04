require "rails_helper"

RSpec.describe PropertyChangeBroadcastJob do
  let(:property) { create(:property, price: 750_000) }
  let(:watcher) { create(:user) }
  let(:bystander) { create(:user) }
  let(:changes) { { "price" => [800_000, 750_000] } }

  before { create(:watchlist_item, user: watcher, property: property) }

  it "broadcasts to the public stream" do
    expect { described_class.perform_now(property.id, changes) }
      .to have_broadcasted_to(PropertyUpdatesChannel::PUBLIC_STREAM)
      .with(hash_including("type" => "property_updated"))
  end

  it "notifies each watcher with a readable message" do
    expect { described_class.perform_now(property.id, changes) }
      .to have_broadcasted_to(PropertyUpdatesChannel.user_stream(watcher))
      .with(hash_including(
        "type" => "watched_property_changed",
        "message" => "Price changed from $800,000 to $750,000"
      ))
  end

  it "does not notify users who are not watching" do
    expect { described_class.perform_now(property.id, changes) }
      .not_to have_broadcasted_to(PropertyUpdatesChannel.user_stream(bystander))
  end

  it "describes status changes" do
    expect(described_class.describe("status" => %w[active under_offer])).to eq("Status changed to under offer")
  end

  it "does nothing for a deleted property" do
    expect { described_class.perform_now(0, changes) }
      .not_to have_broadcasted_to(PropertyUpdatesChannel::PUBLIC_STREAM)
  end
end

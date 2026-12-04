require "rails_helper"

RSpec.describe Property do
  describe "validations" do
    it "is valid with factory defaults" do
      expect(build(:property)).to be_valid
    end

    it "rejects unknown property types and statuses" do
      expect(build(:property, property_type: "castle")).not_to be_valid
      expect(build(:property, status: "gone")).not_to be_valid
    end

    it "rejects negative prices" do
      expect(build(:property, price: -1)).not_to be_valid
    end
  end

  describe "change broadcasting" do
    let!(:property) { create(:property, price: 800_000) }

    it "enqueues a broadcast when the price changes" do
      expect { property.update!(price: 750_000) }
        .to have_enqueued_job(PropertyChangeBroadcastJob)
        .with(property.id, { "price" => [800_000, 750_000] })
    end

    it "enqueues a broadcast when the status changes" do
      expect { property.update!(status: "sold") }
        .to have_enqueued_job(PropertyChangeBroadcastJob)
        .with(property.id, { "status" => %w[active sold] })
    end

    it "does not broadcast for unrelated edits" do
      expect { property.update!(title: "New title") }.not_to have_enqueued_job(PropertyChangeBroadcastJob)
    end
  end
end

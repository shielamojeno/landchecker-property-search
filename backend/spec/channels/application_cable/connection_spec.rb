require "rails_helper"

RSpec.describe ApplicationCable::Connection, type: :channel do
  let(:user) { create(:user) }

  it "identifies the user from a valid token" do
    connect "/cable", params: { token: JsonWebToken.for_user(user) }
    expect(connection.current_user).to eq(user)
  end

  it "allows anonymous connections" do
    connect "/cable"
    expect(connection.current_user).to be_nil
  end

  it "rejects an invalid token" do
    expect { connect "/cable", params: { token: "garbage" } }.to have_rejected_connection
  end
end

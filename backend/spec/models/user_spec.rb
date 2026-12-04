require "rails_helper"

RSpec.describe User do
  it "normalises email to lowercase without whitespace" do
    user = create(:user, email: "  Jane@Example.COM ")
    expect(user.email).to eq("jane@example.com")
  end

  it "rejects duplicate emails regardless of case" do
    create(:user, email: "jane@example.com")
    dup = build(:user, email: "JANE@example.com")
    expect(dup).not_to be_valid
    expect(dup.errors[:email]).to include("has already been taken")
  end

  it "requires a password of at least 8 characters" do
    user = build(:user, password: "short")
    expect(user).not_to be_valid
    expect(user.errors[:password]).to be_present
  end

  it "rejects malformed emails" do
    expect(build(:user, email: "not-an-email")).not_to be_valid
  end
end

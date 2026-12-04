class PropertyUpdatesChannel < ApplicationCable::Channel
  PUBLIC_STREAM = "properties:updates".freeze

  def self.user_stream(user_or_id)
    id = user_or_id.respond_to?(:id) ? user_or_id.id : user_or_id
    "watchlist:user_#{id}"
  end

  def subscribed
    stream_from PUBLIC_STREAM
    stream_from self.class.user_stream(current_user) if current_user
  end
end

# Pushes a property's price/status change to:
#  * everyone viewing search results (public stream) so cards update live
#  * each user watching the property (private stream) so they get a notification
class PropertyChangeBroadcastJob < ApplicationJob
  queue_as :default

  def perform(property_id, changes)
    property = Property.find_by(id: property_id)
    return unless property

    data = PropertySerializer.call(property)
    message = self.class.describe(changes)

    ActionCable.server.broadcast(
      PropertyUpdatesChannel::PUBLIC_STREAM,
      { type: "property_updated", property: data, changes: changes }
    )

    property.watchlist_items.pluck(:user_id).each do |user_id|
      ActionCable.server.broadcast(
        PropertyUpdatesChannel.user_stream(user_id),
        { type: "watched_property_changed", property: data, changes: changes, message: message }
      )
    end
  end

  def self.describe(changes)
    parts = []
    if (price = changes["price"])
      from, to = price.map { |v| ActiveSupport::NumberHelper.number_to_currency(v, precision: 0) }
      parts << "price changed from #{from} to #{to}"
    end
    parts << "status changed to #{changes['status'].last.to_s.humanize.downcase}" if changes["status"]
    parts.join(" and ").upcase_first
  end
end

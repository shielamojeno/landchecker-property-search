namespace :demo do
  desc <<~DESC
    Simulate a listing change to test real-time updates.
      bin/rails "demo:change"            -> 5% price drop on your most recently watched property
      bin/rails "demo:change[42]"        -> 5% price drop on property 42
      bin/rails "demo:change[42,sold]"   -> mark property 42 as sold
      bin/rails "demo:change[42,under_offer]"
  DESC
  task :change, %i[id kind] => :environment do |_, args|
    property =
      if args[:id].present?
        Property.find(args[:id])
      else
        WatchlistItem.order(created_at: :desc).first&.property || Property.order(:id).first
      end
    abort "No properties found. Run bin/rails db:seed first." unless property

    case args[:kind]
    when "sold", "under_offer", "active"
      property.update!(status: args[:kind])
    else
      property.update!(price: (property.price * 0.95 / 1000).round * 1000)
    end

    puts "Updated ##{property.id} #{property.title}: price=#{property.price} status=#{property.status}"
    puts "Watchers notified: #{property.watchlist_items.count}"
  end
end

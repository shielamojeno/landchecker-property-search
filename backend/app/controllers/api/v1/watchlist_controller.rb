module Api
  module V1
    class WatchlistController < ApplicationController
      # GET /api/v1/watchlist
      def index
        items = current_user.watchlist_items.includes(:property).order(created_at: :desc)

        render json: {
          data: items.map { |item| serialize(item) }
        }
      end

      # POST /api/v1/watchlist  { property_id }
      # Idempotent: adding an already-watched property returns the existing entry.
      def create
        property = Property.find(params.require(:property_id))
        item = find_or_create_item(property)

        render json: { data: serialize(item) }, status: item.previously_new_record? ? :created : :ok
      end

      # DELETE /api/v1/watchlist/:property_id
      def destroy
        current_user.watchlist_items.find_by!(property_id: params[:property_id]).destroy!
        head :no_content
      end

      private

      # The unique index guards against a race between two concurrent requests.
      def find_or_create_item(property)
        current_user.watchlist_items.find_or_create_by!(property: property)
      rescue ActiveRecord::RecordNotUnique
        current_user.watchlist_items.find_by!(property: property)
      end

      def serialize(item)
        PropertySerializer.call(item.property, watched: true).merge(watched_at: item.created_at)
      end
    end
  end
end

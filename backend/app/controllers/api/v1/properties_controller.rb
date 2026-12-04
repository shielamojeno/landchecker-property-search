module Api
  module V1
    class PropertiesController < ApplicationController
      # Search is public; when a token is present the results include `watched` flags.
      skip_before_action :authenticate_user!

      # GET /api/v1/properties?q=&min_price=&max_price=&bedrooms=&property_types[]=&status=&sort=&page=&per_page=
      def index
        search = PropertySearch.new(search_params)
        properties = search.results.to_a
        watched_ids = watched_ids_for(properties.map(&:id))

        render json: {
          data: properties.map { |p| PropertySerializer.call(p, watched: watched_ids.include?(p.id)) },
          meta: search.meta
        }
      end

      # GET /api/v1/properties/:id  (supports ETag / If-None-Match)
      def show
        property = Property.find(params[:id])
        watched = watched_ids_for([property.id]).include?(property.id)

        if stale?(etag: [property, current_user&.id, watched], last_modified: property.updated_at)
          render json: { data: PropertySerializer.call(property, watched: watched) }
        end
      end

      private

      def search_params
        params.permit(:q, :min_price, :max_price, :bedrooms, :sort, :page, :per_page,
                      :property_types, :status, property_types: [], status: [])
      end

      # One query for all watched flags on the page (avoids N+1).
      def watched_ids_for(property_ids)
        return Set.new unless current_user && property_ids.any?

        current_user.watchlist_items.where(property_id: property_ids).pluck(:property_id).to_set
      end
    end
  end
end

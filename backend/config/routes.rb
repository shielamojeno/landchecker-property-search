Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      post "auth/register", to: "auth#register"
      post "auth/login",    to: "auth#login"
      get  "auth/me",       to: "auth#me"

      resources :properties, only: %i[index show]

      # /api/v1/watchlist            GET (list), POST (add { property_id })
      # /api/v1/watchlist/:property_id DELETE (remove)
      resources :watchlist, only: %i[index create destroy],
                            param: :property_id, controller: "watchlist"
    end
  end

  get "up" => "rails/health#show", as: :rails_health_check

  mount ActionCable.server => "/cable"
end

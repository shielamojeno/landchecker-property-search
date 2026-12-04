require_relative "boot"

require "rails"
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
require "action_controller/railtie"
require "action_cable/engine"

Bundler.require(*Rails.groups)

module LandcheckerApi
  class Application < Rails::Application
    config.load_defaults 7.2
    config.autoload_lib(ignore: %w[tasks])

    config.api_only = true
    config.time_zone = "UTC"

    config.generators do |g|
      g.test_framework :rspec
    end
  end
end

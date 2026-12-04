require "active_support/core_ext/integer/time"

Rails.application.configure do
  config.enable_reloading = true
  config.eager_load = false
  config.consider_all_requests_local = true
  config.server_timing = true

  # Redis-backed cache (search counts, Rack::Attack counters).
  config.cache_store = :redis_cache_store, {
    url: ENV.fetch("REDIS_URL", "redis://localhost:6379/1"),
    namespace: "landchecker-cache"
  }

  # Run jobs immediately so broadcasts fire even from `rails console` / rake.
  config.active_job.queue_adapter = :inline

  config.action_cable.allowed_request_origins = [
    %r{\Ahttps?://(localhost|127\.0\.0\.1)(:\d+)?\z}
  ]

  config.active_support.deprecation = :log
  config.active_record.migration_error = :page_load
  config.active_record.verbose_query_logs = true
  config.action_controller.raise_on_missing_callback_actions = true
end

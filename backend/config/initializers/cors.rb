# The Vite dev server proxies /api and /cable, so CORS is only needed when the
# frontend is served from a different origin (e.g. a deployed build).
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*ENV.fetch("CORS_ORIGINS", "http://localhost:5173").split(","))

    resource "*",
             headers: :any,
             expose: %w[ETag],
             methods: %i[get post put patch delete options head]
  end
end

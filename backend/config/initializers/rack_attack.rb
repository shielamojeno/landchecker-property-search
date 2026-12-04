class Rack::Attack
  # General API throttle: 300 requests per 5 minutes per IP.
  throttle("api/ip", limit: 300, period: 5.minutes) do |req|
    req.ip if req.path.start_with?("/api")
  end

  # Brute-force protection on login: 5 attempts per 20 seconds per IP.
  throttle("logins/ip", limit: 5, period: 20.seconds) do |req|
    req.ip if req.post? && req.path == "/api/v1/auth/login"
  end

  self.throttled_responder = lambda do |request|
    match = request.env["rack.attack.match_data"] || {}
    period = match[:period].to_i
    retry_after = period.positive? ? (period - (Time.now.to_i % period)) : 60

    [
      429,
      { "content-type" => "application/json", "retry-after" => retry_after.to_s },
      [{ error: { status: 429, message: "Too many requests. Retry in #{retry_after}s." } }.to_json]
    ]
  end
end

# Off in tests by default; the rate-limit spec switches it on explicitly.
Rack::Attack.enabled = !Rails.env.test?

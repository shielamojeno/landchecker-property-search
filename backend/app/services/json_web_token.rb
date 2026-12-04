class JsonWebToken
  class DecodeError < StandardError; end

  ALGORITHM = "HS256".freeze
  DEFAULT_TTL = 24.hours

  class << self
    def encode(payload, expires_at: DEFAULT_TTL.from_now)
      JWT.encode(payload.merge(exp: expires_at.to_i), secret, ALGORITHM)
    end

    def decode(token)
      body, = JWT.decode(token, secret, true, algorithm: ALGORITHM)
      body.with_indifferent_access
    rescue JWT::DecodeError => e # includes ExpiredSignature and VerificationError
      raise DecodeError, e.message
    end

    def for_user(user)
      encode({ sub: user.id.to_s })
    end

    private

    def secret
      Rails.application.secret_key_base
    end
  end
end

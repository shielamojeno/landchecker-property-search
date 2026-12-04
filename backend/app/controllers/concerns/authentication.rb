# Stateless JWT auth via "Authorization: Bearer <token>".
# Every action requires a user unless the controller skips :authenticate_user!.
module Authentication
  extend ActiveSupport::Concern

  included do
    before_action :authenticate_user!
  end

  private

  def current_user
    return @current_user if defined?(@current_user)

    @current_user = user_from_token
  end

  def authenticate_user!
    render_error(401, "Authentication required") unless current_user
  end

  def user_from_token
    token = bearer_token
    return nil unless token

    User.find_by(id: JsonWebToken.decode(token)[:sub])
  rescue JsonWebToken::DecodeError
    nil
  end

  def bearer_token
    scheme, token = request.authorization.to_s.split(" ", 2)
    token if scheme == "Bearer" && token.present?
  end
end

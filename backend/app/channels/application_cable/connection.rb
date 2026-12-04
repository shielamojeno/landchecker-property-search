module ApplicationCable
  # WebSockets can't send custom headers from the browser, so the JWT is passed
  # as ?token=. Anonymous connections are allowed (public updates only);
  # an invalid or expired token is rejected.
  class Connection < ActionCable::Connection::Base
    identified_by :current_user

    def connect
      self.current_user = find_user
    end

    private

    def find_user
      token = request.params[:token]
      return nil if token.blank?

      User.find_by(id: JsonWebToken.decode(token)[:sub]) || reject_unauthorized_connection
    rescue JsonWebToken::DecodeError
      reject_unauthorized_connection
    end
  end
end

module Api
  module V1
    class AuthController < ApplicationController
      skip_before_action :authenticate_user!, only: %i[register login]

      # POST /api/v1/auth/register  { name, email, password }
      def register
        user = User.create!(params.permit(:name, :email, :password))
        render json: auth_payload(user), status: :created
      end

      # POST /api/v1/auth/login  { email, password }
      def login
        email = params.require(:email).to_s.strip.downcase
        password = params.require(:password)
        user = User.find_by(email: email)

        if user&.authenticate(password)
          render json: auth_payload(user)
        else
          render_error(401, "Invalid email or password")
        end
      end

      # GET /api/v1/auth/me
      def me
        render json: { user: UserSerializer.call(current_user) }
      end

      private

      def auth_payload(user)
        { token: JsonWebToken.for_user(user), user: UserSerializer.call(user) }
      end
    end
  end
end

# Consistent JSON error envelope: { error: { status:, message:, details: } }
module ErrorHandling
  extend ActiveSupport::Concern

  included do
    rescue_from ActiveRecord::RecordNotFound do |e|
      render_error(404, "#{e.model || 'Record'} not found")
    end

    rescue_from ActiveRecord::RecordInvalid do |e|
      render_error(422, "Validation failed", details: e.record.errors.to_hash(true))
    end

    rescue_from ActionController::ParameterMissing do |e|
      render_error(400, e.message)
    end

    rescue_from PropertySearch::InvalidParams do |e|
      render_error(422, e.message)
    end
  end

  private

  def render_error(status, message, details: nil)
    error = { status: status, message: message }
    error[:details] = details if details
    render json: { error: error }, status: status
  end
end

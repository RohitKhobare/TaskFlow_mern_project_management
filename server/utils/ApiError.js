/**
 * An error with an HTTP status code that is safe to send to the client.
 * Unexpected errors are converted to a generic 500 response by the error handler.
 */
export default class ApiError extends Error {
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace?.(this, ApiError);
  }
}

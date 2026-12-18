import ApiError from '../utils/ApiError.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central error handler. It maps known error types to consistent HTTP responses
 * and hides internal details for unexpected failures.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;

  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Something went wrong on the server.';
  let errors = error.errors;

  if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier.';
    errors = undefined;
  } else if (error.name === 'ValidationError' && error.errors) {
    statusCode = 422;
    message = 'Validation failed. Please check the highlighted fields.';
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (error.code === 11000) {
    statusCode = 409;
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || 'field';
    message =
      field === 'email'
        ? 'An account with this email already exists.'
        : `A record with this ${field} already exists.`;
    errors = undefined;
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in the request body.';
    errors = undefined;
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large.';
    errors = undefined;
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session is invalid or has expired. Please log in again.';
    errors = undefined;
  }

  if (statusCode >= 500) {
    console.error('[server error]', error);
    // Never leak database or stack details in production.
    if (process.env.NODE_ENV === 'production') {
      message = 'Something went wrong on the server.';
      errors = undefined;
    }
  }

  const body = { success: false, message };
  if (errors) body.errors = errors;
  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    body.stack = error.stack;
  }

  res.status(statusCode).json(body);
}

export default errorHandler;

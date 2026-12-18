/**
 * Wraps an async Express handler so rejected promises reach the error middleware.
 * Without this wrapper, Express 4 does not catch async errors.
 */
export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export default asyncHandler;

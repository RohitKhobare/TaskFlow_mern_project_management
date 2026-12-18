import mongoose from 'mongoose';
import { validationResult } from 'express-validator';
import ApiError from '../utils/ApiError.js';

/** Convert express-validator errors into one consistent 422 response. */
export function handleValidation(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array({ onlyFirstError: true }).map((error) => ({
    field: error.path || error.param,
    message: error.msg,
  }));

  return next(new ApiError(422, 'Validation failed. Please check the highlighted fields.', errors));
}

/** Reject malformed MongoDB ObjectIds before they reach a query. */
export function validateObjectId(paramName = 'id', resourceLabel = 'resource') {
  return function checkObjectId(req, _res, next) {
    if (!mongoose.isValidObjectId(req.params[paramName])) {
      return next(new ApiError(400, `Invalid ${resourceLabel} id.`));
    }
    return next();
  };
}

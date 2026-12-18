import rateLimit from 'express-rate-limit';
import ApiError from '../utils/ApiError.js';

/**
 * Brute-force protection for register/login/password endpoints.
 * Disabled only in the automated test environment.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (_req, _res, next) => {
    next(new ApiError(429, 'Too many authentication attempts. Please try again in a few minutes.'));
  },
});

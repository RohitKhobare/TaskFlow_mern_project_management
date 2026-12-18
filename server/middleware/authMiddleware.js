import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/generateToken.js';

/**
 * Accept the JWT from the HTTP-only cookie (browser) or an Authorization
 * Bearer header (API clients such as Postman). The user is always reloaded
 * from MongoDB, so deleted accounts and stale tokens are rejected.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  let token = req.cookies?.[AUTH_COOKIE_NAME];

  const authorization = req.headers.authorization;
  if (!token && typeof authorization === 'string' && authorization.startsWith('Bearer ')) {
    token = authorization.slice(7).trim();
  }

  if (!token) {
    throw new ApiError(401, 'Not authenticated. Please log in.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired. Please log in again.');
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new ApiError(401, 'The account for this session no longer exists.');
  }

  req.user = user;
  next();
});

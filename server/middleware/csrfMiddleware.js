import crypto from 'node:crypto';
import ApiError from '../utils/ApiError.js';
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  setCsrfCookie,
} from '../utils/cookies.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function isValidTokenFormat(value) {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
}

function tokensMatch(first, second) {
  if (!isValidTokenFormat(first) || !isValidTokenFormat(second)) return false;
  const left = Buffer.from(first, 'utf8');
  const right = Buffer.from(second, 'utf8');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

/** Issue a CSRF token cookie if the browser does not already have one. */
export function issueCsrfToken(req, res, next) {
  const existing = req.cookies?.[CSRF_COOKIE_NAME];
  const token = isValidTokenFormat(existing) ? existing : crypto.randomBytes(32).toString('hex');

  if (token !== existing) {
    setCsrfCookie(res, token);
  }

  res.locals.csrfToken = token;
  next();
}

/**
 * Double-submit cookie CSRF protection for state-changing API requests.
 * An attacker on another origin cannot read the CSRF cookie or set the custom
 * header because of the same-origin policy and our CORS allowlist.
 */
export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!tokensMatch(cookieToken, headerToken)) {
    return next(
      new ApiError(403, 'Security check failed (invalid CSRF token). Refresh the page and try again.')
    );
  }

  return next();
}

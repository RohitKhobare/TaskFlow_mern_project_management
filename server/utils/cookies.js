import { AUTH_COOKIE_NAME, parseDurationToMs } from './generateToken.js';

export const CSRF_COOKIE_NAME = 'taskflow_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

function sameSitePolicy() {
  const requested = String(process.env.COOKIE_SAMESITE || 'lax').toLowerCase();
  return ['lax', 'strict', 'none'].includes(requested) ? requested : 'lax';
}

/**
 * Shared cookie settings. "none" requires Secure in browsers, so the cookie is
 * always marked Secure when the server runs in production.
 */
export function baseCookieOptions() {
  const sameSite = sameSitePolicy();
  const secure = process.env.NODE_ENV === 'production' || sameSite === 'none';

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
  };
}

export function authCookieOptions() {
  return {
    ...baseCookieOptions(),
    httpOnly: true,
    maxAge: parseDurationToMs(process.env.JWT_EXPIRES_IN || '7d'),
  };
}

/**
 * The CSRF cookie is readable by JavaScript on purpose. The client copies its
 * value into the X-CSRF-Token header (double-submit cookie pattern).
 */
export function csrfCookieOptions() {
  return {
    ...baseCookieOptions(),
    httpOnly: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions());
}

export function clearAuthCookie(res) {
  const { maxAge, ...options } = authCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, options);
}

export function setCsrfCookie(res, token) {
  res.cookie(CSRF_COOKIE_NAME, token, csrfCookieOptions());
}

import jwt from 'jsonwebtoken';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
export const AUTH_COOKIE_NAME = 'taskflow_token';

export function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined.');
  }

  return jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET);
}

/**
 * Parse "7d" (or a plain number of days) into milliseconds for the cookie.
 * The JWT itself keeps the full value from JWT_EXPIRES_IN.
 */
export function parseDurationToMs(value = '7d') {
  const match = /^(\d+)\s*([smhd])?$/.exec(String(value).trim());
  if (!match) return 7 * DAY_IN_MS;

  const amount = Number(match[1]);
  const unit = match[2] || 'd';
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: DAY_IN_MS,
  };

  return amount * multipliers[unit];
}

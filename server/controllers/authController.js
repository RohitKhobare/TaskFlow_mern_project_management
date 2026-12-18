import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies.js';
import { signToken } from '../utils/generateToken.js';

const BCRYPT_ROUNDS = 12;

function sendAuthResponse(res, statusCode, user) {
  const token = signToken(user._id);
  setAuthCookie(res, token);
  return res.status(statusCode).json({ success: true, data: { user } });
}

export const getCsrfToken = (req, res) => {
  res.status(200).json({ success: true, data: { csrfToken: res.locals.csrfToken } });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Check first for a friendly message. The unique index is the final guard
  // when two registrations with the same email race each other.
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, password: passwordHash });

  return sendAuthResponse(res, 201, user);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  // Remove the hash from the document so it cannot be serialised accidentally.
  user.password = undefined;
  return sendAuthResponse(res, 200, user);
});

export const logout = (_req, res) => {
  clearAuthCookie(res);
  res.status(200).json({ success: true, message: 'Logged out successfully.' });
};

export const getMe = (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user } });
};

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;

  if (name === undefined && email === undefined) {
    throw new ApiError(422, 'Validation failed. Please check the highlighted fields.', [
      { field: 'name', message: 'Provide a name or an email to update.' },
    ]);
  }

  const user = await User.findById(req.user._id);

  if (email !== undefined && email !== user.email) {
    const emailInUse = await User.exists({ email, _id: { $ne: user._id } });
    if (emailInUse) {
      throw new ApiError(409, 'An account with this email already exists.');
    }
    user.email = email;
  }

  if (name !== undefined) user.name = name;

  await user.save();
  res.status(200).json({ success: true, message: 'Profile updated successfully.', data: { user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const currentMatches = await bcrypt.compare(currentPassword, user.password);
  if (!currentMatches) {
    // 400, not 401: the user is authenticated. A 401 would tell the browser
    // that the whole session expired and log them out of the workspace.
    throw new ApiError(400, 'Current password is incorrect.');
  }

  const sameAsCurrent = await bcrypt.compare(newPassword, user.password);
  if (sameAsCurrent) {
    throw new ApiError(400, 'New password must be different from the current password.');
  }

  user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  // Refresh the signed cookie so the current browser keeps a valid session.
  setAuthCookie(res, signToken(user._id));

  res.status(200).json({ success: true, message: 'Password changed successfully.' });
});

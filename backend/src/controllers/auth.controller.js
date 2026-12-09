const crypto = require('crypto');
const env = require('../config/env');
const { AUTH } = require('../config/constants');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const tokens = require('../services/token.service');
const email = require('../services/email.service');

const respondWithSession = async (user, req, res, message, status = 200) => {
  const accessToken = await tokens.startSession(user, req, res);
  // `token` is kept as an alias so older clients keep working.
  success(res, { accessToken, token: accessToken, user }, message, status);
};

exports.register = asyncHandler(async (req, res) => {
  const { name, email: mail, password } = req.body;
  if (await User.exists({ email: mail })) throw ApiError.conflict('An account with this email already exists');
  const user = await User.create({ name, email: mail, password, lastLoginAt: new Date() });
  email.welcome(user);
  await respondWithSession(user, req, res, 'Account created', 201);
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password +failedLoginAttempts +lockUntil');
  // Same message for unknown email and wrong password, so accounts cannot be discovered.
  if (!user) throw ApiError.unauthorized('Incorrect email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been disabled. Please contact support.');
  if (user.isLocked()) {
    const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw ApiError.locked(`Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.`);
  }
  if (!(await user.comparePassword(req.body.password))) {
    await user.registerFailedLogin();
    throw ApiError.unauthorized('Incorrect email or password');
  }
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  await respondWithSession(user, req, res, 'Logged in');
});

exports.refresh = asyncHandler(async (req, res) => {
  try {
    const { accessToken, user } = await tokens.rotate(req.cookies?.[AUTH.REFRESH_COOKIE], req, res);
    success(res, { accessToken, token: accessToken, user }, 'Session refreshed');
  } catch (err) {
    tokens.clearCookie(res);
    throw err;
  }
});

exports.logout = asyncHandler(async (req, res) => {
  await tokens.revoke(req.cookies?.[AUTH.REFRESH_COOKIE]);
  tokens.clearCookie(res);
  success(res, null, 'Logged out');
});

exports.logoutAll = asyncHandler(async (req, res) => {
  await tokens.revokeAllForUser(req.user._id);
  tokens.clearCookie(res);
  success(res, null, 'Logged out of all devices');
});

exports.me = asyncHandler(async (req, res) => success(res, { user: req.user }));

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, preferences } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone || undefined;
  if (preferences) Object.assign(req.user.preferences, preferences);
  await req.user.save();
  success(res, { user: req.user }, 'Profile updated');
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) throw ApiError.badRequest('Current password is incorrect');
  if (req.body.currentPassword === req.body.newPassword) throw ApiError.badRequest('Choose a password you have not used just now');
  user.password = req.body.newPassword;
  await user.save();
  await tokens.revokeAllForUser(user._id);
  await respondWithSession(user, req, res, 'Password changed. Other devices have been logged out.');
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && user.isActive) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = tokens.sha256(raw);
    user.passwordResetExpires = new Date(Date.now() + AUTH.RESET_TOKEN_MINUTES * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    email.passwordReset(user, `${env.SITE_URL}/reset-password/${raw}`);
  }
  success(res, null, 'If that email is registered, a reset link has been sent.');
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: tokens.sha256(req.params.token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');
  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');
  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  await user.save();
  await tokens.revokeAllForUser(user._id);
  await respondWithSession(user, req, res, 'Password reset. You are now logged in.');
});

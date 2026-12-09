const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AUTH } = require('../config/constants');
const { RefreshToken } = require('../models');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

const signAccessToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role, type: 'access' }, env.JWT_SECRET, { expiresIn: env.JWT_ACCESS_EXPIRES_IN });

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd || env.COOKIE_SAME_SITE === 'none',
  sameSite: env.COOKIE_SAME_SITE,
  path: '/api',
  maxAge: env.REFRESH_TOKEN_DAYS * 24 * 3600 * 1000,
});

// Creates a refresh token (random, opaque) and stores only its hash.
const issueRefreshToken = async (user, req, family = crypto.randomUUID()) => {
  const token = crypto.randomBytes(48).toString('hex');
  await RefreshToken.create({
    user: user._id,
    tokenHash: sha256(token),
    family,
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 24 * 3600 * 1000),
    userAgent: req.get('user-agent')?.slice(0, 200),
    ip: req.ip,
  });
  return { token, family };
};

// Issues a fresh access + refresh pair and sets the refresh cookie.
const startSession = async (user, req, res) => {
  const { token } = await issueRefreshToken(user, req);
  res.cookie(AUTH.REFRESH_COOKIE, token, cookieOptions());
  return signAccessToken(user);
};

// Rotates a refresh token. Presenting an already-rotated token means it was stolen,
// so every session in that family is revoked.
const rotate = async (presented, req, res) => {
  if (!presented) throw ApiError.unauthorized('No session');
  const record = await RefreshToken.findOne({ tokenHash: sha256(presented) }).populate('user');
  if (!record) throw ApiError.unauthorized('Session not found');

  if (record.revokedAt) {
    await RefreshToken.updateMany({ family: record.family, revokedAt: null }, { revokedAt: new Date() });
    logger.warn('Refresh token reuse detected, session family revoked', { user: String(record.user?._id), family: record.family });
    throw ApiError.unauthorized('Session expired, please log in again');
  }
  if (record.expiresAt < new Date() || !record.user?.isActive) throw ApiError.unauthorized('Session expired, please log in again');

  const { token } = await issueRefreshToken(record.user, req, record.family);
  record.revokedAt = new Date();
  record.replacedBy = sha256(token);
  await record.save();

  res.cookie(AUTH.REFRESH_COOKIE, token, cookieOptions());
  return { accessToken: signAccessToken(record.user), user: record.user };
};

const revoke = async (presented) => {
  if (!presented) return;
  await RefreshToken.updateOne({ tokenHash: sha256(presented), revokedAt: null }, { revokedAt: new Date() });
};

const revokeAllForUser = (userId) => RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });

const clearCookie = (res) => res.clearCookie(AUTH.REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });

module.exports = { sha256, signAccessToken, startSession, rotate, revoke, revokeAllForUser, clearCookie };

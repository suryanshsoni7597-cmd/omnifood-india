const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const readToken = (req) => {
  const header = req.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7) : null;
};

const loadUser = async (token) => {
  const payload = jwt.verify(token, env.JWT_SECRET);
  if (payload.type !== 'access') throw ApiError.unauthorized('Invalid token');
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('Account not found or disabled');
  // Tokens issued before a password change are no longer valid.
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime() - 1000) {
    throw ApiError.unauthorized('Session expired, please log in again');
  }
  return user;
};

// Requires a valid access token.
const protect = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw ApiError.unauthorized();
  try {
    req.user = await loadUser(token);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid token');
  }
  next();
});

// Attaches the user when a valid token is present, but never blocks the request.
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try { req.user = await loadUser(token); } catch { /* treat as guest */ }
  }
  next();
});

// Role-based access: authorize('admin'), authorize('admin', 'staff').
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
  next();
};

const admin = authorize('admin');

module.exports = { protect, optionalAuth, authorize, admin };

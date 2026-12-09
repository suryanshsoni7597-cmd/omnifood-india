const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const make = (windowMinutes, max, message) => rateLimit({
  windowMs: windowMinutes * 60 * 1000,
  max: env.isTest ? 10_000 : max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message },
});

module.exports = {
  apiLimiter: make(15, 600, 'Too many requests, please slow down'),
  authLimiter: make(15, 30, 'Too many login attempts, please try again later'),
  contactLimiter: make(60, 10, 'Too many messages, please try again later'),
};

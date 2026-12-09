const multer = require('multer');
const env = require('../config/env');
const logger = require('../utils/logger');

const notFound = (req, res) =>
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });

// Turns every thrown error into a consistent JSON response.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Server error';
  let errors = err.details;

  if (err.name === 'ValidationError') {
    status = 400; message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400; message = `Invalid ${err.path}`;
  } else if (err.code === 11000) {
    status = 409; message = `${Object.keys(err.keyValue || {})[0] || 'Value'} already exists`;
  } else if (err instanceof multer.MulterError) {
    status = 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 2 MB)' : err.message;
  } else if (err.type === 'entity.parse.failed') {
    status = 400; message = 'Malformed JSON body';
  }

  if (status >= 500) logger.error(message, { requestId: req.id, path: req.originalUrl, stack: err.stack });
  else logger.debug(`${status} ${message}`, { requestId: req.id, path: req.originalUrl });

  res.status(status).json({
    success: false,
    message: status >= 500 && env.isProd ? 'Something went wrong' : message,
    ...(errors && { errors }),
    requestId: req.id,
  });
};

module.exports = { errorHandler, notFound };

// Uniform response envelope: { success, message, data, meta? }
const success = (res, data, message = 'Success', statusCode = 200, meta) =>
  res.status(statusCode).json({ success: true, message, data, ...(meta && { meta }) });

const error = (res, message = 'Error', statusCode = 500, errors = null) =>
  res.status(statusCode).json({ success: false, message, ...(errors && { errors }) });

module.exports = { success, error };

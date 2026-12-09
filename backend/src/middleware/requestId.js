const crypto = require('crypto');

// Tags each request with an id (echoed in X-Request-Id) so logs and error reports can be matched up.
module.exports = (req, res, next) => {
  req.id = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  next();
};

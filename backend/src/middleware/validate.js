const ApiError = require('../utils/ApiError');

// Validates and normalises req.body / req.query / req.params against a zod schema.
// Usage: validate({ body: schema, query: schema, params: schema })
module.exports = (schemas) => (req, res, next) => {
  const details = [];
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      result.error.issues.forEach((i) => details.push({ field: [part, ...i.path].join('.'), message: i.message }));
    } else if (part === 'query') {
      // req.query is a getter in Express 5-style setups; assign the parsed copy separately.
      req.validatedQuery = result.data;
    } else {
      req[part] = result.data;
    }
  }
  if (details.length) return next(ApiError.badRequest('Validation failed', details));
  next();
};

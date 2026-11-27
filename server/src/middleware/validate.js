const { HttpError } = require('../utils/httpError');

// check(schema) validates req.body, check(schema, 'query') validates req.query
const check = (schema, where = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[where]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return next(new HttpError(422, 'Validation failed', details));
  }
  req[where] = result.data;
  next();
};

const objectIdParam = (name = 'id') => (req, _res, next) =>
  /^[a-f\d]{24}$/i.test(req.params[name]) ? next() : next(new HttpError(400, `Invalid ${name}`));

module.exports = { check, objectIdParam };

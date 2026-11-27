const { HttpError } = require('../utils/httpError');

const notFoundHandler = (req, _res, next) => next(new HttpError(404, `No route for ${req.method} ${req.path}`));

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: { message: 'That value is already in use' } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON' } });
  }
  console.error(err);
  res.status(500).json({ error: { message: 'Something went wrong on our side' } });
}

module.exports = { notFoundHandler, errorHandler };

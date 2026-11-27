// express 4 doesn't catch rejected promises on its own
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

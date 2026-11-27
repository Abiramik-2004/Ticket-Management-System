const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { HttpError } = require('../utils/httpError');

async function requireAuth(req, _res, next) {
  try {
    const [scheme, token] = (req.headers.authorization || '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Authentication required');

    let claims;
    try {
      claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(401, 'Invalid or expired token');
    }

    // role is read from the DB, not the token, so a demotion applies immediately
    const user = await User.findById(claims.sub);
    if (!user) throw new HttpError(401, 'Account no longer exists');

    req.user = { id: String(user._id), role: user.role, name: user.name };
    next();
  } catch (err) {
    next(err);
  }
}

const requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'You do not have access to this resource'));

function signToken(user) {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user._id),
    expiresIn: config.jwtTtl,
    algorithm: 'HS256',
  });
}

module.exports = { requireAuth, requireRole, signToken };

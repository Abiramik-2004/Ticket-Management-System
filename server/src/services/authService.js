const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../middleware/auth');
const { HttpError } = require('../utils/httpError');

const COST = 12;

async function register({ name, email, password }) {
  if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists');
  // self-signup is always a normal user; admins come from `npm run seed:admin`
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, COST), role: 'user' });
  return { user, token: signToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  // same message for unknown email and wrong password
  if (!ok) throw new HttpError(401, 'Email or password is incorrect');
  return { user, token: signToken(user) };
}

module.exports = { register, login };

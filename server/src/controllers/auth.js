const auth = require('../services/authService');
const wrap = require('../utils/wrap');

exports.register = wrap(async (req, res) => {
  const { user, token } = await auth.register(req.body);
  res.status(201).json({ token, user });
});

exports.login = wrap(async (req, res) => {
  const { user, token } = await auth.login(req.body);
  res.json({ token, user });
});

exports.me = (req, res) => res.json({ user: req.user });

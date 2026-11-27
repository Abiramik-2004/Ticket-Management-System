const notes = require('../services/notificationService');
const wrap = require('../utils/wrap');

exports.list = wrap(async (req, res) => res.json(await notes.listFor(req.user, req.query.unread === 'true')));
exports.read = wrap(async (req, res) => res.json({ notification: await notes.markRead(req.user, req.params.id) }));
exports.readAll = wrap(async (req, res) => {
  await notes.markAllRead(req.user);
  res.status(204).end();
});

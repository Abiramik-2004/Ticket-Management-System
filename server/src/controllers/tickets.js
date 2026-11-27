const tickets = require('../services/ticketService');
const wrap = require('../utils/wrap');

exports.create = wrap(async (req, res) => res.status(201).json({ ticket: await tickets.create(req.user, req.body) }));
exports.mine = wrap(async (req, res) => res.json(await tickets.listMine(req.user, req.query)));
exports.show = wrap(async (req, res) => res.json({ ticket: await tickets.get(req.user, req.params.id) }));
exports.edit = wrap(async (req, res) => res.json({ ticket: await tickets.editOwn(req.user, req.params.id, req.body) }));
exports.remove = wrap(async (req, res) => {
  await tickets.remove(req.user, req.params.id);
  res.status(204).end();
});

exports.comments = wrap(async (req, res) => res.json({ comments: await tickets.listComments(req.user, req.params.id) }));
exports.comment = wrap(async (req, res) =>
  res.status(201).json({ comment: await tickets.addComment(req.user, req.params.id, req.body.body) }));
exports.history = wrap(async (req, res) => res.json({ activity: await tickets.history(req.user, req.params.id) }));

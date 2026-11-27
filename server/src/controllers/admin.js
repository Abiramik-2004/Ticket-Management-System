const tickets = require('../services/ticketService');
const wrap = require('../utils/wrap');

exports.all = wrap(async (req, res) => res.json(await tickets.listAll(req.query)));
exports.update = wrap(async (req, res) => res.json({ ticket: await tickets.adminUpdate(req.user, req.params.id, req.body) }));
exports.stats = wrap(async (_req, res) => res.json(await tickets.stats()));
exports.activity = wrap(async (_req, res) => res.json({ activity: await tickets.recentActivity() }));

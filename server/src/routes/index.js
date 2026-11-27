const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth, requireRole } = require('../middleware/auth');
const { check, objectIdParam } = require('../middleware/validate');
const v = require('../validators');
const authCtl = require('../controllers/auth');
const ticketCtl = require('../controllers/tickets');
const adminCtl = require('../controllers/admin');
const noteCtl = require('../controllers/notifications');

const api = Router();

// --- auth (throttled: these are the brute-force targets)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
api.post('/auth/register', authLimiter, check(v.register), authCtl.register);
api.post('/auth/login', authLimiter, check(v.login), authCtl.login);
api.get('/auth/me', requireAuth, authCtl.me);

// --- tickets (any signed-in user; ownership is enforced in the service layer)
const tickets = Router();
tickets.use(requireAuth);
tickets.post('/', check(v.ticketCreate), ticketCtl.create);
tickets.get('/', check(v.ticketQuery, 'query'), ticketCtl.mine);
tickets.get('/:id', objectIdParam(), ticketCtl.show);
tickets.patch('/:id', objectIdParam(), check(v.ticketEdit), ticketCtl.edit);
tickets.delete('/:id', objectIdParam(), ticketCtl.remove);
tickets.get('/:id/comments', objectIdParam(), ticketCtl.comments);
tickets.post('/:id/comments', objectIdParam(), check(v.comment), ticketCtl.comment);
tickets.get('/:id/activity', objectIdParam(), ticketCtl.history);
api.use('/tickets', tickets);

// --- admin only
const admin = Router();
admin.use(requireAuth, requireRole('admin'));
admin.get('/tickets', check(v.ticketQuery, 'query'), adminCtl.all);
admin.patch('/tickets/:id', objectIdParam(), check(v.adminPatch), adminCtl.update);
admin.get('/stats', adminCtl.stats);
admin.get('/activity', adminCtl.activity);
api.use('/admin', admin);

// --- notifications
const notes = Router();
notes.use(requireAuth);
notes.get('/', noteCtl.list);
notes.post('/read-all', noteCtl.readAll);
notes.patch('/:id/read', objectIdParam(), noteCtl.read);
api.use('/notifications', notes);

module.exports = api;

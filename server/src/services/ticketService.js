const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const policy = require('../policy');
const { EVENTS, publish } = require('../events/bus');
const { HttpError, notFound } = require('../utils/httpError');
const { STATUSES, PRIORITIES } = require('../constants');

const SORTS = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, updated: { updatedAt: -1 } };
const AUTHOR_FIELDS = 'name email';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// what the event handlers get to see: small, plain, no mongoose documents
const snapshot = (t) => ({
  id: String(t._id),
  title: t.title,
  status: t.status,
  priority: t.priority,
  authorId: String(t.author._id ?? t.author),
});

function filterFrom(q) {
  const filter = {};
  for (const key of ['status', 'priority', 'category']) if (q[key]) filter[key] = q[key];
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    filter.$or = [{ title: rx }, { description: rx }];
  }
  return filter;
}

async function paged(filter, q) {
  const [items, total] = await Promise.all([
    Ticket.find(filter)
      .populate('author', AUTHOR_FIELDS)
      .sort(SORTS[q.sort])
      .skip((q.page - 1) * q.limit)
      .limit(q.limit),
    Ticket.countDocuments(filter),
  ]);
  return { items, page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) };
}

// non-owners get a 404 rather than a 403 so ticket ids can't be probed
async function loadVisible(user, id) {
  const ticket = await Ticket.findById(id).populate('author', AUTHOR_FIELDS);
  if (!ticket || !policy.canView(user, ticket)) throw notFound('Ticket');
  return ticket;
}

async function create(user, data) {
  const created = await Ticket.create({ ...data, author: user.id });
  const ticket = await created.populate('author', AUTHOR_FIELDS);
  publish(EVENTS.TICKET_CREATED, { ticket: snapshot(ticket), actor: user, meta: { category: ticket.category, priority: ticket.priority } });
  return ticket;
}

const listMine = (user, q) => paged({ ...filterFrom(q), author: user.id }, q);
const listAll = (q) => paged(filterFrom(q), q);
const get = loadVisible;

async function editOwn(user, id, changes) {
  const ticket = await loadVisible(user, id);
  if (!policy.canEditContent(user, ticket)) {
    throw new HttpError(403, 'Only the author can edit a ticket, and only while it is still open');
  }

  const changed = Object.keys(changes).filter((k) => ticket[k] !== changes[k]);
  if (!changed.length) return ticket;

  ticket.set(changes);
  await ticket.save();
  publish(EVENTS.TICKET_UPDATED, { ticket: snapshot(ticket), actor: user, meta: { fields: changed } });
  return ticket;
}

async function adminUpdate(admin, id, { status, priority }) {
  const ticket = await loadVisible(admin, id);
  const before = { status: ticket.status, priority: ticket.priority };

  if (status) {
    ticket.status = status;
    ticket.resolvedAt = status === 'resolved' ? new Date() : null;
  }
  if (priority) ticket.priority = priority;
  if (!ticket.isModified()) return ticket;

  await ticket.save();
  const snap = snapshot(ticket);

  if (before.priority !== ticket.priority) {
    publish(EVENTS.TICKET_UPDATED, { ticket: snap, actor: admin, meta: { fields: ['priority'], from: before.priority, to: ticket.priority } });
  }
  if (before.status !== ticket.status) {
    publish(EVENTS.STATUS_CHANGED, { ticket: snap, actor: admin, meta: { from: before.status, to: ticket.status } });
    if (ticket.status === 'resolved') publish(EVENTS.TICKET_RESOLVED, { ticket: snap, actor: admin });
  }
  return ticket;
}

async function remove(user, id) {
  const ticket = await loadVisible(user, id);
  if (!policy.canDelete(user, ticket)) {
    throw new HttpError(403, 'Tickets can only be deleted by their author while open, or by an admin');
  }

  const snap = snapshot(ticket);
  await Promise.all([
    ticket.deleteOne(),
    Comment.deleteMany({ ticket: ticket._id }),
    Notification.deleteMany({ ticket: ticket._id }),
  ]);
  publish(EVENTS.TICKET_DELETED, { ticket: snap, actor: user });
}

async function listComments(user, id) {
  const ticket = await loadVisible(user, id);
  return Comment.find({ ticket: ticket._id }).populate('author', 'name role').sort({ createdAt: 1 });
}

async function addComment(user, id, body) {
  const ticket = await loadVisible(user, id);
  if (!policy.canComment(user, ticket)) throw new HttpError(409, 'This ticket is closed and no longer accepts comments');

  const comment = await (await Comment.create({ ticket: ticket._id, author: user.id, body })).populate('author', 'name role');
  publish(EVENTS.COMMENT_ADDED, { ticket: snapshot(ticket), actor: user, meta: { commentId: String(comment._id) } });
  return comment;
}

async function history(user, id) {
  const ticket = await loadVisible(user, id);
  return Activity.find({ ticket: ticket._id }).populate('actor', 'name role').sort({ createdAt: -1 }).limit(100);
}

async function stats() {
  const [row] = await Ticket.aggregate([
    {
      $facet: {
        total: [{ $count: 'n' }],
        byStatus: [{ $group: { _id: '$status', n: { $sum: 1 } } }],
        byPriority: [{ $group: { _id: '$priority', n: { $sum: 1 } } }],
      },
    },
  ]);
  const fold = (rows, keys) => Object.fromEntries(keys.map((k) => [k, rows.find((r) => r._id === k)?.n || 0]));
  return {
    total: row.total[0]?.n || 0,
    byStatus: fold(row.byStatus, STATUSES),
    byPriority: fold(row.byPriority, PRIORITIES),
  };
}

const recentActivity = () => Activity.find().populate('actor', 'name role').sort({ createdAt: -1 }).limit(50);

module.exports = { create, listMine, listAll, get, editOwn, adminUpdate, remove, listComments, addComment, history, stats, recentActivity };

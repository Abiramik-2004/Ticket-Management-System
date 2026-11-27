const Notification = require('../models/Notification');
const { notFound } = require('../utils/httpError');

async function listFor(user, unreadOnly) {
  const filter = { recipient: user.id };
  if (unreadOnly) filter.readAt = null;
  const [items, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ recipient: user.id, readAt: null }),
  ]);
  return { items, unread };
}

async function markRead(user, id) {
  // the recipient filter doubles as the ownership check
  const note = await Notification.findOneAndUpdate({ _id: id, recipient: user.id }, { readAt: new Date() }, { new: true });
  if (!note) throw notFound('Notification');
  return note;
}

const markAllRead = (user) => Notification.updateMany({ recipient: user.id, readAt: null }, { readAt: new Date() });

module.exports = { listFor, markRead, markAllRead };

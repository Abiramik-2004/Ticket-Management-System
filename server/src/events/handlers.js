const { EVENTS, subscribe } = require('./bus');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const User = require('../models/User');

async function adminIdsExcept(actorId) {
  const admins = await User.find({ role: 'admin', _id: { $ne: actorId } }).select('_id');
  return admins.map((a) => a._id);
}

async function notify(recipients, event, message) {
  const list = recipients.filter(Boolean);
  if (!list.length) return;
  await Notification.insertMany(list.map((recipient) => ({ recipient, ticket: event.ticket.id, message })));
}

const label = (s) => String(s).replace('_', ' ');

// 1) everything that happens gets written to the activity trail
async function recordActivity(event) {
  await Activity.create({
    ticket: event.ticket.id,
    actor: event.actor.id,
    kind: event.type,
    meta: { title: event.ticket.title, ...event.meta },
  });
}

// 2) a few events also tell somebody about it
const notifiers = {
  [EVENTS.TICKET_CREATED]: async (e) => {
    const admins = await adminIdsExcept(e.actor.id);
    await notify(admins, e, `New ticket from ${e.actor.name}: "${e.ticket.title}"`);
  },

  [EVENTS.COMMENT_ADDED]: async (e) => {
    if (e.actor.role === 'admin') {
      if (e.ticket.authorId === e.actor.id) return;
      await notify([e.ticket.authorId], e, `Support replied on "${e.ticket.title}"`);
    } else {
      const admins = await adminIdsExcept(e.actor.id);
      await notify(admins, e, `${e.actor.name} commented on "${e.ticket.title}"`);
    }
  },

  [EVENTS.STATUS_CHANGED]: async (e) => {
    // resolved has its own, friendlier message below
    if (e.meta.to === 'resolved' || e.ticket.authorId === e.actor.id) return;
    await notify([e.ticket.authorId], e, `"${e.ticket.title}" moved from ${label(e.meta.from)} to ${label(e.meta.to)}`);
  },

  [EVENTS.TICKET_RESOLVED]: async (e) => {
    if (e.ticket.authorId === e.actor.id) return;
    await notify([e.ticket.authorId], e, `Good news: "${e.ticket.title}" has been resolved`);
  },
};

function wireEventHandlers() {
  Object.values(EVENTS).forEach((type) => subscribe(type, recordActivity));
  Object.entries(notifiers).forEach(([type, fn]) => subscribe(type, fn));
}

module.exports = { wireEventHandlers };

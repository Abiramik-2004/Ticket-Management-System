// A tiny in-process event bus. Handlers run after the request has done its
// DB work and a failing handler can never break the request that fired it.

const EVENTS = Object.freeze({
  TICKET_CREATED: 'ticket.created',
  TICKET_UPDATED: 'ticket.updated',
  STATUS_CHANGED: 'ticket.status_changed',
  COMMENT_ADDED: 'ticket.comment_added',
  TICKET_RESOLVED: 'ticket.resolved',
  TICKET_DELETED: 'ticket.deleted',
});

const registry = new Map();

function subscribe(type, handler) {
  if (!registry.has(type)) registry.set(type, []);
  registry.get(type).push(handler);
}

// returns a promise so tests can await it; callers in the app just ignore it
function publish(type, payload = {}) {
  const event = { type, at: new Date(), ...payload };
  const handlers = registry.get(type) || [];

  return Promise.allSettled(handlers.map((h) => Promise.resolve().then(() => h(event)))).then((results) => {
    results.forEach((r) => {
      if (r.status === 'rejected') console.error(`[events] handler for ${type} failed:`, r.reason);
    });
  });
}

function reset() {
  registry.clear();
}

module.exports = { EVENTS, subscribe, publish, reset };

export const STATUS_NAMES = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed' };

export const ACTIVITY_NAMES = {
  'ticket.created': 'created the ticket',
  'ticket.updated': 'edited the ticket',
  'ticket.status_changed': 'changed the status',
  'ticket.comment_added': 'added a comment',
  'ticket.resolved': 'marked it resolved',
  'ticket.deleted': 'deleted the ticket',
};

export const initials = (name = '?') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

export const shortDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const fullDate = (d) => new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// Who may do what to a ticket. Kept free of express/mongoose so it's trivial to test.

const isAdmin = (user) => user.role === 'admin';
// works whether `author` is populated, an ObjectId, or a plain string
const owns = (user, ticket) => String(ticket.author._id ?? ticket.author) === String(user.id);

exports.canView = (user, ticket) => isAdmin(user) || owns(user, ticket);

// owners may only touch the content while nobody has started working on it
exports.canEditContent = (user, ticket) => owns(user, ticket) && ticket.status === 'open';

exports.canDelete = (user, ticket) => isAdmin(user) || (owns(user, ticket) && ticket.status === 'open');

exports.canComment = (user, ticket) => exports.canView(user, ticket) && ticket.status !== 'closed';

// Fills the database with demo users, tickets, comments and history.
// usage (from the server folder):  node scripts/seedDemo.js
// Safe to run again: it replaces the demo tickets each time.
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Ticket = require('../src/models/Ticket');
const Comment = require('../src/models/Comment');
const Activity = require('../src/models/Activity');

const PASSWORD = 'Demo12345';
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

const people = [
  { name: 'Asha Raman', email: 'asha@example.com' },
  { name: 'Karthik Subramanian', email: 'karthik@example.com' },
  { name: 'Meera Nair', email: 'meera@example.com' },
];

// owner = index into `people`; replies = [who ('admin' | 'owner'), text]
const tickets = [
  { owner: 0, ago: 9, title: 'Cannot reset my password', category: 'account', priority: 'high', status: 'in_progress',
    description: 'The reset email never arrives. I have tried three times and checked my spam folder.',
    replies: [['admin', 'Thanks Asha, we are checking our mail provider logs now.'], ['owner', 'Great, I will wait for the update.']] },
  { owner: 0, ago: 6, title: 'Charged twice for the March subscription', category: 'billing', priority: 'urgent', status: 'resolved',
    description: 'My card shows two charges of Rs. 499 on the same day. Please refund the duplicate.',
    replies: [['admin', 'Sorry about that. The duplicate charge has been refunded and should reach you in 3 to 5 days.']] },
  { owner: 0, ago: 2, title: 'Add dark mode to the dashboard', category: 'feature', priority: 'low', status: 'open',
    description: 'It would be easier on the eyes at night if the dashboard had a dark theme.', replies: [] },
  { owner: 1, ago: 8, title: 'Export to CSV gives an empty file', category: 'bug', priority: 'high', status: 'open',
    description: 'When I click Export on the reports page, the downloaded CSV only contains the header row.',
    replies: [['admin', 'Could you tell us which date range you selected?'], ['owner', 'Last 30 days, all categories.']] },
  { owner: 1, ago: 5, title: 'Update the email on my account', category: 'account', priority: 'medium', status: 'closed',
    description: 'I changed jobs and need my login email changed to my new address.',
    replies: [['admin', 'Done. Please use the new address to sign in from now on.']] },
  { owner: 1, ago: 1, title: 'App crashes when uploading a large photo', category: 'bug', priority: 'urgent', status: 'in_progress',
    description: 'Uploading a photo larger than 10 MB closes the app immediately on Android 14.',
    replies: [['admin', 'We can reproduce this. A fix is in progress.']] },
  { owner: 2, ago: 7, title: 'Invoice is missing the GST number', category: 'billing', priority: 'medium', status: 'resolved',
    description: 'The invoice I downloaded has no GST number, and my accounts team needs it.',
    replies: [['admin', 'We have regenerated the invoice with your GST number. You can download it again.'], ['owner', 'Received, thank you!']] },
  { owner: 2, ago: 3, title: 'Notifications arrive a day late', category: 'bug', priority: 'medium', status: 'open',
    description: 'Comment notifications show up around 24 hours after they are posted.', replies: [] },
  { owner: 2, ago: 0, title: 'Question about changing my plan', category: 'other', priority: 'low', status: 'open',
    description: 'Can I move from the monthly plan to the yearly plan in the middle of a billing cycle?', replies: [] },
];

(async () => {
  if (!process.env.MONGO_URI) { console.error('MONGO_URI is not set. Check your .env file.'); process.exit(1); }
  await mongoose.connect(process.env.MONGO_URI);

  const admin = await User.findOne({ role: 'admin' });
  if (!admin) { console.error('No admin found. Run "npm run seed:admin" first.'); process.exit(1); }

  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const users = [];
  for (const p of people) {
    users.push(await User.findOneAndUpdate({ email: p.email }, { name: p.name, passwordHash, role: 'user' }, { upsert: true, new: true, setDefaultsOnInsert: true }));
  }

  // wipe earlier demo data so the script can be re-run
  const old = await Ticket.find({ author: { $in: users.map((u) => u._id) } }).select('_id');
  const oldIds = old.map((t) => t._id);
  await Promise.all([Ticket.deleteMany({ _id: { $in: oldIds } }), Comment.deleteMany({ ticket: { $in: oldIds } }), Activity.deleteMany({ ticket: { $in: oldIds } })]);

  for (const t of tickets) {
    const owner = users[t.owner];
    const created = daysAgo(t.ago);
    const ticket = await Ticket.create({
      title: t.title, description: t.description, category: t.category, priority: t.priority, status: t.status,
      author: owner._id, createdAt: created, resolvedAt: t.status === 'resolved' ? daysAgo(Math.max(t.ago - 1, 0)) : null,
    });
    const log = [{ ticket: ticket._id, actor: owner._id, kind: 'ticket.created', meta: { title: t.title }, createdAt: created }];

    let when = created.getTime();
    for (const [who, text] of t.replies) {
      when += 3600000 * 3;
      const author = who === 'admin' ? admin : owner;
      await Comment.create({ ticket: ticket._id, author: author._id, body: text, createdAt: new Date(when) });
      log.push({ ticket: ticket._id, actor: author._id, kind: 'ticket.comment_added', meta: { title: t.title }, createdAt: new Date(when) });
    }
    if (t.status !== 'open') {
      log.push({ ticket: ticket._id, actor: admin._id, kind: 'ticket.status_changed', meta: { title: t.title, from: 'open', to: t.status }, createdAt: new Date(when + 1800000) });
    }
    await Activity.insertMany(log);
  }

  console.log(`Done: ${tickets.length} tickets for ${people.length} demo users.`);
  console.log('Demo logins (password for all: ' + PASSWORD + '):');
  people.forEach((p) => console.log('  ' + p.email));
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
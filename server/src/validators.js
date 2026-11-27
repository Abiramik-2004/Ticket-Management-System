const { z } = require('zod');
const { CATEGORIES, PRIORITIES, STATUSES } = require('./constants');

const ticketFields = {
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(10).max(5000),
  category: z.enum(CATEGORIES),
  priority: z.enum(PRIORITIES),
};

const atLeastOne = (obj) => Object.keys(obj).length > 0;

exports.register = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(72), // bcrypt ignores anything past 72 bytes
}).strict();

exports.login = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(72),
}).strict();

exports.ticketCreate = z.object({
  ...ticketFields,
  category: ticketFields.category.default('other'),
  priority: ticketFields.priority.default('medium'),
}).strict();

exports.ticketEdit = z.object(ticketFields).partial().strict()
  .refine(atLeastOne, 'Send at least one field to change');

exports.adminPatch = z.object({
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
}).partial().strict().refine(atLeastOne, 'Send status and/or priority');

exports.comment = z.object({ body: z.string().trim().min(1).max(2000) }).strict();

exports.ticketQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  category: z.enum(CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'updated']).default('newest'),
});
